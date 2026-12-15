use crate::models::{
    DashboardResponse, JobDetail, JobDetailResponse, JobsListResponse, PaginationMeta, SyncStats,
    TypesResponse,
};
use crate::scraper::{sync_from_source, AppCache};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use reqwest::Client;
use serde::Deserialize;
use std::sync::Arc;
use tokio::sync::RwLock;

#[derive(Clone)]
pub struct AppState {
    pub cache: Arc<RwLock<AppCache>>,
    pub http: Client,
}

#[derive(Debug, Deserialize)]
pub struct JobsQuery {
    #[serde(rename = "type")]
    pub job_type: Option<String>,
    pub q: Option<String>,
    pub edu: Option<String>,
    pub deadline: Option<String>,
    pub hot: Option<bool>,
    pub online: Option<bool>,
    pub page: Option<usize>,
    pub limit: Option<usize>,
}

pub async fn health(State(state): State<AppState>) -> Json<SyncStats> {
    let cache = state.cache.read().await;
    Json(cache.stats())
}

pub async fn get_dashboard(State(state): State<AppState>) -> Json<DashboardResponse> {
    let cache = state.cache.read().await;

    let mut expiring: Vec<_> = cache
        .jobs
        .iter()
        .filter(|j| matches!(j.summary.days_left, Some(d) if (0..=7).contains(&d)))
        .collect();
    expiring.sort_by_key(|j| j.summary.days_left.unwrap_or(99));
    let expiring_soon = expiring
        .into_iter()
        .take(6)
        .map(|j| j.summary.clone())
        .collect();

    let hot_jobs = cache
        .jobs
        .iter()
        .filter(|j| j.summary.is_hot)
        .take(6)
        .map(|j| j.summary.clone())
        .collect();

    let recent_notices = cache
        .jobs
        .iter()
        .filter(|j| j.summary.types.iter().any(|t| t == "exam-notice"))
        .take(6)
        .map(|j| j.summary.clone())
        .collect();

    Json(DashboardResponse {
        success: true,
        live_stats: cache.live_stats.clone(),
        types: cache.types.clone(),
        expiring_soon,
        hot_jobs,
        recent_notices,
        total_cached: cache.jobs.len(),
    })
}

pub async fn get_types(State(state): State<AppState>) -> Json<TypesResponse> {
    let cache = state.cache.read().await;
    Json(TypesResponse {
        success: true,
        data: cache.types.clone(),
    })
}

pub async fn list_jobs(
    State(state): State<AppState>,
    Query(params): Query<JobsQuery>,
) -> Json<JobsListResponse> {
    let cache = state.cache.read().await;

    let page = params.page.unwrap_or(1).max(1);
    let limit = params.limit.unwrap_or(15).clamp(1, 100);
    let type_filter = params
        .job_type
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all");
    let query_lower = params
        .q
        .as_deref()
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty());
    let edu_filter = params
        .edu
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all");
    let deadline_filter = params
        .deadline
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all");
    let hot_only = params.hot.unwrap_or(false);
    let online_only = params.online.unwrap_or(false);

    let filtered: Vec<_> = cache
        .jobs
        .iter()
        .filter(|job| {
            if let Some(t) = type_filter {
                if !job.summary.types.iter().any(|jt| jt == t) {
                    return false;
                }
            }
            if hot_only && !job.summary.is_hot {
                return false;
            }
            if online_only && !job.summary.is_online_apply {
                return false;
            }
            if let Some(edu) = edu_filter {
                if !job.summary.education_levels.iter().any(|e| e == edu) {
                    return false;
                }
            }
            if let Some(dl) = deadline_filter {
                match dl {
                    "active" => {
                        if matches!(job.summary.days_left, Some(d) if d < 0) {
                            return false;
                        }
                    }
                    "today" => {
                        if !matches!(job.summary.days_left, Some(0)) {
                            return false;
                        }
                    }
                    "3days" => {
                        if !matches!(job.summary.days_left, Some(d) if (0..=3).contains(&d)) {
                            return false;
                        }
                    }
                    "24h" => {
                        if !job.summary.is_new {
                            return false;
                        }
                    }
                    _ => {}
                }
            }
            if let Some(ref q) = query_lower {
                if !job.search_blob.contains(q.as_str()) {
                    return false;
                }
            }
            true
        })
        .collect();

    let total = filtered.len();
    let total_pages = total.div_ceil(limit).max(1);
    let offset = (page - 1).saturating_mul(limit);

    let data = filtered
        .into_iter()
        .skip(offset)
        .take(limit)
        .map(|j| j.summary.clone())
        .collect();

    Json(JobsListResponse {
        success: true,
        data,
        meta: PaginationMeta {
            total,
            page,
            limit,
            total_pages,
        },
    })
}

pub async fn get_job_by_slug(
    State(state): State<AppState>,
    Path(slug): Path<String>,
) -> Result<Json<JobDetailResponse>, (StatusCode, Json<serde_json::Value>)> {
    let cache = state.cache.read().await;

    let Some(&idx) = cache.jobs_by_slug.get(&slug) else {
        return Err((
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({
                "success": false,
                "error": "Job circular not found"
            })),
        ));
    };

    let stored = &cache.jobs[idx];
    let primary_type = &stored.summary.primary_type;

    let related = cache
        .jobs
        .iter()
        .filter(|j| j.summary.id != stored.summary.id && j.summary.primary_type == *primary_type)
        .take(5)
        .map(|j| j.summary.clone())
        .collect();

    let detail = JobDetail {
        summary: stored.summary.clone(),
        content_html: stored.content_html.clone(),
        images: stored.images.clone(),
        related,
    };

    Ok(Json(JobDetailResponse {
        success: true,
        data: detail,
    }))
}

pub async fn trigger_sync(State(state): State<AppState>) -> Json<SyncStats> {
    let fresh = sync_from_source(&state.http).await;
    let stats = fresh.stats();
    let mut guard = state.cache.write().await;
    *guard = fresh;
    Json(stats)
}

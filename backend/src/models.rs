use serde::{Deserialize, Serialize};

/// Clean, type-based job category definition
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobTypeInfo {
    pub id: String,
    pub label_bn: String,
    pub label_en: String,
    pub description_bn: String,
    pub accent: String,
    pub icon: String,
    pub count: usize,
    pub total_source_count: usize,
    pub active_count: usize,
}

/// Lightweight job summary for fast list/grid/search responses
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobSummary {
    pub id: u64,
    pub slug: String,
    pub title: String,
    pub summary: String,
    pub primary_type: String,
    pub primary_type_label_bn: String,
    pub primary_type_label_en: String,
    pub types: Vec<String>,
    pub is_hot: bool,
    pub is_online_apply: bool,
    pub is_new: bool,
    pub vacancy_label: Option<String>,
    pub education_levels: Vec<String>,
    pub deadline_text: Option<String>,
    pub days_left: Option<i64>,
    pub image_url: Option<String>,
    pub published_at: String,
    pub updated_at: String,
    pub source_url: String,
}

/// Full job circular detail
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobDetail {
    #[serde(flatten)]
    pub summary: JobSummary,
    pub content_html: String,
    pub images: Vec<String>,
    pub related: Vec<JobSummary>,
}

/// Internal stored record
#[derive(Debug, Clone)]
pub struct StoredJob {
    pub summary: JobSummary,
    pub content_html: String,
    pub images: Vec<String>,
    pub search_blob: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SourceCategoryCount {
    pub s: String,
    pub n: String,
    pub c: usize,
}

/// Live stats fetched from bdgovtjob.net/wp-content/uploads/bdg-job-stats.json
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct LiveSiteStats {
    pub active_circulars: usize,
    pub active_posts: usize,
    pub total_vacancies: usize,
    pub ending_today: usize,
    pub published_24h: usize,
    pub ending_3_days: usize,
    pub interviews_week: usize,
    pub category_counts: Vec<SourceCategoryCount>,
}

#[derive(Debug, Clone, Serialize)]
pub struct SyncStats {
    pub total_jobs_cached: usize,
    pub last_synced_at: Option<String>,
    pub sync_duration_ms: u128,
}

#[derive(Debug, Serialize)]
pub struct DashboardResponse {
    pub success: bool,
    pub live_stats: LiveSiteStats,
    pub types: Vec<JobTypeInfo>,
    pub expiring_soon: Vec<JobSummary>,
    pub hot_jobs: Vec<JobSummary>,
    pub recent_notices: Vec<JobSummary>,
    pub total_cached: usize,
}

#[derive(Debug, Serialize)]
pub struct JobsListResponse {
    pub success: bool,
    pub data: Vec<JobSummary>,
    pub meta: PaginationMeta,
}

#[derive(Debug, Serialize)]
pub struct PaginationMeta {
    pub total: usize,
    pub page: usize,
    pub limit: usize,
    pub total_pages: usize,
}

#[derive(Debug, Serialize)]
pub struct TypesResponse {
    pub success: bool,
    pub data: Vec<JobTypeInfo>,
}

#[derive(Debug, Serialize)]
pub struct JobDetailResponse {
    pub success: bool,
    pub data: JobDetail,
}

// --- WordPress REST API DTOs ---

#[derive(Debug, Deserialize)]
pub struct WpRendered {
    pub rendered: String,
}

#[derive(Debug, Deserialize)]
pub struct WpFeaturedMedia {
    pub source_url: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct WpEmbedded {
    #[serde(rename = "wp:featuredmedia")]
    pub featured_media: Option<Vec<WpFeaturedMedia>>,
}

#[derive(Debug, Deserialize)]
pub struct WpPost {
    pub id: u64,
    pub date: String,
    pub modified: String,
    pub slug: String,
    pub link: String,
    pub title: WpRendered,
    pub content: WpRendered,
    pub categories: Vec<u64>,
    #[serde(rename = "_embedded")]
    pub embedded: Option<WpEmbedded>,
}

#[derive(Debug, Deserialize)]
pub struct WpCategory {
    pub id: u64,
    pub count: usize,
}

#[derive(Debug, Deserialize)]
pub struct RawBdgStats {
    pub ac: Option<usize>,
    pub ap: Option<usize>,
    pub vp: Option<usize>,
    pub n1: Option<usize>,
    pub tt: Option<usize>,
    pub t3: Option<usize>,
    pub iv: Option<usize>,
    pub ct: Option<Vec<SourceCategoryCount>>,
}

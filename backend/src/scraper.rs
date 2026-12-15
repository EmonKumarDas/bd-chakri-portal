use crate::categorizer::{
    build_type_stats, classify_types, decode_title, extract_clean_summary,
    extract_deadline, extract_education_levels, extract_images, extract_vacancy_label,
    find_type_def, sanitize_content_html, WP_HOT_JOBS_CAT_ID, WP_ONLINE_APPLY_CAT_ID,
};
use crate::models::{
    JobSummary, JobTypeInfo, LiveSiteStats, RawBdgStats, StoredJob, SyncStats, WpCategory, WpPost,
};
use chrono::{NaiveDateTime, Utc};
use futures::future::join_all;
use regex::Regex;
use reqwest::Client;
use std::collections::HashMap;
use std::sync::OnceLock;
use std::time::Instant;
use tracing::{info, warn};

const SOURCE_API_BASE: &str = "https://bdgovtjob.net/wp-json/wp/v2";
const SOURCE_STATS_URL: &str = "https://bdgovtjob.net/wp-content/uploads/bdg-job-stats.json";
const BD_GOVT_EMBLEM_URL: &str =
    "https://bdgovtjob.net/wp-content/uploads/2026/10/Bangladesh-Government-Logo-BD-Govt-Logo-192x192.png";

#[derive(Debug, Default)]
pub struct AppCache {
    pub jobs: Vec<StoredJob>,
    pub jobs_by_slug: HashMap<String, usize>,
    pub types: Vec<JobTypeInfo>,
    pub live_stats: LiveSiteStats,
    pub last_synced_at: Option<String>,
    pub sync_duration_ms: u128,
}

impl AppCache {
    pub fn stats(&self) -> SyncStats {
        SyncStats {
            total_jobs_cached: self.jobs.len(),
            last_synced_at: self.last_synced_at.clone(),
            sync_duration_ms: self.sync_duration_ms,
        }
    }
}

pub fn build_http_client() -> Client {
    Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
        .timeout(std::time::Duration::from_secs(20))
        .pool_max_idle_per_host(12)
        .build()
        .expect("Failed to create HTTP client")
}

async fn fetch_posts_url(client: &Client, url: String) -> Vec<WpPost> {
    match client.get(&url).send().await {
        Ok(resp) if resp.status().is_success() => match resp.json::<Vec<WpPost>>().await {
            Ok(posts) => posts,
            Err(err) => {
                warn!("Failed to parse JSON from {}: {}", url, err);
                Vec::new()
            }
        },
        Ok(resp) => {
            warn!("Non-200 status {} from {}", resp.status(), url);
            Vec::new()
        }
        Err(err) => {
            warn!("Request error for {}: {}", url, err);
            Vec::new()
        }
    }
}

async fn fetch_categories(client: &Client) -> HashMap<u64, usize> {
    let url = format!("{}/categories?per_page=100", SOURCE_API_BASE);
    match client.get(&url).send().await {
        Ok(resp) if resp.status().is_success() => match resp.json::<Vec<WpCategory>>().await {
            Ok(cats) => cats.into_iter().map(|c| (c.id, c.count)).collect(),
            Err(err) => {
                warn!("Failed to parse categories: {}", err);
                HashMap::new()
            }
        },
        _ => HashMap::new(),
    }
}

async fn fetch_live_stats(client: &Client) -> LiveSiteStats {
    match client.get(SOURCE_STATS_URL).send().await {
        Ok(resp) if resp.status().is_success() => match resp.json::<RawBdgStats>().await {
            Ok(raw) => LiveSiteStats {
                active_circulars: raw.ac.unwrap_or(0),
                active_posts: raw.ap.unwrap_or(0),
                total_vacancies: raw.vp.unwrap_or(0),
                ending_today: raw.tt.unwrap_or(0),
                published_24h: raw.n1.unwrap_or(0),
                ending_3_days: raw.t3.unwrap_or(0),
                interviews_week: raw.iv.unwrap_or(0),
                category_counts: raw.ct.unwrap_or_default(),
            },
            Err(err) => {
                warn!("Failed to parse live stats: {}", err);
                LiveSiteStats::default()
            }
        },
        _ => LiveSiteStats::default(),
    }
}

/// Scrape crisp 192x192 organization logos from bdgovtjob.net listing pages (post-<id> => logo URL)
async fn fetch_org_logo_map(client: &Client) -> HashMap<u64, String> {
    static CARD_LOGO_RE: OnceLock<Regex> = OnceLock::new();
    let re = CARD_LOGO_RE.get_or_init(|| {
        Regex::new(
            r#"(?is)<article[^>]+id="post-(\d+)"[^>]*>.*?<div class="bdg-card-media[^"]*"[^>]*>.*?<img[^>]+src="(https?://[^"]+)""#,
        )
        .expect("valid regex")
    });

    let pages = vec![
        "https://bdgovtjob.net/".to_string(),
        "https://bdgovtjob.net/page/2/".to_string(),
        "https://bdgovtjob.net/category/bank-jobs/".to_string(),
        "https://bdgovtjob.net/category/defence-job-circular/".to_string(),
        "https://bdgovtjob.net/category/ngo-job-circular/".to_string(),
    ];

    let futures = pages.into_iter().map(|url| async move {
        match client.get(&url).send().await {
            Ok(r) if r.status().is_success() => r.text().await.unwrap_or_default(),
            _ => String::new(),
        }
    });

    let html_pages = join_all(futures).await;
    let mut map = HashMap::new();
    for html in html_pages {
        for caps in re.captures_iter(&html) {
            if let (Some(id_m), Some(url_m)) = (caps.get(1), caps.get(2)) {
                if let Ok(id) = id_m.as_str().parse::<u64>() {
                    map.entry(id).or_insert_with(|| url_m.as_str().to_string());
                }
            }
        }
    }
    info!("Extracted {} organization logos from bdgovtjob.net", map.len());
    map
}

fn is_published_recently(iso_date: &str) -> bool {
    let now = Utc::now().naive_utc();
    if let Ok(dt) = NaiveDateTime::parse_from_str(iso_date, "%Y-%m-%dT%H:%M:%S") {
        let diff = now - dt;
        diff.num_hours() <= 48
    } else {
        false
    }
}

fn transform_post(post: WpPost, logo_map: &HashMap<u64, String>) -> StoredJob {
    let title = decode_title(&post.title.rendered);
    let (primary_type, types) = classify_types(&post.categories);
    let primary_def = find_type_def(&primary_type);

    let primary_type_label_bn = primary_def
        .map(|d| d.label_bn.to_string())
        .unwrap_or_else(|| "সরকারি চাকরি".to_string());
    let primary_type_label_en = primary_def
        .map(|d| d.label_en.to_string())
        .unwrap_or_else(|| "Government".to_string());

    let is_hot = post.categories.contains(&WP_HOT_JOBS_CAT_ID);
    let is_online_apply = post.categories.contains(&WP_ONLINE_APPLY_CAT_ID);
    let is_new = is_published_recently(&post.date);
    let vacancy_label = extract_vacancy_label(&title);

    let sanitized_html = sanitize_content_html(&post.content.rendered);
    let images = extract_images(&sanitized_html);

    // Prefer crisp organization logo scraped from card listing, then WP featured media, then BD Govt emblem for govt jobs
    let featured_image = logo_map
        .get(&post.id)
        .cloned()
        .or_else(|| {
            post.embedded
                .as_ref()
                .and_then(|e| e.featured_media.as_ref())
                .and_then(|list| list.first())
                .and_then(|m| m.source_url.clone())
        })
        .or_else(|| {
            if primary_type == "government" || primary_type == "defence" {
                Some(BD_GOVT_EMBLEM_URL.to_string())
            } else {
                images.first().cloned()
            }
        });

    let plain_text = extract_clean_summary(&sanitized_html, 1800);
    let summary_text = extract_clean_summary(&sanitized_html, 200);
    let education_levels = extract_education_levels(&format!("{} {}", title, plain_text));
    let (deadline_text, days_left) = extract_deadline(&plain_text);

    let search_blob = format!(
        "{} {} {} {} {}",
        title.to_lowercase(),
        summary_text.to_lowercase(),
        primary_type_label_bn.to_lowercase(),
        primary_type_label_en.to_lowercase(),
        education_levels.join(" ").to_lowercase()
    );

    let summary = JobSummary {
        id: post.id,
        slug: post.slug,
        title,
        summary: summary_text,
        primary_type,
        primary_type_label_bn,
        primary_type_label_en,
        types,
        is_hot,
        is_online_apply,
        is_new,
        vacancy_label,
        education_levels,
        deadline_text,
        days_left,
        image_url: featured_image,
        published_at: post.date,
        updated_at: post.modified,
        source_url: post.link,
    };

    StoredJob {
        summary,
        content_html: sanitized_html,
        images,
        search_blob,
    }
}

pub async fn sync_from_source(client: &Client) -> AppCache {
    let start = Instant::now();
    info!("Starting concurrent sync from bdgovtjob.net...");

    let fields =
        "_fields=id,date,modified,slug,link,title,content,categories,_embedded&_embed=wp:featuredmedia";

    let urls = vec![
        format!("{}/posts?per_page=40&page=1&{}", SOURCE_API_BASE, fields),
        format!("{}/posts?per_page=40&page=2&{}", SOURCE_API_BASE, fields),
        format!("{}/posts?per_page=20&categories=7&{}", SOURCE_API_BASE, fields),
        format!("{}/posts?per_page=20&categories=358&{}", SOURCE_API_BASE, fields),
        format!("{}/posts?per_page=20&categories=322&{}", SOURCE_API_BASE, fields),
        format!("{}/posts?per_page=20&categories=220,373&{}", SOURCE_API_BASE, fields),
        format!("{}/posts?per_page=20&categories=321,362&{}", SOURCE_API_BASE, fields),
        format!("{}/posts?per_page=20&categories=6,323&{}", SOURCE_API_BASE, fields),
        format!(
            "{}/posts?per_page=25&categories=194,193,363,365,366,368,369&{}",
            SOURCE_API_BASE, fields
        ),
    ];

    let cat_future = fetch_categories(client);
    let live_future = fetch_live_stats(client);
    let logo_future = fetch_org_logo_map(client);
    let post_futures = urls.into_iter().map(|u| fetch_posts_url(client, u));
    let (wp_cat_counts, live_stats, logo_map, batches) =
        tokio::join!(cat_future, live_future, logo_future, join_all(post_futures));

    let mut dedup: HashMap<u64, StoredJob> = HashMap::new();
    for batch in batches {
        for post in batch {
            dedup
                .entry(post.id)
                .or_insert_with(|| transform_post(post, &logo_map));
        }
    }

    let mut jobs: Vec<StoredJob> = dedup.into_values().collect();
    jobs.sort_by(|a, b| b.summary.published_at.cmp(&a.summary.published_at));

    let mut jobs_by_slug = HashMap::with_capacity(jobs.len());
    let mut type_counts: HashMap<String, usize> = HashMap::new();

    for (idx, job) in jobs.iter().enumerate() {
        jobs_by_slug.insert(job.summary.slug.clone(), idx);
        for t in &job.summary.types {
            *type_counts.entry(t.clone()).or_insert(0) += 1;
        }
    }

    let types = build_type_stats(&type_counts, &wp_cat_counts, &live_stats.category_counts);
    let duration = start.elapsed().as_millis();

    info!(
        "Synced {} unique jobs across {} types in {}ms",
        jobs.len(),
        types.len(),
        duration
    );

    AppCache {
        jobs,
        jobs_by_slug,
        types,
        live_stats,
        last_synced_at: Some(Utc::now().to_rfc3339()),
        sync_duration_ms: duration,
    }
}

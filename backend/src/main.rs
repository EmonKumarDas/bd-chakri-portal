mod categorizer;
mod handlers;
mod models;
mod scraper;

use axum::{
    routing::{get, post},
    Router,
};
use handlers::{
    get_dashboard, get_job_by_slug, get_types, health, list_jobs, trigger_sync, AppState,
};
use scraper::{build_http_client, sync_from_source};
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::RwLock;
use tower_http::compression::CompressionLayer;
use tower_http::cors::{Any, CorsLayer};
use tracing::info;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            std::env::var("RUST_LOG").unwrap_or_else(|_| "bd_jobs_api=info,tower_http=info".into()),
        )
        .init();

    let args: Vec<String> = std::env::args().collect();
    let http = build_http_client();
    let initial_cache = sync_from_source(&http).await;

    // One-shot CLI export mode for automated Firestore sync (GitHub Actions / cron)
    if let Some(pos) = args.iter().position(|a| a == "--export-json") {
        let out_path = args
            .get(pos + 1)
            .cloned()
            .unwrap_or_else(|| "synced.json".to_string());

        let jobs_payload: Vec<serde_json::Value> = initial_cache
            .jobs
            .iter()
            .map(|j| {
                let mut val = serde_json::to_value(&j.summary).expect("serialize job summary");
                if let Some(obj) = val.as_object_mut() {
                    obj.insert(
                        "content_html".to_string(),
                        serde_json::Value::String(j.content_html.clone()),
                    );
                    obj.insert(
                        "images".to_string(),
                        serde_json::to_value(&j.images).unwrap_or_default(),
                    );
                    obj.insert(
                        "search_blob".to_string(),
                        serde_json::Value::String(j.search_blob.clone()),
                    );
                }
                val
            })
            .collect();

        let export_doc = serde_json::json!({
            "live_stats": initial_cache.live_stats,
            "types": initial_cache.types,
            "total_cached": initial_cache.jobs.len(),
            "last_synced_at": initial_cache.last_synced_at,
            "jobs": jobs_payload,
        });

        std::fs::write(
            &out_path,
            serde_json::to_string(&export_doc).expect("serialize export json"),
        )
        .expect("Failed to write export JSON");
        info!(
            "Exported {} jobs to {} in {}ms",
            initial_cache.jobs.len(),
            out_path,
            initial_cache.sync_duration_ms
        );
        return;
    }

    let cache = Arc::new(RwLock::new(initial_cache));

    let state = AppState {
        cache: Arc::clone(&cache),
        http: http.clone(),
    };

    // Background refresh every 15 minutes
    let bg_cache = Arc::clone(&cache);
    let bg_http = http.clone();
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(Duration::from_secs(900));
        interval.tick().await;
        loop {
            interval.tick().await;
            let fresh = sync_from_source(&bg_http).await;
            let mut guard = bg_cache.write().await;
            *guard = fresh;
        }
    });

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/dashboard", get(get_dashboard))
        .route("/api/types", get(get_types))
        .route("/api/jobs", get(list_jobs))
        .route("/api/jobs/{slug}", get(get_job_by_slug))
        .route("/api/sync", post(trigger_sync))
        .layer(CompressionLayer::new())
        .layer(cors)
        .with_state(state);

    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8080);
    let addr = SocketAddr::from(([127, 0, 0, 1], port));

    info!("API server listening on http://{}", addr);
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind TCP listener");
    axum::serve(listener, app).await.expect("Server error");
}

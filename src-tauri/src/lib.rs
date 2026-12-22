mod anilist;
mod models;
mod tmdb;
mod torrentio;

use std::time::Duration;

use reqwest::Client;
use tauri::State;

use models::{HomeData, MediaDetails, SeasonInfo, TmdbListResponse, TorrentStream};

struct AppState {
    http: Client,
}

#[tauri::command]
async fn get_home_data(
    state: State<'_, AppState>,
    language: Option<String>,
) -> Result<HomeData, String> {
    tmdb::get_home_data(&state.http, language).await
}

#[tauri::command]
async fn discover_media(
    state: State<'_, AppState>,
    media_type: String,
    genre_id: Option<u32>,
    keyword_id: Option<u32>,
    sort_by: Option<String>,
    page: u32,
    language: Option<String>,
) -> Result<TmdbListResponse, String> {
    tmdb::discover_media(
        &state.http,
        media_type,
        genre_id,
        keyword_id,
        sort_by,
        page,
        language,
    )
    .await
}

#[tauri::command]
async fn discover_anime(
    state: State<'_, AppState>,
    genre: Option<String>,
    tag: Option<String>,
    sort_by: Option<String>,
    page: u32,
) -> Result<TmdbListResponse, String> {
    anilist::discover_anime(&state.http, genre, tag, sort_by, page).await
}

#[tauri::command]
async fn search_media(
    state: State<'_, AppState>,
    query: String,
    language: Option<String>,
) -> Result<TmdbListResponse, String> {
    tmdb::search_media(&state.http, query, language).await
}

#[tauri::command]
async fn get_details(
    state: State<'_, AppState>,
    media_type: String,
    id: u64,
    language: Option<String>,
) -> Result<MediaDetails, String> {
    if media_type == "anime" {
        anilist::get_anime_details(&state.http, id).await
    } else {
        tmdb::get_details(&state.http, media_type, id, language).await
    }
}

#[tauri::command]
async fn resolve_anime_seasons(
    state: State<'_, AppState>,
    imdb_id: Option<String>,
    title: Option<String>,
    year: Option<String>,
) -> Result<Vec<SeasonInfo>, String> {
    tmdb::resolve_anime_seasons(&state.http, imdb_id, title, year).await
}

#[tauri::command]
async fn get_torrents(
    state: State<'_, AppState>,
    imdb_id: String,
    media_type: String,
    season: Option<u32>,
    episode: Option<u32>,
) -> Result<Vec<TorrentStream>, String> {
    torrentio::get_torrents(&state.http, imdb_id, media_type, season, episode).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let http = Client::builder()
        .user_agent("Cinesoft/2.0 (Tauri)")
        .timeout(Duration::from_secs(15))
        .build()
        .expect("failed to build reqwest client");

    tauri::Builder::default()
        .manage(AppState { http })
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_home_data,
            discover_media,
            discover_anime,
            search_media,
            get_details,
            resolve_anime_seasons,
            get_torrents,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}

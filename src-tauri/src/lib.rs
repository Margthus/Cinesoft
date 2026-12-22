mod anilist;
mod models;
mod tmdb;
mod torrent;
mod torrentio;

use std::sync::Arc;
use std::time::Duration;

use reqwest::Client;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

use models::{HomeData, MediaDetails, SeasonInfo, TmdbListResponse, TorrentStream};
use torrent::{
    AddDownloadResult, TorrentEngine, TorrentFilesResult, TorrentInspectResult, TorrentSettings,
    TorrentSettingsResponse, TorrentSnapshot,
};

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

#[tauri::command]
async fn torrent_inspect_magnet(
    engine: State<'_, Arc<TorrentEngine>>,
    magnet_or_hash: String,
    display_name: Option<String>,
    sources: Option<Vec<String>>,
) -> Result<TorrentInspectResult, String> {
    engine
        .inspect_magnet(
            &magnet_or_hash,
            display_name.as_deref(),
            sources.as_deref().unwrap_or(&[]),
        )
        .await
}

#[tauri::command]
async fn torrent_add_download(
    engine: State<'_, Arc<TorrentEngine>>,
    magnet: String,
    output_folder: Option<String>,
    only_files: Option<Vec<usize>>,
    poster_url: Option<String>,
    display_title: Option<String>,
    media_type: Option<String>,
    torrent_name: Option<String>,
    is_multi_file: Option<bool>,
) -> Result<AddDownloadResult, String> {
    engine
        .add_download(
            &magnet,
            output_folder,
            only_files,
            poster_url,
            display_title,
            media_type,
            torrent_name,
            is_multi_file,
        )
        .await
}

#[tauri::command]
async fn torrent_list(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<Vec<TorrentSnapshot>, String> {
    engine.list_torrents().await
}

#[tauri::command]
async fn torrent_pause(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
) -> Result<(), String> {
    engine.pause(&id).await
}

#[tauri::command]
async fn torrent_resume(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
) -> Result<(), String> {
    engine.resume(&id).await
}

#[tauri::command]
async fn torrent_delete(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
    delete_files: bool,
) -> Result<(), String> {
    engine.delete(&id, delete_files).await
}

#[tauri::command]
async fn torrent_reorder(
    engine: State<'_, Arc<TorrentEngine>>,
    ordered_hashes: Vec<String>,
) -> Result<Vec<TorrentSnapshot>, String> {
    engine.reorder(ordered_hashes).await
}

#[tauri::command]
async fn torrent_get_files(
    engine: State<'_, Arc<TorrentEngine>>,
    info_hash: String,
) -> Result<TorrentFilesResult, String> {
    engine.get_files(&info_hash).await
}

#[tauri::command]
async fn torrent_update_files(
    engine: State<'_, Arc<TorrentEngine>>,
    info_hash: String,
    only_files: Vec<usize>,
) -> Result<Vec<TorrentSnapshot>, String> {
    engine.update_files(&info_hash, only_files).await
}

#[tauri::command]
async fn torrent_pause_all(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<(), String> {
    engine.pause_all().await
}

#[tauri::command]
async fn torrent_resume_all(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<(), String> {
    engine.resume_all().await
}

#[tauri::command]
async fn torrent_open_folder(
    engine: State<'_, Arc<TorrentEngine>>,
    id: String,
) -> Result<(), String> {
    engine.open_folder(&id).await
}

#[tauri::command]
async fn torrent_get_download_dir(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<String, String> {
    Ok(engine.current_download_dir().to_string_lossy().into_owned())
}

#[tauri::command]
async fn torrent_set_download_dir(
    engine: State<'_, Arc<TorrentEngine>>,
    path: String,
) -> Result<String, String> {
    engine.set_download_dir(&path)
}

#[tauri::command]
async fn torrent_pick_download_dir(
    app: AppHandle,
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<Option<String>, String> {
    let mut builder = app.dialog().file();
    let current = engine.current_download_dir();
    if current.exists() {
        builder = builder.set_directory(current);
    }

    let (tx, rx) = tokio::sync::oneshot::channel();
    builder.pick_folder(move |folder_path| {
        let _ = tx.send(folder_path);
    });

    let picked = rx
        .await
        .map_err(|_| "Folder picker closed unexpectedly.".to_string())?;

    if let Some(fp) = picked {
        let path_buf = fp
            .into_path()
            .map_err(|e| format!("Invalid folder path selected: {e}"))?;
        let saved = engine.set_download_dir(&path_buf.to_string_lossy())?;
        return Ok(Some(saved));
    }

    Ok(None)
}

#[tauri::command]
async fn torrent_open_download_dir(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<(), String> {
    engine.open_download_dir()
}

#[tauri::command]
async fn torrent_get_settings(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<TorrentSettingsResponse, String> {
    Ok(engine.get_settings())
}

#[tauri::command]
async fn torrent_update_settings(
    engine: State<'_, Arc<TorrentEngine>>,
    settings: TorrentSettings,
) -> Result<TorrentSettingsResponse, String> {
    engine.update_settings(settings).await
}

#[tauri::command]
async fn torrent_reset_settings(
    engine: State<'_, Arc<TorrentEngine>>,
) -> Result<TorrentSettingsResponse, String> {
    engine.reset_settings().await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let http = Client::builder()
        .user_agent("Cinesoft/2.0 (Tauri)")
        .timeout(Duration::from_secs(15))
        .build()
        .expect("failed to build reqwest client");

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState { http })
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            let app_data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("cinesoft"));
            let default_download_dir = app
                .path()
                .download_dir()
                .map(|d| d.join("Cinesoft"))
                .unwrap_or_else(|_| app_data_dir.join("Downloads"));

            let engine = Arc::new(TorrentEngine::new(app_data_dir, default_download_dir));
            app.manage(Arc::clone(&engine));

            // Warm up librqbit session asynchronously so persisted torrents restore without blocking UI startup
            tauri::async_runtime::spawn(async move {
                if let Err(err) = engine.get_session().await {
                    log::warn!("Torrent session background init failed: {err}");
                }
            });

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
            torrent_inspect_magnet,
            torrent_add_download,
            torrent_list,
            torrent_pause,
            torrent_resume,
            torrent_delete,
            torrent_reorder,
            torrent_get_files,
            torrent_update_files,
            torrent_pause_all,
            torrent_resume_all,
            torrent_open_folder,
            torrent_get_download_dir,
            torrent_set_download_dir,
            torrent_pick_download_dir,
            torrent_open_download_dir,
            torrent_get_settings,
            torrent_update_settings,
            torrent_reset_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}

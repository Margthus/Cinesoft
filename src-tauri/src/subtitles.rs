use std::collections::{HashMap, HashSet, VecDeque};
use std::fs::{self, File};
use std::io::{Read, Seek, SeekFrom};
use std::net::{IpAddr, SocketAddr, ToSocketAddrs};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

use encoding_rs::{
    Encoding, EUC_KR, GBK, SHIFT_JIS, WINDOWS_1250, WINDOWS_1251, WINDOWS_1252, WINDOWS_1253,
    WINDOWS_1254, WINDOWS_1255, WINDOWS_1256,
};
use reqwest::Client;
use serde::{Deserialize, Serialize};

use crate::models::is_valid_imdb_id;
use crate::tmdb;

const OPENSUBTITLES_STREMIO_BASE: &str = "https://opensubtitles-v3.strem.io/subtitles";
const HASH_CHUNK_SIZE: u64 = 65_536;
const MAX_SUBTITLE_BYTES: usize = 5 * 1024 * 1024;
const MAX_SUBTITLE_REDIRECTS: usize = 5;
const MAX_TRACKED_SUBTITLE_URLS: usize = 2048;
const SUBTITLE_DOWNLOAD_TIMEOUT_SECS: u64 = 20;
const SUBTITLE_USER_AGENT: &str = concat!("Cinesoft/", env!("CARGO_PKG_VERSION"), " (Tauri)");

#[derive(Default)]
struct SubtitleUrlRegistryInner {
    set: HashSet<String>,
    order: VecDeque<String>,
}

pub struct SubtitleUrlRegistry {
    inner: Mutex<SubtitleUrlRegistryInner>,
}

impl Default for SubtitleUrlRegistry {
    fn default() -> Self {
        Self::new()
    }
}

impl SubtitleUrlRegistry {
    pub fn new() -> Self {
        Self {
            inner: Mutex::new(SubtitleUrlRegistryInner::default()),
        }
    }

    pub fn register(&self, url: &str) {
        let trimmed = url.trim();
        if trimmed.is_empty() {
            return;
        }
        let mut inner = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        if inner.set.insert(trimmed.to_string()) {
            inner.order.push_back(trimmed.to_string());
            while inner.order.len() > MAX_TRACKED_SUBTITLE_URLS {
                if let Some(oldest) = inner.order.pop_front() {
                    inner.set.remove(&oldest);
                }
            }
        }
    }

    pub fn contains(&self, url: &str) -> bool {
        let trimmed = url.trim();
        if trimmed.is_empty() {
            return false;
        }
        let inner = self.inner.lock().unwrap_or_else(|e| e.into_inner());
        inner.set.contains(trimmed)
    }
}

fn is_public_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => {
            if v4.is_private()
                || v4.is_loopback()
                || v4.is_link_local()
                || v4.is_broadcast()
                || v4.is_documentation()
                || v4.is_unspecified()
                || v4.is_multicast()
            {
                return false;
            }
            let o = v4.octets();
            // 0.0.0.0/8 ("this" network)
            if o[0] == 0 {
                return false;
            }
            // 100.64.0.0/10 (CGNAT)
            if o[0] == 100 && (o[1] & 0b1100_0000) == 64 {
                return false;
            }
            // 192.0.0.0/24 (IETF protocol assignments)
            if o[0] == 192 && o[1] == 0 && o[2] == 0 {
                return false;
            }
            // 198.18.0.0/15 (benchmarking)
            if o[0] == 198 && (o[1] == 18 || o[1] == 19) {
                return false;
            }
            // 240.0.0.0/4 (reserved / future use)
            if o[0] >= 240 {
                return false;
            }
            true
        }
        IpAddr::V6(v6) => {
            if v6.to_ipv4_mapped().is_some() {
                return false;
            }
            let segs = v6.segments();
            // 64:ff9b::/96 (NAT64 well-known prefix)
            if segs[0] == 0x0064
                && segs[1] == 0xff9b
                && segs[2] == 0
                && segs[3] == 0
                && segs[4] == 0
                && segs[5] == 0
            {
                return false;
            }
            // Require global unicast 2000::/3
            if (segs[0] & 0xe000) != 0x2000 {
                return false;
            }
            // 2001:db8::/32 (documentation)
            if segs[0] == 0x2001 && segs[1] == 0x0db8 {
                return false;
            }
            // 2001:2::/48 (benchmarking)
            if segs[0] == 0x2001 && segs[1] == 0x0002 && segs[2] == 0 {
                return false;
            }
            // 2001:10::/28 and 2001:20::/28 (ORCHID / ORCHIDv2)
            if segs[0] == 0x2001
                && ((segs[1] & 0xfff0) == 0x0010 || (segs[1] & 0xfff0) == 0x0020)
            {
                return false;
            }
            // 2002::/16 (6to4)
            if segs[0] == 0x2002 {
                return false;
            }
            true
        }
    }
}

fn validate_subtitle_url_syntax(raw: &str) -> Result<reqwest::Url, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.bytes().any(|b| b < 0x20 || b == 0x7f) {
        return Err("Invalid subtitle URL.".to_string());
    }

    let parsed = reqwest::Url::parse(trimmed).map_err(|_| "Invalid subtitle URL.".to_string())?;
    if parsed.scheme() != "https" {
        return Err("Only HTTPS subtitle URLs are allowed.".to_string());
    }
    if !parsed.username().is_empty() || parsed.password().is_some() {
        return Err("Subtitle URLs must not contain embedded credentials.".to_string());
    }
    if !matches!(parsed.port(), None | Some(443)) {
        return Err("Subtitle URLs must use the default HTTPS port (443).".to_string());
    }

    let host = parsed
        .host_str()
        .ok_or_else(|| "Invalid subtitle URL: missing host.".to_string())?;
    let bare_host = host
        .trim_start_matches('[')
        .trim_end_matches(']')
        .trim_end_matches('.')
        .to_ascii_lowercase();

    if bare_host.is_empty()
        || bare_host == "localhost"
        || bare_host.ends_with(".localhost")
        || bare_host.ends_with(".local")
        || bare_host.ends_with(".internal")
        || bare_host.ends_with(".home.arpa")
    {
        return Err("Subtitle URL points to a disallowed local host.".to_string());
    }

    if let Ok(ip) = bare_host.parse::<IpAddr>()
        && !is_public_ip(ip)
    {
        return Err("Subtitle URL points to a disallowed private or local address.".to_string());
    }

    Ok(parsed)
}

async fn resolve_and_validate_subtitle_host(
    url: &reqwest::Url,
) -> Result<Option<(String, Vec<SocketAddr>)>, String> {
    let host = url
        .host_str()
        .ok_or_else(|| "Invalid subtitle URL: missing host.".to_string())?;
    let port = url.port_or_known_default().unwrap_or(443);
    let bare_host = host.trim_start_matches('[').trim_end_matches(']');

    if let Ok(ip) = bare_host.parse::<IpAddr>() {
        if !is_public_ip(ip) {
            return Err("Subtitle URL points to a disallowed private or local address.".to_string());
        }
        return Ok(None);
    }

    let host_owned = host.to_string();
    let resolve_target = host_owned.clone();
    let addrs = tokio::task::spawn_blocking(move || {
        (resolve_target.as_str(), port)
            .to_socket_addrs()
            .map(|iter| iter.collect::<Vec<SocketAddr>>())
    })
    .await
    .map_err(|_| "Subtitle host resolution task failed.".to_string())?
    .map_err(|e| format!("Failed to resolve subtitle host: {e}"))?;

    if addrs.is_empty() {
        return Err("Subtitle host did not resolve to any address.".to_string());
    }
    if addrs.iter().any(|addr| !is_public_ip(addr.ip())) {
        return Err("Subtitle host resolved to a disallowed private or local address.".to_string());
    }

    Ok(Some((host_owned, addrs)))
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubtitleCandidate {
    pub id: String,
    pub url: String,
    pub file_name: String,
    pub release_group: Option<String>,
    pub release_format: Option<String>,
    pub fps: Option<String>,
    pub lang_code: String,
    pub lang_raw: String,
    pub lang_label: String,
    pub match_quality: String,
    pub rank: usize,
    pub source_label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocalSubtitleInfo {
    pub path: String,
    pub file_name: String,
    pub lang_code: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubtitleSearchResult {
    pub imdb_id: String,
    pub video_hash: Option<String>,
    pub video_size: u64,
    pub candidates: Vec<SubtitleCandidate>,
    pub local_subtitles: Vec<LocalSubtitleInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubtitleDownloadResult {
    pub saved_path: String,
    pub file_name: String,
    pub lang_code: String,
    pub size_bytes: usize,
}

#[derive(Debug, Deserialize)]
struct StremioSubtitlesResponse {
    #[serde(default)]
    subtitles: Vec<RawStremioSubtitle>,
}

#[derive(Debug, Deserialize)]
struct RawStremioSubtitle {
    #[serde(default)]
    id: String,
    #[serde(default)]
    url: String,
    #[serde(default)]
    lang: String,
    #[serde(default)]
    m: Option<String>,
    #[serde(rename = "subtitleFileName", default)]
    subtitle_file_name: Option<String>,
    #[serde(rename = "movieReleaseName", default)]
    movie_release_name: Option<String>,
    #[serde(rename = "releaseGroup", default)]
    release_group: Option<String>,
    #[serde(rename = "releaseFormat", default)]
    release_format: Option<String>,
    #[serde(rename = "fpsMilli", default)]
    fps_milli: Option<u32>,
}

/// Computes the standard OpenSubtitles 64-bit moviehash:
/// file_size + sum of 64-bit little-endian words from first 64KB and last 64KB.
pub fn compute_opensubtitles_hash(path: &Path) -> Result<(Option<String>, u64), String> {
    let mut file =
        File::open(path).map_err(|e| format!("Failed to open video file for hashing: {e}"))?;
    let file_size = file
        .metadata()
        .map_err(|e| format!("Failed to read video file metadata: {e}"))?
        .len();

    if file_size < HASH_CHUNK_SIZE {
        return Ok((None, file_size));
    }

    let mut hash: u64 = file_size;
    let mut buf = vec![0u8; HASH_CHUNK_SIZE as usize];

    file.read_exact(&mut buf)
        .map_err(|e| format!("Failed to read video header bytes: {e}"))?;
    for chunk in buf.chunks_exact(8) {
        let word = u64::from_le_bytes(chunk.try_into().unwrap());
        hash = hash.wrapping_add(word);
    }

    file.seek(SeekFrom::Start(file_size - HASH_CHUNK_SIZE))
        .map_err(|e| format!("Failed to seek video tail bytes: {e}"))?;
    file.read_exact(&mut buf)
        .map_err(|e| format!("Failed to read video tail bytes: {e}"))?;
    for chunk in buf.chunks_exact(8) {
        let word = u64::from_le_bytes(chunk.try_into().unwrap());
        hash = hash.wrapping_add(word);
    }

    Ok((Some(format!("{hash:016x}")), file_size))
}

pub fn list_local_subtitles_for_video(video_path: &Path) -> Vec<LocalSubtitleInfo> {
    let Some(parent) = video_path.parent() else {
        return Vec::new();
    };
    let Some(stem) = video_path.file_stem().and_then(|s| s.to_str()) else {
        return Vec::new();
    };
    let stem_lower = stem.to_lowercase();
    let Ok(entries) = fs::read_dir(parent) else {
        return Vec::new();
    };

    let mut results = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
            continue;
        };
        let ext_lower = ext.to_ascii_lowercase();
        if !matches!(ext_lower.as_str(), "srt" | "vtt" | "ass" | "ssa" | "sub") {
            continue;
        }
        let Some(file_name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        let Some(sub_stem) = path.file_stem().and_then(|s| s.to_str()) else {
            continue;
        };
        let sub_stem_lower = sub_stem.to_lowercase();

        let lang_code = if sub_stem_lower == stem_lower {
            None
        } else if let Some(rest) = sub_stem_lower.strip_prefix(&format!("{stem_lower}.")) {
            let candidate = rest.split('.').next().unwrap_or("").trim();
            if candidate.is_empty() || candidate.len() > 8 {
                continue;
            }
            Some(normalize_lang_code(candidate).0.to_string())
        } else {
            continue;
        };

        let clean_path = clean_verbatim_path(&path);
        results.push(LocalSubtitleInfo {
            path: clean_path,
            file_name: file_name.to_string(),
            lang_code,
        });
    }

    results.sort_by(|a, b| a.file_name.to_lowercase().cmp(&b.file_name.to_lowercase()));
    results
}

fn clean_verbatim_path(path: &Path) -> String {
    let s = path.to_string_lossy();
    if let Some(stripped) = s.strip_prefix(r"\\?\UNC\") {
        format!(r"\\{stripped}")
    } else if let Some(stripped) = s.strip_prefix(r"\\?\") {
        stripped.to_string()
    } else {
        s.into_owned()
    }
}

/// Maps 3-letter OpenSubtitles/ISO-639-2 or 2-letter codes into (iso_639_1, display_label).
pub fn normalize_lang_code(raw: &str) -> (&'static str, &'static str) {
    let lower = raw.trim().to_ascii_lowercase();
    match lower.as_str() {
        "tur" | "tr" | "tr-tr" => ("tr", "Türkçe"),
        "eng" | "en" | "en-us" | "en-gb" => ("en", "English"),
        "spa" | "es" | "es-es" | "es-la" | "spl" => ("es", "Español"),
        "ger" | "deu" | "de" | "de-de" => ("de", "Deutsch"),
        "fre" | "fra" | "fr" | "fr-fr" => ("fr", "Français"),
        "ita" | "it" => ("it", "Italiano"),
        "por" | "pt" => ("pt", "Português"),
        "pob" | "pt-br" | "pb" => ("pt-br", "Português (BR)"),
        "rus" | "ru" => ("ru", "Русский"),
        "ara" | "ar" => ("ar", "العربية"),
        "jpn" | "ja" => ("ja", "日本語"),
        "kor" | "ko" => ("ko", "한국어"),
        "chi" | "zho" | "zh" | "zht" | "zhe" => ("zh", "中文"),
        "dut" | "nld" | "nl" => ("nl", "Nederlands"),
        "pol" | "pl" => ("pl", "Polski"),
        "swe" | "sv" => ("sv", "Svenska"),
        "nor" | "no" | "nob" => ("no", "Norsk"),
        "dan" | "da" => ("da", "Dansk"),
        "fin" | "fi" => ("fi", "Suomi"),
        "ukr" | "uk" => ("uk", "Українська"),
        "ell" | "gre" | "el" => ("el", "Ελληνικά"),
        "rum" | "ron" | "ro" => ("ro", "Română"),
        "cze" | "ces" | "cs" => ("cs", "Čeština"),
        "hun" | "hu" => ("hu", "Magyar"),
        "bul" | "bg" => ("bg", "Български"),
        "hrv" | "hr" => ("hr", "Hrvatski"),
        "srp" | "scc" | "sr" => ("sr", "Srpski"),
        "slv" | "sl" => ("sl", "Slovenščina"),
        "slo" | "slk" | "sk" => ("sk", "Slovenčina"),
        "heb" | "he" => ("he", "עברית"),
        "per" | "fas" | "fa" => ("fa", "فارسی"),
        "hin" | "hi" => ("hi", "हिन्दी"),
        "ind" | "id" => ("id", "Bahasa Indonesia"),
        "may" | "msa" | "ms" => ("ms", "Bahasa Melayu"),
        "vie" | "vi" => ("vi", "Tiếng Việt"),
        "tha" | "th" => ("th", "ไทย"),
        "aze" | "az" => ("az", "Azərbaycanca"),
        _ => ("other", "Other"),
    }
}

fn percent_encode_component(input: &str) -> String {
    let mut out = String::with_capacity(input.len() + 16);
    for b in input.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

fn extract_year_from_text(text: &str) -> Option<String> {
    let bytes = text.as_bytes();
    for i in 0..bytes.len().saturating_sub(3) {
        let slice = &bytes[i..i + 4];
        if slice.iter().all(|b| b.is_ascii_digit()) {
            let prev_ok = i == 0 || !bytes[i - 1].is_ascii_digit();
            let next_ok = i + 4 == bytes.len() || !bytes[i + 4].is_ascii_digit();
            if prev_ok && next_ok {
                if let Ok(s) = std::str::from_utf8(slice) {
                    if let Ok(y) = s.parse::<u32>() {
                        if (1900..=2099).contains(&y) {
                            return Some(s.to_string());
                        }
                    }
                }
            }
        }
    }
    None
}

async fn resolve_imdb_id(
    http: &Client,
    title: &str,
    media_type: &str,
    file_name: &str,
    provided_imdb_id: Option<&str>,
    provided_tmdb_id: Option<u64>,
) -> Result<String, String> {
    if let Some(id) = provided_imdb_id.map(str::trim) {
        if is_valid_imdb_id(id) {
            return Ok(id.to_string());
        }
    }

    let want_tv = matches!(media_type, "tv" | "anime" | "series");

    if let Some(tid) = provided_tmdb_id {
        let resolved_type = if want_tv { "tv" } else { "movie" };
        if let Ok(details) =
            tmdb::get_details(http, resolved_type.to_string(), tid, Some("en-US".to_string())).await
        {
            if let Some(imdb) = details
                .imdb_id
                .as_deref()
                .or_else(|| details.external_ids.as_ref().and_then(|e| e.imdb_id.as_deref()))
                .map(str::trim)
                .filter(|id| is_valid_imdb_id(id))
            {
                return Ok(imdb.to_string());
            }
        }
    }

    let query = title.trim();
    if query.is_empty() {
        return Err("Cannot resolve IMDb ID: media title is empty.".to_string());
    }

    let year_hint = extract_year_from_text(file_name).or_else(|| extract_year_from_text(query));

    let search = tmdb::search_media(http, query.to_string(), Some(1), Some("en-US".to_string()))
        .await
        .map_err(|e| format!("Failed to resolve media metadata: {e}"))?;

    let picked = search
        .results
        .iter()
        .find(|r| {
            let type_ok = if want_tv {
                r.media_type.as_deref() == Some("tv")
            } else {
                r.media_type.as_deref() == Some("movie")
            };
            let year_ok = year_hint.as_deref().map_or(true, |y| {
                r.release_date
                    .as_deref()
                    .or(r.first_air_date.as_deref())
                    .map(|d| d.starts_with(y))
                    .unwrap_or(false)
            });
            type_ok && year_ok
        })
        .or_else(|| {
            search.results.iter().find(|r| {
                if want_tv {
                    r.media_type.as_deref() == Some("tv")
                } else {
                    r.media_type.as_deref() == Some("movie")
                }
            })
        })
        .or_else(|| search.results.first())
        .ok_or_else(|| format!("Could not find TMDB/IMDb match for \"{query}\"."))?;

    let resolved_type = picked
        .media_type
        .as_deref()
        .unwrap_or(if want_tv { "tv" } else { "movie" });
    let details = tmdb::get_details(
        http,
        resolved_type.to_string(),
        picked.id,
        Some("en-US".to_string()),
    )
    .await
    .map_err(|e| format!("Failed to fetch IMDb ID for \"{query}\": {e}"))?;

    let imdb = details
        .imdb_id
        .as_deref()
        .or_else(|| details.external_ids.as_ref().and_then(|e| e.imdb_id.as_deref()))
        .map(str::trim)
        .filter(|id| is_valid_imdb_id(id))
        .ok_or_else(|| format!("No IMDb ID found for \"{query}\"."))?;

    Ok(imdb.to_string())
}

async fn fetch_stremio_subtitles(
    http: &Client,
    url: &str,
) -> Result<Vec<RawStremioSubtitle>, String> {
    let resp = http
        .get(url)
        .timeout(Duration::from_secs(18))
        .send()
        .await
        .map_err(|e| format!("Network error contacting OpenSubtitles: {e}"))?;

    if resp.status().as_u16() == 404 {
        return Ok(Vec::new());
    }
    if !resp.status().is_success() {
        return Err(format!(
            "OpenSubtitles returned HTTP {}. Please try again shortly.",
            resp.status().as_u16()
        ));
    }

    let parsed = resp
        .json::<StremioSubtitlesResponse>()
        .await
        .map_err(|e| format!("Failed to parse subtitle response: {e}"))?;

    Ok(parsed.subtitles)
}

pub async fn search_subtitles(
    http: &Client,
    url_registry: &SubtitleUrlRegistry,
    video_path: &Path,
    title: &str,
    media_type: &str,
    season: Option<u32>,
    episode: Option<u32>,
    provided_imdb_id: Option<&str>,
    provided_tmdb_id: Option<u64>,
) -> Result<SubtitleSearchResult, String> {
    let file_name = video_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("video.mkv")
        .to_string();

    let hash_path = video_path.to_path_buf();
    let local_path = video_path.to_path_buf();
    let (video_hash, video_size) =
        tokio::task::spawn_blocking(move || compute_opensubtitles_hash(&hash_path))
            .await
            .map_err(|_| "Subtitle hash task failed.".to_string())??;
    let local_subtitles =
        tokio::task::spawn_blocking(move || list_local_subtitles_for_video(&local_path))
            .await
            .map_err(|_| "Local subtitle scan task failed.".to_string())?;

    search_subtitles_core(
        http,
        url_registry,
        file_name,
        video_hash,
        video_size,
        local_subtitles,
        title,
        media_type,
        season,
        episode,
        provided_imdb_id,
        provided_tmdb_id,
    )
    .await
}

pub async fn search_subtitles_for_stream(
    http: &Client,
    url_registry: &SubtitleUrlRegistry,
    file_name: &str,
    video_size: u64,
    title: &str,
    media_type: &str,
    season: Option<u32>,
    episode: Option<u32>,
    provided_imdb_id: Option<&str>,
    provided_tmdb_id: Option<u64>,
) -> Result<SubtitleSearchResult, String> {
    let clean_name = if file_name.trim().is_empty() {
        "video.mkv".to_string()
    } else {
        file_name.trim().to_string()
    };

    search_subtitles_core(
        http,
        url_registry,
        clean_name,
        None,
        video_size,
        Vec::new(),
        title,
        media_type,
        season,
        episode,
        provided_imdb_id,
        provided_tmdb_id,
    )
    .await
}

#[allow(clippy::too_many_arguments)]
async fn search_subtitles_core(
    http: &Client,
    url_registry: &SubtitleUrlRegistry,
    file_name: String,
    video_hash: Option<String>,
    video_size: u64,
    local_subtitles: Vec<LocalSubtitleInfo>,
    title: &str,
    media_type: &str,
    season: Option<u32>,
    episode: Option<u32>,
    provided_imdb_id: Option<&str>,
    provided_tmdb_id: Option<u64>,
) -> Result<SubtitleSearchResult, String> {
    let imdb_id = resolve_imdb_id(
        http,
        title,
        media_type,
        &file_name,
        provided_imdb_id,
        provided_tmdb_id,
    )
    .await?;

    let is_series = season.is_some() && episode.is_some();
    let (stremio_type, content_id) = if is_series {
        (
            "series",
            format!("{}:{}:{}", imdb_id, season.unwrap(), episode.unwrap()),
        )
    } else {
        ("movie", imdb_id.clone())
    };

    let mut extra_parts = Vec::new();
    if let Some(ref h) = video_hash {
        extra_parts.push(format!("videoHash={h}"));
    }
    if video_size > 0 {
        extra_parts.push(format!("videoSize={video_size}"));
    }
    extra_parts.push(format!("filename={}", percent_encode_component(&file_name)));

    let primary_url = format!(
        "{OPENSUBTITLES_STREMIO_BASE}/{stremio_type}/{content_id}/{}.json",
        extra_parts.join("&")
    );

    let mut raw_subs = fetch_stremio_subtitles(http, &primary_url).await?;

    // Fallback to plain IMDb query if extra-params query returned empty
    if raw_subs.is_empty() {
        let fallback_url = format!("{OPENSUBTITLES_STREMIO_BASE}/{stremio_type}/{content_id}.json");
        raw_subs = fetch_stremio_subtitles(http, &fallback_url).await?;
    }

    // Collect candidates with release-based sync scoring against the video's filename
    let video_lower = file_name.to_ascii_lowercase();
    let video_source_kind = detect_source_kind(&video_lower);
    let mut seen_urls = std::collections::HashSet::new();

    struct ScoredCandidate {
        candidate: SubtitleCandidate,
        score: i32,
        orig_index: usize,
    }

    let mut per_lang: HashMap<String, Vec<ScoredCandidate>> = HashMap::new();

    for (orig_index, raw) in raw_subs.into_iter().enumerate() {
        let Ok(validated_url) = validate_subtitle_url_syntax(&raw.url) else {
            continue;
        };
        let url = validated_url.to_string();
        if !seen_urls.insert(url.clone()) {
            continue;
        }

        let (norm_code, norm_label) = normalize_lang_code(&raw.lang);
        let (lang_code, lang_label) = if norm_code == "other" {
            let cleaned = raw.lang.trim().to_ascii_lowercase();
            if cleaned.is_empty() {
                continue;
            }
            (cleaned.clone(), cleaned.to_uppercase())
        } else {
            (norm_code.to_string(), norm_label.to_string())
        };

        let is_explicit_hash = raw
            .m
            .as_deref()
            .map(|m| m.eq_ignore_ascii_case("h"))
            .unwrap_or(false);

        let sub_display_name = raw
            .subtitle_file_name
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .or_else(|| {
                raw.movie_release_name
                    .as_deref()
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
            })
            .map(str::to_string)
            .unwrap_or_else(|| {
                let id_part = raw.id.trim();
                if id_part.is_empty() {
                    format!("OpenSubtitles ({})", lang_label)
                } else {
                    format!("OpenSubtitles #{id_part}")
                }
            });

        let release_group = raw
            .release_group
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);

        let release_format = raw
            .release_format
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);

        let fps = raw.fps_milli.and_then(format_fps_milli);

        let sub_text_lower = format!(
            "{} {} {}",
            sub_display_name,
            raw.movie_release_name.as_deref().unwrap_or(""),
            release_format.as_deref().unwrap_or("")
        )
        .to_ascii_lowercase();

        let mut score: i32 = 0;
        if is_explicit_hash {
            score += 1000;
        }
        if let Some(ref grp) = release_group {
            let g_low = grp.to_ascii_lowercase();
            if g_low.len() >= 2 && video_lower.contains(&g_low) {
                score += 150;
            }
        }
        let sub_source_kind = detect_source_kind(&sub_text_lower);
        if let (Some(vs), Some(ss)) = (video_source_kind, sub_source_kind) {
            if vs == ss {
                score += 80;
            } else {
                score -= 25;
            }
        }
        for res_tag in ["2160p", "1080p", "720p"] {
            if video_lower.contains(res_tag) && sub_text_lower.contains(res_tag) {
                score += 15;
                break;
            }
        }

        let id = if raw.id.trim().is_empty() {
            format!("{lang_code}-{orig_index}")
        } else {
            raw.id.trim().to_string()
        };

        url_registry.register(&url);

        per_lang
            .entry(lang_code.clone())
            .or_default()
            .push(ScoredCandidate {
                candidate: SubtitleCandidate {
                    id,
                    url,
                    file_name: sub_display_name,
                    release_group,
                    release_format,
                    fps,
                    lang_code,
                    lang_raw: raw.lang.trim().to_string(),
                    lang_label,
                    match_quality: if is_explicit_hash {
                        "hash".to_string()
                    } else {
                        "standard".to_string()
                    },
                    rank: 0,
                    source_label: "OpenSubtitles".to_string(),
                },
                score,
                orig_index,
            });
    }

    let mut candidates = Vec::new();
    for (_lang, mut list) in per_lang {
        list.sort_by(|a, b| {
            b.score
                .cmp(&a.score)
                .then_with(|| a.orig_index.cmp(&b.orig_index))
        });

        for (idx, mut item) in list.into_iter().enumerate() {
            let rank = idx + 1;
            item.candidate.rank = rank;
            if item.candidate.match_quality != "hash" {
                if item.score >= 80 {
                    item.candidate.match_quality = "best".to_string();
                } else if item.score < 0 {
                    item.candidate.match_quality = "mismatch".to_string();
                } else {
                    item.candidate.match_quality = "standard".to_string();
                }
            }
            candidates.push(item.candidate);
        }
    }

    Ok(SubtitleSearchResult {
        imdb_id,
        video_hash,
        video_size,
        candidates,
        local_subtitles,
    })
}

fn detect_source_kind(lower: &str) -> Option<&'static str> {
    if lower.contains("bluray")
        || lower.contains("blu-ray")
        || lower.contains("bdrip")
        || lower.contains("brrip")
        || lower.contains("remux")
    {
        Some("bluray")
    } else if lower.contains("web-dl")
        || lower.contains("webdl")
        || lower.contains("webrip")
        || lower.contains("web.")
        || lower.contains(" web ")
    {
        Some("web")
    } else if lower.contains("hdtv") {
        Some("hdtv")
    } else if lower.contains("dvdrip") || lower.contains("dvd") {
        Some("dvd")
    } else if lower.contains("hdrip") {
        Some("hdrip")
    } else {
        None
    }
}

fn format_fps_milli(fps_milli: u32) -> Option<String> {
    if fps_milli < 10_000 || fps_milli > 120_000 {
        return None;
    }
    if fps_milli % 1000 == 0 {
        Some(format!("{} fps", fps_milli / 1000))
    } else {
        let whole = fps_milli / 1000;
        let frac = fps_milli % 1000;
        let frac_str = format!("{frac:03}");
        let trimmed = frac_str.trim_end_matches('0');
        Some(format!("{whole}.{trimmed} fps"))
    }
}

fn encoding_for_language(lang_code: &str) -> &'static Encoding {
    match lang_code {
        "tr" | "az" => WINDOWS_1254,
        "ru" | "uk" | "bg" | "sr" => WINDOWS_1251,
        "ar" | "fa" => WINDOWS_1256,
        "pl" | "cs" | "hu" | "ro" | "hr" | "sk" | "sl" => WINDOWS_1250,
        "el" => WINDOWS_1253,
        "he" => WINDOWS_1255,
        "ja" => SHIFT_JIS,
        "ko" => EUC_KR,
        "zh" => GBK,
        _ => WINDOWS_1252,
    }
}

fn decode_subtitle_bytes(bytes: &[u8], lang_code: &str) -> String {
    // Strip UTF-8 BOM if present
    let stripped = bytes.strip_prefix(&[0xEF, 0xBB, 0xBF]).unwrap_or(bytes);
    if let Ok(valid_utf8) = std::str::from_utf8(stripped) {
        return valid_utf8.to_string();
    }

    // Handle UTF-16 LE / BE BOM
    if bytes.starts_with(&[0xFF, 0xFE]) {
        let (decoded, _, _) = encoding_rs::UTF_16LE.decode(&bytes[2..]);
        return decoded.into_owned();
    }
    if bytes.starts_with(&[0xFE, 0xFF]) {
        let (decoded, _, _) = encoding_rs::UTF_16BE.decode(&bytes[2..]);
        return decoded.into_owned();
    }

    let enc = encoding_for_language(lang_code);
    let (decoded, _, _) = enc.decode(bytes);
    decoded.into_owned()
}

fn convert_vtt_to_srt(content: &str) -> String {
    let normalized = content.replace("\r\n", "\n");
    let mut lines = normalized.lines().peekable();

    // Skip WEBVTT header and optional header metadata lines until first blank line
    if let Some(first) = lines.peek() {
        if first.trim_start().starts_with("WEBVTT") {
            lines.next();
            while let Some(line) = lines.peek() {
                if line.trim().is_empty() {
                    lines.next();
                    break;
                }
                lines.next();
            }
        }
    }

    let mut out = String::with_capacity(content.len());
    let mut cue_index: usize = 1;
    let mut block: Vec<String> = Vec::new();

    let flush_block = |block: &mut Vec<String>, out: &mut String, cue_index: &mut usize| {
        if block.is_empty() {
            return;
        }
        // Find timestamp line
        let ts_pos = block.iter().position(|l| l.contains("-->"));
        let Some(pos) = ts_pos else {
            block.clear();
            return;
        };
        let ts_line = &block[pos];
        // Convert VTT dot decimals to SRT comma decimals and strip trailing cue settings
        let parts: Vec<&str> = ts_line.split("-->").collect();
        if parts.len() != 2 {
            block.clear();
            return;
        }
        let start = normalize_vtt_timestamp(parts[0].trim());
        let end_raw = parts[1].trim().split_whitespace().next().unwrap_or("");
        let end = normalize_vtt_timestamp(end_raw);

        out.push_str(&format!("{}\r\n{} --> {}\r\n", *cue_index, start, end));
        for text_line in &block[pos + 1..] {
            out.push_str(text_line);
            out.push_str("\r\n");
        }
        out.push_str("\r\n");
        *cue_index += 1;
        block.clear();
    };

    for line in lines {
        if line.trim().is_empty() {
            flush_block(&mut block, &mut out, &mut cue_index);
        } else {
            block.push(line.to_string());
        }
    }
    flush_block(&mut block, &mut out, &mut cue_index);

    if out.is_empty() {
        content.to_string()
    } else {
        out
    }
}

fn normalize_vtt_timestamp(ts: &str) -> String {
    let comma_ts = ts.replace('.', ",");
    // VTT allows MM:SS,mmm without hours; SRT requires HH:MM:SS,mmm
    let colon_count = comma_ts.bytes().filter(|&b| b == b':').count();
    if colon_count == 1 {
        format!("00:{comma_ts}")
    } else {
        comma_ts
    }
}

fn sanitize_lang_suffix(lang_code: &str) -> String {
    let cleaned: String = lang_code
        .trim()
        .to_ascii_lowercase()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-')
        .take(8)
        .collect();
    if cleaned.is_empty() {
        "sub".to_string()
    } else {
        cleaned
    }
}

pub async fn download_and_save_subtitle(
    url_registry: &SubtitleUrlRegistry,
    video_path: &Path,
    subtitle_url: &str,
    lang_code: &str,
) -> Result<SubtitleDownloadResult, String> {
    let parent = video_path
        .parent()
        .ok_or_else(|| "Video file has no parent folder.".to_string())?;
    let stem = video_path
        .file_stem()
        .and_then(|s| s.to_str())
        .filter(|s| !s.is_empty())
        .ok_or_else(|| "Could not determine video file name.".to_string())?;

    download_subtitle_to_dir(url_registry, parent, stem, subtitle_url, lang_code).await
}

fn sanitize_subtitle_stem(stem: &str) -> String {
    // Preserve Unicode letters/digits and common punctuation (e.g. Turkish chars, parentheses)
    // so saved subtitles match the video filename, while stripping OS-invalid/path-traversal chars.
    let cleaned: String = stem
        .chars()
        .map(|c| match c {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => '_',
            c if c.is_control() => '_',
            other => other,
        })
        .collect();
    let trimmed = cleaned.trim().trim_end_matches(|c| c == '.' || c == ' ');
    if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
        return "stream_sub".to_string();
    }
    let upper = trimmed.to_ascii_uppercase();
    let is_windows_reserved = matches!(
        upper.as_str(),
        "CON"
            | "PRN"
            | "AUX"
            | "NUL"
            | "COM1"
            | "COM2"
            | "COM3"
            | "COM4"
            | "COM5"
            | "COM6"
            | "COM7"
            | "COM8"
            | "COM9"
            | "LPT1"
            | "LPT2"
            | "LPT3"
            | "LPT4"
            | "LPT5"
            | "LPT6"
            | "LPT7"
            | "LPT8"
            | "LPT9"
    );
    if is_windows_reserved {
        format!("_{trimmed}")
    } else {
        trimmed.to_string()
    }
}

fn write_subtitle_unique(
    parent: &Path,
    stem: &str,
    lang_suffix: &str,
    data: &[u8],
) -> Result<(String, PathBuf), String> {
    use std::io::Write;

    for idx in 1..=999usize {
        let candidate_name = if idx == 1 {
            format!("{stem}.{lang_suffix}.srt")
        } else {
            format!("{stem}.{lang_suffix}.{idx}.srt")
        };
        let candidate_path = parent.join(&candidate_name);
        match fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&candidate_path)
        {
            Ok(mut file) => {
                file.write_all(data)
                    .map_err(|e| format!("Failed to save subtitle file: {e}"))?;
                return Ok((candidate_name, candidate_path));
            }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(format!("Failed to save subtitle file: {e}")),
        }
    }

    Err("Too many existing subtitle files with the same name.".to_string())
}

pub async fn download_subtitle_to_dir(
    url_registry: &SubtitleUrlRegistry,
    target_dir: &Path,
    stem: &str,
    subtitle_url: &str,
    lang_code: &str,
) -> Result<SubtitleDownloadResult, String> {
    let trimmed_url = subtitle_url.trim();
    let mut current_url = validate_subtitle_url_syntax(trimmed_url)?;
    if !url_registry.contains(current_url.as_str()) && !url_registry.contains(trimmed_url) {
        return Err("Subtitle URL is not authorized. Please search for subtitles again.".to_string());
    }

    let parent = target_dir;
    let stem = sanitize_subtitle_stem(stem);
    let _ = fs::create_dir_all(parent);

    let bytes = tokio::time::timeout(
        Duration::from_secs(SUBTITLE_DOWNLOAD_TIMEOUT_SECS),
        async {
            for hop in 0..=MAX_SUBTITLE_REDIRECTS {
                let pinned = resolve_and_validate_subtitle_host(&current_url).await?;
                let mut builder = Client::builder()
                    .user_agent(SUBTITLE_USER_AGENT)
                    .redirect(reqwest::redirect::Policy::none())
                    .timeout(Duration::from_secs(SUBTITLE_DOWNLOAD_TIMEOUT_SECS));
                if let Some((ref domain, ref addrs)) = pinned {
                    builder = builder.resolve_to_addrs(domain, addrs);
                }
                let hop_client = builder
                    .build()
                    .map_err(|e| format!("Failed to initialize subtitle HTTP client: {e}"))?;

                let mut resp = hop_client
                    .get(current_url.clone())
                    .send()
                    .await
                    .map_err(|e| format!("Failed to download subtitle: {e}"))?;

                if resp.status().is_redirection() {
                    if hop == MAX_SUBTITLE_REDIRECTS {
                        return Err("Too many redirects while downloading subtitle.".to_string());
                    }
                    let loc = resp
                        .headers()
                        .get(reqwest::header::LOCATION)
                        .ok_or_else(|| "Subtitle redirect missing Location header.".to_string())?
                        .to_str()
                        .map_err(|_| "Subtitle redirect contained invalid Location header.".to_string())?;
                    let next_url = current_url
                        .join(loc)
                        .map_err(|_| "Subtitle redirect contained an invalid URL.".to_string())?;
                    current_url = validate_subtitle_url_syntax(next_url.as_str())?;
                    continue;
                }

                if !resp.status().is_success() {
                    return Err(format!(
                        "Subtitle server returned HTTP {}. Try another subtitle from the list.",
                        resp.status().as_u16()
                    ));
                }

                if let Some(len) = resp.content_length()
                    && len > MAX_SUBTITLE_BYTES as u64
                {
                    return Err("Subtitle file exceeds the 5 MB size limit.".to_string());
                }

                let mut buf = Vec::new();
                while let Some(chunk) = resp
                    .chunk()
                    .await
                    .map_err(|e| format!("Failed to read subtitle data: {e}"))?
                {
                    if buf.len().saturating_add(chunk.len()) > MAX_SUBTITLE_BYTES {
                        return Err("Subtitle file exceeds the 5 MB size limit.".to_string());
                    }
                    buf.extend_from_slice(&chunk);
                }

                return Ok(buf);
            }

            Err("Too many redirects while downloading subtitle.".to_string())
        },
    )
    .await
    .map_err(|_| "Subtitle download timed out.".to_string())??;

    if bytes.is_empty() {
        return Err("Downloaded subtitle file was empty.".to_string());
    }

    let lang_suffix = sanitize_lang_suffix(lang_code);
    let decoded = decode_subtitle_bytes(&bytes, &lang_suffix);
    let trimmed_text = decoded.trim();

    let lower_head: String = trimmed_text
        .chars()
        .take(256)
        .collect::<String>()
        .to_ascii_lowercase();
    if lower_head.contains("<!doctype html") || lower_head.contains("<html") {
        return Err("Subtitle provider returned an error page instead of a subtitle file.".to_string());
    }
    if !trimmed_text.contains("-->") {
        return Err("Downloaded file does not look like a valid SRT/VTT subtitle.".to_string());
    }

    let final_srt = if trimmed_text.starts_with("WEBVTT") {
        convert_vtt_to_srt(trimmed_text)
    } else {
        decoded
    };

    let size_bytes = final_srt.len();
    let data = final_srt.into_bytes();
    let parent_owned = parent.to_path_buf();
    let stem_owned = stem.clone();
    let lang_owned = lang_suffix.clone();

    let (target_file_name, target_path) = tokio::task::spawn_blocking(move || {
        write_subtitle_unique(&parent_owned, &stem_owned, &lang_owned, &data)
    })
    .await
    .map_err(|_| "Subtitle write task failed.".to_string())??;

    Ok(SubtitleDownloadResult {
        saved_path: clean_verbatim_path(&target_path),
        file_name: target_file_name,
        lang_code: lang_suffix,
        size_bytes,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn public_ip_filters_private_and_special_ranges() {
        let public = ["1.1.1.1", "93.184.216.34", "2606:4700:4700::1111"];
        for s in public {
            let ip: IpAddr = s.parse().unwrap();
            assert!(is_public_ip(ip), "expected {s} to be public");
        }

        let blocked = [
            "127.0.0.1",
            "10.0.0.1",
            "172.16.0.1",
            "192.168.1.1",
            "169.254.169.254",
            "100.64.0.1",
            "0.0.0.0",
            "224.0.0.1",
            "240.0.0.1",
            "::1",
            "::",
            "fc00::1",
            "fe80::1",
            "::ffff:127.0.0.1",
            "::ffff:169.254.169.254",
            "64:ff9b::127.0.0.1",
            "2001:db8::1",
        ];
        for s in blocked {
            let ip: IpAddr = s.parse().unwrap();
            assert!(!is_public_ip(ip), "expected {s} to be blocked");
        }
    }

    #[test]
    fn subtitle_url_syntax_validation() {
        assert!(validate_subtitle_url_syntax("https://subs.example.com/en.srt").is_ok());

        let rejected = [
            "",
            "http://subs.example.com/en.srt",
            "file:///C:/Windows/win.ini",
            "https://user:pass@subs.example.com/en.srt",
            "https://subs.example.com:8443/en.srt",
            "https://localhost/en.srt",
            "https://foo.local/en.srt",
            "https://127.0.0.1/en.srt",
            "https://169.254.169.254/latest/meta-data/",
            "https://subs.example.com/en.srt\r\nInjected: 1",
        ];
        for bad in rejected {
            assert!(
                validate_subtitle_url_syntax(bad).is_err(),
                "expected URL to be rejected: {bad:?}"
            );
        }
    }

    #[test]
    fn subtitle_url_registry_dedups_and_evicts() {
        let reg = SubtitleUrlRegistry::new();
        reg.register("https://subs.example.com/a.srt");
        reg.register("https://subs.example.com/a.srt");
        assert!(reg.contains("https://subs.example.com/a.srt"));
        assert!(!reg.contains("https://subs.example.com/b.srt"));

        for i in 0..=MAX_TRACKED_SUBTITLE_URLS {
            reg.register(&format!("https://subs.example.com/{i}.srt"));
        }
        assert!(!reg.contains("https://subs.example.com/a.srt"));
        assert!(reg.contains(&format!(
            "https://subs.example.com/{MAX_TRACKED_SUBTITLE_URLS}.srt"
        )));
    }

    #[test]
    fn sanitize_subtitle_stem_preserves_turkish_and_parens() {
        assert_eq!(sanitize_subtitle_stem("Kış (2014)"), "Kış (2014)");
        assert_eq!(sanitize_subtitle_stem("Ölümlü Dünya 2 [1080p]"), "Ölümlü Dünya 2 [1080p]");
        assert_eq!(sanitize_subtitle_stem("Bad:Name/With*Chars?"), "Bad_Name_With_Chars_");
        assert_eq!(sanitize_subtitle_stem("..."), "stream_sub");
        assert_eq!(sanitize_subtitle_stem("CON"), "_CON");
    }

    #[test]
    fn write_subtitle_unique_preserves_existing_file() {
        let dir = std::env::temp_dir().join(format!(
            "cinesoft_sub_test_{}",
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        fs::create_dir_all(&dir).unwrap();

        let stem = sanitize_subtitle_stem("Kış (2014)");
        let (name1, path1) = write_subtitle_unique(&dir, &stem, "tr", b"first").unwrap();
        let (name2, path2) = write_subtitle_unique(&dir, &stem, "tr", b"second").unwrap();

        assert_eq!(name1, "Kış (2014).tr.srt");
        assert_eq!(name2, "Kış (2014).tr.2.srt");
        assert_eq!(fs::read(&path1).unwrap(), b"first");
        assert_eq!(fs::read(&path2).unwrap(), b"second");

        let _ = fs::remove_dir_all(&dir);
    }
}

use reqwest::Client;
use serde::Deserialize;
use serde_json::json;

use crate::models::{
    CastMember, Credits, ExternalIds, Genre, ImageItem, Images, MediaDetails, MediaItem,
    SeasonInfo, SkipSegment, TmdbListResponse, VideoItem, Videos,
};

const ANILIST_URL: &str = "https://graphql.anilist.co";
const ARM_BASE_URL: &str = "https://arm.haglund.dev/api/v2/ids";
const TMDB_BASE_URL: &str = "https://tmdb-proxy.margthus.workers.dev";
const ANISKIP_BASE_URL: &str = "https://api.aniskip.com/v2/skip-times";

#[derive(Debug, Deserialize)]
struct AniListPageResponse {
    data: Option<AniListPageData>,
}

#[derive(Debug, Deserialize)]
struct AniListPageData {
    #[serde(rename = "Page")]
    page: Option<AniListPage>,
}

#[derive(Debug, Deserialize)]
struct AniListPage {
    #[serde(rename = "pageInfo")]
    page_info: Option<AniListPageInfo>,
    #[serde(default)]
    media: Vec<AniListMedia>,
}

#[derive(Debug, Deserialize)]
struct AniListPageInfo {
    #[serde(rename = "currentPage", default)]
    current_page: u32,
    #[serde(rename = "lastPage", default)]
    last_page: u32,
    #[serde(default)]
    total: u32,
}

#[derive(Debug, Deserialize)]
struct AniListDetailResponse {
    data: Option<AniListDetailData>,
}

#[derive(Debug, Deserialize)]
struct AniListDetailData {
    #[serde(rename = "Media")]
    media: Option<AniListMedia>,
}

#[derive(Debug, Deserialize)]
struct AniListTitle {
    romaji: Option<String>,
    english: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AniListCover {
    #[serde(rename = "extraLarge")]
    extra_large: Option<String>,
    large: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AniListDate {
    year: Option<u32>,
}

#[derive(Debug, Deserialize)]
struct AniListTrailer {
    id: Option<String>,
    site: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AniListCharImage {
    large: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AniListCharName {
    full: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AniListCharNode {
    id: u64,
    name: Option<AniListCharName>,
    image: Option<AniListCharImage>,
}

#[derive(Debug, Deserialize)]
struct AniListCharEdge {
    role: Option<String>,
    node: Option<AniListCharNode>,
}

#[derive(Debug, Deserialize)]
struct AniListCharacters {
    #[serde(default)]
    edges: Vec<AniListCharEdge>,
}

#[derive(Debug, Deserialize)]
struct AniListStreamingEp {
    thumbnail: Option<String>,
}

#[derive(Debug, Deserialize)]
struct AniListRecNode {
    #[serde(rename = "mediaRecommendation")]
    media_recommendation: Option<AniListMedia>,
}

#[derive(Debug, Deserialize)]
struct AniListRecommendations {
    #[serde(default)]
    nodes: Vec<AniListRecNode>,
}

#[derive(Debug, Deserialize)]
struct AniListMedia {
    id: u64,
    #[serde(rename = "idMal")]
    id_mal: Option<u64>,
    title: Option<AniListTitle>,
    #[serde(rename = "coverImage")]
    cover_image: Option<AniListCover>,
    #[serde(rename = "bannerImage")]
    banner_image: Option<String>,
    #[serde(rename = "averageScore")]
    average_score: Option<u32>,
    #[serde(rename = "seasonYear")]
    season_year: Option<u32>,
    #[serde(rename = "startDate")]
    start_date: Option<AniListDate>,
    episodes: Option<u32>,
    duration: Option<u32>,
    format: Option<String>,
    status: Option<String>,
    #[serde(default)]
    genres: Vec<String>,
    description: Option<String>,
    trailer: Option<AniListTrailer>,
    characters: Option<AniListCharacters>,
    #[serde(rename = "streamingEpisodes", default)]
    streaming_episodes: Vec<AniListStreamingEp>,
    recommendations: Option<AniListRecommendations>,
}

#[derive(Debug, Deserialize)]
struct ArmResponse {
    imdb: Option<String>,
    themoviedb: Option<u64>,
    #[serde(rename = "themoviedb-season")]
    themoviedb_season: Option<u32>,
    media: Option<String>,
}

fn clean_description(raw: Option<String>) -> Option<String> {
    let text = raw?;
    let with_breaks = text
        .replace("<br>", "\n")
        .replace("<br/>", "\n")
        .replace("<br />", "\n");
    let mut out = String::with_capacity(with_breaks.len());
    let mut in_tag = false;
    for ch in with_breaks.chars() {
        match ch {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(ch),
            _ => {}
        }
    }
    let cleaned = out.trim().to_string();
    if cleaned.is_empty() {
        None
    } else {
        Some(cleaned)
    }
}

fn pick_title(title: &Option<AniListTitle>) -> String {
    title
        .as_ref()
        .and_then(|t| {
            t.english
                .as_deref()
                .filter(|s| !s.trim().is_empty())
                .or(t.romaji.as_deref())
        })
        .unwrap_or("Untitled")
        .to_string()
}

fn pick_year(media: &AniListMedia) -> Option<String> {
    media
        .season_year
        .or_else(|| media.start_date.as_ref().and_then(|d| d.year))
        .map(|y| y.to_string())
}

fn pick_poster(cover: &Option<AniListCover>) -> Option<String> {
    cover
        .as_ref()
        .and_then(|c| c.extra_large.clone().or_else(|| c.large.clone()))
}

pub async fn discover_anime(
    client: &Client,
    genre: Option<String>,
    tag: Option<String>,
    sort_by: Option<String>,
    page: u32,
) -> Result<TmdbListResponse, String> {
    let page = page.max(1);

    let sort_enum = match sort_by.as_deref().unwrap_or("popular") {
        "top_rated" => "SCORE_DESC",
        "newest" => "START_DATE_DESC",
        "oldest" => "START_DATE",
        "most_voted" => "FAVOURITES_DESC",
        "trending" => "TRENDING_DESC",
        _ => "POPULARITY_DESC",
    };

    let query = r#"
        query ($page: Int, $perPage: Int, $genre: String, $tag: String, $sort: [MediaSort]) {
            Page(page: $page, perPage: $perPage) {
                pageInfo {
                    currentPage
                    lastPage
                    total
                }
                media(type: ANIME, isAdult: false, genre: $genre, tag: $tag, sort: $sort) {
                    id
                    title {
                        romaji
                        english
                    }
                    coverImage {
                        extraLarge
                        large
                    }
                    bannerImage
                    averageScore
                    seasonYear
                    startDate {
                        year
                    }
                    description(asHtml: false)
                }
            }
        }
    "#;

    let mut variables = json!({
        "page": page,
        "perPage": 24,
        "sort": [sort_enum]
    });

    if let Some(g) = genre.filter(|s| !s.trim().is_empty()) {
        variables["genre"] = json!(g);
    }
    if let Some(t) = tag.filter(|s| !s.trim().is_empty()) {
        variables["tag"] = json!(t);
    }

    let resp = client
        .post(ANILIST_URL)
        .json(&json!({ "query": query, "variables": variables }))
        .send()
        .await
        .map_err(|e| format!("Network error contacting AniList: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("AniList returned HTTP {}", resp.status()));
    }

    let parsed = resp
        .json::<AniListPageResponse>()
        .await
        .map_err(|e| format!("Failed to parse AniList response: {e}"))?;

    let page_obj = parsed
        .data
        .and_then(|d| d.page)
        .ok_or_else(|| "AniList returned empty page data".to_string())?;

    let page_info = page_obj.page_info;
    let results = page_obj
        .media
        .into_iter()
        .map(|m| {
            let title = pick_title(&m.title);
            let year = pick_year(&m);
            let poster = pick_poster(&m.cover_image);
            MediaItem {
                id: m.id,
                media_type: Some("anime".to_string()),
                title: Some(title),
                name: None,
                overview: clean_description(m.description),
                poster_path: poster,
                backdrop_path: m.banner_image,
                release_date: year.clone(),
                first_air_date: year,
                vote_average: m.average_score.map(|s| s as f64 / 10.0),
                genre_ids: vec![],
                original_language: Some("ja".to_string()),
            }
        })
        .collect();

    Ok(TmdbListResponse {
        page: page_info.as_ref().map(|p| p.current_page).unwrap_or(page),
        total_pages: page_info.as_ref().map(|p| p.last_page).unwrap_or(1),
        total_results: page_info.as_ref().map(|p| p.total).unwrap_or(0),
        results,
    })
}

pub async fn search_anime(
    client: &Client,
    query_str: &str,
    page: u32,
) -> Result<TmdbListResponse, String> {
    let trimmed = query_str.trim();
    if trimmed.is_empty() {
        return Ok(TmdbListResponse {
            page: 1,
            total_pages: 1,
            total_results: 0,
            results: vec![],
        });
    }
    let page = page.max(1);

    let gql = r#"
        query ($page: Int, $perPage: Int, $search: String) {
            Page(page: $page, perPage: $perPage) {
                pageInfo {
                    currentPage
                    lastPage
                    total
                }
                media(type: ANIME, isAdult: false, search: $search, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
                    id
                    title {
                        romaji
                        english
                    }
                    coverImage {
                        extraLarge
                        large
                    }
                    bannerImage
                    averageScore
                    seasonYear
                    startDate {
                        year
                    }
                    description(asHtml: false)
                }
            }
        }
    "#;

    let variables = json!({
        "page": page,
        "perPage": 12,
        "search": trimmed
    });

    let resp = client
        .post(ANILIST_URL)
        .json(&json!({ "query": gql, "variables": variables }))
        .send()
        .await
        .map_err(|e| format!("Network error searching AniList: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("AniList returned HTTP {}", resp.status()));
    }

    let parsed = resp
        .json::<AniListPageResponse>()
        .await
        .map_err(|e| format!("Failed to parse AniList search response: {e}"))?;

    let page_obj = parsed
        .data
        .and_then(|d| d.page)
        .ok_or_else(|| "AniList returned empty search data".to_string())?;

    let page_info = page_obj.page_info;
    let results = page_obj
        .media
        .into_iter()
        .map(|m| {
            let title = pick_title(&m.title);
            let year = pick_year(&m);
            let poster = pick_poster(&m.cover_image);
            MediaItem {
                id: m.id,
                media_type: Some("anime".to_string()),
                title: Some(title),
                name: None,
                overview: clean_description(m.description),
                poster_path: poster,
                backdrop_path: m.banner_image,
                release_date: year.clone(),
                first_air_date: year,
                vote_average: m.average_score.map(|s| s as f64 / 10.0),
                genre_ids: vec![],
                original_language: Some("ja".to_string()),
            }
        })
        .collect();

    Ok(TmdbListResponse {
        page: page_info.as_ref().map(|p| p.current_page).unwrap_or(page),
        total_pages: page_info.as_ref().map(|p| p.last_page).unwrap_or(1),
        total_results: page_info.as_ref().map(|p| p.total).unwrap_or(0),
        results,
    })
}

async fn fetch_arm_ids(client: &Client, anilist_id: u64) -> Option<ArmResponse> {
    let url = format!("{ARM_BASE_URL}?source=anilist&id={anilist_id}");
    let resp = client.get(&url).send().await.ok()?;
    if !resp.status().is_success() {
        return None;
    }
    resp.json::<ArmResponse>().await.ok()
}

#[derive(Debug, Deserialize)]
struct TmdbExtras {
    images: Option<Images>,
    videos: Option<Videos>,
}

async fn fetch_tmdb_extras(client: &Client, media_kind: &str, tmdb_id: u64) -> Option<TmdbExtras> {
    let url = format!("{TMDB_BASE_URL}/{media_kind}/{tmdb_id}");
    let resp = client
        .get(&url)
        .query(&[
            ("append_to_response", "images,videos"),
            ("include_image_language", "null"),
        ])
        .send()
        .await
        .ok()?;
    if !resp.status().is_success() {
        return None;
    }
    resp.json::<TmdbExtras>().await.ok()
}

fn sanitize_youtube_id(raw: &str) -> Option<String> {
    let cleaned: String = raw
        .trim()
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    if cleaned.len() >= 8 {
        Some(cleaned)
    } else {
        None
    }
}

pub async fn get_anime_details(client: &Client, anilist_id: u64) -> Result<MediaDetails, String> {
    let query = r#"
        query ($id: Int) {
            Media(id: $id, type: ANIME) {
                id
                idMal
                title {
                    romaji
                    english
                }
                coverImage {
                    extraLarge
                    large
                }
                bannerImage
                averageScore
                seasonYear
                startDate {
                    year
                }
                episodes
                duration
                format
                status
                genres
                description(asHtml: false)
                trailer {
                    id
                    site
                }
                characters(sort: [ROLE, RELEVANCE], perPage: 14) {
                    edges {
                        role
                        node {
                            id
                            name {
                                full
                            }
                            image {
                                large
                            }
                        }
                    }
                }
                streamingEpisodes {
                    thumbnail
                }
                recommendations(sort: [RATING_DESC], perPage: 14) {
                    nodes {
                        mediaRecommendation {
                            id
                            title {
                                romaji
                                english
                            }
                            coverImage {
                                extraLarge
                                large
                            }
                            bannerImage
                            averageScore
                            seasonYear
                            startDate {
                                year
                            }
                        }
                    }
                }
            }
        }
    "#;

    let anilist_req = client
        .post(ANILIST_URL)
        .json(&json!({ "query": query, "variables": { "id": anilist_id } }))
        .send();

    let (al_res, arm_opt) = tokio::join!(anilist_req, fetch_arm_ids(client, anilist_id));

    let resp = al_res.map_err(|e| format!("Network error contacting AniList: {e}"))?;
    if !resp.status().is_success() {
        return Err(format!("AniList returned HTTP {}", resp.status()));
    }

    let parsed = resp
        .json::<AniListDetailResponse>()
        .await
        .map_err(|e| format!("Failed to parse AniList detail response: {e}"))?;

    let media = parsed
        .data
        .and_then(|d| d.media)
        .ok_or_else(|| "Anime not found on AniList".to_string())?;

    let is_movie = media.format.as_deref() == Some("MOVIE")
        || arm_opt
            .as_ref()
            .and_then(|a| a.media.as_deref())
            .map(|m| m.eq_ignore_ascii_case("movie"))
            .unwrap_or(false);

    let imdb_id = arm_opt.as_ref().and_then(|a| a.imdb.clone());
    let tmdb_id = arm_opt.as_ref().and_then(|a| a.themoviedb);
    let tmdb_season = arm_opt
        .as_ref()
        .and_then(|a| a.themoviedb_season)
        .unwrap_or(1)
        .max(1);

    let tmdb_extras = if let Some(tid) = tmdb_id {
        fetch_tmdb_extras(client, if is_movie { "movie" } else { "tv" }, tid).await
    } else {
        None
    };

    let mut backdrops = tmdb_extras
        .as_ref()
        .and_then(|e| e.images.as_ref())
        .map(|img| img.backdrops.clone())
        .unwrap_or_default();

    if backdrops.is_empty() {
        backdrops = media
            .streaming_episodes
            .iter()
            .filter_map(|ep| ep.thumbnail.clone())
            .map(|url| ImageItem {
                file_path: url,
                width: 0,
                height: 0,
            })
            .collect();
    }

    let title = pick_title(&media.title);
    let year = pick_year(&media);
    let poster = pick_poster(&media.cover_image);

    let cast: Vec<CastMember> = media
        .characters
        .map(|c| {
            c.edges
                .into_iter()
                .filter_map(|edge| {
                    let node = edge.node?;
                    let name = node.name.and_then(|n| n.full)?;
                    let role = edge.role.map(|r| {
                        let lower = r.to_lowercase();
                        let mut chars = lower.chars();
                        match chars.next() {
                            Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
                            None => String::new(),
                        }
                    });
                    Some(CastMember {
                        id: node.id,
                        name,
                        character: role,
                        profile_path: node.image.and_then(|i| i.large),
                    })
                })
                .collect()
        })
        .unwrap_or_default();

    let mut video_list: Vec<VideoItem> = vec![];
    if let Some(t) = media.trailer {
        if let (Some(raw_id), Some(site)) = (t.id, t.site) {
            if site.eq_ignore_ascii_case("youtube") {
                if let Some(key) = sanitize_youtube_id(&raw_id) {
                    video_list.push(VideoItem {
                        key,
                        name: format!("{title} Trailer"),
                        site: "YouTube".to_string(),
                        video_type: "Trailer".to_string(),
                        official: true,
                    });
                }
            }
        }
    }
    if video_list.is_empty() {
        if let Some(tmdb_vids) = tmdb_extras.and_then(|e| e.videos) {
            video_list = tmdb_vids.results;
        }
    }
    let videos = if video_list.is_empty() {
        None
    } else {
        Some(Videos { results: video_list })
    };

    let genres = media
        .genres
        .iter()
        .enumerate()
        .map(|(i, name)| Genre {
            id: i as u32 + 1,
            name: name.clone(),
        })
        .collect();

    let seasons = if is_movie {
        vec![]
    } else {
        vec![SeasonInfo {
            id: Some(media.id),
            season_number: tmdb_season,
            name: format!("Season {tmdb_season}"),
            episode_count: media.episodes.unwrap_or(12).max(1),
            air_date: year.clone(),
            poster_path: poster.clone(),
        }]
    };

    let rec_items: Vec<MediaItem> = media
        .recommendations
        .map(|recs| {
            recs.nodes
                .into_iter()
                .filter_map(|n| n.media_recommendation)
                .map(|m| {
                    let t = pick_title(&m.title);
                    let y = pick_year(&m);
                    let p = pick_poster(&m.cover_image);
                    MediaItem {
                        id: m.id,
                        media_type: Some("anime".to_string()),
                        title: Some(t),
                        name: None,
                        overview: None,
                        poster_path: p,
                        backdrop_path: m.banner_image,
                        release_date: y.clone(),
                        first_air_date: y,
                        vote_average: m.average_score.map(|s| s as f64 / 10.0),
                        genre_ids: vec![],
                        original_language: Some("ja".to_string()),
                    }
                })
                .collect()
        })
        .unwrap_or_default();

    let recommendations = if rec_items.is_empty() {
        None
    } else {
        let count = rec_items.len() as u32;
        Some(TmdbListResponse {
            page: 1,
            total_pages: 1,
            total_results: count,
            results: rec_items,
        })
    };

    Ok(MediaDetails {
        id: media.id,
        media_type: Some("anime".to_string()),
        title: Some(title),
        name: None,
        tagline: None,
        overview: clean_description(media.description),
        poster_path: poster,
        backdrop_path: media.banner_image,
        release_date: year.clone(),
        first_air_date: year,
        vote_average: media.average_score.map(|s| s as f64 / 10.0),
        runtime: if is_movie { media.duration } else { None },
        episode_run_time: media.duration.map(|d| vec![d]).unwrap_or_default(),
        number_of_seasons: if is_movie { None } else { Some(1) },
        number_of_episodes: media.episodes,
        status: media.status,
        genres,
        seasons,
        credits: Some(Credits { cast, crew: vec![] }),
        videos,
        external_ids: Some(ExternalIds {
            imdb_id: imdb_id.clone(),
        }),
        images: Some(Images { backdrops }),
        imdb_id,
        mal_id: media.id_mal,
        belongs_to_collection: None,
        recommendations,
        similar: None,
        translations: None,
    })
}

#[derive(Debug, Deserialize)]
struct AniSkipInterval {
    #[serde(rename = "startTime")]
    start_time: f64,
    #[serde(rename = "endTime")]
    end_time: f64,
}

#[derive(Debug, Deserialize)]
struct AniSkipItem {
    interval: AniSkipInterval,
    #[serde(rename = "skipType")]
    skip_type: String,
}

#[derive(Debug, Deserialize)]
struct AniSkipResponse {
    #[serde(default)]
    found: bool,
    #[serde(default)]
    results: Vec<AniSkipItem>,
}

pub async fn get_aniskip_segments(
    client: &Client,
    mal_id: u64,
    episode: u32,
    episode_length: Option<f64>,
) -> Result<Vec<SkipSegment>, String> {
    if mal_id == 0 || episode == 0 {
        return Ok(vec![]);
    }

    let ep_len = episode_length
        .filter(|v| v.is_finite() && *v > 0.0)
        .unwrap_or(0.0);

    let url = format!(
        "{ANISKIP_BASE_URL}/{mal_id}/{episode}?types[]=op&types[]=ed&types[]=recap&types[]=mixed-op&types[]=mixed-ed&episodeLength={ep_len:.2}"
    );

    let resp = match client.get(&url).send().await {
        Ok(r) => r,
        Err(err) => {
            log::debug!("AniSkip request failed: {err}");
            return Ok(vec![]);
        }
    };

    if resp.status().as_u16() == 404 || !resp.status().is_success() {
        return Ok(vec![]);
    }

    let parsed = match resp.json::<AniSkipResponse>().await {
        Ok(p) => p,
        Err(_) => return Ok(vec![]),
    };

    if !parsed.found {
        return Ok(vec![]);
    }

    let mut out: Vec<SkipSegment> = parsed
        .results
        .into_iter()
        .filter(|r| {
            r.interval.start_time.is_finite()
                && r.interval.end_time.is_finite()
                && r.interval.end_time > r.interval.start_time + 5.0
        })
        .map(|r| SkipSegment {
            skip_type: r.skip_type,
            start_time: r.interval.start_time,
            end_time: r.interval.end_time,
            source: "aniskip".to_string(),
        })
        .collect();

    out.sort_by(|a, b| {
        a.start_time
            .partial_cmp(&b.start_time)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    Ok(out)
}

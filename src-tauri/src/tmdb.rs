use reqwest::Client;

use crate::models::{HomeData, MediaDetails, TmdbListResponse};

const TMDB_BASE_URL: &str = "https://tmdb-proxy.margthus.workers.dev";

fn is_japanese_anime(item: &crate::models::MediaItem) -> bool {
    item.original_language.as_deref() == Some("ja") && item.genre_ids.contains(&16)
}

async fn fetch_list(client: &Client, url: &str) -> Result<TmdbListResponse, String> {
    let resp = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("Network error contacting TMDB proxy: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    resp.json::<TmdbListResponse>()
        .await
        .map_err(|e| format!("Failed to parse TMDB response: {e}"))
}

pub async fn get_home_data(client: &Client) -> Result<HomeData, String> {
    let trending_url = format!("{TMDB_BASE_URL}/trending/all/week");
    let movies_url = format!("{TMDB_BASE_URL}/movie/popular");
    let tv_url = format!("{TMDB_BASE_URL}/tv/popular");

    let (trending_res, movies_res, tv_res) = tokio::join!(
        fetch_list(client, &trending_url),
        fetch_list(client, &movies_url),
        fetch_list(client, &tv_url),
    );

    let trending = trending_res?
        .results
        .into_iter()
        .filter(|item| matches!(item.media_type.as_deref(), Some("movie") | Some("tv")))
        .collect();

    let popular_movies = movies_res?
        .results
        .into_iter()
        .filter(|item| !is_japanese_anime(item))
        .map(|mut item| {
            item.media_type = Some("movie".to_string());
            item
        })
        .collect();

    let popular_tv = tv_res?
        .results
        .into_iter()
        .filter(|item| !is_japanese_anime(item))
        .map(|mut item| {
            item.media_type = Some("tv".to_string());
            item
        })
        .collect();

    Ok(HomeData {
        trending,
        popular_movies,
        popular_tv,
    })
}

pub async fn discover_media(
    client: &Client,
    media_type: String,
    genre_id: Option<u32>,
    keyword_id: Option<u32>,
    sort_by: Option<String>,
    page: u32,
) -> Result<TmdbListResponse, String> {
    let page = page.max(1);
    let (endpoint, resolved_type, is_anime) = match media_type.as_str() {
        "movie" => ("/discover/movie", "movie", false),
        "tv" => ("/discover/tv", "tv", false),
        "anime" => ("/discover/tv", "tv", true),
        other => return Err(format!("Unsupported media_type: {other}")),
    };

    let tmdb_sort = match sort_by.as_deref().unwrap_or("popular") {
        "top_rated" => "vote_average.desc",
        "newest" => {
            if resolved_type == "movie" {
                "primary_release_date.desc"
            } else {
                "first_air_date.desc"
            }
        }
        "oldest" => {
            if resolved_type == "movie" {
                "primary_release_date.asc"
            } else {
                "first_air_date.asc"
            }
        }
        "most_voted" => "vote_count.desc",
        _ => "popularity.desc",
    };

    let mut params: Vec<(&str, String)> = vec![
        ("sort_by", tmdb_sort.to_string()),
        ("page", page.to_string()),
    ];

    if sort_by.as_deref() == Some("top_rated") {
        params.push(("vote_count.gte", "150".to_string()));
    }

    if is_anime {
        params.push(("with_original_language", "ja".to_string()));
        let genres = match genre_id {
            Some(g) if g != 16 => format!("16,{g}"),
            _ => "16".to_string(),
        };
        params.push(("with_genres", genres));
    } else if let Some(g) = genre_id {
        params.push(("with_genres", g.to_string()));
    }

    if let Some(k) = keyword_id {
        params.push(("with_keywords", k.to_string()));
    }

    let url = format!("{TMDB_BASE_URL}{endpoint}");
    let resp = client
        .get(&url)
        .query(&params)
        .send()
        .await
        .map_err(|e| format!("Network error discovering media: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut data = resp
        .json::<TmdbListResponse>()
        .await
        .map_err(|e| format!("Failed to parse discover response: {e}"))?;

    if !is_anime {
        data.results.retain(|item| !is_japanese_anime(item));
    }

    for item in &mut data.results {
        item.media_type = Some(resolved_type.to_string());
    }

    Ok(data)
}

pub async fn search_media(client: &Client, query: String) -> Result<TmdbListResponse, String> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return Ok(TmdbListResponse {
            page: 1,
            total_pages: 1,
            total_results: 0,
            results: vec![],
        });
    }

    let url = format!("{TMDB_BASE_URL}/search/multi");
    let resp = client
        .get(&url)
        .query(&[("query", trimmed), ("include_adult", "false")])
        .send()
        .await
        .map_err(|e| format!("Network error searching media: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut data = resp
        .json::<TmdbListResponse>()
        .await
        .map_err(|e| format!("Failed to parse search response: {e}"))?;

    data.results
        .retain(|item| matches!(item.media_type.as_deref(), Some("movie") | Some("tv")));

    Ok(data)
}

pub async fn get_details(
    client: &Client,
    media_type: String,
    id: u64,
) -> Result<MediaDetails, String> {
    let normalized = match media_type.as_str() {
        "movie" => "movie",
        "tv" | "anime" | "series" => "tv",
        other => return Err(format!("Unsupported media_type: {other}")),
    };

    let url = format!("{TMDB_BASE_URL}/{normalized}/{id}");
    let resp = client
        .get(&url)
        .query(&[
            ("append_to_response", "credits,videos,external_ids,images"),
            ("include_image_language", "null"),
        ])
        .send()
        .await
        .map_err(|e| format!("Network error fetching details: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("TMDB proxy returned HTTP {}", resp.status()));
    }

    let mut details = resp
        .json::<MediaDetails>()
        .await
        .map_err(|e| format!("Failed to parse media details: {e}"))?;

    details.media_type = Some(normalized.to_string());

    if details.imdb_id.is_none() {
        details.imdb_id = details
            .external_ids
            .as_ref()
            .and_then(|ext| ext.imdb_id.clone());
    }

    Ok(details)
}

from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

YOUTUBE_API_KEY = os.environ.get('YOUTUBE_API_KEY', '').strip()
TMDB_BEARER_TOKEN = os.environ.get('TMDB_BEARER_TOKEN', '').strip()

YT_BASE = "https://www.googleapis.com/youtube/v3"
TMDB_BASE = "https://api.themoviedb.org/3"

app = FastAPI(title="TrendReel API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ---------- Models ----------
class SavedSearch(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    query: str
    filters: Dict[str, Any] = {}
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ---------- YouTube helpers ----------
def yt_get(path: str, params: dict) -> dict:
    if not YOUTUBE_API_KEY:
        raise HTTPException(status_code=503, detail="YOUTUBE_API_KEY not configured")
    params = {**params, "key": YOUTUBE_API_KEY}
    r = requests.get(f"{YT_BASE}/{path}", params=params, timeout=15)
    if r.status_code != 200:
        logger.error(f"YouTube API {path} error {r.status_code}: {r.text}")
        raise HTTPException(status_code=r.status_code, detail=r.json() if r.text else "YouTube error")
    return r.json()


def enrich_with_stats(items: list) -> list:
    """Given search.list items, fetch statistics via videos.list and merge."""
    video_ids = [it["id"]["videoId"] for it in items if it.get("id", {}).get("videoId")]
    if not video_ids:
        return items
    stats_data = yt_get("videos", {
        "part": "statistics,contentDetails",
        "id": ",".join(video_ids),
        "maxResults": 50,
    })
    stats_by_id = {v["id"]: v for v in stats_data.get("items", [])}
    for it in items:
        vid = it.get("id", {}).get("videoId")
        if vid and vid in stats_by_id:
            it["statistics"] = stats_by_id[vid].get("statistics", {})
            it["contentDetails"] = stats_by_id[vid].get("contentDetails", {})
    return items


# ---------- YouTube endpoints ----------
@api_router.get("/youtube/search")
async def youtube_search(
    q: str = Query(...),
    max_results: int = Query(20, le=50),
    order: str = Query("viewCount"),  # relevance | date | viewCount | rating
    region_code: Optional[str] = Query(None),
    relevance_language: Optional[str] = Query(None),
    published_after: Optional[str] = Query(None),  # RFC3339
    published_before: Optional[str] = Query(None),
    channel_id: Optional[str] = Query(None),
    video_duration: Optional[str] = Query(None),  # any | short | medium | long
    video_category_id: Optional[str] = Query(None),
):
    params = {
        "part": "snippet",
        "q": q,
        "type": "video",
        "maxResults": max_results,
        "order": order,
    }
    if region_code:
        params["regionCode"] = region_code
    if relevance_language:
        params["relevanceLanguage"] = relevance_language
    if published_after:
        params["publishedAfter"] = published_after
    if published_before:
        params["publishedBefore"] = published_before
    if channel_id:
        params["channelId"] = channel_id
    if video_duration and video_duration != "any":
        params["videoDuration"] = video_duration
    if video_category_id:
        params["videoCategoryId"] = video_category_id

    data = yt_get("search", params)
    data["items"] = enrich_with_stats(data.get("items", []))
    return data


@api_router.get("/youtube/trending")
async def youtube_trending(
    region_code: str = Query("IN"),
    max_results: int = Query(20, le=50),
    video_category_id: Optional[str] = Query(None),
):
    params = {
        "part": "snippet,statistics,contentDetails",
        "chart": "mostPopular",
        "regionCode": region_code,
        "maxResults": max_results,
    }
    if video_category_id:
        params["videoCategoryId"] = video_category_id
    return yt_get("videos", params)


@api_router.get("/youtube/categories")
async def youtube_categories(region_code: str = Query("IN")):
    return yt_get("videoCategories", {"part": "snippet", "regionCode": region_code})


@api_router.get("/youtube/channel/resolve")
async def resolve_channel(handle_or_query: str = Query(...)):
    """Resolve a channel name/handle to a channelId."""
    # Try direct handle lookup first
    handle = handle_or_query.lstrip("@")
    try:
        data = yt_get("channels", {"part": "snippet,statistics,contentDetails", "forHandle": f"@{handle}"})
        if data.get("items"):
            return data
    except HTTPException:
        pass
    # Fallback: search
    search = yt_get("search", {"part": "snippet", "type": "channel", "q": handle_or_query, "maxResults": 5})
    return search


@api_router.get("/youtube/channel/{channel_id}/top")
async def channel_top_videos(
    channel_id: str,
    max_results: int = Query(20, le=50),
    published_after: Optional[str] = Query(None),
    published_before: Optional[str] = Query(None),
):
    params = {
        "part": "snippet",
        "channelId": channel_id,
        "type": "video",
        "order": "viewCount",
        "maxResults": max_results,
    }
    if published_after:
        params["publishedAfter"] = published_after
    if published_before:
        params["publishedBefore"] = published_before
    data = yt_get("search", params)
    data["items"] = enrich_with_stats(data.get("items", []))
    return data


# ---------- TMDB (with mock fallback) ----------
MOCK_MOVIES = [
    {"id": 101, "title": "Drishyam 2", "original_language": "hi", "release_date": "2022-11-18",
     "overview": "A gripping Hindi crime thriller sequel about a family concealing a dark secret.",
     "poster_path": "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500&q=80",
     "genre_ids": [80, 53, 18], "vote_average": 8.3, "popularity": 245.7, "media_type": "movie"},
    {"id": 102, "title": "Kahaani", "original_language": "hi", "release_date": "2012-03-09",
     "overview": "A pregnant woman's search for her missing husband unravels a shocking mystery in Kolkata.",
     "poster_path": "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=500&q=80",
     "genre_ids": [80, 53, 9648], "vote_average": 8.1, "popularity": 187.3, "media_type": "movie"},
    {"id": 103, "title": "Andhadhun", "original_language": "hi", "release_date": "2018-10-05",
     "overview": "A blind pianist gets tangled in a series of mysterious events after witnessing a murder.",
     "poster_path": "https://images.unsplash.com/photo-1518929458113-8e1c9e5c8b3b?w=500&q=80",
     "genre_ids": [80, 53, 35], "vote_average": 8.2, "popularity": 199.5, "media_type": "movie"},
    {"id": 104, "title": "Talaash", "original_language": "hi", "release_date": "2012-11-30",
     "overview": "A police officer investigating an accident finds himself drawn into a supernatural mystery.",
     "poster_path": "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500&q=80",
     "genre_ids": [80, 53, 9648], "vote_average": 7.3, "popularity": 132.1, "media_type": "movie"},
    {"id": 105, "title": "Article 15", "original_language": "hi", "release_date": "2019-06-28",
     "overview": "A police officer challenges caste-based crimes in rural India.",
     "poster_path": "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=500&q=80",
     "genre_ids": [80, 18], "vote_average": 8.1, "popularity": 156.4, "media_type": "movie"},
    {"id": 106, "title": "Gangs of Wasseypur", "original_language": "hi", "release_date": "2012-06-22",
     "overview": "A sprawling saga of revenge and rivalry between coal mafia families over generations.",
     "poster_path": "https://images.unsplash.com/photo-1478720568477-b0ac8e0e75a4?w=500&q=80",
     "genre_ids": [80, 18], "vote_average": 8.2, "popularity": 210.9, "media_type": "movie"},
    {"id": 107, "title": "Dune: Part Two", "original_language": "en", "release_date": "2024-03-01",
     "overview": "Paul Atreides unites with the Fremen to seek revenge against the conspirators who destroyed his family.",
     "poster_path": "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=500&q=80",
     "genre_ids": [878, 12], "vote_average": 8.4, "popularity": 512.3, "media_type": "movie"},
    {"id": 108, "title": "Oppenheimer", "original_language": "en", "release_date": "2023-07-19",
     "overview": "The story of American physicist J. Robert Oppenheimer and his role in the development of the atomic bomb.",
     "poster_path": "https://images.unsplash.com/photo-1608889825205-eebdb9fc5806?w=500&q=80",
     "genre_ids": [18, 36], "vote_average": 8.3, "popularity": 431.7, "media_type": "movie"},
    {"id": 109, "title": "RRR", "original_language": "te", "release_date": "2022-03-24",
     "overview": "A fictitious story about two legendary revolutionaries and their journey away from home.",
     "poster_path": "https://images.unsplash.com/photo-1533488765986-dfa2a9938fd1?w=500&q=80",
     "genre_ids": [28, 18], "vote_average": 8.0, "popularity": 389.2, "media_type": "movie"},
    {"id": 110, "title": "Jawan", "original_language": "hi", "release_date": "2023-09-07",
     "overview": "An action thriller about a prison warden fighting for the oppressed.",
     "poster_path": "https://images.unsplash.com/photo-1478720568477-b0ac8e0e75a4?w=500&q=80",
     "genre_ids": [28, 53], "vote_average": 7.3, "popularity": 298.6, "media_type": "movie"},
    {"id": 111, "title": "3 Idiots", "original_language": "hi", "release_date": "2009-12-25",
     "overview": "Two friends search for their long-lost companion in this coming-of-age comedy-drama.",
     "poster_path": "https://images.unsplash.com/photo-1512149673953-1e251807ec7c?w=500&q=80",
     "genre_ids": [35, 18], "vote_average": 8.4, "popularity": 267.8, "media_type": "movie"},
    {"id": 112, "title": "Sacred Games", "original_language": "hi", "release_date": "2018-07-06",
     "overview": "A Mumbai cop receives a call from a notorious gangster warning of an impending catastrophe.",
     "poster_path": "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=500&q=80",
     "genre_ids": [80, 18], "vote_average": 8.5, "popularity": 340.2, "media_type": "tv"},
    {"id": 113, "title": "Mirzapur", "original_language": "hi", "release_date": "2018-11-16",
     "overview": "A shocking incident at a wedding turns the fate of two brothers in the lawless heartland of Mirzapur.",
     "poster_path": "https://images.unsplash.com/photo-1594908900066-3f47337549d8?w=500&q=80",
     "genre_ids": [80, 18], "vote_average": 8.4, "popularity": 312.5, "media_type": "tv"},
    {"id": 114, "title": "Breaking Bad", "original_language": "en", "release_date": "2008-01-20",
     "overview": "A chemistry teacher turns to manufacturing meth to secure his family's future.",
     "poster_path": "https://images.unsplash.com/photo-1585951237318-9ea5e175b891?w=500&q=80",
     "genre_ids": [80, 18], "vote_average": 9.5, "popularity": 620.4, "media_type": "tv"},
    {"id": 115, "title": "Money Heist", "original_language": "es", "release_date": "2017-05-02",
     "overview": "Eight thieves take hostages inside the Royal Mint of Spain in a masterful heist.",
     "poster_path": "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500&q=80",
     "genre_ids": [80, 18], "vote_average": 8.3, "popularity": 480.1, "media_type": "tv"},
    {"id": 116, "title": "Delhi Crime", "original_language": "hi", "release_date": "2019-03-22",
     "overview": "Delhi Police investigates a brutal crime in the nation's capital.",
     "poster_path": "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=500&q=80",
     "genre_ids": [80, 18], "vote_average": 8.5, "popularity": 220.7, "media_type": "tv"},
    {"id": 117, "title": "Family Man", "original_language": "hi", "release_date": "2019-09-20",
     "overview": "A middle-class man secretly works as a top intelligence officer.",
     "poster_path": "https://images.unsplash.com/photo-1594908900066-3f47337549d8?w=500&q=80",
     "genre_ids": [28, 18, 53], "vote_average": 8.7, "popularity": 355.9, "media_type": "tv"},
    {"id": 118, "title": "Stranger Things", "original_language": "en", "release_date": "2016-07-15",
     "overview": "Kids in a small town face supernatural mysteries and government conspiracies.",
     "poster_path": "https://images.unsplash.com/photo-1478720568477-b0ac8e0e75a4?w=500&q=80",
     "genre_ids": [878, 18, 9648], "vote_average": 8.6, "popularity": 545.3, "media_type": "tv"},
    {"id": 119, "title": "Pathaan", "original_language": "hi", "release_date": "2023-01-25",
     "overview": "An exiled spy returns to save the country from a lethal terrorist.",
     "poster_path": "https://images.unsplash.com/photo-1533488765986-dfa2a9938fd1?w=500&q=80",
     "genre_ids": [28, 53], "vote_average": 6.5, "popularity": 275.4, "media_type": "movie"},
    {"id": 120, "title": "Barbie", "original_language": "en", "release_date": "2023-07-21",
     "overview": "Barbie suffers a crisis that leads her to question her world and her existence.",
     "poster_path": "https://images.unsplash.com/photo-1608889825205-eebdb9fc5806?w=500&q=80",
     "genre_ids": [35, 12], "vote_average": 7.0, "popularity": 398.5, "media_type": "movie"},
]

TMDB_GENRES = {
    28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
    99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
    27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Science Fiction",
    10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western"
}


def tmdb_get(path: str, params: dict) -> dict:
    if not TMDB_BEARER_TOKEN:
        return None
    headers = {"Authorization": f"Bearer {TMDB_BEARER_TOKEN}", "Accept": "application/json"}
    r = requests.get(f"{TMDB_BASE}{path}", params=params, headers=headers, timeout=15)
    if r.status_code != 200:
        logger.error(f"TMDB error {r.status_code}: {r.text}")
        return None
    return r.json()


@api_router.get("/tmdb/genres")
async def tmdb_genres(media_type: str = Query("movie")):
    if TMDB_BEARER_TOKEN:
        data = tmdb_get(f"/genre/{media_type}/list", {})
        if data:
            return data
    return {"genres": [{"id": k, "name": v} for k, v in TMDB_GENRES.items()]}


def _mock_discover(media_type: str, with_genres: Optional[str], language: Optional[str],
                   year: Optional[int], year_gte: Optional[int], year_lte: Optional[int],
                   sort_by: str) -> dict:
    items = [m for m in MOCK_MOVIES]
    if media_type in ("movie", "tv"):
        items = [m for m in items if m["media_type"] == media_type]
    if with_genres:
        wanted = {int(g) for g in with_genres.split(",") if g.strip().isdigit()}
        items = [m for m in items if wanted.intersection(set(m["genre_ids"]))]
    if language:
        items = [m for m in items if m["original_language"] == language]
    if year:
        items = [m for m in items if m["release_date"].startswith(str(year))]
    if year_gte:
        items = [m for m in items if int(m["release_date"][:4]) >= year_gte]
    if year_lte:
        items = [m for m in items if int(m["release_date"][:4]) <= year_lte]

    if sort_by.startswith("popularity"):
        items.sort(key=lambda m: m["popularity"], reverse=True)
    elif sort_by.startswith("vote_average"):
        items.sort(key=lambda m: m["vote_average"], reverse=True)
    elif sort_by.startswith("release_date"):
        items.sort(key=lambda m: m["release_date"], reverse=True)

    for m in items:
        m["genre_names"] = [TMDB_GENRES.get(g, "") for g in m["genre_ids"]]
    return {"page": 1, "results": items, "total_results": len(items), "total_pages": 1}


@api_router.get("/tmdb/discover")
async def tmdb_discover(
    media_type: str = Query("movie"),
    with_genres: Optional[str] = Query(None),
    language: Optional[str] = Query(None),  # original language (e.g., 'hi', 'en')
    year: Optional[int] = Query(None),
    year_gte: Optional[int] = Query(None),
    year_lte: Optional[int] = Query(None),
    sort_by: str = Query("popularity.desc"),
):
    if TMDB_BEARER_TOKEN:
        params = {"sort_by": sort_by, "page": 1, "include_adult": "false"}
        if with_genres:
            params["with_genres"] = with_genres
        if language:
            params["with_original_language"] = language
        if year and media_type == "movie":
            params["primary_release_year"] = year
        if year and media_type == "tv":
            params["first_air_date_year"] = year
        if year_gte:
            key = "primary_release_date.gte" if media_type == "movie" else "first_air_date.gte"
            params[key] = f"{year_gte}-01-01"
        if year_lte:
            key = "primary_release_date.lte" if media_type == "movie" else "first_air_date.lte"
            params[key] = f"{year_lte}-12-31"
        data = tmdb_get(f"/discover/{media_type}", params)
        if data:
            for r in data.get("results", []):
                r["media_type"] = media_type
                r["genre_names"] = [TMDB_GENRES.get(g, "") for g in r.get("genre_ids", [])]
                if r.get("poster_path") and not r["poster_path"].startswith("http"):
                    r["poster_path"] = f"https://image.tmdb.org/t/p/w500{r['poster_path']}"
            return data
    return _mock_discover(media_type, with_genres, language, year, year_gte, year_lte, sort_by)


@api_router.get("/tmdb/trending")
async def tmdb_trending(
    media_type: str = Query("all"),
    time_window: str = Query("week"),
):
    if TMDB_BEARER_TOKEN:
        data = tmdb_get(f"/trending/{media_type}/{time_window}", {})
        if data:
            for r in data.get("results", []):
                r["genre_names"] = [TMDB_GENRES.get(g, "") for g in r.get("genre_ids", [])]
                if r.get("poster_path") and not r["poster_path"].startswith("http"):
                    r["poster_path"] = f"https://image.tmdb.org/t/p/w500{r['poster_path']}"
            return data
    items = sorted(MOCK_MOVIES, key=lambda m: m["popularity"], reverse=True)
    if media_type != "all":
        items = [m for m in items if m["media_type"] == media_type]
    for m in items:
        m["genre_names"] = [TMDB_GENRES.get(g, "") for g in m["genre_ids"]]
    return {"page": 1, "results": items[:20], "total_results": len(items)}


@api_router.get("/tmdb/search")
async def tmdb_search(query: str = Query(...), language: Optional[str] = Query(None)):
    if TMDB_BEARER_TOKEN:
        params = {"query": query, "page": 1}
        data = tmdb_get("/search/multi", params)
        if data:
            for r in data.get("results", []):
                r["genre_names"] = [TMDB_GENRES.get(g, "") for g in r.get("genre_ids", [])]
                if r.get("poster_path") and not r["poster_path"].startswith("http"):
                    r["poster_path"] = f"https://image.tmdb.org/t/p/w500{r['poster_path']}"
            return data
    q = query.lower()
    items = [m for m in MOCK_MOVIES if q in m["title"].lower() or q in m["overview"].lower()]
    if language:
        items = [m for m in items if m["original_language"] == language]
    for m in items:
        m["genre_names"] = [TMDB_GENRES.get(g, "") for g in m["genre_ids"]]
    return {"page": 1, "results": items, "total_results": len(items)}


# ---------- Saved searches (bonus) ----------
@api_router.post("/searches", response_model=SavedSearch)
async def save_search(item: SavedSearch):
    await db.searches.insert_one(item.model_dump())
    return item


@api_router.get("/searches", response_model=List[SavedSearch])
async def list_searches():
    docs = await db.searches.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return docs


@api_router.get("/")
async def root():
    return {"message": "TrendReel API", "youtube_configured": bool(YOUTUBE_API_KEY),
            "tmdb_configured": bool(TMDB_BEARER_TOKEN)}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

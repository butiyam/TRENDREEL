# TrendReel — Product Requirements

## Problem Statement (verbatim)
"I want to make and app or web that helpful to creators or viewers to find out most watch content of specific channels or genre in timeline to watch out most trending content — for example want to search most watched crime thriller hindi movie"

## Personas
- **Viewers** — want to discover what's trending in a specific genre/language/time period.
- **Creators** — want to research what's breaking through on YouTube channels & across cinema.

## Core Requirements (stable)
- Search by keyword + genre + language + time period (day / week / month / year / all-time)
- Trending Timeline view across YouTube & TMDB
- Channel-specific most-watched browser (YouTube by handle/name)
- Public access — no authentication
- Cinematic dark theme, editorial typography, no AI-slop

## Architecture
- **Backend**: FastAPI (`/app/backend/server.py`), MongoDB (Motor). All routes `/api/*`.
  - YouTube endpoints: `/api/youtube/{search,trending,categories,channel/resolve,channel/{id}/top}` — real API via YOUTUBE_API_KEY
  - TMDB endpoints: `/api/tmdb/{genres,discover,trending,search}` — auto-fallback to curated mock data when TMDB_BEARER_TOKEN empty
- **Frontend**: React + Tailwind + shadcn/ui + framer-motion. Home at `/`.
  - Components: Header, HeroSearch, TimelineTabs, FilterBar, VideoCard, MovieCard, ChannelExplorer.

## Implemented (2026-02-10)
- [x] Cinematic dark UI with Bebas Neue/Space Grotesk/DM Sans + grain overlay + red accent (#E50914)
- [x] Hero search + genre / language / region filters + timeline tabs
- [x] Movies & TV tab with movie/TV switch
- [x] YouTube tab with region filter
- [x] Trending Timeline (auto-loads on mount)
- [x] Channel Explorer (@handle → top videos in timeframe)
- [x] Backend proxy for YouTube (real) + TMDB (mock fallback)
- [x] End-to-end tested — all critical flows pass

## Backlog
- **P1**: Plug in real TMDB bearer token; add TMDB region / watch-provider filter
- **P1**: Persist recent searches per session (MongoDB, no auth via session id)
- **P2**: Detail modal for movies/videos (cast, trailer inline)
- **P2**: Compare-genre mode (side-by-side trending across two genres)
- **P2**: Share/embed a trending list as a public read-only link (viral loop)
- **P3**: Auth + personal watchlists

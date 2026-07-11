import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Film, Youtube, Tv } from "lucide-react";
import Header from "@/components/Header";
import HeroSearch from "@/components/HeroSearch";
import TimelineTabs from "@/components/TimelineTabs";
import FilterBar from "@/components/FilterBar";
import VideoCard from "@/components/VideoCard";
import MovieCard from "@/components/MovieCard";
import ChannelExplorer from "@/components/ChannelExplorer";
import { api, periodRange, yearRangeFromPeriod } from "@/lib/api";

const TABS = [
  { id: "movies", label: "Movies & TV", icon: Film },
  { id: "youtube", label: "YouTube", icon: Youtube },
];

export default function Home() {
  const [tab, setTab] = useState("movies");
  const [query, setQuery] = useState("");
  const [period, setPeriod] = useState("year");
  const [genre, setGenre] = useState("any");
  const [lang, setLang] = useState("any");
  const [region, setRegion] = useState("IN");
  const [duration, setDuration] = useState("long"); // any | short | medium | long — default to movie-length
  const [mediaType, setMediaType] = useState("movie"); // movie | tv (movies tab)

  const [movies, setMovies] = useState([]);
  const [videos, setVideos] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [trendingVideos, setTrendingVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  // Load trending on mount / period change
  useEffect(() => {
    const load = async () => {
      try {
        const tw = period === "day" ? "day" : "week";
        const [mv, yt] = await Promise.all([
          api.get(`/tmdb/trending`, { params: { media_type: "all", time_window: tw } }),
          api.get(`/youtube/trending`, { params: { region_code: region === "any" ? "IN" : region, max_results: 12 } }),
        ]);
        setTrendingMovies(mv.data.results || []);
        setTrendingVideos(yt.data.items || []);
      } catch (e) {
        console.error(e);
      } finally {
        setInitialLoad(false);
      }
    };
    load();
  }, [period, region]);

  const runSearch = async () => {
    if (!query.trim() && genre === "any" && lang === "any") {
      toast("Type something or pick a genre/language.");
      return;
    }
    setLoading(true);
    try {
      if (tab === "movies") {
        const params = { media_type: mediaType, sort_by: "popularity.desc" };
        if (genre !== "any") params.with_genres = genre;
        if (lang !== "any") params.language = lang;
        const yr = yearRangeFromPeriod(period);
        Object.assign(params, yr);

        // If query is present, prefer /tmdb/search then filter locally
        if (query.trim()) {
          const { data } = await api.get(`/tmdb/search`, { params: { query, language: lang !== "any" ? lang : undefined } });
          let results = data.results || [];
          if (genre !== "any") results = results.filter((r) => (r.genre_ids || []).includes(Number(genre)));
          if (mediaType && data.results?.[0]?.media_type) {
            results = results.filter((r) => !r.media_type || r.media_type === mediaType || r.media_type === "movie" || r.media_type === "tv");
          }
          setMovies(results);
        } else {
          const { data } = await api.get(`/tmdb/discover`, { params });
          setMovies(data.results || []);
        }
      } else {
        // YouTube: prepend genre keyword to query since YT search is text-based
        const GENRE_LABELS = { "28": "action", "12": "adventure", "16": "animation", "35": "comedy",
          "80": "crime", "99": "documentary", "18": "drama", "14": "fantasy", "27": "horror",
          "9648": "mystery", "10749": "romance", "878": "sci-fi", "53": "thriller" };
        const genreKw = genre !== "any" ? GENRE_LABELS[genre] : "";
        const baseQ = query.trim() || "movie";
        const finalQ = genreKw ? `${genreKw} ${baseQ}` : baseQ;
        const params = { q: finalQ, max_results: 24, order: "viewCount" };
        if (region !== "any") params.region_code = region;
        if (lang !== "any") params.relevance_language = lang;
        if (duration && duration !== "any") params.video_duration = duration;
        const range = periodRange(period);
        if (range.after) params.published_after = range.after;
        if (range.before) params.published_before = range.before;
        const { data } = await api.get(`/youtube/search`, { params });
        setVideos(data.items || []);
      }
    } catch (e) {
      console.error(e);
      toast.error(e?.response?.data?.detail?.error?.message || "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  const hasResults = useMemo(() => (tab === "movies" ? movies.length > 0 : videos.length > 0), [tab, movies, videos]);

  return (
    <div className="grain relative">
      <Header />

      <HeroSearch value={query} onChange={setQuery} onSearch={runSearch} loading={loading} />

      <main className="relative z-10 mx-auto max-w-screen-2xl px-6 pb-24 md:px-10">
        {/* Timeline + tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <TimelineTabs value={period} onChange={setPeriod} />
          <div data-testid="mode-tabs" className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1.5 backdrop-blur-md">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  data-testid={`mode-tab-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`no-transform-transition flex items-center gap-2 rounded-full px-4 py-1.5 font-label ${
                    active ? "bg-[#E50914] text-white shadow-[0_0_20px_rgba(229,9,20,0.4)]" : "text-neutral-400 hover:text-white"
                  }`}
                >
                  <Icon size={14} /> {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {tab === "movies" && (
          <div className="mt-4 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1">
            {[{ id: "movie", label: "Movies", icon: Film }, { id: "tv", label: "TV Shows", icon: Tv }].map((t) => {
              const Icon = t.icon;
              const active = mediaType === t.id;
              return (
                <button
                  key={t.id}
                  data-testid={`media-type-${t.id}`}
                  onClick={() => setMediaType(t.id)}
                  className={`no-transform-transition flex items-center gap-2 rounded-full px-4 py-1.5 font-label ${
                    active ? "bg-white text-black" : "text-neutral-400 hover:text-white"
                  }`}
                >
                  <Icon size={14} /> {t.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6">
          <FilterBar
            genre={genre} setGenre={setGenre}
            lang={lang} setLang={setLang}
            region={region} setRegion={setRegion}
            duration={duration} setDuration={setDuration}
            mode={tab}
          />
        </div>

        {/* Search Results */}
        <AnimatePresence>
          {hasResults && (
            <motion.section
              key="results"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-10"
            >
              <div className="mb-5 flex items-baseline justify-between">
                <h2 className="font-display text-4xl md:text-5xl tracking-tight text-white">Your results</h2>
                <div className="font-label text-neutral-500">
                  Sorted by popularity · {period === "all" ? "all time" : `past ${period}`}
                </div>
              </div>
              {tab === "movies" ? (
                <div data-testid="movies-results-grid" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {movies.map((m, i) => <MovieCard key={m.id} item={m} rank={i + 1} />)}
                </div>
              ) : (
                <div data-testid="videos-results-grid" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {videos.map((v, i) => <VideoCard key={v.id?.videoId || i} item={v} rank={i + 1} />)}
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {loading && (
          <div className="mt-10 flex items-center gap-3 text-neutral-400">
            <Loader2 className="animate-spin" size={18} /> Curating trending picks…
          </div>
        )}

        {/* Trending Timeline */}
        <section id="trending" className="mt-16">
          <div className="mb-5 flex items-baseline justify-between">
            <div>
              <div className="font-label text-neutral-500">Trending Timeline</div>
              <h2 className="font-display text-4xl md:text-5xl tracking-tight text-white">
                {tab === "movies" ? "Films & shows crossing" : "Videos breaking through"} — {period === "day" ? "today" : period === "week" ? "this week" : period === "month" ? "this month" : period === "year" ? "this year" : "all time"}
              </h2>
            </div>
          </div>

          {initialLoad ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[2/3] animate-pulse rounded-2xl bg-neutral-900/60" />
              ))}
            </div>
          ) : tab === "movies" ? (
            <div data-testid="trending-movies-grid" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {trendingMovies.map((m, i) => <MovieCard key={m.id} item={m} rank={i + 1} />)}
            </div>
          ) : (
            <div data-testid="trending-videos-grid" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {trendingVideos.map((v, i) => <VideoCard key={v.id?.videoId || v.id || i} item={{ ...v, id: { videoId: v.id?.videoId || v.id } }} rank={i + 1} />)}
            </div>
          )}
        </section>

        {/* Channel Explorer */}
        <ChannelExplorer period={period} />

        <footer className="mt-20 border-t border-white/5 pt-8 pb-4 text-center font-label text-neutral-600">
          TrendReel · Powered by YouTube Data API v3 + TMDB
        </footer>
      </main>
    </div>
  );
}

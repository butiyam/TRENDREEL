import React from "react";
import { motion } from "framer-motion";
import { Star, TrendingUp } from "lucide-react";

const langMap = { hi: "Hindi", en: "English", ta: "Tamil", te: "Telugu", ml: "Malayalam", kn: "Kannada",
  bn: "Bengali", mr: "Marathi", pa: "Punjabi", es: "Spanish", ko: "Korean", ja: "Japanese", fr: "French" };

export default function MovieCard({ item, rank }) {
  const title = item.title || item.name;
  const date = item.release_date || item.first_air_date;
  const year = date ? String(date).slice(0, 4) : "";
  const poster = item.poster_path && (item.poster_path.startsWith("http") ? item.poster_path : `https://image.tmdb.org/t/p/w500${item.poster_path}`);
  const genres = (item.genre_names || []).filter(Boolean).slice(0, 2);
  const lang = langMap[item.original_language] || item.original_language;

  return (
    <motion.div
      data-testid={`movie-card-${item.id}`}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="group relative overflow-hidden rounded-2xl border border-white/5 bg-[#0A0A0A] hover:border-white/20 no-transform-transition"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-neutral-900">
        {poster ? (
          <img src={poster} alt={title} loading="lazy" className="h-full w-full object-cover opacity-95 group-hover:opacity-100" />
        ) : (
          <div className="flex h-full items-center justify-center text-neutral-700 font-display text-6xl">{title?.[0]}</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent opacity-90 group-hover:opacity-100" />

        {rank != null && (
          <div className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 font-label text-white backdrop-blur-md">
            #{rank}
          </div>
        )}
        {item.vote_average > 0 && (
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 font-label text-amber-400 backdrop-blur-md">
            <Star size={12} className="fill-amber-400" /> {Number(item.vote_average).toFixed(1)}
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="mb-2 flex items-center gap-2 font-label text-neutral-400">
            {year && <span data-testid={`movie-year-${item.id}`}>{year}</span>}
            {lang && <span>· {lang}</span>}
            {item.media_type && <span>· {item.media_type === "tv" ? "TV" : "MOVIE"}</span>}
          </div>
          <h3 className="font-display text-2xl leading-tight text-white drop-shadow-lg">{title}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {genres.map((g) => (
              <span key={g} className="rounded-full border border-white/20 bg-white/5 px-2 py-0.5 text-xs text-white/80">
                {g}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="hidden md:block p-4">
        <p className="clamp-3 text-sm text-neutral-400">{item.overview}</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-neutral-500">
          <TrendingUp size={12} /> Popularity {Number(item.popularity || 0).toFixed(0)}
        </div>
      </div>
    </motion.div>
  );
}

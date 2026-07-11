import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const GENRES = [
  { id: "any", label: "Any genre" },
  { id: "28", label: "Action" },
  { id: "12", label: "Adventure" },
  { id: "16", label: "Animation" },
  { id: "35", label: "Comedy" },
  { id: "80", label: "Crime" },
  { id: "99", label: "Documentary" },
  { id: "18", label: "Drama" },
  { id: "14", label: "Fantasy" },
  { id: "27", label: "Horror" },
  { id: "9648", label: "Mystery" },
  { id: "10749", label: "Romance" },
  { id: "878", label: "Sci-Fi" },
  { id: "53", label: "Thriller" },
];

const LANGS = [
  { id: "any", label: "Any language" },
  { id: "hi", label: "Hindi" },
  { id: "en", label: "English" },
  { id: "ta", label: "Tamil" },
  { id: "te", label: "Telugu" },
  { id: "ml", label: "Malayalam" },
  { id: "kn", label: "Kannada" },
  { id: "bn", label: "Bengali" },
  { id: "mr", label: "Marathi" },
  { id: "pa", label: "Punjabi" },
  { id: "es", label: "Spanish" },
  { id: "ko", label: "Korean" },
  { id: "ja", label: "Japanese" },
  { id: "fr", label: "French" },
];

const YT_REGIONS = [
  { id: "any", label: "Any region" },
  { id: "IN", label: "India" },
  { id: "US", label: "United States" },
  { id: "GB", label: "United Kingdom" },
  { id: "JP", label: "Japan" },
  { id: "KR", label: "South Korea" },
  { id: "DE", label: "Germany" },
  { id: "BR", label: "Brazil" },
];

const YT_DURATIONS = [
  { id: "any", label: "Any duration" },
  { id: "short", label: "Shorts (<4 min)" },
  { id: "medium", label: "Videos (4–20 min)" },
  { id: "long", label: "Movies / Long-form (>20 min)" },
];

export default function FilterBar({ genre, setGenre, lang, setLang, region, setRegion, duration, setDuration, mode }) {
  return (
    <div
      data-testid="filter-bar"
      className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#0A0A0A] p-4"
    >
      <span className="font-label text-neutral-500 mr-2">Filters</span>

      {(mode === "movies" || mode === "youtube") && (
        <Select value={genre} onValueChange={setGenre}>
          <SelectTrigger data-testid="filter-genre" className="w-44 border-white/10 bg-black text-white">
            <SelectValue placeholder="Genre" />
          </SelectTrigger>
          <SelectContent className="border-white/10 bg-[#0A0A0A] text-white">
            {GENRES.map((g) => (
              <SelectItem key={g.id} value={g.id} className="focus:bg-white/10">{g.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select value={lang} onValueChange={setLang}>
        <SelectTrigger data-testid="filter-language" className="w-44 border-white/10 bg-black text-white">
          <SelectValue placeholder="Language" />
        </SelectTrigger>
        <SelectContent className="border-white/10 bg-[#0A0A0A] text-white">
          {LANGS.map((g) => (
            <SelectItem key={g.id} value={g.id} className="focus:bg-white/10">{g.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {mode === "youtube" && (
        <Select value={region} onValueChange={setRegion}>
          <SelectTrigger data-testid="filter-region" className="w-44 border-white/10 bg-black text-white">
            <SelectValue placeholder="Region" />
          </SelectTrigger>
          <SelectContent className="border-white/10 bg-[#0A0A0A] text-white">
            {YT_REGIONS.map((g) => (
              <SelectItem key={g.id} value={g.id} className="focus:bg-white/10">{g.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {mode === "youtube" && (
        <Select value={duration} onValueChange={setDuration}>
          <SelectTrigger data-testid="filter-duration" className="w-56 border-white/10 bg-black text-white">
            <SelectValue placeholder="Content type" />
          </SelectTrigger>
          <SelectContent className="border-white/10 bg-[#0A0A0A] text-white">
            {YT_DURATIONS.map((g) => (
              <SelectItem key={g.id} value={g.id} className="focus:bg-white/10">{g.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {mode === "movies" && (
        <div data-testid="filter-region" className="hidden" aria-hidden="true" />
      )}
    </div>
  );
}

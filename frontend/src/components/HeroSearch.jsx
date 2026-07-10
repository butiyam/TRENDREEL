import React from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HeroSearch({ value, onChange, onSearch, loading }) {
  return (
    <section className="relative overflow-hidden">
      <div className="spotlight absolute inset-0" />
      <div className="relative mx-auto max-w-screen-2xl px-6 pt-16 pb-10 md:px-10 md:pt-24 md:pb-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl"
        >
          <div className="font-label text-[#E50914] mb-4" data-testid="hero-tagline">Most watched · By timeline</div>
          <h1 className="font-display text-5xl md:text-7xl leading-[0.9] tracking-tight text-white">
            Find what the world is<br />
            <span className="italic text-neutral-400">actually</span> watching.
          </h1>
          <p className="mt-5 max-w-2xl font-body text-neutral-400 md:text-lg">
            Search across YouTube and cinema by genre, language and time period. E.g. try
            <span className="mx-1 rounded-md bg-white/5 px-2 py-0.5 text-white">crime thriller hindi 2023</span>
            and see what actually broke through.
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          onSubmit={(e) => { e.preventDefault(); onSearch(); }}
          className="relative mt-10 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/60 p-2 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] focus-within:border-[#E50914]/60 focus-within:ring-2 focus-within:ring-[#E50914]/20 no-transform-transition"
        >
          <div className="flex items-center pl-4 text-neutral-500">
            <Search size={22} />
          </div>
          <input
            data-testid="hero-search-input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder='e.g. "crime thriller hindi movie"'
            className="min-w-0 flex-1 bg-transparent px-3 py-4 text-lg text-white placeholder:text-neutral-600 focus:outline-none md:text-xl"
          />
          <Button
            data-testid="hero-search-button"
            type="submit"
            disabled={loading}
            className="h-12 rounded-xl bg-[#E50914] px-6 text-base font-semibold text-white hover:bg-[#B20710] no-transform-transition"
          >
            {loading ? "Searching…" : "Search"}
          </Button>
        </motion.form>
      </div>
    </section>
  );
}

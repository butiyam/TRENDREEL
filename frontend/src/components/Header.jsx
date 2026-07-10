import React from "react";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";

export default function Header() {
  return (
    <header data-testid="app-header" className="relative z-20 w-full border-b border-white/5 bg-black/30 backdrop-blur-xl">
      <div className="mx-auto flex max-w-screen-2xl items-center justify-between px-6 py-5 md:px-10">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#E50914] text-white shadow-[0_0_24px_rgba(229,9,20,0.5)]">
            <Flame size={18} strokeWidth={2.5} />
          </div>
          <div className="leading-none">
            <div className="font-display text-2xl tracking-wider text-white">TRENDREEL</div>
            <div className="font-label text-neutral-500">Most-watched, timelined.</div>
          </div>
        </motion.div>

        <nav className="hidden items-center gap-6 md:flex">
          <a href="#trending" className="font-label text-neutral-400 hover:text-white transition-colors" data-testid="nav-trending">Trending</a>
          <a href="#channels" className="font-label text-neutral-400 hover:text-white transition-colors" data-testid="nav-channels">Channels</a>
          <a href="#movies" className="font-label text-neutral-400 hover:text-white transition-colors" data-testid="nav-movies">Movies</a>
        </nav>
      </div>
    </header>
  );
}

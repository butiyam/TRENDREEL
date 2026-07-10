import React from "react";
import { motion } from "framer-motion";
import { Eye, ThumbsUp, ExternalLink } from "lucide-react";
import { formatCount } from "@/lib/api";

export default function VideoCard({ item, rank }) {
  const videoId = item?.id?.videoId || item?.id;
  const snip = item.snippet || {};
  const stats = item.statistics || {};
  const thumb = snip.thumbnails?.maxres?.url || snip.thumbnails?.high?.url || snip.thumbnails?.medium?.url;
  const url = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <motion.a
      data-testid={`video-card-${videoId}`}
      href={url}
      target="_blank"
      rel="noreferrer"
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="group relative block overflow-hidden rounded-2xl border border-white/5 bg-[#0A0A0A] hover:border-white/20 no-transform-transition"
    >
      <div className="relative aspect-video overflow-hidden bg-black">
        {thumb && (
          <img src={thumb} alt={snip.title} className="h-full w-full object-cover opacity-90 group-hover:opacity-100" loading="lazy" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        {rank != null && (
          <div className="absolute left-3 top-3 rounded-md bg-black/70 px-2 py-1 font-label text-white backdrop-blur-md">
            #{rank}
          </div>
        )}
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-[#E50914]/90 px-2 py-1 font-label text-white shadow-[0_0_16px_rgba(229,9,20,0.4)]">
          <Eye size={12} /> {formatCount(stats.viewCount)}
        </div>
      </div>
      <div className="p-4">
        <h3 className="clamp-2 font-heading text-base font-semibold text-white">{snip.title}</h3>
        <div className="mt-2 flex items-center justify-between">
          <div className="clamp-2 text-sm text-neutral-400">{snip.channelTitle}</div>
          <div className="flex items-center gap-3 text-xs text-neutral-500">
            {stats.likeCount && (
              <span className="flex items-center gap-1"><ThumbsUp size={12} /> {formatCount(stats.likeCount)}</span>
            )}
            <ExternalLink size={14} className="text-neutral-500 group-hover:text-white no-transform-transition" />
          </div>
        </div>
      </div>
    </motion.a>
  );
}

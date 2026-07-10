import React, { useState } from "react";
import { toast } from "sonner";
import { Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, formatCount, periodRange } from "@/lib/api";
import VideoCard from "@/components/VideoCard";

export default function ChannelExplorer({ period }) {
  const [q, setQ] = useState("");
  const [channels, setChannels] = useState([]);
  const [selected, setSelected] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);

  const resolve = async () => {
    if (!q.trim()) return;
    try {
      setLoading(true);
      setVideos([]);
      const { data } = await api.get(`/youtube/channel/resolve`, { params: { handle_or_query: q } });
      const items = data.items || [];
      setChannels(items);
      if (items.length === 0) toast("No channels found for that query.");
    } catch {
      toast.error("Channel lookup failed.");
    } finally {
      setLoading(false);
    }
  };

  const loadTop = async (ch) => {
    const channelId = ch.id?.channelId || ch.id;
    setSelected(ch);
    try {
      setLoading(true);
      const range = periodRange(period);
      const params = { max_results: 12 };
      if (range.after) params.published_after = range.after;
      if (range.before) params.published_before = range.before;
      const { data } = await api.get(`/youtube/channel/${channelId}/top`, { params });
      setVideos(data.items || []);
    } catch {
      toast.error("Failed to load channel videos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="channels" className="mt-14">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <div className="font-label text-neutral-500">Channel-Specific</div>
          <h2 className="font-display text-4xl md:text-5xl tracking-tight text-white">Explore a channel’s hits</h2>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5">
        <form
          onSubmit={(e) => { e.preventDefault(); resolve(); }}
          className="flex flex-wrap items-center gap-3"
        >
          <div className="flex flex-1 min-w-[240px] items-center gap-2 rounded-xl border border-white/10 bg-black px-4 py-3">
            <Users size={16} className="text-neutral-500" />
            <input
              data-testid="channel-input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Channel name or @handle (e.g., @mrbeast)"
              className="min-w-0 flex-1 bg-transparent text-white placeholder:text-neutral-600 focus:outline-none"
            />
          </div>
          <Button
            data-testid="channel-lookup-button"
            type="submit"
            disabled={loading}
            className="h-11 rounded-xl bg-white text-black hover:bg-neutral-200 no-transform-transition"
          >
            <Search size={16} className="mr-2" /> Find
          </Button>
        </form>

        {channels.length > 0 && (
          <div data-testid="channel-results" className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {channels.slice(0, 6).map((ch) => {
              const id = ch.id?.channelId || ch.id;
              const snip = ch.snippet || {};
              const thumb = snip.thumbnails?.high?.url || snip.thumbnails?.default?.url;
              const stats = ch.statistics || {};
              const active = (selected?.id?.channelId || selected?.id) === id;
              return (
                <button
                  key={id}
                  data-testid={`channel-result-${id}`}
                  onClick={() => loadTop(ch)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left no-transform-transition ${
                    active ? "border-[#E50914]/60 bg-[#E50914]/10" : "border-white/10 bg-black hover:border-white/30"
                  }`}
                >
                  {thumb && <img src={thumb} alt="" className="h-12 w-12 rounded-full object-cover" />}
                  <div className="min-w-0">
                    <div className="clamp-2 font-heading text-white">{snip.title}</div>
                    {stats.subscriberCount && (
                      <div className="text-xs text-neutral-500">{formatCount(stats.subscriberCount)} subscribers</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div className="mt-8">
          <h3 className="font-heading text-xl text-white mb-4">
            Top videos in <span className="text-[#E50914]">{period === "all" ? "all time" : `this ${period}`}</span>
          </h3>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {videos.map((v, i) => (
              <VideoCard key={v.id?.videoId || i} item={v} rank={i + 1} />
            ))}
          </div>
          {videos.length === 0 && !loading && (
            <div className="text-neutral-500 font-body">No videos found in this timeframe. Try a wider period.</div>
          )}
        </div>
      )}
    </section>
  );
}

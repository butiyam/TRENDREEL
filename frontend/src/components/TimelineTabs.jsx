import React from "react";

const OPTIONS = [
  { key: "day", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "year", label: "This Year" },
  { key: "all", label: "All Time" },
];

export default function TimelineTabs({ value, onChange }) {
  return (
    <div
      data-testid="timeline-tabs"
      className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1.5 backdrop-blur-md"
    >
      {OPTIONS.map((o) => {
        const active = value === o.key;
        return (
          <button
            key={o.key}
            data-testid={`timeline-tab-${o.key}`}
            onClick={() => onChange(o.key)}
            className={`no-transform-transition rounded-full px-4 py-1.5 font-label ${
              active
                ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.15)]"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

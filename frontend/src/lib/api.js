import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API, timeout: 20000 });

export const formatCount = (n) => {
  const num = Number(n || 0);
  if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "B";
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(num);
};

// Timeline period → RFC3339 range
export const periodRange = (period) => {
  const now = new Date();
  const before = now.toISOString();
  const d = new Date();
  if (period === "day") d.setDate(now.getDate() - 1);
  else if (period === "week") d.setDate(now.getDate() - 7);
  else if (period === "month") d.setMonth(now.getMonth() - 1);
  else if (period === "year") d.setFullYear(now.getFullYear() - 1);
  else return { after: null, before: null };
  return { after: d.toISOString(), before };
};

export const yearRangeFromPeriod = (period) => {
  // Note: for movies/TV, timeline period only trims the range when user picks
  // a very recent window; otherwise we keep it wide so genre+language searches
  // return meaningful results across the catalog.
  const now = new Date();
  const y = now.getFullYear();
  if (period === "day" || period === "week") return { year_gte: y - 1 };
  return {};
};

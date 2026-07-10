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
  const now = new Date();
  const y = now.getFullYear();
  // Movies/TV timeline: narrow year range for recent windows, wide for "year", none for "all"
  if (period === "day" || period === "week" || period === "month") return { year_gte: y };
  if (period === "year") return { year_gte: y - 1 };
  return {};
};

import googleTrends from "google-trends-api";
import { TRENDS_PAIRS } from "./data/trendsPairs.js";

const cache = new Map();
const CACHE_TTL = 1000 * 60 * 60 * 24;

async function fetchTrendsWinner(termA, termB) {
  const key = `${termA}|${termB}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL) {
    return cached.winner;
  }

  try {
    const raw = await googleTrends.interestOverTime({
      keyword: [termA, termB],
      startTime: new Date(Date.now() - 1000 * 60 * 60 * 24 * 365),
      geo: "",
    });

    const parsed = JSON.parse(raw);
    const timeline = parsed.default?.timelineData ?? [];
    let sumA = 0;
    let sumB = 0;

    for (const point of timeline) {
      sumA += point.value[0] ?? 0;
      sumB += point.value[1] ?? 0;
    }

    const winner = sumA >= sumB ? "A" : "B";
    cache.set(key, { winner, at: Date.now() });
    return winner;
  } catch {
    const fallback = TRENDS_PAIRS.find(
      (p) =>
        (p.termA === termA && p.termB === termB) ||
        (p.termA === termB && p.termB === termA)
    );
    if (fallback) {
      if (fallback.termA === termA) return fallback.winner;
      return fallback.winner === "A" ? "B" : "A";
    }
    return Math.random() > 0.5 ? "A" : "B";
  }
}

export async function resolveTrendsRound(pair) {
  const winner = await fetchTrendsWinner(pair.termA, pair.termB);
  return { ...pair, winner, source: cache.has(`${pair.termA}|${pair.termB}`) ? "live" : "fallback" };
}

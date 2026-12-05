import type { ManagedGame } from "@/features/game-management/types";
import { createRng } from "@/lib/utils";
import type {
  DailyGameMetric,
  DateRangePreset,
  GamePerformanceSummary,
  GameStatusFilter,
  TimeGranularity,
} from "./types";

interface GameBaseline {
  dailyPlays: number;
  dailyPlayers: number;
  avgSeconds: number;
  dailyFavorites: number;
  growthSlope: number; // positive = growing over 90d, negative = softening
}

const BUILTIN_BASELINES: Record<string, GameBaseline> = {
  "neon-overdrive": { dailyPlays: 640, dailyPlayers: 215, avgSeconds: 410, dailyFavorites: 18, growthSlope: 0.24 },
  "pharaohs-fortune": { dailyPlays: 560, dailyPlayers: 192, avgSeconds: 465, dailyFavorites: 15, growthSlope: 0.14 },
  "atlantis-cascade": { dailyPlays: 470, dailyPlayers: 164, avgSeconds: 385, dailyFavorites: 13, growthSlope: 0.18 },
  roulette: { dailyPlays: 430, dailyPlayers: 148, avgSeconds: 520, dailyFavorites: 12, growthSlope: 0.11 },
  skyfall: { dailyPlays: 390, dailyPlayers: 136, avgSeconds: 295, dailyFavorites: 14, growthSlope: 0.28 },
  "tiger-clash": { dailyPlays: 310, dailyPlayers: 112, avgSeconds: 260, dailyFavorites: 9, growthSlope: -0.06 },
  "hi-lo": { dailyPlays: 340, dailyPlayers: 124, avgSeconds: 280, dailyFavorites: 11, growthSlope: 0.22 },
};

const TOTAL_HISTORY_DAYS = 180; // supports 90d + 90d previous comparison window + custom ranges

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function formatUtcDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function shiftUtcDay(dayStr: string, deltaDays: number): string {
  const [y, m, d] = dayStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return formatUtcDay(dt);
}

export function resolveDateWindow(
  preset: DateRangePreset,
  customFrom: string,
  customTo: string,
  todayStr: string,
): { from: string; to: string; days: number } {
  if (preset === "today") return { from: todayStr, to: todayStr, days: 1 };
  if (preset === "7d") return { from: shiftUtcDay(todayStr, -6), to: todayStr, days: 7 };
  if (preset === "30d") return { from: shiftUtcDay(todayStr, -29), to: todayStr, days: 30 };
  if (preset === "90d") return { from: shiftUtcDay(todayStr, -89), to: todayStr, days: 90 };

  const rawFrom = customFrom || shiftUtcDay(todayStr, -29);
  const rawTo = customTo || todayStr;
  const from = rawFrom <= rawTo ? rawFrom : rawTo;
  const to = rawFrom <= rawTo ? rawTo : rawFrom;
  const diffMs = new Date(`${to}T00:00:00.000Z`).getTime() - new Date(`${from}T00:00:00.000Z`).getTime();
  const days = Math.max(1, Math.round(diffMs / 86_400_000) + 1);
  return { from, to, days };
}

export function gameStatusOf(g: ManagedGame): { key: Exclude<GameStatusFilter, "all">; label: string } {
  if (g.publishing.maintenance) return { key: "maintenance", label: "Maintenance" };
  if (g.publishing.status === "published") return { key: "published", label: "Published" };
  if (g.publishing.status === "unpublished") return { key: "unpublished", label: "Unpublished" };
  return { key: "draft", label: "Draft" };
}

function baselineFor(g: ManagedGame): GameBaseline {
  if (BUILTIN_BASELINES[g.id]) return BUILTIN_BASELINES[g.id];
  if (g.publishing.status !== "published") {
    return { dailyPlays: 0, dailyPlayers: 0, avgSeconds: 0, dailyFavorites: 0, growthSlope: 0 };
  }
  const seed = hashString(g.id);
  return {
    dailyPlays: 140 + (seed % 180),
    dailyPlayers: 45 + (seed % 70),
    avgSeconds: 240 + (seed % 220),
    dailyFavorites: 4 + (seed % 8),
    growthSlope: 0.12,
  };
}

/**
 * Generates deterministic daily records for the past `TOTAL_HISTORY_DAYS` ending on `todayStr`.
 * Same `(gameId, date)` always yields identical numbers across renders and browser refreshes.
 */
export function buildDailyMetrics(games: ManagedGame[], todayStr: string): DailyGameMetric[] {
  const out: DailyGameMetric[] = [];
  const startDay = shiftUtcDay(todayStr, -(TOTAL_HISTORY_DAYS - 1));

  for (const g of games) {
    const base = baselineFor(g);
    for (let i = 0; i < TOTAL_HISTORY_DAYS; i++) {
      const date = shiftUtcDay(startDay, i);
      if (base.dailyPlays === 0) {
        out.push({ date, gameId: g.id, plays: 0, uniquePlayers: 0, totalDurationSeconds: 0, favorites: 0 });
        continue;
      }

      const rng = createRng(hashString(`${g.id}:${date}`));
      const progress = i / (TOTAL_HISTORY_DAYS - 1); // 0 -> 1 (oldest -> today)
      const trendFactor = 1 + base.growthSlope * (progress - 0.5) * 1.4;
      const dayOfWeek = new Date(`${date}T00:00:00.000Z`).getUTCDay();
      const weekendBoost = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6 ? 1.16 : 0.96;
      const noise = 0.84 + rng() * 0.34;

      const plays = Math.max(1, Math.round(base.dailyPlays * trendFactor * weekendBoost * noise));
      const playerRatio = base.dailyPlayers / base.dailyPlays;
      const uniquePlayers = Math.max(1, Math.min(plays, Math.round(plays * playerRatio * (0.92 + rng() * 0.16))));
      const avgSec = Math.max(60, Math.round(base.avgSeconds * (0.9 + rng() * 0.2)));
      const totalDurationSeconds = plays * avgSec;
      const favorites = Math.max(0, Math.round(base.dailyFavorites * trendFactor * (0.65 + rng() * 0.75)));

      out.push({ date, gameId: g.id, plays, uniquePlayers, totalDurationSeconds, favorites });
    }
  }

  return out;
}

/** Realistic multi-day deduplicated player estimate derived strictly from daily records. */
export function estimateUniquePlayers(dailyRecords: DailyGameMetric[]): number {
  if (!dailyRecords.length) return 0;
  const maxDay = dailyRecords.reduce((m, r) => Math.max(m, r.uniquePlayers), 0);
  if (maxDay === 0) return 0;
  const sumDays = dailyRecords.reduce((s, r) => s + r.uniquePlayers, 0);
  const extraDays = Math.max(0, sumDays - maxDay);
  const span = dailyRecords.length;
  const retentionWeight = span <= 1 ? 1 : Math.max(0.28, 0.72 - Math.log10(span) * 0.22);
  return Math.round(maxDay + extraDays * retentionWeight);
}

export function aggregateGameSummaries(
  games: ManagedGame[],
  allDaily: DailyGameMetric[],
  from: string,
  to: string,
  days: number,
): GamePerformanceSummary[] {
  const prevTo = shiftUtcDay(from, -1);
  const prevFrom = shiftUtcDay(prevTo, -(days - 1));

  return games.map((g) => {
    const status = gameStatusOf(g);
    const currentSeries = allDaily.filter((r) => r.gameId === g.id && r.date >= from && r.date <= to);
    const prevSeries = allDaily.filter((r) => r.gameId === g.id && r.date >= prevFrom && r.date <= prevTo);

    const plays = currentSeries.reduce((s, r) => s + r.plays, 0);
    const prevPlays = prevSeries.reduce((s, r) => s + r.plays, 0);
    const totalDuration = currentSeries.reduce((s, r) => s + r.totalDurationSeconds, 0);
    const favorites = currentSeries.reduce((s, r) => s + r.favorites, 0);
    const uniquePlayers = estimateUniquePlayers(currentSeries);
    const avgDurationSeconds = plays > 0 ? Math.round(totalDuration / plays) : 0;

    let trendPct = 0;
    if (prevPlays > 0) {
      trendPct = Math.round(((plays - prevPlays) / prevPlays) * 1000) / 10;
    } else if (plays > 0) {
      trendPct = 100;
    }

    const popularityScore = plays + favorites * 25;

    return {
      id: g.id,
      name: g.name,
      category: g.category,
      status: status.key,
      statusLabel: status.label,
      builtIn: g.builtIn,
      installedVersion: g.installation.installedVersion,
      publishedVersion: g.publishing.publishedVersion,
      plays,
      prevPlays,
      uniquePlayers,
      avgDurationSeconds,
      favorites,
      trendPct,
      popularityScore,
      dailySeries: currentSeries,
    };
  });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDayLabel(dayStr: string): string {
  const [, m, d] = dayStr.split("-").map(Number);
  return `${MONTHS[(m || 1) - 1]} ${d}`;
}

function weekBucketKey(dayStr: string): string {
  const dt = new Date(`${dayStr}T00:00:00.000Z`);
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  dt.setUTCDate(dt.getUTCDate() + diff);
  return formatUtcDay(dt);
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  plays: number;
  activePlayers: number;
}

export function buildTimeSeries(
  summaries: GamePerformanceSummary[],
  granularity: TimeGranularity,
): TimeSeriesPoint[] {
  const byBucket = new Map<string, { label: string; plays: number; dayPlayers: Map<string, number> }>();

  for (const game of summaries) {
    for (const r of game.dailySeries) {
      const key =
        granularity === "daily"
          ? r.date
          : granularity === "weekly"
            ? weekBucketKey(r.date)
            : r.date.slice(0, 7);

      const label =
        granularity === "daily"
          ? shortDayLabel(r.date)
          : granularity === "weekly"
            ? `Wk ${shortDayLabel(key)}`
            : `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;

      let bucket = byBucket.get(key);
      if (!bucket) {
        bucket = { label, plays: 0, dayPlayers: new Map() };
        byBucket.set(key, bucket);
      }
      bucket.plays += r.plays;
      bucket.dayPlayers.set(r.date, (bucket.dayPlayers.get(r.date) ?? 0) + r.uniquePlayers);
    }
  }

  return Array.from(byBucket.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, bucket]) => {
      const dayTotals = Array.from(bucket.dayPlayers.values());
      const maxDay = dayTotals.reduce((m, n) => Math.max(m, n), 0);
      const sumDays = dayTotals.reduce((s, n) => s + n, 0);
      const span = dayTotals.length;
      const activePlayers =
        granularity === "daily"
          ? sumDays
          : Math.round(maxDay + Math.max(0, sumDays - maxDay) * Math.max(0.32, 0.72 - Math.log10(Math.max(1, span)) * 0.22));

      return { key, label: bucket.label, plays: bucket.plays, activePlayers };
    });
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0m 00s";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

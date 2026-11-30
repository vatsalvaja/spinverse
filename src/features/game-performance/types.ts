export type DateRangePreset = "today" | "7d" | "30d" | "90d" | "custom";

export type TimeGranularity = "daily" | "weekly" | "monthly";

export type PerformanceSortKey = "plays" | "players" | "duration" | "favorites" | "trend" | "name";

export type GameStatusFilter = "all" | "published" | "maintenance" | "draft" | "unpublished";

export interface DailyGameMetric {
  date: string; // YYYY-MM-DD (UTC)
  gameId: string;
  plays: number;
  uniquePlayers: number;
  totalDurationSeconds: number;
  favorites: number;
}

export interface GamePerformanceSummary {
  id: string;
  name: string;
  category: string;
  status: Exclude<GameStatusFilter, "all">;
  statusLabel: string;
  builtIn: boolean;
  installedVersion: string | null;
  publishedVersion: string | null;
  plays: number;
  prevPlays: number;
  uniquePlayers: number;
  avgDurationSeconds: number;
  favorites: number;
  trendPct: number;
  popularityScore: number;
  dailySeries: DailyGameMetric[];
}

export interface GamePerformanceDashboardPrefs {
  datePreset: DateRangePreset;
  customFrom: string;
  customTo: string;
  granularity: TimeGranularity;
  chartSortDir: "desc" | "asc";
  selectedGameId: string;
  categoryFilter: string;
  statusFilter: GameStatusFilter;
  sortKey: PerformanceSortKey;
  sortDir: "asc" | "desc";
  compareIds: string[];
}

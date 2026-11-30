import type { GamePerformanceDashboardPrefs } from "./types";

export const GAME_PERF_PREFS_KEY = "sv-super-admin-game-perf-prefs-v1";

export function defaultGamePerfPrefs(todayStr: string): GamePerformanceDashboardPrefs {
  return {
    datePreset: "30d",
    customFrom: todayStr,
    customTo: todayStr,
    granularity: "daily",
    chartSortDir: "desc",
    selectedGameId: "all",
    categoryFilter: "all",
    statusFilter: "all",
    sortKey: "plays",
    sortDir: "desc",
    compareIds: ["neon-overdrive", "pharaohs-fortune", "atlantis-cascade"],
  };
}

export function loadGamePerfPrefs(todayStr: string): GamePerformanceDashboardPrefs {
  const fallback = defaultGamePerfPrefs(todayStr);
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(GAME_PERF_PREFS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GamePerformanceDashboardPrefs>;
    return {
      ...fallback,
      ...parsed,
      compareIds: Array.isArray(parsed.compareIds) ? parsed.compareIds.filter((x) => typeof x === "string") : fallback.compareIds,
    };
  } catch {
    return fallback;
  }
}

export function saveGamePerfPrefs(prefs: GamePerformanceDashboardPrefs): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GAME_PERF_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

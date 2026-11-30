"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownWideNarrow,
  ArrowUpRight,
  ArrowUpWideNarrow,
  Clock,
  Download,
  Eye,
  Gamepad2,
  Heart,
  Play,
  Rocket,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { Legend, SERIES } from "@/components/admin/charts";
import {
  AButton,
  AInput,
  ASelect,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  ListingCard,
  ListingField,
  PageHeader,
  Pagination,
  ResponsiveDataView,
  SearchInput,
  SortHeader,
  StatCard,
  Th,
  ViewModeToggle,
  type ListingViewMode,
  type Tone,
} from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { GAME_CATEGORIES } from "@/features/game-management/lib/constants";
import { useGames, useHydrated } from "@/features/game-management/store/useGm";
import { cn, formatPoints } from "@/lib/utils";
import {
  aggregateGameSummaries,
  buildDailyMetrics,
  buildTimeSeries,
  estimateUniquePlayers,
  formatDuration,
  formatUtcDay,
  resolveDateWindow,
  shiftUtcDay,
} from "../analyticsData";
import { exportGamePerformanceCsv } from "../exportCsv";
import { defaultGamePerfPrefs, loadGamePerfPrefs, saveGamePerfPrefs } from "../prefsStore";
import type {
  DateRangePreset,
  GamePerformanceDashboardPrefs,
  GamePerformanceSummary,
  GameStatusFilter,
  PerformanceSortKey,
  TimeGranularity,
} from "../types";
import {
  ActivePlayersChart,
  AvgSessionDurationChart,
  ComparisonBarChart,
  MostPlayedGamesChart,
  PlaysOverTimeChart,
} from "./GamePerformanceCharts";

const DATE_PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "custom", label: "Custom Range" },
];

const STATUS_TONE: Record<Exclude<GameStatusFilter, "all">, Tone> = {
  published: "green",
  maintenance: "amber",
  unpublished: "slate",
  draft: "blue",
};

function TrendBadge({ pct }: { pct: number }) {
  const positive = pct >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset",
        positive
          ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
          : "bg-rose-50 text-rose-700 ring-rose-600/20",
      )}
    >
      {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {positive ? "+" : ""}
      {pct}%
    </span>
  );
}

export function GamePerformanceView() {
  const toast = useToast();
  const games = useGames();
  const gmHydrated = useHydrated();

  const todayStr = useMemo(() => formatUtcDay(new Date()), []);
  const [prefs, setPrefs] = useState<GamePerformanceDashboardPrefs>(() => defaultGamePerfPrefs(todayStr));
  const [prefsReady, setPrefsReady] = useState(false);

  const [tableSearch, setTableSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [view, setView] = useState<ListingViewMode>("table");
  const [detailGameId, setDetailGameId] = useState<string | null>(null);

  useEffect(() => {
    setPrefs(loadGamePerfPrefs(todayStr));
    setPrefsReady(true);
  }, [todayStr]);

  useEffect(() => {
    if (prefsReady) saveGamePerfPrefs(prefs);
  }, [prefs, prefsReady]);

  const patchPrefs = (patch: Partial<GamePerformanceDashboardPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const resetFilters = () => {
    setPrefs(defaultGamePerfPrefs(todayStr));
    setTableSearch("");
    setPage(1);
    toast("Dashboard filters reset.", "info");
  };

  const allDaily = useMemo(() => buildDailyMetrics(games, todayStr), [games, todayStr]);
  const windowRange = useMemo(
    () => resolveDateWindow(prefs.datePreset, prefs.customFrom, prefs.customTo, todayStr),
    [prefs.datePreset, prefs.customFrom, prefs.customTo, todayStr],
  );

  // Full summaries across the active date window (before game/category/status filtering)
  const allSummaries = useMemo(
    () => aggregateGameSummaries(games, allDaily, windowRange.from, windowRange.to, windowRange.days),
    [games, allDaily, windowRange.from, windowRange.to, windowRange.days],
  );

  const categories = useMemo(
    () => Array.from(new Set([...GAME_CATEGORIES, ...games.map((g) => g.category)])),
    [games],
  );

  // Dashboard-scoped summaries (date + game selector + category + status)
  const scopedSummaries = useMemo(() => {
    return allSummaries.filter((g) => {
      if (prefs.selectedGameId !== "all" && g.id !== prefs.selectedGameId) return false;
      if (prefs.categoryFilter !== "all" && g.category !== prefs.categoryFilter) return false;
      if (prefs.statusFilter !== "all" && g.status !== prefs.statusFilter) return false;
      return true;
    });
  }, [allSummaries, prefs.selectedGameId, prefs.categoryFilter, prefs.statusFilter]);

  // Previous period scoped summaries (for aggregate KPI trend deltas)
  const prevWindowTotals = useMemo(() => {
    const prevTo = shiftUtcDay(windowRange.from, -1);
    const prevFrom = shiftUtcDay(prevTo, -(windowRange.days - 1));
    const prevSummaries = aggregateGameSummaries(games, allDaily, prevFrom, prevTo, windowRange.days).filter((g) => {
      if (prefs.selectedGameId !== "all" && g.id !== prefs.selectedGameId) return false;
      if (prefs.categoryFilter !== "all" && g.category !== prefs.categoryFilter) return false;
      if (prefs.statusFilter !== "all" && g.status !== prefs.statusFilter) return false;
      return true;
    });
    const plays = prevSummaries.reduce((s, g) => s + g.plays, 0);
    const favs = prevSummaries.reduce((s, g) => s + g.favorites, 0);
    const durTotal = prevSummaries.reduce(
      (s, g) => s + g.dailySeries.reduce((ds, r) => ds + r.totalDurationSeconds, 0),
      0,
    );
    const prevDailyByDate = new Map<string, number>();
    for (const g of prevSummaries) {
      for (const r of g.dailySeries) {
        prevDailyByDate.set(r.date, (prevDailyByDate.get(r.date) ?? 0) + r.uniquePlayers);
      }
    }
    const playerDailyRecords = Array.from(prevDailyByDate.entries()).map(([date, uniquePlayers]) => ({
      date,
      gameId: "_agg",
      plays: 0,
      uniquePlayers,
      totalDurationSeconds: 0,
      favorites: 0,
    }));
    const players = estimateUniquePlayers(playerDailyRecords);
    const avgDur = plays > 0 ? Math.round(durTotal / plays) : 0;
    return { plays, favs, players, avgDur };
  }, [games, allDaily, windowRange.from, windowRange.days, prefs.selectedGameId, prefs.categoryFilter, prefs.statusFilter]);

  // Aggregate KPIs derived strictly from `scopedSummaries`
  const kpis = useMemo(() => {
    const totalGames = scopedSummaries.length;
    const publishedGames = scopedSummaries.filter((g) => g.status === "published").length;
    const totalPlays = scopedSummaries.reduce((s, g) => s + g.plays, 0);
    const totalFavorites = scopedSummaries.reduce((s, g) => s + g.favorites, 0);
    const totalDurSeconds = scopedSummaries.reduce(
      (s, g) => s + g.dailySeries.reduce((ds, r) => ds + r.totalDurationSeconds, 0),
      0,
    );
    const avgDurationSeconds = totalPlays > 0 ? Math.round(totalDurSeconds / totalPlays) : 0;

    const dailyPlayerTotals = new Map<string, number>();
    for (const g of scopedSummaries) {
      for (const r of g.dailySeries) {
        dailyPlayerTotals.set(r.date, (dailyPlayerTotals.get(r.date) ?? 0) + r.uniquePlayers);
      }
    }
    const aggRecords = Array.from(dailyPlayerTotals.entries()).map(([date, uniquePlayers]) => ({
      date,
      gameId: "_agg",
      plays: 0,
      uniquePlayers,
      totalDurationSeconds: 0,
      favorites: 0,
    }));
    const totalPlayers = estimateUniquePlayers(aggRecords);

    const delta = (curr: number, prev: number): { text: string; up: boolean } | undefined => {
      if (curr === 0 && prev === 0) return undefined;
      if (prev === 0) return { text: "+100% vs prev", up: true };
      const pct = Math.round(((curr - prev) / prev) * 1000) / 10;
      return { text: `${pct >= 0 ? "+" : ""}${pct}% vs prev`, up: pct >= 0 };
    };

    return {
      totalGames,
      publishedGames,
      totalPlays,
      totalPlayers,
      avgDurationSeconds,
      totalFavorites,
      playsDelta: delta(totalPlays, prevWindowTotals.plays),
      playersDelta: delta(totalPlayers, prevWindowTotals.players),
      durationDelta: delta(avgDurationSeconds, prevWindowTotals.avgDur),
      favoritesDelta: delta(totalFavorites, prevWindowTotals.favs),
    };
  }, [scopedSummaries, prevWindowTotals]);

  const timeSeries = useMemo(
    () => buildTimeSeries(scopedSummaries, prefs.granularity),
    [scopedSummaries, prefs.granularity],
  );

  const rankedForBarChart = useMemo(() => {
    const dir = prefs.chartSortDir === "desc" ? -1 : 1;
    return [...scopedSummaries].sort((a, b) => (a.plays - b.plays) * dir || a.name.localeCompare(b.name));
  }, [scopedSummaries, prefs.chartSortDir]);

  const popularityRanked = useMemo(() => {
    return [...scopedSummaries].sort((a, b) => b.popularityScore - a.popularityScore || b.plays - a.plays);
  }, [scopedSummaries]);
  const topPopularityScore = Math.max(1, ...popularityRanked.map((g) => g.popularityScore));

  // Multi-game comparison
  const comparisonGames = useMemo(() => {
    const selected = allSummaries.filter((g) => prefs.compareIds.includes(g.id));
    return selected.length ? selected : allSummaries.slice(0, 3);
  }, [allSummaries, prefs.compareIds]);

  const toggleCompareGame = (id: string) => {
    setPrefs((prev) => {
      const exists = prev.compareIds.includes(id);
      if (exists && prev.compareIds.length <= 1) {
        toast("Select at least one game for comparison.", "info");
        return prev;
      }
      const compareIds = exists ? prev.compareIds.filter((x) => x !== id) : [...prev.compareIds, id];
      return { ...prev, compareIds };
    });
  };

  // Detailed table rows (scoped summaries + table name search + sort)
  const tableRows = useMemo(() => {
    const needle = tableSearch.trim().toLowerCase();
    const list = scopedSummaries.filter(
      (g) => !needle || [g.name, g.id, g.category].join(" ").toLowerCase().includes(needle),
    );
    const dir = prefs.sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (prefs.sortKey) {
        case "name":
          return a.name.localeCompare(b.name) * dir;
        case "players":
          return (a.uniquePlayers - b.uniquePlayers) * dir;
        case "duration":
          return (a.avgDurationSeconds - b.avgDurationSeconds) * dir;
        case "favorites":
          return (a.favorites - b.favorites) * dir;
        case "trend":
          return (a.trendPct - b.trendPct) * dir;
        default:
          return (a.plays - b.plays) * dir;
      }
    });
  }, [scopedSummaries, tableSearch, prefs.sortKey, prefs.sortDir]);

  const pages = Math.max(1, Math.ceil(tableRows.length / pageSize));
  const safePage = Math.min(page, pages);
  const visibleRows = tableRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: PerformanceSortKey) => {
    patchPrefs({
      sortKey: key,
      sortDir: prefs.sortKey === key ? (prefs.sortDir === "asc" ? "desc" : "asc") : key === "name" ? "asc" : "desc",
    });
  };

  const sortTh = (key: PerformanceSortKey, label: string, align: "left" | "right" = "left") => (
    <SortHeader
      label={label}
      active={prefs.sortKey === key}
      dir={prefs.sortDir}
      onClick={() => toggleSort(key)}
      align={align}
    />
  );

  const handleExportCsv = () => {
    const result = exportGamePerformanceCsv(tableRows, windowRange);
    if (!result.ok) {
      toast(result.reason, "info");
      return;
    }
    toast(`Downloaded ${result.fileName} (${result.count} rows).`, "success");
  };

  const detailGame = useMemo(
    () => (detailGameId ? allSummaries.find((g) => g.id === detailGameId) ?? null : null),
    [detailGameId, allSummaries],
  );
  const detailSeries = useMemo(
    () => (detailGame ? buildTimeSeries([detailGame], "daily") : []),
    [detailGame],
  );

  const filtersActive =
    prefs.datePreset !== "30d" ||
    prefs.selectedGameId !== "all" ||
    prefs.categoryFilter !== "all" ||
    prefs.statusFilter !== "all" ||
    !!tableSearch.trim();

  if (!gmHydrated || !prefsReady) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading game performance analytics…</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Game Performance Dashboard"
        description={`Analytics derived from the SpinVerse game catalog and daily telemetry (${windowRange.from} to ${windowRange.to}, ${windowRange.days} ${windowRange.days === 1 ? "day" : "days"}).`}
        actions={
          <>
            {filtersActive && (
              <AButton onClick={resetFilters}>
                <RotateCcw className="h-4 w-4" /> Reset Filters
              </AButton>
            )}
            <AButton variant="primary" disabled={tableRows.length === 0} onClick={handleExportCsv}>
              <Download className="h-4 w-4" /> Export CSV
            </AButton>
          </>
        }
      />

      {/* Global Filters & Controls */}
      <Card className="p-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Date range presets">
              {DATE_PRESETS.map((p) => {
                const active = prefs.datePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patchPrefs({ datePreset: p.id })}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900",
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {prefs.datePreset === "custom" && (
              <div className="flex flex-wrap items-end gap-2">
                <AInput
                  label="From"
                  type="date"
                  value={prefs.customFrom}
                  max={todayStr}
                  onChange={(e) => patchPrefs({ customFrom: e.target.value })}
                  className="w-40"
                />
                <AInput
                  label="To"
                  type="date"
                  value={prefs.customTo}
                  max={todayStr}
                  onChange={(e) => patchPrefs({ customTo: e.target.value })}
                  className="w-40"
                />
              </div>
            )}
          </div>

          <div className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
            <ASelect
              label="Game"
              value={prefs.selectedGameId}
              onChange={(e) => patchPrefs({ selectedGameId: e.target.value })}
            >
              <option value="all">All games ({allSummaries.length})</option>
              {allSummaries.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </ASelect>

            <ASelect
              label="Category"
              value={prefs.categoryFilter}
              onChange={(e) => patchPrefs({ categoryFilter: e.target.value })}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </ASelect>

            <ASelect
              label="Game Status"
              value={prefs.statusFilter}
              onChange={(e) => patchPrefs({ statusFilter: e.target.value as GameStatusFilter })}
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="maintenance">Maintenance</option>
              <option value="unpublished">Unpublished</option>
              <option value="draft">Draft</option>
            </ASelect>

            <ASelect
              label="Ranking Sort"
              value={`${prefs.sortKey}:${prefs.sortDir}`}
              onChange={(e) => {
                const [k, d] = e.target.value.split(":") as [PerformanceSortKey, "asc" | "desc"];
                patchPrefs({ sortKey: k, sortDir: d });
              }}
            >
              <option value="plays:desc">Plays (highest to lowest)</option>
              <option value="plays:asc">Plays (lowest to highest)</option>
              <option value="players:desc">Unique players (high to low)</option>
              <option value="duration:desc">Avg session duration</option>
              <option value="favorites:desc">Total favorites</option>
              <option value="trend:desc">Performance trend</option>
              <option value="name:asc">Name (A–Z)</option>
            </ASelect>
          </div>
        </div>
      </Card>

      {/* 6 Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Total Games"
          value={String(kpis.totalGames)}
          icon={<Gamepad2 />}
          hint={`of ${games.length} in catalog`}
        />
        <StatCard
          label="Published Games"
          value={String(kpis.publishedGames)}
          icon={<Rocket />}
          hint="live to players"
        />
        <StatCard
          label="Total Game Plays"
          value={formatPoints(kpis.totalPlays)}
          icon={<Play />}
          delta={kpis.playsDelta}
        />
        <StatCard
          label="Total Players"
          value={formatPoints(kpis.totalPlayers)}
          icon={<Users />}
          delta={kpis.playersDelta}
        />
        <StatCard
          label="Avg Session Duration"
          value={formatDuration(kpis.avgDurationSeconds)}
          icon={<Clock />}
          delta={kpis.durationDelta}
        />
        <StatCard
          label="Total Favorites"
          value={formatPoints(kpis.totalFavorites)}
          icon={<Heart />}
          delta={kpis.favoritesDelta}
        />
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid gap-6 xl:grid-cols-2">
        {/* A. Game Plays Over Time */}
        <Card>
          <CardHeader
            title="Game Plays Over Time"
            description="Play volume across the selected date window"
            action={
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5" role="tablist" aria-label="Time granularity">
                {(["daily", "weekly", "monthly"] as TimeGranularity[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="tab"
                    aria-selected={prefs.granularity === g}
                    onClick={() => patchPrefs({ granularity: g })}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition",
                      prefs.granularity === g ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            }
          />
          <div className="p-5 pt-4">
            <PlaysOverTimeChart data={timeSeries} />
          </div>
        </Card>

        {/* B. Most Played Games */}
        <Card>
          <CardHeader
            title="Most Played Games"
            description="Total plays per title in the selected period"
            action={
              <AButton
                size="sm"
                onClick={() => patchPrefs({ chartSortDir: prefs.chartSortDir === "desc" ? "asc" : "desc" })}
              >
                {prefs.chartSortDir === "desc" ? (
                  <>
                    <ArrowDownWideNarrow className="h-3.5 w-3.5" /> High to Low
                  </>
                ) : (
                  <>
                    <ArrowUpWideNarrow className="h-3.5 w-3.5" /> Low to High
                  </>
                )}
              </AButton>
            }
          />
          <div className="p-5 pt-4">
            <MostPlayedGamesChart games={rankedForBarChart} />
          </div>
        </Card>

        {/* C. Active Players */}
        <Card>
          <CardHeader
            title="Active Players"
            description={`Unique active player trend (${prefs.granularity} buckets)`}
            action={<Legend items={[{ label: "Active Players", color: SERIES.b }]} />}
          />
          <div className="p-5 pt-4">
            <ActivePlayersChart data={timeSeries} />
          </div>
        </Card>

        {/* D. Average Session Duration */}
        <Card>
          <CardHeader
            title="Average Session Duration"
            description="Average minutes played per session across filtered games"
            action={<Legend items={[{ label: "Avg Duration (min)", color: "#0f766e" }]} />}
          />
          <div className="p-5 pt-4">
            <AvgSessionDurationChart games={rankedForBarChart} />
          </div>
        </Card>
      </div>

      {/* E. Game Popularity + F. Game Performance Comparison */}
      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader
            title="Game Popularity"
            description="Ranked by combined plays and player favorites"
          />
          {!popularityRanked.length ? (
            <EmptyState title="No games to rank" body="Adjust your filters to view game popularity." />
          ) : (
            <ol className="divide-y divide-slate-100">
              {popularityRanked.map((g, idx) => (
                <li key={g.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700 tabular-nums">
                        {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDetailGameId(g.id)}
                        className="min-w-0 text-left hover:text-gold-700"
                      >
                        <p className="truncate text-sm font-semibold text-slate-900">{g.name}</p>
                        <p className="text-xs text-slate-500">{g.category}</p>
                      </button>
                    </div>
                    <div className="shrink-0 text-right text-xs">
                      <p className="font-semibold tabular-nums text-slate-900">{formatPoints(g.plays)} plays</p>
                      <p className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                        <Heart className="h-3 w-3 text-rose-500" /> {formatPoints(g.favorites)} favs
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${Math.max(4, (g.popularityScore / topPopularityScore) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Game Performance Comparison"
            description="Select multiple games to compare plays, players, duration, favorites and trend"
            action={
              <Legend
                items={[
                  { label: "Total Plays", color: SERIES.a },
                  { label: "Unique Players", color: SERIES.b },
                ]}
              />
            }
          />
          <div className="space-y-5 p-5">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select games to compare">
              {allSummaries.map((g) => {
                const picked = prefs.compareIds.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => toggleCompareGame(g.id)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition",
                      picked
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900",
                    )}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>

            <ComparisonBarChart games={comparisonGames} />

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[580px] text-xs">
                <thead className="border-b border-slate-100 bg-slate-50">
                  <tr>
                    <Th>Game</Th>
                    <Th align="right">Plays</Th>
                    <Th align="right">Unique Players</Th>
                    <Th align="right">Avg Duration</Th>
                    <Th align="right">Favorites</Th>
                    <Th align="right">Trend</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {comparisonGames.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 font-semibold text-slate-900">{g.name}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{formatPoints(g.plays)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{formatPoints(g.uniquePlayers)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{formatDuration(g.avgDurationSeconds)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">{formatPoints(g.favorites)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <TrendBadge pct={g.trendPct} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </div>

      {/* Game-wise Detailed Performance Table */}
      <Card>
        <CardHeader
          title="Game-wise Detailed Performance"
          description="Click any game to inspect its detailed metrics and daily play curve."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <ViewModeToggle mode={view} onChange={setView} />
              <AButton size="sm" disabled={tableRows.length === 0} onClick={handleExportCsv}>
                <Download className="h-3.5 w-3.5" /> Export CSV
              </AButton>
            </div>
          }
        />

        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1 text-xs font-medium text-slate-500">
            <span>Search games</span>
            <SearchInput
              value={tableSearch}
              onChange={(e) => {
                setTableSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by game name, ID or category"
              aria-label="Search detailed game performance"
            />
          </div>
          <ASelect
            label="Filter status"
            value={prefs.statusFilter}
            onChange={(e) => patchPrefs({ statusFilter: e.target.value as GameStatusFilter })}
            className="sm:w-44"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="maintenance">Maintenance</option>
            <option value="unpublished">Unpublished</option>
            <option value="draft">Draft</option>
          </ASelect>
        </div>

        {!visibleRows.length ? (
          <EmptyState
            title="No games match these filters"
            body="Try clearing the search query or adjusting the category, status or date range filters."
            action={
              <AButton onClick={resetFilters}>
                <RotateCcw className="h-4 w-4" /> Reset Filters
              </AButton>
            }
          />
        ) : (
          <ResponsiveDataView
            mode={view}
            table={
              <table className="w-full min-w-[980px] text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    {sortTh("name", "Game")}
                    <Th>Category</Th>
                    <Th>Status</Th>
                    {sortTh("plays", "Total plays", "right")}
                    {sortTh("players", "Unique players", "right")}
                    {sortTh("duration", "Avg duration", "right")}
                    {sortTh("favorites", "Favorites", "right")}
                    {sortTh("trend", "Trend", "right")}
                    <Th align="right">Details</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map((g) => (
                    <tr
                      key={g.id}
                      onClick={() => setDetailGameId(g.id)}
                      className="cursor-pointer hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{g.name}</p>
                        <p className="ad-mono text-[11px] text-slate-400">{g.id}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{g.category}</td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_TONE[g.status]} dot>
                          {g.statusLabel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {formatPoints(g.plays)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatPoints(g.uniquePlayers)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatDuration(g.avgDurationSeconds)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatPoints(g.favorites)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <TrendBadge pct={g.trendPct} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <AButton
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailGameId(g.id);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </AButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
            cards={
              <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
                {visibleRows.map((g) => (
                  <ListingCard key={g.id}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{g.name}</p>
                        <p className="text-xs text-slate-500">{g.category}</p>
                      </div>
                      <Badge tone={STATUS_TONE[g.status]} dot>
                        {g.statusLabel}
                      </Badge>
                    </div>
                    <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
                      <ListingField label="Total plays">
                        <span className="font-semibold tabular-nums">{formatPoints(g.plays)}</span>
                      </ListingField>
                      <ListingField label="Unique players">
                        <span className="tabular-nums">{formatPoints(g.uniquePlayers)}</span>
                      </ListingField>
                      <ListingField label="Avg duration">
                        <span className="tabular-nums">{formatDuration(g.avgDurationSeconds)}</span>
                      </ListingField>
                      <ListingField label="Favorites">
                        <span className="tabular-nums">{formatPoints(g.favorites)}</span>
                      </ListingField>
                      <ListingField label="Trend" className="col-span-2">
                        <TrendBadge pct={g.trendPct} />
                      </ListingField>
                    </dl>
                    <div className="flex justify-end border-t border-slate-100 pt-3">
                      <AButton size="sm" onClick={() => setDetailGameId(g.id)}>
                        <Eye className="h-3.5 w-3.5" /> Inspect metrics
                      </AButton>
                    </div>
                  </ListingCard>
                ))}
              </div>
            }
          />
        )}

        <Pagination
          page={safePage}
          pageSize={pageSize}
          total={tableRows.length}
          onPage={setPage}
          onPageSize={(n) => {
            setPageSize(n);
            setPage(1);
          }}
        />
      </Card>

      {/* Game Detail Performance Modal */}
      <Modal
        theme="light"
        size="lg"
        open={!!detailGame}
        onClose={() => setDetailGameId(null)}
        title={detailGame ? `${detailGame.name} — Performance Details` : "Game Performance"}
        description={
          detailGame
            ? `${detailGame.category} · ${windowRange.from} to ${windowRange.to} (${windowRange.days} days)`
            : undefined
        }
        footer={
          detailGame ? (
            <>
              <AButton onClick={() => setDetailGameId(null)}>Close</AButton>
              <Link
                href={`/super-admin/game-management/${detailGame.id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-sm font-medium text-white shadow-panel transition hover:bg-slate-800"
              >
                Open in Game Management <ArrowUpRight className="h-4 w-4" />
              </Link>
            </>
          ) : undefined
        }
      >
        {detailGame && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[detailGame.status]} dot>
                {detailGame.statusLabel}
              </Badge>
              <Badge tone="slate">{detailGame.category}</Badge>
              {detailGame.publishedVersion && <Badge tone="gold">Published v{detailGame.publishedVersion}</Badge>}
              {detailGame.installedVersion && <Badge tone="blue">Installed v{detailGame.installedVersion}</Badge>}
              <TrendBadge pct={detailGame.trendPct} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs text-slate-500">Total Plays</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
                  {formatPoints(detailGame.plays)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs text-slate-500">Unique Players</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
                  {formatPoints(detailGame.uniquePlayers)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs text-slate-500">Avg Session Duration</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
                  {formatDuration(detailGame.avgDurationSeconds)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs text-slate-500">Total Favorites</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">
                  {formatPoints(detailGame.favorites)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Activity className="h-4 w-4 text-slate-500" /> Daily Plays Trend
                </p>
                <span className="text-xs text-slate-500">
                  Previous window: {formatPoints(detailGame.prevPlays)} plays
                </span>
              </div>
              <PlaysOverTimeChart data={detailSeries} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

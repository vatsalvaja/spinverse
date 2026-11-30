import { formatDuration } from "./analyticsData";
import type { GamePerformanceSummary } from "./types";

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildGamePerformanceCsv(rows: GamePerformanceSummary[]): string {
  const headers = [
    "Game ID",
    "Game Name",
    "Category",
    "Status",
    "Total Plays",
    "Unique Players",
    "Avg Session Duration",
    "Total Favorites",
    "Performance Trend (%)",
  ];

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) =>
      [
        r.id,
        r.name,
        r.category,
        r.statusLabel,
        r.plays,
        r.uniquePlayers,
        formatDuration(r.avgDurationSeconds),
        r.favorites,
        `${r.trendPct >= 0 ? "+" : ""}${r.trendPct}%`,
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];

  return lines.join("\r\n");
}

export function exportGamePerformanceCsv(
  rows: GamePerformanceSummary[],
  window: { from: string; to: string },
): { ok: true; fileName: string; count: number } | { ok: false; reason: string } {
  if (!rows.length) {
    return { ok: false, reason: "No matching game performance records to export." };
  }
  if (typeof window === "undefined" || typeof document === "undefined" || typeof Blob === "undefined") {
    return { ok: false, reason: "CSV download is only supported in a browser." };
  }

  const fileName = `spinverse-game-performance-${window.from}-to-${window.to}.csv`;
  try {
    const csv = buildGamePerformanceCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    return { ok: true, fileName, count: rows.length };
  } catch {
    return { ok: false, reason: "Could not generate CSV file." };
  }
}

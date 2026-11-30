"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps,
} from "recharts";
import { SERIES } from "@/components/admin/charts";
import { formatCompact } from "@/lib/utils";
import { formatDuration, type TimeSeriesPoint } from "../analyticsData";
import type { GamePerformanceSummary } from "../types";

const AXIS = "#8b92a0";
const GRID = "#e8eaee";

function PerfTooltip({
  active,
  payload,
  label,
  formatValue,
}: TooltipProps<number, string> & {
  formatValue?: (dataKey: string, val: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 font-semibold text-slate-900">{label}</p>
      {payload.map((p) => {
        const key = String(p.dataKey);
        const val = Number(p.value ?? 0);
        return (
          <p key={key} className="flex items-center justify-between gap-6 text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
              {p.name}
            </span>
            <b className="font-semibold tabular-nums text-slate-900">
              {formatValue ? formatValue(key, val) : val.toLocaleString("en-US")}
            </b>
          </p>
        );
      })}
    </div>
  );
}

function NoChartData({ message }: { message: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center text-xs text-slate-500">
      {message}
    </div>
  );
}

export function PlaysOverTimeChart({ data }: { data: TimeSeriesPoint[] }) {
  if (!data.length) return <NoChartData message="No game play records match the selected filters." />;
  return (
    <div className="h-[250px] w-full" role="img" aria-label="Line chart showing game plays over time">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} minTickGap={18} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} />
          <Tooltip content={<PerfTooltip />} cursor={{ stroke: "#c3c8d1", strokeWidth: 1 }} />
          <Line
            name="Game Plays"
            type="monotone"
            dataKey="plays"
            stroke={SERIES.a}
            strokeWidth={2.2}
            dot={data.length <= 12 ? { r: 3 } : false}
            activeDot={{ r: 4.5, stroke: "#fff", strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivePlayersChart({ data }: { data: TimeSeriesPoint[] }) {
  if (!data.length) return <NoChartData message="No active player records match the selected filters." />;
  return (
    <div className="h-[250px] w-full" role="img" aria-label="Area chart showing active players over time">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
          <defs>
            <linearGradient id="svActivePlayersGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={SERIES.b} stopOpacity={0.28} />
              <stop offset="95%" stopColor={SERIES.b} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} minTickGap={18} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} />
          <Tooltip content={<PerfTooltip />} cursor={{ stroke: "#c3c8d1", strokeWidth: 1 }} />
          <Area
            name="Active Players"
            type="monotone"
            dataKey="activePlayers"
            stroke={SERIES.b}
            strokeWidth={2}
            fill="url(#svActivePlayersGrad)"
            activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MostPlayedGamesChart({ games }: { games: GamePerformanceSummary[] }) {
  const data = games.map((g) => ({ name: g.name, plays: g.plays }));
  if (!data.length) return <NoChartData message="No games match the active filters." />;
  return (
    <div className="h-[250px] w-full" role="img" aria-label="Bar chart ranking games by total plays">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }} barCategoryGap="30%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} interval={0} angle={data.length > 5 ? -14 : 0} height={data.length > 5 ? 46 : 28} textAnchor={data.length > 5 ? "end" : "middle"} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} />
          <Tooltip content={<PerfTooltip />} cursor={{ fill: "rgba(15,23,42,.04)" }} />
          <Bar name="Total Plays" dataKey="plays" fill={SERIES.a} radius={[5, 5, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AvgSessionDurationChart({ games }: { games: GamePerformanceSummary[] }) {
  const data = games.map((g) => ({
    name: g.name,
    minutes: Math.round((g.avgDurationSeconds / 60) * 10) / 10,
    seconds: g.avgDurationSeconds,
  }));
  if (!data.length) return <NoChartData message="No games match the active filters." />;
  return (
    <div className="h-[250px] w-full" role="img" aria-label="Bar chart comparing average session duration across games">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }} barCategoryGap="30%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} interval={0} angle={data.length > 5 ? -14 : 0} height={data.length > 5 ? 46 : 28} textAnchor={data.length > 5 ? "end" : "middle"} />
          <YAxis unit="m" tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} />
          <Tooltip
            content={<PerfTooltip formatValue={(_k, v) => formatDuration(Math.round(v * 60))} />}
            cursor={{ fill: "rgba(15,23,42,.04)" }}
          />
          <Bar name="Avg Duration" dataKey="minutes" fill="#0f766e" radius={[5, 5, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComparisonBarChart({ games }: { games: GamePerformanceSummary[] }) {
  const data = games.map((g) => ({
    name: g.name,
    plays: g.plays,
    players: g.uniquePlayers,
  }));
  if (!data.length) return <NoChartData message="Select at least one game to compare." />;
  return (
    <div className="h-[240px] w-full" role="img" aria-label="Comparison bar chart for selected games">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }} barGap={4} barCategoryGap="28%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: AXIS, fontSize: 11 }} />
          <Tooltip content={<PerfTooltip />} cursor={{ fill: "rgba(15,23,42,.04)" }} />
          <Bar name="Total Plays" dataKey="plays" fill={SERIES.a} radius={[4, 4, 0, 0]} maxBarSize={24} />
          <Bar name="Unique Players" dataKey="players" fill={SERIES.b} radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

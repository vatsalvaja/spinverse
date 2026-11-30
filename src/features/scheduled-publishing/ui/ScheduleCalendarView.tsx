"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { AButton, Badge, Card, EmptyState } from "@/components/admin/ui";
import { cn } from "@/lib/utils";
import { formatPartsInTimezone, formatScheduleTime12h } from "../timezone";
import { SCHEDULE_STATUS_LABEL, type ScheduledGameAction } from "../types";
import { ACTION_META, SCHEDULE_STATUS_TONE } from "./scheduleMeta";

interface ScheduleCalendarViewProps {
  schedules: ScheduledGameAction[];
  timezone: string;
  onSelectSchedule: (s: ScheduledGameAction) => void;
  onSchedulePublish: () => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseYearMonth(dateStr: string): { year: number; month: number } {
  const [y, m] = dateStr.split("-").map(Number);
  return { year: y || 2026, month: (m || 1) - 1 };
}

export function ScheduleCalendarView({
  schedules,
  timezone,
  onSelectSchedule,
  onSchedulePublish,
}: ScheduleCalendarViewProps) {
  const todayStr = useMemo(() => formatPartsInTimezone(new Date(), timezone).date, [timezone]);
  const initialYm = useMemo(() => parseYearMonth(todayStr), [todayStr]);

  const [viewYear, setViewYear] = useState(initialYm.year);
  const [viewMonth, setViewMonth] = useState(initialYm.month); // 0-indexed

  const monthKey = `${viewYear}-${pad2(viewMonth + 1)}`;

  const eventsByDate = useMemo(() => {
    const map = new Map<string, ScheduledGameAction[]>();
    for (const s of schedules) {
      const arr = map.get(s.scheduledDate) ?? [];
      arr.push(s);
      map.set(s.scheduledDate, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime) || a.id.localeCompare(b.id));
    }
    return map;
  }, [schedules]);

  const monthEvents = useMemo(
    () =>
      schedules
        .filter((s) => s.scheduledDate.startsWith(monthKey))
        .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
    [schedules, monthKey],
  );

  const cells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const prevMonthLastDay = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

    const list: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

    for (let i = firstWeekday - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const dt = new Date(Date.UTC(viewYear, viewMonth - 1, d));
      list.push({ dateStr: dt.toISOString().slice(0, 10), dayNum: d, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ dateStr: `${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`, dayNum: d, inMonth: true });
    }
    let nextDay = 1;
    while (list.length % 7 !== 0) {
      const dt = new Date(Date.UTC(viewYear, viewMonth + 1, nextDay));
      list.push({ dateStr: dt.toISOString().slice(0, 10), dayNum: nextDay, inMonth: false });
      nextDay += 1;
    }
    return list;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  };

  const goToday = () => {
    const ym = parseYearMonth(todayStr);
    setViewYear(ym.year);
    setViewMonth(ym.month);
  };

  const jumpToNearestEvent = () => {
    const target = schedules.find((s) => s.status === "upcoming") ?? schedules[0];
    if (!target) return;
    const ym = parseYearMonth(target.scheduledDate);
    setViewYear(ym.year);
    setViewMonth(ym.month);
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-semibold text-slate-900">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h2>
          <Badge tone="slate">{monthEvents.length} in month</Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" /> Publish
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-600" /> Unpublish
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <AButton size="sm" onClick={() => shiftMonth(-1)} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </AButton>
            <AButton size="sm" onClick={goToday}>
              Today
            </AButton>
            <AButton size="sm" onClick={() => shiftMonth(1)} aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </AButton>
          </div>
        </div>
      </div>

      {/* Desktop & tablet month grid */}
      <div className="hidden overflow-x-auto md:block">
        <div className="grid min-w-[760px] grid-cols-7 border-b border-slate-100 bg-slate-50/70">
          {WEEKDAYS.map((w) => (
            <div key={w} className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {w}
            </div>
          ))}
        </div>
        <div className="grid min-w-[760px] grid-cols-7 divide-x divide-y divide-slate-100">
          {cells.map((cell) => {
            const isToday = cell.dateStr === todayStr;
            const dayEvents = eventsByDate.get(cell.dateStr) ?? [];
            return (
              <div
                key={cell.dateStr}
                className={cn(
                  "min-h-[112px] p-2 transition",
                  cell.inMonth ? "bg-white" : "bg-slate-50/60 text-slate-400",
                  isToday && "bg-gold-50/35",
                )}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                      isToday ? "bg-slate-900 font-semibold text-white" : cell.inMonth ? "text-slate-700" : "text-slate-400",
                    )}
                  >
                    {cell.dayNum}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="text-[10px] font-medium text-slate-400">{dayEvents.length}</span>
                  )}
                </div>

                <div className="space-y-1">
                  {dayEvents.map((ev) => {
                    const meta = ACTION_META[ev.actionType];
                    const Icon = meta.Icon;
                    const muted = ev.status === "cancelled" || ev.status === "failed";
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onSelectSchedule(ev)}
                        title={`${ev.gameName} — ${meta.label} (${SCHEDULE_STATUS_LABEL[ev.status]})`}
                        className={cn(
                          "flex w-full items-center gap-1.5 rounded-md border px-2 py-1 text-left text-[11px] transition",
                          meta.pillClass,
                          muted && "opacity-65",
                        )}
                      >
                        <Icon className="h-3 w-3 shrink-0" />
                        <span className={cn("min-w-0 flex-1 truncate font-medium", ev.status === "cancelled" && "line-through")}>
                          {ev.gameName}
                        </span>
                        <span className="shrink-0 tabular-nums text-[10px] opacity-80">{ev.scheduledTime}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile agenda list */}
      <div className="divide-y divide-slate-100 md:hidden">
        {monthEvents.map((ev) => {
          const meta = ACTION_META[ev.actionType];
          const Icon = meta.Icon;
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => onSelectSchedule(ev)}
              className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={meta.tone}>
                    <Icon className="h-3 w-3" /> {meta.label}
                  </Badge>
                  <Badge tone={SCHEDULE_STATUS_TONE[ev.status]} dot>
                    {SCHEDULE_STATUS_LABEL[ev.status]}
                  </Badge>
                </div>
                <p className="mt-1.5 truncate text-sm font-semibold text-slate-900">{ev.gameName}</p>
                <p className="text-xs text-slate-500">
                  {ev.scheduledDate} · {formatScheduleTime12h(ev.scheduledTime)} ({ev.timezone})
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {monthEvents.length === 0 && (
        <div className="border-t border-slate-100">
          <EmptyState
            title={`No scheduled actions in ${MONTH_NAMES[viewMonth]} ${viewYear}`}
            body="Schedules matching your active filters will appear directly on their scheduled dates."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {schedules.length > 0 && (
                  <AButton size="sm" onClick={jumpToNearestEvent}>
                    Jump to scheduled event
                  </AButton>
                )}
                <AButton size="sm" variant="primary" onClick={onSchedulePublish}>
                  <Plus className="h-3.5 w-3.5" /> Schedule Publish
                </AButton>
              </div>
            }
          />
        </div>
      )}
    </Card>
  );
}

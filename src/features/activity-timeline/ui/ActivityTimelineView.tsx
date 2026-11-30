"use client";

import { useMemo, useState } from "react";
import { Calendar, ChevronDown, Clock, Eye, History, RotateCcw, ShieldCheck, UserRound } from "lucide-react";
import { ConfirmModal } from "@/components/admin/UserDialogs";
import { AButton, AInput, ASelect, Badge, Card, EmptyState, PageHeader, SearchInput, StatCard } from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn, formatDateTime } from "@/lib/utils";
import {
  ACTIVITY_ACTION_LABEL,
  ACTIVITY_CATEGORY_LABEL,
  ACTIVITY_STATUS_LABEL,
  type ActivityActionType,
  type ActivityCategory,
  type AdminActivityRecord,
} from "../types";
import { useAdminActivities } from "../useActivityTimeline";
import { ACTION_TONE, ACTIVITY_CATEGORY_META, STATUS_TONE } from "./activityMeta";

const CATEGORIES: ActivityCategory[] = [
  "user_management",
  "master_management",
  "client_management",
  "coin_transactions",
  "game_management",
  "platform_settings",
];

const ACTION_TYPES: ActivityActionType[] = [
  "created",
  "updated",
  "deleted",
  "activated",
  "deactivated",
  "published",
  "unpublished",
  "transaction",
  "system",
];

const PAGE_STEP = 12;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dayKeyUtc(iso: string): string {
  return iso.slice(0, 10);
}

function daySeparatorLabel(dayKey: string, todayKey: string, yesterdayKey: string): string {
  if (dayKey === todayKey) return "Today";
  if (dayKey === yesterdayKey) return "Yesterday";
  const [y, m, d] = dayKey.split("-").map(Number);
  if (!y || !m || !d) return dayKey;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

function timeOnlyUtc(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
}

export function ActivityTimelineView() {
  const toast = useToast();
  const { activities, hydrated, restoreSeed } = useAdminActivities();

  const [q, setQ] = useState("");
  const [category, setCategory] = useState<"all" | ActivityCategory>("all");
  const [actionType, setActionType] = useState<"all" | ActivityActionType>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [selected, setSelected] = useState<AdminActivityRecord | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);

  const items = hydrated ? activities : [];

  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const yesterdayKey = useMemo(() => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10), []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const fromMs = from ? new Date(`${from}T00:00:00.000Z`).getTime() : -Infinity;
    const toMs = to ? new Date(`${to}T23:59:59.999Z`).getTime() : Infinity;

    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (actionType !== "all" && item.actionType !== actionType) return false;
      const ms = new Date(item.timestamp).getTime();
      if (ms < fromMs || ms > toMs) return false;
      if (!needle) return true;
      return [
        item.id,
        item.title,
        item.description,
        item.actor,
        item.entityName ?? "",
        item.entityId ?? "",
        ACTIVITY_CATEGORY_LABEL[item.category],
        ACTIVITY_ACTION_LABEL[item.actionType],
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [items, q, category, actionType, from, to]);

  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const hasMore = visible.length < filtered.length;

  const groupedByDay = useMemo(() => {
    const groups: { dayKey: string; label: string; records: AdminActivityRecord[] }[] = [];
    for (const rec of visible) {
      const key = dayKeyUtc(rec.timestamp);
      const last = groups[groups.length - 1];
      if (last && last.dayKey === key) {
        last.records.push(rec);
      } else {
        groups.push({
          dayKey: key,
          label: daySeparatorLabel(key, todayKey, yesterdayKey),
          records: [rec],
        });
      }
    }
    return groups;
  }, [visible, todayKey, yesterdayKey]);

  const filtersOn = !!q.trim() || category !== "all" || actionType !== "all" || !!from || !!to;
  const clearFilters = () => {
    setQ("");
    setCategory("all");
    setActionType("all");
    setFrom("");
    setTo("");
    setVisibleCount(PAGE_STEP);
  };

  const todayCount = useMemo(() => items.filter((i) => dayKeyUtc(i.timestamp) === todayKey).length, [items, todayKey]);
  const liveCount = useMemo(() => items.filter((i) => i.source === "live").length, [items]);
  const failedCount = useMemo(() => items.filter((i) => i.status === "failed").length, [items]);

  return (
    <div>
      <PageHeader
        title="Admin Activity Timeline"
        description="Chronological record of administrative actions across users, masters, clients, coin transfers, games and platform settings."
        actions={
          <AButton onClick={() => setConfirmRestore(true)}>
            <RotateCcw className="h-4 w-4" /> Restore sample timeline
          </AButton>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total activities" value={String(items.length)} icon={<History />} hint="persisted in browser" />
        <StatCard label="Today's events" value={String(todayCount)} icon={<Calendar />} hint="recorded today (UTC)" />
        <StatCard label="Live session actions" value={String(liveCount)} icon={<ShieldCheck />} hint="captured from console" />
        <StatCard label="Failed events" value={String(failedCount)} icon={<Clock />} hint="deployments or actions failed" />
      </div>

      <Card>
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="flex flex-col gap-1 text-xs font-medium text-slate-500 sm:col-span-2 lg:col-span-2">
            <span>Search</span>
            <SearchInput
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              placeholder="Title, description, admin or related entity"
              aria-label="Search activities"
            />
          </div>

          <ASelect
            label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as "all" | ActivityCategory);
              setVisibleCount(PAGE_STEP);
            }}
          >
            <option value="all">All Activities</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {ACTIVITY_CATEGORY_LABEL[c]}
              </option>
            ))}
          </ASelect>

          <ASelect
            label="Action Type"
            value={actionType}
            onChange={(e) => {
              setActionType(e.target.value as "all" | ActivityActionType);
              setVisibleCount(PAGE_STEP);
            }}
          >
            <option value="all">All Actions</option>
            {ACTION_TYPES.map((a) => (
              <option key={a} value={a}>
                {ACTIVITY_ACTION_LABEL[a]}
              </option>
            ))}
          </ASelect>

          <AInput
            label="From"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => {
              setFrom(e.target.value);
              setVisibleCount(PAGE_STEP);
            }}
          />

          <AInput
            label="To"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => {
              setTo(e.target.value);
              setVisibleCount(PAGE_STEP);
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[13px] text-slate-600">
          <span>
            Showing <b className="font-semibold text-slate-900 tabular-nums">{visible.length}</b> of{" "}
            <b className="font-semibold text-slate-900 tabular-nums">{filtered.length}</b>{" "}
            {filtered.length === 1 ? "activity" : "activities"}
            {filtersOn && ` (filtered from ${items.length})`}
          </span>
          {filtersOn && (
            <AButton variant="ghost" size="sm" onClick={clearFilters}>
              <RotateCcw className="h-3.5 w-3.5" /> Clear Filters
            </AButton>
          )}
        </div>

        {!hydrated ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading activity timeline…</div>
        ) : visible.length === 0 ? (
          <EmptyState
            title="No activities match these filters"
            body="Try clearing the search term, date range, category or action type filter."
            action={filtersOn ? <AButton onClick={clearFilters}>Clear Filters</AButton> : undefined}
          />
        ) : (
          <div className="space-y-8 p-4 sm:p-6">
            {groupedByDay.map((group) => (
              <section key={group.dayKey} aria-label={group.label}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    {group.label}
                  </span>
                  <div className="h-px flex-1 bg-slate-100" />
                  <span className="text-xs text-slate-400 tabular-nums">
                    {group.records.length} {group.records.length === 1 ? "event" : "events"}
                  </span>
                </div>

                <ol className="relative space-y-3 pl-4 before:absolute before:bottom-3 before:left-[19px] before:top-3 before:w-px before:bg-slate-200 sm:pl-6 sm:before:left-[23px]">
                  {group.records.map((rec) => {
                    const meta = ACTIVITY_CATEGORY_META[rec.category];
                    const Icon = meta.icon;
                    return (
                      <li key={rec.id} className="relative pl-6 sm:pl-7">
                        <span
                          className={cn(
                            "absolute -left-2 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-sm sm:-left-1.5 sm:h-9 sm:w-9",
                            meta.nodeClass,
                          )}
                          aria-hidden
                        >
                          <Icon className="h-4 w-4" />
                        </span>

                        <button
                          type="button"
                          onClick={() => setSelected(rec)}
                          className="group block w-full rounded-xl border border-slate-200/90 bg-white p-4 text-left transition hover:border-gold-400/70 hover:bg-slate-50/60 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-gold-400/40"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-slate-900 group-hover:text-gold-700 break-words">
                                  {rec.title}
                                </h3>
                                {rec.source === "live" && <Badge tone="gold">Live</Badge>}
                              </div>
                              <p className="mt-1 break-words text-[13px] leading-relaxed text-slate-600">
                                {rec.description}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 text-xs text-slate-400 sm:flex-col sm:items-end">
                              <span className="whitespace-nowrap font-medium text-slate-600 tabular-nums">
                                {timeOnlyUtc(rec.timestamp)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 group-hover:text-gold-700">
                                <Eye className="h-3 w-3" /> Details
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 text-xs">
                            <Badge tone={meta.tone}>{ACTIVITY_CATEGORY_LABEL[rec.category]}</Badge>
                            <Badge tone={ACTION_TONE[rec.actionType]}>{ACTIVITY_ACTION_LABEL[rec.actionType]}</Badge>
                            {rec.status && (
                              <Badge tone={STATUS_TONE[rec.status]} dot>
                                {ACTIVITY_STATUS_LABEL[rec.status]}
                              </Badge>
                            )}
                            <span className="ml-auto flex flex-wrap items-center gap-2 text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <UserRound className="h-3.5 w-3.5 text-slate-400" />
                                <b className="font-medium text-slate-700">{rec.actor}</b>
                              </span>
                              {(rec.entityName || rec.entityId) && (
                                <span className="ad-mono rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                                  {rec.entityName ? rec.entityName : ""}
                                  {rec.entityName && rec.entityId ? " · " : ""}
                                  {rec.entityId ?? ""}
                                </span>
                              )}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}

        {hasMore && (
          <div className="flex flex-col items-center gap-2 border-t border-slate-100 px-4 py-4">
            <AButton
              variant="secondary"
              onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
            >
              <ChevronDown className="h-4 w-4" />
              Load more ({Math.min(PAGE_STEP, filtered.length - visible.length)} of {filtered.length - visible.length} remaining)
            </AButton>
          </div>
        )}
      </Card>

      <Modal
        theme="light"
        size="md"
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.title ?? "Activity details"}
        description={selected ? `${selected.id} · ${formatDateTime(selected.timestamp)} UTC` : undefined}
        footer={<AButton onClick={() => setSelected(null)}>Close</AButton>}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge tone={ACTIVITY_CATEGORY_META[selected.category].tone}>
                {ACTIVITY_CATEGORY_LABEL[selected.category]}
              </Badge>
              <Badge tone={ACTION_TONE[selected.actionType]}>
                {ACTIVITY_ACTION_LABEL[selected.actionType]}
              </Badge>
              {selected.status && (
                <Badge tone={STATUS_TONE[selected.status]} dot>
                  {ACTIVITY_STATUS_LABEL[selected.status]}
                </Badge>
              )}
              {selected.source === "live" && <Badge tone="gold">Live session event</Badge>}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Full description</p>
              <p className="mt-1.5 break-words leading-relaxed text-slate-700">{selected.description}</p>
            </div>

            <dl className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Actor / Admin</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selected.actor}
                  {selected.actorRole && <span className="ml-1.5 text-xs font-normal text-slate-500">({selected.actorRole})</span>}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Exact date &amp; time</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{formatDateTime(selected.timestamp)} UTC</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Category</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{ACTIVITY_CATEGORY_LABEL[selected.category]}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Action type</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{ACTIVITY_ACTION_LABEL[selected.actionType]}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Related entity</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selected.entityName || selected.entityId ? (
                    <>
                      {selected.entityName ?? "—"}
                      {selected.entityId && <span className="ad-mono ml-2 text-xs text-slate-500">({selected.entityId})</span>}
                    </>
                  ) : (
                    <span className="text-slate-400">None specified</span>
                  )}
                </dd>
              </div>
            </dl>

            {selected.metadata && Object.keys(selected.metadata).length > 0 && (
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">Recorded attributes</p>
                <dl className="grid gap-2 text-xs sm:grid-cols-2">
                  {Object.entries(selected.metadata).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-slate-50 px-3 py-2">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="ad-mono mt-0.5 font-medium text-slate-800">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={confirmRestore}
        onClose={() => setConfirmRestore(false)}
        title="Restore sample activity timeline?"
        body="This resets the Activity Timeline to its initial seeded administrative history and clears any live events recorded in this browser."
        confirmLabel="Restore sample"
        danger
        onConfirm={() => {
          restoreSeed();
          clearFilters();
          toast("Sample activity timeline restored.", "info");
        }}
      />
    </div>
  );
}

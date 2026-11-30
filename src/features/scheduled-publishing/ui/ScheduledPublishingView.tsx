"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Ban,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock4,
  Eye,
  EyeOff,
  Info,
  List,
  Pencil,
  RefreshCw,
  RotateCcw,
  UploadCloud,
  XCircle,
} from "lucide-react";
import {
  AButton,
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
  StatCard,
  Th,
  ViewModeToggle,
  type ListingViewMode,
} from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";
import { scheduleStore } from "../scheduleStore";
import { processDueSchedules } from "../schedulerEngine";
import {
  formatReadableDate,
  formatScheduleTime12h,
  formatTimezoneDisplay,
  getApplicationTimezone,
} from "../timezone";
import {
  SCHEDULE_ACTION_LABEL,
  SCHEDULE_STATUS_LABEL,
  type ScheduleActionType,
  type ScheduledGameAction,
  type ScheduleStatus,
} from "../types";
import { useScheduledPublishing } from "../useScheduledPublishing";
import { ScheduleCalendarView } from "./ScheduleCalendarView";
import { CancelScheduleModal, ScheduleDetailsModal } from "./ScheduleDetailAndCancelModals";
import { ScheduleFormModal } from "./ScheduleFormModal";
import { ACTION_META, SCHEDULE_STATUS_TONE } from "./scheduleMeta";

type SortMode = "scheduled_desc" | "scheduled_asc" | "created_desc";

const PAGE_SIZE = 8;

export function ScheduledPublishingView() {
  const { schedules, hydrated } = useScheduledPublishing();
  const toast = useToast();

  const timezone = useMemo(() => getApplicationTimezone(), []);

  const [displayMode, setDisplayMode] = useState<"list" | "calendar">("list");
  const [listMode, setListMode] = useState<ListingViewMode>("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ScheduleStatus>("all");
  const [actionFilter, setActionFilter] = useState<"all" | ScheduleActionType>("all");
  const [sortMode, setSortMode] = useState<SortMode>("scheduled_desc");
  const [page, setPage] = useState(1);

  const [formState, setFormState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    actionType: ScheduleActionType;
    editing: ScheduledGameAction | null;
  }>({ open: false, mode: "create", actionType: "publish", editing: null });

  const [detailItem, setDetailItem] = useState<ScheduledGameAction | null>(null);
  const [cancelTarget, setCancelTarget] = useState<ScheduledGameAction | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);

  // Trigger a due-schedule evaluation upon visiting the Scheduled Publishing console.
  useEffect(() => {
    if (!hydrated) return;
    processDueSchedules();
  }, [hydrated]);

  const counts = useMemo(() => {
    let upcomingPublish = 0;
    let upcomingUnpublish = 0;
    let completed = 0;
    let cancelledOrFailed = 0;
    for (const s of schedules) {
      if (s.status === "upcoming") {
        if (s.actionType === "publish") upcomingPublish += 1;
        else upcomingUnpublish += 1;
      } else if (s.status === "published" || s.status === "unpublished") {
        completed += 1;
      } else {
        cancelledOrFailed += 1;
      }
    }
    return {
      total: schedules.length,
      upcomingPublish,
      upcomingUnpublish,
      completed,
      cancelledOrFailed,
    };
  }, [schedules]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = schedules.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (actionFilter !== "all" && s.actionType !== actionFilter) return false;
      if (q) {
        const hay = `${s.id} ${s.gameName} ${s.gameCategory} ${s.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "scheduled_asc") {
        return a.scheduledAt.localeCompare(b.scheduledAt) || a.id.localeCompare(b.id);
      }
      if (sortMode === "created_desc") {
        return b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
      }
      return b.scheduledAt.localeCompare(a.scheduledAt) || b.id.localeCompare(a.id);
    });
  }, [schedules, search, statusFilter, actionFilter, sortMode]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageRows = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  const hasFilters =
    search.trim() !== "" || statusFilter !== "all" || actionFilter !== "all" || sortMode !== "scheduled_desc";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setActionFilter("all");
    setSortMode("scheduled_desc");
    setPage(1);
  };

  const openCreate = (actionType: ScheduleActionType) => {
    setFormState({ open: true, mode: "create", actionType, editing: null });
  };

  const openEdit = (item: ScheduledGameAction) => {
    setFormState({ open: true, mode: "edit", actionType: item.actionType, editing: item });
  };

  const handleManualCheck = () => {
    const res = processDueSchedules();
    if (res.checked === 0) {
      toast("All upcoming schedules are still in the future.", "info");
      return;
    }
    if (res.failed > 0 && res.executed === 0) {
      toast(`${res.failed} due schedule(s) failed validation and were marked Failed.`, "error");
    } else if (res.failed > 0) {
      toast(`Processed ${res.executed} due schedule(s); ${res.failed} failed.`, "info");
    } else {
      toast(`Processed ${res.executed} due schedule(s) and updated the Game Catalog.`, "success");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scheduled Game Publishing"
        description={`Schedule future catalog publications or removals using ${formatTimezoneDisplay(timezone)}.`}
        actions={
          <>
            <AButton size="sm" onClick={handleManualCheck}>
              <RefreshCw className="h-3.5 w-3.5" /> Check Due Now
            </AButton>
            <AButton size="sm" variant="ghost" onClick={() => setConfirmRestore(true)}>
              <RotateCcw className="h-3.5 w-3.5" /> Restore Sample
            </AButton>
            <AButton variant="gold" onClick={() => openCreate("unpublish")}>
              <EyeOff className="h-4 w-4" /> Schedule Game Unpublishing
            </AButton>
            <AButton variant="primary" onClick={() => openCreate("publish")}>
              <UploadCloud className="h-4 w-4" /> Schedule Game Publishing
            </AButton>
          </>
        }
      />

      {/* 5 Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Total Scheduled Actions"
          value={hydrated ? String(counts.total) : "—"}
          hint="All upcoming & historical records"
          icon={<CalendarClock className="h-4 w-4" />}
        />
        <StatCard
          label="Upcoming Publications"
          value={hydrated ? String(counts.upcomingPublish) : "—"}
          hint="Queued to go live"
          icon={<UploadCloud className="h-4 w-4" />}
        />
        <StatCard
          label="Upcoming Unpublishing"
          value={hydrated ? String(counts.upcomingUnpublish) : "—"}
          hint="Queued for catalog removal"
          icon={<Clock4 className="h-4 w-4" />}
        />
        <StatCard
          label="Successfully Completed"
          value={hydrated ? String(counts.completed) : "—"}
          hint="Published or unpublished on time"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <StatCard
          label="Cancelled / Failed"
          value={hydrated ? String(counts.cancelledOrFailed) : "—"}
          hint="Halted or validation blocked"
          icon={<XCircle className="h-4 w-4" />}
        />
      </div>

      {/* Transparent Frontend Simulation Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 sm:mt-0" />
          <p>
            <strong className="font-semibold text-slate-800">Frontend Simulation Mode:</strong>{" "}
            Due schedules are checked automatically when Super Admin initializes, regains browser focus, or every 15 seconds while active. Schedules cannot run while the browser is closed.
          </p>
        </div>
        <span className="shrink-0 font-medium text-slate-700">
          Timezone: {formatTimezoneDisplay(timezone)}
        </span>
      </div>

      {/* Filters + View Switcher */}
      <Card>
        <CardHeader
          title="Scheduled Queue & History"
          description="Synchronized with the Game Catalog and Super Admin Notification Center"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setDisplayMode("list")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    displayMode === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> List View
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode("calendar")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    displayMode === "calendar" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" /> Calendar View
                </button>
              </div>
              {displayMode === "list" && <ViewModeToggle mode={listMode} onChange={setListMode} />}
            </div>
          }
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="min-w-[220px] flex-1">
            <SearchInput
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by game name or description…"
              aria-label="Search scheduled actions"
            />
          </div>

          <ASelect
            label="Status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "all" | ScheduleStatus);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="published">Published</option>
            <option value="unpublished">Unpublished</option>
            <option value="cancelled">Cancelled</option>
            <option value="failed">Failed</option>
          </ASelect>

          <ASelect
            label="Action"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value as "all" | ScheduleActionType);
              setPage(1);
            }}
          >
            <option value="all">All Actions</option>
            <option value="publish">Publish</option>
            <option value="unpublish">Unpublish</option>
          </ASelect>

          <ASelect
            label="Sort"
            value={sortMode}
            onChange={(e) => {
              setSortMode(e.target.value as SortMode);
              setPage(1);
            }}
          >
            <option value="scheduled_desc">Scheduled Date: Newest First</option>
            <option value="scheduled_asc">Scheduled Date: Oldest First</option>
            <option value="created_desc">Recently Created</option>
          </ASelect>

          {hasFilters && (
            <AButton size="sm" variant="ghost" onClick={clearFilters}>
              Clear Filters
            </AButton>
          )}
        </div>

        {!hydrated ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : displayMode === "calendar" ? (
          <div className="p-4 sm:p-5">
            <ScheduleCalendarView
              schedules={filtered}
              timezone={timezone}
              onSelectSchedule={setDetailItem}
              onSchedulePublish={() => openCreate("publish")}
            />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No scheduled actions found"
            body={
              hasFilters
                ? "Try clearing your search or status/action filters to see all scheduled items."
                : "Create your first scheduled publish or unpublish action for any eligible game in the catalog."
            }
            action={
              hasFilters ? (
                <AButton size="sm" onClick={clearFilters}>
                  Clear Filters
                </AButton>
              ) : (
                <AButton size="sm" variant="primary" onClick={() => openCreate("publish")}>
                  Schedule Game Publishing
                </AButton>
              )
            }
          />
        ) : (
          <>
            <ResponsiveDataView
              mode={listMode}
              table={
                <table className="w-full min-w-[1040px] text-sm">
                  <thead className="bg-slate-50/70">
                    <tr>
                      <Th>Game Name</Th>
                      <Th>Game Category</Th>
                      <Th>Action Type</Th>
                      <Th>Scheduled Date</Th>
                      <Th>Scheduled Time</Th>
                      <Th>Timezone</Th>
                      <Th>Created Date</Th>
                      <Th>Status</Th>
                      <Th align="right">Actions</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pageRows.map((row) => {
                      const actionMeta = ACTION_META[row.actionType];
                      const ActionIcon = actionMeta.Icon;
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => setDetailItem(row)}
                              className="text-left font-semibold text-slate-900 hover:text-gold-600"
                            >
                              {row.gameName}
                            </button>
                            <p className="text-xs text-slate-400">{row.id}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{row.gameCategory}</td>
                          <td className="px-4 py-3">
                            <Badge tone={actionMeta.tone}>
                              <ActionIcon className="h-3 w-3" /> {SCHEDULE_ACTION_LABEL[row.actionType]}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-medium tabular-nums text-slate-800">
                            {formatReadableDate(row.scheduledDate)}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {formatScheduleTime12h(row.scheduledTime)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">{row.timezone}</td>
                          <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(row.createdAt)}</td>
                          <td className="px-4 py-3">
                            <Badge tone={SCHEDULE_STATUS_TONE[row.status]} dot>
                              {SCHEDULE_STATUS_LABEL[row.status]}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1.5">
                              <AButton size="sm" onClick={() => setDetailItem(row)} title="View details">
                                <Eye className="h-3.5 w-3.5" /> View
                              </AButton>
                              {row.status === "upcoming" && (
                                <>
                                  <AButton size="sm" onClick={() => openEdit(row)} title="Edit schedule">
                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                  </AButton>
                                  <AButton size="sm" variant="danger" onClick={() => setCancelTarget(row)} title="Cancel schedule">
                                    <Ban className="h-3.5 w-3.5" /> Cancel
                                  </AButton>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              }
              cards={
                <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
                  {pageRows.map((row) => {
                    const actionMeta = ACTION_META[row.actionType];
                    const ActionIcon = actionMeta.Icon;
                    return (
                      <ListingCard key={row.id}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{row.gameName}</p>
                            <p className="text-xs text-slate-500">
                              {row.id} · {row.gameCategory}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Badge tone={actionMeta.tone}>
                              <ActionIcon className="h-3 w-3" /> {actionMeta.label}
                            </Badge>
                            <Badge tone={SCHEDULE_STATUS_TONE[row.status]} dot>
                              {SCHEDULE_STATUS_LABEL[row.status]}
                            </Badge>
                          </div>
                        </div>

                        <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
                          <ListingField label="Scheduled Date">{formatReadableDate(row.scheduledDate)}</ListingField>
                          <ListingField label="Scheduled Time">{formatScheduleTime12h(row.scheduledTime)}</ListingField>
                          <ListingField label="Timezone">{row.timezone}</ListingField>
                          <ListingField label="Created">{formatDateTime(row.createdAt)}</ListingField>
                        </dl>

                        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                          <AButton size="sm" onClick={() => setDetailItem(row)}>
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </AButton>
                          {row.status === "upcoming" && (
                            <>
                              <AButton size="sm" onClick={() => openEdit(row)}>
                                <Pencil className="h-3.5 w-3.5" /> Edit
                              </AButton>
                              <AButton size="sm" variant="danger" onClick={() => setCancelTarget(row)}>
                                <Ban className="h-3.5 w-3.5" /> Cancel
                              </AButton>
                            </>
                          )}
                        </div>
                      </ListingCard>
                    );
                  })}
                </div>
              }
            />

            <Pagination
              page={safePage}
              total={filtered.length}
              pageSize={PAGE_SIZE}
              onPage={setPage}
            />
          </>
        )}
      </Card>

      <ScheduleFormModal
        open={formState.open}
        mode={formState.mode}
        initialActionType={formState.actionType}
        editingSchedule={formState.editing}
        existingSchedules={schedules}
        timezone={timezone}
        onClose={() => setFormState((prev) => ({ ...prev, open: false, editing: null }))}
      />

      <ScheduleDetailsModal
        schedule={detailItem}
        onClose={() => setDetailItem(null)}
        onEdit={openEdit}
        onRequestCancel={setCancelTarget}
      />

      <CancelScheduleModal
        schedule={cancelTarget}
        onClose={() => setCancelTarget(null)}
      />

      <Modal
        open={confirmRestore}
        onClose={() => setConfirmRestore(false)}
        theme="light"
        size="sm"
        title="Restore Sample Schedules?"
        description="Resets the scheduled publishing queue in localStorage back to the initial deterministic sample dataset."
        footer={
          <>
            <AButton onClick={() => setConfirmRestore(false)}>Keep Current</AButton>
            <AButton
              variant="primary"
              onClick={() => {
                scheduleStore.restoreSeed();
                setConfirmRestore(false);
                toast("Sample schedules restored.", "info");
              }}
            >
              Restore Sample
            </AButton>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Any custom upcoming, cancelled, or completed schedule entries you created will be replaced by the sample dataset.
        </p>
      </Modal>
    </div>
  );
}

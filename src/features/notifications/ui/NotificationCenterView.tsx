"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  Inbox,
  Mail,
  MailOpen,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { ConfirmModal } from "@/components/admin/UserDialogs";
import {
  AButton,
  ASelect,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  SearchInput,
  StatCard,
} from "@/components/admin/ui";
import { useToast } from "@/components/ui/toast";
import { cn, formatDateTime } from "@/lib/utils";
import {
  CATEGORY_LABEL,
  SEVERITY_LABEL,
  type NotificationCategory,
  type NotificationReadFilter,
} from "../types";
import { useSuperAdminNotifications } from "../useNotifications";
import { CATEGORY_META, SEVERITY_TONE } from "./notificationMeta";

const READ_TABS: { value: NotificationReadFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

const CATEGORIES: NotificationCategory[] = ["hierarchy", "coins", "games", "security", "system"];

export function NotificationCenterView() {
  const toast = useToast();
  const {
    notifications,
    unreadCount,
    hydrated,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    deleteNotification,
    clearAll,
    restoreDemo,
  } = useSuperAdminNotifications();

  const [q, setQ] = useState("");
  const [readFilter, setReadFilter] = useState<NotificationReadFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | NotificationCategory>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [confirmClear, setConfirmClear] = useState(false);

  const items = hydrated ? notifications : [];
  const totalCount = items.length;
  const liveUnread = hydrated ? unreadCount : 0;
  const readCount = totalCount - liveUnread;
  const alertCount = useMemo(
    () => items.filter((n) => n.severity === "critical" || n.severity === "warning").length,
    [items],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((n) => {
      if (readFilter === "unread" && n.read) return false;
      if (readFilter === "read" && !n.read) return false;
      if (categoryFilter !== "all" && n.category !== categoryFilter) return false;
      if (!needle) return true;
      return [n.title, n.message, n.actor ?? "", CATEGORY_LABEL[n.category], SEVERITY_LABEL[n.severity], n.id]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [items, q, readFilter, categoryFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const filtersOn = !!q.trim() || readFilter !== "all" || categoryFilter !== "all";
  const resetFilters = () => {
    setQ("");
    setReadFilter("all");
    setCategoryFilter("all");
    setPage(1);
  };

  const tabCounts: Record<NotificationReadFilter, number> = {
    all: totalCount,
    unread: liveUnread,
    read: readCount,
  };

  return (
    <div>
      <PageHeader
        title="Notification Center"
        description="Monitor platform alerts across masters, clients, virtual coins, game packages, security and system health."
        actions={
          <>
            <AButton
              onClick={() => {
                restoreDemo();
                resetFilters();
                toast("Sample notifications restored.", "info");
              }}
            >
              <RotateCcw className="h-4 w-4" /> Restore sample
            </AButton>
            <AButton
              variant="primary"
              disabled={liveUnread === 0}
              onClick={() => {
                markAllAsRead();
                toast("All notifications marked as read.", "success");
              }}
            >
              <CheckCheck className="h-4 w-4" /> Mark all as read
            </AButton>
            <AButton
              variant="danger"
              disabled={totalCount === 0}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 className="h-4 w-4" /> Clear all
            </AButton>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total notifications" value={String(totalCount)} icon={<Bell />} hint="persisted in browser" />
        <StatCard label="Unread" value={String(liveUnread)} icon={<Mail />} hint="awaiting review" />
        <StatCard label="Read" value={String(readCount)} icon={<MailOpen />} hint="already acknowledged" />
        <StatCard label="Warnings & critical" value={String(alertCount)} icon={<ShieldAlert />} hint="attention recommended" />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-end">
          <div className="flex flex-1 flex-col gap-1 text-xs font-medium text-slate-500">
            <span>Search</span>
            <SearchInput
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, message, actor or ID"
              aria-label="Search notifications"
            />
          </div>

          <ASelect
            label="Category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as "all" | NotificationCategory);
              setPage(1);
            }}
            className="lg:w-52"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </ASelect>

          <div className="flex flex-col gap-1 text-xs font-medium text-slate-500">
            <span>Status</span>
            <div
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
              role="tablist"
              aria-label="Filter notifications by read status"
            >
              {READ_TABS.map((t) => {
                const active = readFilter === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setReadFilter(t.value);
                      setPage(1);
                    }}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition",
                      active ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
                    )}
                  >
                    <span>{t.label}</span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-px text-[11px] tabular-nums",
                        active ? "bg-slate-900 text-white" : "bg-slate-200/80 text-slate-600",
                      )}
                    >
                      {tabCounts[t.value]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {filtersOn && (
            <AButton variant="ghost" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" /> Reset
            </AButton>
          )}
        </div>

        {filtersOn && (
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-2 text-[13px] text-slate-600">
            <span>
              {filtered.length} matching {filtered.length === 1 ? "notification" : "notifications"}
            </span>
            <AButton variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset filters
            </AButton>
          </div>
        )}

        {!visible.length ? (
          <EmptyState
            title={totalCount === 0 ? "No notifications" : "No notifications match these filters"}
            body={
              totalCount === 0
                ? "All notifications have been cleared. You can restore the sample feed anytime."
                : "Try adjusting your search query, category, or read status filter."
            }
            action={
              totalCount === 0 ? (
                <AButton
                  variant="primary"
                  onClick={() => {
                    restoreDemo();
                    toast("Sample notifications restored.", "info");
                  }}
                >
                  <Inbox className="h-4 w-4" /> Restore sample notifications
                </AButton>
              ) : (
                <AButton onClick={resetFilters}>Reset filters</AButton>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((n) => {
              const meta = CATEGORY_META[n.category];
              const Icon = meta.icon;
              return (
                <li
                  key={n.id}
                  className={cn(
                    "relative flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-start sm:justify-between",
                    !n.read && "bg-amber-50/35",
                  )}
                >
                  {!n.read && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r bg-gold-500" aria-hidden />}

                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span
                      className={cn(
                        "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
                        meta.iconWrapClass,
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.read && <span className="h-2 w-2 rounded-full bg-gold-500" title="Unread" />}
                        <h3 className={cn("text-sm", n.read ? "font-medium text-slate-800" : "font-semibold text-slate-900")}>
                          {n.title}
                        </h3>
                        <Badge tone={meta.tone}>{CATEGORY_LABEL[n.category]}</Badge>
                        <Badge tone={SEVERITY_TONE[n.severity]} dot>
                          {SEVERITY_LABEL[n.severity]}
                        </Badge>
                        {!n.read && <Badge tone="gold">Unread</Badge>}
                      </div>

                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{n.message}</p>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                        <span className="ad-mono">{n.id}</span>
                        <span>·</span>
                        <span>{formatDateTime(n.createdAt)}</span>
                        {n.actor && (
                          <>
                            <span>·</span>
                            <span className="text-slate-500">Source: {n.actor}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                    {n.href && (
                      <Link
                        href={n.href}
                        onClick={() => {
                          if (!n.read) markAsRead(n.id);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-slate-900"
                      >
                        {n.actionLabel ?? "Open"} <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    {n.read ? (
                      <AButton
                        size="sm"
                        onClick={() => {
                          markAsUnread(n.id);
                          toast("Marked as unread.", "info");
                        }}
                      >
                        <MailOpen className="h-3.5 w-3.5" /> Mark unread
                      </AButton>
                    ) : (
                      <AButton
                        size="sm"
                        variant="gold"
                        onClick={() => {
                          markAsRead(n.id);
                          toast("Marked as read.", "success");
                        }}
                      >
                        <Check className="h-3.5 w-3.5" /> Mark read
                      </AButton>
                    )}

                    <AButton
                      size="sm"
                      variant="ghost"
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      aria-label={`Delete ${n.title}`}
                      onClick={() => {
                        deleteNotification(n.id);
                        toast("Notification deleted.", "info");
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </AButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <Pagination
          page={currentPage}
          pageSize={pageSize}
          total={filtered.length}
          onPage={setPage}
          onPageSize={(n) => {
            setPageSize(n);
            setPage(1);
          }}
        />
      </Card>

      <ConfirmModal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear all notifications?"
        body={`This removes all ${totalCount} notifications from your Notification Center. You can restore sample notifications later if needed.`}
        confirmLabel="Clear all"
        danger
        onConfirm={() => {
          clearAll();
          toast("All notifications cleared.", "info");
        }}
      />
    </div>
  );
}

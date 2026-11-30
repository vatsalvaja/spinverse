"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Bell, Check, CheckCheck, MailOpen, Trash2 } from "lucide-react";
import { Badge } from "@/components/admin/ui";
import { useToast } from "@/components/ui/toast";
import { cn, formatDateTime } from "@/lib/utils";
import { CATEGORY_LABEL } from "../types";
import { useSuperAdminNotifications } from "../useNotifications";
import { CATEGORY_META, SEVERITY_TONE } from "./notificationMeta";

const RECENT_LIMIT = 6;

export function NotificationBell() {
  const router = useRouter();
  const toast = useToast();
  const {
    notifications,
    unreadCount,
    hydrated,
    markAsRead,
    toggleRead,
    markAllAsRead,
    deleteNotification,
  } = useSuperAdminNotifications();

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 396 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const recent = useMemo(() => notifications.slice(0, RECENT_LIMIT), [notifications]);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const updatePosition = () => {
      if (!btnRef.current) return;
      const r = btnRef.current.getBoundingClientRect();
      const width = Math.min(400, window.innerWidth - 16);
      const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
      setPos({ top: r.bottom + 8, left, width });
    };
    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || btnRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const displayedCount = hydrated ? unreadCount : 0;
  const badgeText = displayedCount > 99 ? "99+" : String(displayedCount);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={displayedCount > 0 ? `Notifications (${displayedCount} unread)` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-slate-900",
          open && "bg-slate-100 text-slate-900 ring-slate-300",
        )}
      >
        <Bell className="h-[18px] w-[18px]" />
        {displayedCount > 0 && (
          <span
            aria-hidden
            className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white tabular-nums ring-2 ring-white"
          >
            {badgeText}
          </span>
        )}
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="Recent notifications"
            style={{ top: pos.top, left: pos.left, width: pos.width }}
            className="sv-admin-root fixed z-[95] overflow-hidden rounded-xl border border-slate-200 !bg-white text-slate-800 shadow-pop"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">Notifications</h2>
                {displayedCount > 0 && (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20 tabular-nums">
                    {displayedCount} unread
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={displayedCount === 0}
                onClick={() => {
                  markAllAsRead();
                  toast("All notifications marked as read.", "success");
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            </div>

            {recent.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Bell className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-900">No notifications</p>
                <p className="mt-1 text-xs text-slate-500">You&apos;re all caught up across SpinVerse.</p>
              </div>
            ) : (
              <ul className="max-h-[380px] divide-y divide-slate-100 overflow-y-auto">
                {recent.map((n) => {
                  const meta = CATEGORY_META[n.category];
                  const Icon = meta.icon;
                  return (
                    <li
                      key={n.id}
                      className={cn(
                        "group relative px-4 py-3 transition hover:bg-slate-50/80",
                        !n.read && "bg-amber-50/40",
                      )}
                    >
                      {!n.read && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-gold-500" aria-hidden />}
                      <div className="flex items-start gap-3">
                        <span
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
                            meta.iconWrapClass,
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (!n.read) markAsRead(n.id);
                                setOpen(false);
                                router.push(n.href ?? "/super-admin/notifications");
                              }}
                              className="text-left focus:outline-none"
                            >
                              <p className={cn("text-[13px] leading-snug hover:text-gold-700", n.read ? "font-medium text-slate-700" : "font-semibold text-slate-900")}>
                                {!n.read && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-gold-500 align-middle" />}
                                {n.title}
                              </p>
                            </button>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{n.message}</p>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone={SEVERITY_TONE[n.severity]}>{CATEGORY_LABEL[n.category]}</Badge>
                              <span className="text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => toggleRead(n.id)}
                                title={n.read ? "Mark as unread" : "Mark as read"}
                                aria-label={n.read ? `Mark "${n.title}" as unread` : `Mark "${n.title}" as read`}
                                className="rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                              >
                                {n.read ? <MailOpen className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteNotification(n.id);
                                  toast("Notification deleted.", "info");
                                }}
                                title="Delete notification"
                                aria-label={`Delete "${n.title}"`}
                                className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
              <span className="text-[11px] text-slate-500 tabular-nums">
                {notifications.length === 0 ? "0 notifications" : `Showing ${recent.length} of ${notifications.length}`}
              </span>
              <Link
                href="/super-admin/notifications"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:text-gold-800 hover:underline"
              >
                Open Notification Center <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

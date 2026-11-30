"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { notificationsStore } from "./notificationsStore";

export function useSuperAdminNotifications() {
  const snap = useSyncExternalStore(
    notificationsStore.subscribe,
    notificationsStore.getSnapshot,
    notificationsStore.getServerSnapshot,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const unreadCount = useMemo(
    () => snap.items.reduce((count, item) => (item.read ? count : count + 1), 0),
    [snap.items],
  );

  return {
    notifications: snap.items,
    unreadCount,
    hydrated,
    markAsRead: notificationsStore.markAsRead,
    markAsUnread: notificationsStore.markAsUnread,
    toggleRead: notificationsStore.toggleRead,
    markAllAsRead: notificationsStore.markAllAsRead,
    deleteNotification: notificationsStore.remove,
    clearAll: notificationsStore.clearAll,
    restoreDemo: notificationsStore.restoreDemo,
  };
}

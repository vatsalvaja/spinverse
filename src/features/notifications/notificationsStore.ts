import { buildSeedNotifications } from "./seed";
import type { NotificationStoreSnapshot, SuperAdminNotification } from "./types";

export const NOTIFICATIONS_STORAGE_KEY = "sv-super-admin-notifications-v1";
const SCHEMA_VERSION = 1;

const SERVER_SNAPSHOT: NotificationStoreSnapshot = {
  schema: SCHEMA_VERSION,
  items: buildSeedNotifications(),
};

let snapshot: NotificationStoreSnapshot = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

function sortNewestFirst(items: SuperAdminNotification[]): SuperAdminNotification[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

function isValidItem(v: unknown): v is SuperAdminNotification {
  if (!v || typeof v !== "object") return false;
  const n = v as Partial<SuperAdminNotification>;
  return (
    typeof n.id === "string" &&
    typeof n.title === "string" &&
    typeof n.message === "string" &&
    typeof n.category === "string" &&
    typeof n.severity === "string" &&
    typeof n.read === "boolean" &&
    typeof n.createdAt === "string"
  );
}

function readStored(): NotificationStoreSnapshot | null {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<NotificationStoreSnapshot>;
    if (parsed.schema !== SCHEMA_VERSION || !Array.isArray(parsed.items)) return null;
    return {
      schema: SCHEMA_VERSION,
      items: sortNewestFirst(parsed.items.filter(isValidItem)),
    };
  } catch {
    return null;
  }
}

function persist(next: NotificationStoreSnapshot) {
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors; keep working in memory.
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const stored = readStored();
  if (stored) {
    snapshot = stored;
  } else {
    snapshot = { schema: SCHEMA_VERSION, items: sortNewestFirst(buildSeedNotifications()) };
    persist(snapshot);
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== NOTIFICATIONS_STORAGE_KEY && e.key !== null) return;
    const next = readStored();
    if (next) {
      snapshot = next;
      emit();
    }
  });
}

function nextNotificationId(items: SuperAdminNotification[]): string {
  const maxNum = items.reduce((max, item) => {
    const m = /^NTF-(\d+)$/.exec(item.id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1012);
  return `NTF-${maxNum + 1}`;
}

export type NewNotificationInput = Omit<SuperAdminNotification, "id" | "createdAt" | "read"> & {
  createdAt?: string;
  read?: boolean;
};

function commit(update: (items: SuperAdminNotification[]) => SuperAdminNotification[]) {
  ensureLoaded();
  const next: NotificationStoreSnapshot = {
    schema: SCHEMA_VERSION,
    items: sortNewestFirst(update(snapshot.items)),
  };
  snapshot = next;
  persist(next);
  emit();
}

export const notificationsStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot(): NotificationStoreSnapshot {
    ensureLoaded();
    return snapshot;
  },

  getServerSnapshot(): NotificationStoreSnapshot {
    return SERVER_SNAPSHOT;
  },

  push(input: NewNotificationInput): SuperAdminNotification | null {
    if (typeof window === "undefined") return null;
    ensureLoaded();
    const record: SuperAdminNotification = {
      ...input,
      id: nextNotificationId(snapshot.items),
      createdAt: input.createdAt ?? new Date().toISOString(),
      read: input.read ?? false,
    };
    commit((items) => [record, ...items]);
    return record;
  },

  markAsRead(id: string) {
    commit((items) => items.map((n) => (n.id === id && !n.read ? { ...n, read: true } : n)));
  },

  markAsUnread(id: string) {
    commit((items) => items.map((n) => (n.id === id && n.read ? { ...n, read: false } : n)));
  },

  toggleRead(id: string) {
    commit((items) => items.map((n) => (n.id === id ? { ...n, read: !n.read } : n)));
  },

  markAllAsRead() {
    commit((items) => items.map((n) => (n.read ? n : { ...n, read: true })));
  },

  remove(id: string) {
    commit((items) => items.filter((n) => n.id !== id));
  },

  clearAll() {
    commit(() => []);
  },

  restoreDemo() {
    commit(() => buildSeedNotifications());
  },
};

import { buildSeedActivities } from "./seed";
import type { ActivityStoreSnapshot, AdminActivityRecord } from "./types";

export const ACTIVITY_STORAGE_KEY = "sv-super-admin-activity-timeline-v1";
const SCHEMA_VERSION = 1;

const FIXED_SERVER_ANCHOR = new Date("2026-11-30T12:00:00.000Z");

const SERVER_SNAPSHOT: ActivityStoreSnapshot = {
  schema: SCHEMA_VERSION,
  items: buildSeedActivities(FIXED_SERVER_ANCHOR),
};

let snapshot: ActivityStoreSnapshot = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

function sortNewestFirst(items: AdminActivityRecord[]): AdminActivityRecord[] {
  return [...items].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id));
}

function isValidRecord(v: unknown): v is AdminActivityRecord {
  if (!v || typeof v !== "object") return false;
  const r = v as Partial<AdminActivityRecord>;
  return (
    typeof r.id === "string" &&
    typeof r.title === "string" &&
    typeof r.description === "string" &&
    typeof r.category === "string" &&
    typeof r.actionType === "string" &&
    typeof r.actor === "string" &&
    typeof r.timestamp === "string"
  );
}

function readStored(): ActivityStoreSnapshot | null {
  try {
    const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActivityStoreSnapshot>;
    if (parsed.schema !== SCHEMA_VERSION || !Array.isArray(parsed.items)) return null;
    return {
      schema: SCHEMA_VERSION,
      items: sortNewestFirst(parsed.items.filter(isValidRecord)),
    };
  } catch {
    return null;
  }
}

function persist(next: ActivityStoreSnapshot) {
  try {
    localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode restrictions; keep working in memory.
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
    // Seed only once when no stored activity data exists.
    snapshot = {
      schema: SCHEMA_VERSION,
      items: sortNewestFirst(buildSeedActivities(new Date())),
    };
    persist(snapshot);
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== ACTIVITY_STORAGE_KEY && e.key !== null) return;
    const next = readStored();
    if (next) {
      snapshot = next;
      emit();
    }
  });
}

function nextActivityId(items: AdminActivityRecord[]): string {
  const maxNum = items.reduce((max, item) => {
    const m = /^ACT-(\d+)$/.exec(item.id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1026);
  return `ACT-${maxNum + 1}`;
}

export type NewActivityInput = Omit<AdminActivityRecord, "id" | "timestamp" | "source"> & {
  timestamp?: string;
};

export const activityStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot(): ActivityStoreSnapshot {
    ensureLoaded();
    return snapshot;
  },

  getServerSnapshot(): ActivityStoreSnapshot {
    return SERVER_SNAPSHOT;
  },

  /** Appends a live Super Admin activity event and persists to localStorage. */
  log(input: NewActivityInput): AdminActivityRecord | null {
    if (typeof window === "undefined") return null;
    ensureLoaded();
    const record: AdminActivityRecord = {
      ...input,
      id: nextActivityId(snapshot.items),
      timestamp: input.timestamp ?? new Date().toISOString(),
      source: "live",
    };
    const next: ActivityStoreSnapshot = {
      schema: SCHEMA_VERSION,
      items: sortNewestFirst([record, ...snapshot.items]),
    };
    snapshot = next;
    persist(next);
    emit();
    return record;
  },

  /** Restores the initial deterministic mock timeline. */
  restoreSeed() {
    if (typeof window === "undefined") return;
    ensureLoaded();
    const next: ActivityStoreSnapshot = {
      schema: SCHEMA_VERSION,
      items: sortNewestFirst(buildSeedActivities(new Date())),
    };
    snapshot = next;
    persist(next);
    emit();
  },
};

import { buildSeedSchedules } from "./seed";
import { getApplicationTimezone, zonedDateTimeToIso } from "./timezone";
import type { ScheduleActionType, ScheduledGameAction, ScheduleStatus, ScheduleStoreSnapshot } from "./types";

export const SCHEDULE_STORAGE_KEY = "sv-super-admin-scheduled-publishing-v1";
const SCHEMA_VERSION = 1;

const FIXED_SERVER_TZ = "UTC";
const FIXED_SERVER_ANCHOR = new Date("2026-11-30T12:00:00.000Z");

const SERVER_SNAPSHOT: ScheduleStoreSnapshot = {
  schema: SCHEMA_VERSION,
  items: buildSeedSchedules(FIXED_SERVER_TZ, FIXED_SERVER_ANCHOR),
};

let snapshot: ScheduleStoreSnapshot = SERVER_SNAPSHOT;
let loaded = false;
const listeners = new Set<() => void>();

const VALID_ACTIONS = new Set<ScheduleActionType>(["publish", "unpublish"]);
const VALID_STATUSES = new Set<ScheduleStatus>(["upcoming", "published", "unpublished", "cancelled", "failed"]);

function isValidSchedule(v: unknown): v is ScheduledGameAction {
  if (!v || typeof v !== "object") return false;
  const s = v as Partial<ScheduledGameAction>;
  return (
    typeof s.id === "string" &&
    typeof s.gameId === "string" &&
    typeof s.gameName === "string" &&
    typeof s.gameCategory === "string" &&
    typeof s.actionType === "string" &&
    VALID_ACTIONS.has(s.actionType as ScheduleActionType) &&
    typeof s.scheduledDate === "string" &&
    typeof s.scheduledTime === "string" &&
    typeof s.timezone === "string" &&
    typeof s.scheduledAt === "string" &&
    !Number.isNaN(Date.parse(s.scheduledAt)) &&
    typeof s.status === "string" &&
    VALID_STATUSES.has(s.status as ScheduleStatus) &&
    typeof s.createdAt === "string"
  );
}

function sortByCreatedNewest(items: ScheduledGameAction[]): ScheduledGameAction[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

function readStored(): ScheduleStoreSnapshot | null {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ScheduleStoreSnapshot>;
    if (parsed.schema !== SCHEMA_VERSION || !Array.isArray(parsed.items)) return null;
    return {
      schema: SCHEMA_VERSION,
      items: sortByCreatedNewest(parsed.items.filter(isValidSchedule)),
    };
  } catch {
    return null;
  }
}

function persist(next: ScheduleStoreSnapshot) {
  try {
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or restricted-mode errors while keeping in-memory state consistent.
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
    snapshot = {
      schema: SCHEMA_VERSION,
      items: sortByCreatedNewest(buildSeedSchedules(getApplicationTimezone(), new Date())),
    };
    persist(snapshot);
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== SCHEDULE_STORAGE_KEY && e.key !== null) return;
    const next = readStored();
    if (next) {
      snapshot = next;
      emit();
    }
  });
}

function commit(update: (items: ScheduledGameAction[]) => ScheduledGameAction[]) {
  ensureLoaded();
  const next: ScheduleStoreSnapshot = {
    schema: SCHEMA_VERSION,
    items: sortByCreatedNewest(update(snapshot.items)),
  };
  snapshot = next;
  persist(next);
  emit();
}

function nextScheduleId(items: ScheduledGameAction[]): string {
  const maxNum = items.reduce((max, item) => {
    const m = /^SCH-(\d+)$/.exec(item.id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 1007);
  return `SCH-${maxNum + 1}`;
}

export interface CreateScheduleInput {
  gameId: string;
  gameName: string;
  gameCategory: string;
  actionType: ScheduleActionType;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  description: string;
  createdBy?: string;
}

export interface UpdateScheduleInput {
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  description: string;
}

export const scheduleStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot(): ScheduleStoreSnapshot {
    ensureLoaded();
    return snapshot;
  },

  getServerSnapshot(): ScheduleStoreSnapshot {
    return SERVER_SNAPSHOT;
  },

  getById(id: string): ScheduledGameAction | undefined {
    ensureLoaded();
    return snapshot.items.find((s) => s.id === id);
  },

  create(input: CreateScheduleInput): ScheduledGameAction {
    ensureLoaded();
    const now = new Date().toISOString();
    const record: ScheduledGameAction = {
      id: nextScheduleId(snapshot.items),
      gameId: input.gameId,
      gameName: input.gameName,
      gameCategory: input.gameCategory,
      actionType: input.actionType,
      scheduledDate: input.scheduledDate,
      scheduledTime: input.scheduledTime,
      timezone: input.timezone,
      scheduledAt: zonedDateTimeToIso(input.scheduledDate, input.scheduledTime, input.timezone),
      description: input.description.trim(),
      status: "upcoming",
      createdAt: now,
      updatedAt: now,
      createdBy: input.createdBy ?? "Super Admin",
      executedAt: null,
      cancelledAt: null,
      cancellationReason: null,
      failureReason: null,
      source: "user",
    };
    commit((items) => [record, ...items]);
    return record;
  },

  updateSchedule(id: string, input: UpdateScheduleInput): ScheduledGameAction | null {
    ensureLoaded();
    let updated: ScheduledGameAction | null = null;
    const now = new Date().toISOString();
    commit((items) =>
      items.map((item) => {
        if (item.id !== id || item.status !== "upcoming") return item;
        updated = {
          ...item,
          scheduledDate: input.scheduledDate,
          scheduledTime: input.scheduledTime,
          timezone: input.timezone,
          scheduledAt: zonedDateTimeToIso(input.scheduledDate, input.scheduledTime, input.timezone),
          description: input.description.trim(),
          updatedAt: now,
        };
        return updated;
      }),
    );
    return updated;
  },

  cancel(id: string, reason = "Cancelled by Super Admin."): ScheduledGameAction | null {
    ensureLoaded();
    let cancelled: ScheduledGameAction | null = null;
    const now = new Date().toISOString();
    commit((items) =>
      items.map((item) => {
        if (item.id !== id || item.status !== "upcoming") return item;
        cancelled = {
          ...item,
          status: "cancelled",
          cancelledAt: now,
          updatedAt: now,
          cancellationReason: reason,
        };
        return cancelled;
      }),
    );
    return cancelled;
  },

  markExecuted(id: string, resultStatus: "published" | "unpublished", executedAt: string): ScheduledGameAction | null {
    ensureLoaded();
    let nextItem: ScheduledGameAction | null = null;
    commit((items) =>
      items.map((item) => {
        if (item.id !== id || item.status !== "upcoming") return item;
        nextItem = {
          ...item,
          status: resultStatus,
          executedAt,
          updatedAt: executedAt,
          failureReason: null,
        };
        return nextItem;
      }),
    );
    return nextItem;
  },

  markFailed(id: string, reason: string, attemptedAt: string): ScheduledGameAction | null {
    ensureLoaded();
    let nextItem: ScheduledGameAction | null = null;
    commit((items) =>
      items.map((item) => {
        if (item.id !== id || item.status !== "upcoming") return item;
        nextItem = {
          ...item,
          status: "failed",
          executedAt: attemptedAt,
          updatedAt: attemptedAt,
          failureReason: reason,
        };
        return nextItem;
      }),
    );
    return nextItem;
  },

  /** Cancels any upcoming schedules for a game that conflict with a manual status change. */
  cancelConflictingUpcoming(
    gameId: string,
    predicate: (item: ScheduledGameAction) => boolean,
    reason: string,
  ): ScheduledGameAction[] {
    ensureLoaded();
    const cancelledList: ScheduledGameAction[] = [];
    const now = new Date().toISOString();
    commit((items) =>
      items.map((item) => {
        if (item.gameId !== gameId || item.status !== "upcoming" || !predicate(item)) return item;
        const cancelled: ScheduledGameAction = {
          ...item,
          status: "cancelled",
          cancelledAt: now,
          updatedAt: now,
          cancellationReason: reason,
        };
        cancelledList.push(cancelled);
        return cancelled;
      }),
    );
    return cancelledList;
  },

  restoreSeed(): void {
    if (typeof window === "undefined") return;
    ensureLoaded();
    commit(() => buildSeedSchedules(getApplicationTimezone(), new Date()));
  },
};

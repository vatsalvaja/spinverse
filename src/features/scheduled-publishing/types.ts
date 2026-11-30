export type ScheduleActionType = "publish" | "unpublish";

export type ScheduleStatus = "upcoming" | "published" | "unpublished" | "cancelled" | "failed";

export interface ScheduledGameAction {
  id: string;
  gameId: string;
  gameName: string;
  gameCategory: string;
  actionType: ScheduleActionType;
  /** Calendar date in `timezone` formatted as YYYY-MM-DD. */
  scheduledDate: string;
  /** Wall-clock time in `timezone` formatted as HH:mm (24h). */
  scheduledTime: string;
  /** IANA timezone identifier used when scheduling and comparing dates. */
  timezone: string;
  /** Resolved UTC ISO-8601 timestamp for `scheduledDate` + `scheduledTime` in `timezone`. */
  scheduledAt: string;
  description: string;
  status: ScheduleStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  /** Set once processed (`published`, `unpublished`, or `failed`). */
  executedAt: string | null;
  /** Set when status becomes `cancelled`. */
  cancelledAt: string | null;
  cancellationReason: string | null;
  /** Human-readable diagnostic when status becomes `failed`. */
  failureReason: string | null;
  source: "seed" | "user";
}

export interface ScheduleStoreSnapshot {
  schema: number;
  items: ScheduledGameAction[];
}

export const SCHEDULE_ACTION_LABEL: Record<ScheduleActionType, string> = {
  publish: "Publish",
  unpublish: "Unpublish",
};

export const SCHEDULE_STATUS_LABEL: Record<ScheduleStatus, string> = {
  upcoming: "Upcoming",
  published: "Published",
  unpublished: "Unpublished",
  cancelled: "Cancelled",
  failed: "Failed",
};

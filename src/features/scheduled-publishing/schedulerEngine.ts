import { activityStore } from "@/features/activity-timeline/activityStore";
import { gameManagementApi } from "@/features/game-management/services/gameManagementApi";
import { notificationsStore } from "@/features/notifications/notificationsStore";
import { scheduleStore, type CreateScheduleInput, type UpdateScheduleInput } from "./scheduleStore";
import { formatReadableDate, formatScheduleTime12h } from "./timezone";
import type { ScheduledGameAction } from "./types";

const inFlightScheduleIds = new Set<string>();
let batchRunning = false;

export interface ScheduleExecutionOutcome {
  scheduleId: string;
  gameId: string;
  gameName: string;
  actionType: ScheduledGameAction["actionType"];
  status: "published" | "unpublished" | "failed";
  error?: string;
}

export interface ProcessDueResult {
  checked: number;
  executed: number;
  failed: number;
  outcomes: ScheduleExecutionOutcome[];
}

export function createScheduledAction(input: CreateScheduleInput): ScheduledGameAction {
  const created = scheduleStore.create(input);
  const when = `${formatReadableDate(created.scheduledDate)} at ${formatScheduleTime12h(created.scheduledTime)} (${created.timezone})`;
  const verb = created.actionType === "publish" ? "publishing" : "unpublishing";

  notificationsStore.push({
    title: `Scheduled ${verb}: ${created.gameName}`,
    message: `${created.gameName} is scheduled to ${created.actionType} on ${when}.`,
    category: "games",
    severity: "info",
    actor: created.createdBy,
    href: "/super-admin/scheduled-publishing",
    actionLabel: "View schedule",
  });

  activityStore.log({
    title: `Scheduled game ${verb}: ${created.gameName}`,
    description: `Scheduled ${created.gameName} (${created.gameCategory}) to ${created.actionType} on ${when}.`,
    category: "game_management",
    actionType: "system",
    actor: created.createdBy,
    actorRole: "Super Admin",
    entityName: created.gameName,
    entityId: created.gameId,
    status: "pending",
    metadata: { scheduleId: created.id, scheduledAt: created.scheduledAt, actionType: created.actionType },
  });

  return created;
}

export function updateScheduledAction(id: string, input: UpdateScheduleInput): ScheduledGameAction | null {
  const updated = scheduleStore.updateSchedule(id, input);
  if (!updated) return null;
  const when = `${formatReadableDate(updated.scheduledDate)} at ${formatScheduleTime12h(updated.scheduledTime)} (${updated.timezone})`;

  notificationsStore.push({
    title: `Schedule updated: ${updated.gameName}`,
    message: `Updated scheduled ${updated.actionType} for ${updated.gameName} to ${when}.`,
    category: "games",
    severity: "info",
    actor: "Super Admin",
    href: "/super-admin/scheduled-publishing",
    actionLabel: "View schedule",
  });

  activityStore.log({
    title: `Updated scheduled ${updated.actionType}: ${updated.gameName}`,
    description: `Rescheduled ${updated.gameName} (${updated.id}) to ${when}.`,
    category: "game_management",
    actionType: "updated",
    actor: "Super Admin",
    actorRole: "Super Admin",
    entityName: updated.gameName,
    entityId: updated.gameId,
    status: "pending",
    metadata: { scheduleId: updated.id, scheduledAt: updated.scheduledAt },
  });

  return updated;
}

export function cancelScheduledAction(id: string, reason = "Cancelled by Super Admin."): ScheduledGameAction | null {
  const cancelled = scheduleStore.cancel(id, reason);
  if (!cancelled) return null;
  const when = `${formatReadableDate(cancelled.scheduledDate)} at ${formatScheduleTime12h(cancelled.scheduledTime)}`;

  notificationsStore.push({
    title: `Schedule cancelled: ${cancelled.gameName}`,
    message: `Cancelled upcoming ${cancelled.actionType} for ${cancelled.gameName} (${when}).`,
    category: "games",
    severity: "warning",
    actor: "Super Admin",
    href: "/super-admin/scheduled-publishing",
    actionLabel: "View history",
  });

  activityStore.log({
    title: `Cancelled scheduled ${cancelled.actionType}: ${cancelled.gameName}`,
    description: `${cancelled.gameName} (${cancelled.id}) scheduled for ${when} was cancelled. ${reason}`,
    category: "game_management",
    actionType: "updated",
    actor: "Super Admin",
    actorRole: "Super Admin",
    entityName: cancelled.gameName,
    entityId: cancelled.gameId,
    status: "completed",
    metadata: { scheduleId: cancelled.id },
  });

  return cancelled;
}

/**
 * Frontend simulation runner: evaluates all `upcoming` schedules against `now` (`scheduledAt <= now`)
 * and processes due items sequentially, guarding against concurrent invocations and double execution.
 */
export function processDueSchedules(now: Date = new Date()): ProcessDueResult {
  if (typeof window === "undefined") {
    return { checked: 0, executed: 0, failed: 0, outcomes: [] };
  }
  if (batchRunning) {
    return { checked: 0, executed: 0, failed: 0, outcomes: [] };
  }

  batchRunning = true;
  const outcomes: ScheduleExecutionOutcome[] = [];
  let executed = 0;
  let failed = 0;
  let checked = 0;

  try {
    const nowMs = now.getTime();
    const dueCandidates = [...scheduleStore.getSnapshot().items]
      .filter((item) => item.status === "upcoming" && Date.parse(item.scheduledAt) <= nowMs)
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt) || a.createdAt.localeCompare(b.createdAt));

    checked = dueCandidates.length;

    for (const candidate of dueCandidates) {
      const live = scheduleStore.getById(candidate.id);
      if (!live || live.status !== "upcoming" || inFlightScheduleIds.has(live.id)) {
        continue;
      }

      inFlightScheduleIds.add(live.id);
      const attemptAt = new Date().toISOString();
      const when = `${formatReadableDate(live.scheduledDate)} at ${formatScheduleTime12h(live.scheduledTime)} (${live.timezone})`;

      try {
        if (live.actionType === "publish") {
          gameManagementApi.executeScheduledPublish(live.gameId, live.id);
          scheduleStore.markExecuted(live.id, "published", attemptAt);
          executed += 1;
          outcomes.push({
            scheduleId: live.id,
            gameId: live.gameId,
            gameName: live.gameName,
            actionType: live.actionType,
            status: "published",
          });
          notificationsStore.push({
            title: `Scheduled publishing completed: ${live.gameName}`,
            message: `${live.gameName} was published to the Game Catalog on schedule (${when}).`,
            category: "games",
            severity: "success",
            actor: "Scheduler (Frontend)",
            href: "/super-admin/scheduled-publishing",
            actionLabel: "View result",
          });
        } else {
          gameManagementApi.executeScheduledUnpublish(live.gameId, live.id);
          scheduleStore.markExecuted(live.id, "unpublished", attemptAt);
          executed += 1;
          outcomes.push({
            scheduleId: live.id,
            gameId: live.gameId,
            gameName: live.gameName,
            actionType: live.actionType,
            status: "unpublished",
          });
          notificationsStore.push({
            title: `Scheduled unpublishing completed: ${live.gameName}`,
            message: `${live.gameName} was removed from the Game Catalog on schedule (${when}).`,
            category: "games",
            severity: "success",
            actor: "Scheduler (Frontend)",
            href: "/super-admin/scheduled-publishing",
            actionLabel: "View result",
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not apply scheduled action to the Game Catalog.";
        scheduleStore.markFailed(live.id, message, attemptAt);
        failed += 1;
        outcomes.push({
          scheduleId: live.id,
          gameId: live.gameId,
          gameName: live.gameName,
          actionType: live.actionType,
          status: "failed",
          error: message,
        });
        notificationsStore.push({
          title: `Scheduled ${live.actionType} failed: ${live.gameName}`,
          message: `${live.gameName} (${when}) failed: ${message}`,
          category: "games",
          severity: "critical",
          actor: "Scheduler (Frontend)",
          href: "/super-admin/scheduled-publishing",
          actionLabel: "Inspect failure",
        });
        activityStore.log({
          title: `Scheduled ${live.actionType} failed for ${live.gameName}`,
          description: `Scheduled action ${live.id} (${when}) failed: ${message}`,
          category: "game_management",
          actionType: "system",
          actor: "Scheduler (Frontend)",
          actorRole: "Super Admin",
          entityName: live.gameName,
          entityId: live.gameId,
          status: "failed",
          metadata: { scheduleId: live.id },
        });
      } finally {
        inFlightScheduleIds.delete(live.id);
      }
    }
  } finally {
    batchRunning = false;
  }

  return { checked, executed, failed, outcomes };
}

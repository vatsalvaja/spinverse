import { publishBlocker } from "@/features/game-management/lib/derive";
import type { ManagedGame } from "@/features/game-management/types";
import { formatReadableDate, formatScheduleTime12h, zonedDateTimeToIso } from "./timezone";
import type { ScheduleActionType, ScheduledGameAction } from "./types";

export interface EligibilityResult {
  eligible: boolean;
  reason: string | null;
}

export function getGameEligibility(game: ManagedGame, actionType: ScheduleActionType): EligibilityResult {
  if (game.installation.status === "installing") {
    return { eligible: false, reason: "Wait for the active installation to finish first." };
  }
  if (actionType === "publish") {
    if (game.publishing.status === "published") {
      return { eligible: false, reason: "Already published in the player catalog." };
    }
    const blocker = publishBlocker(game);
    if (blocker) {
      return { eligible: false, reason: blocker };
    }
    return { eligible: true, reason: null };
  }

  if (game.publishing.status !== "published") {
    return {
      eligible: false,
      reason: game.publishing.status === "unpublished" ? "Already unpublished from the catalog." : "Draft games are not published yet.",
    };
  }
  return { eligible: true, reason: null };
}

export interface ScheduleValidationInput {
  game: ManagedGame | undefined;
  actionType: ScheduleActionType | "";
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  existingSchedules: ScheduledGameAction[];
  editingScheduleId?: string;
  now?: Date;
}

export function validateScheduleForm(input: ScheduleValidationInput): string | null {
  const { game, actionType, scheduledDate, scheduledTime, timezone, existingSchedules, editingScheduleId, now = new Date() } = input;

  if (!game) return "Please select a game from the Game Catalog.";
  if (actionType !== "publish" && actionType !== "unpublish") {
    return "Please choose an action type (Publish or Unpublish).";
  }

  const eligibility = getGameEligibility(game, actionType);
  if (!eligibility.eligible) {
    return `${game.name} cannot be scheduled for ${actionType}: ${eligibility.reason}`;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
    return "Please select a valid future date.";
  }
  if (!/^\d{2}:\d{2}$/.test(scheduledTime)) {
    return "Please select a valid schedule time.";
  }

  const targetIso = zonedDateTimeToIso(scheduledDate, scheduledTime, timezone);
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) {
    return "The selected date and time could not be resolved.";
  }
  if (targetMs <= now.getTime()) {
    return "Scheduled date and time must be in the future.";
  }

  const activeOthers = existingSchedules.filter((s) => s.status === "upcoming" && s.id !== editingScheduleId);
  const sameActionConflict = activeOthers.find((s) => s.gameId === game.id && s.actionType === actionType);
  if (sameActionConflict) {
    return `${game.name} already has an upcoming ${actionType} schedule on ${formatReadableDate(sameActionConflict.scheduledDate)} at ${formatScheduleTime12h(sameActionConflict.scheduledTime)}.`;
  }

  const sameInstantConflict = activeOthers.find((s) => s.gameId === game.id && s.scheduledAt === targetIso);
  if (sameInstantConflict) {
    return `${game.name} already has another scheduled action at that exact date and time.`;
  }

  return null;
}

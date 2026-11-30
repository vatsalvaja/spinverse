import { addDaysToDateString, formatPartsInTimezone, zonedDateTimeToIso } from "./timezone";
import type { ScheduledGameAction } from "./types";

/**
 * Deterministic initial scheduled actions aligned with the Game Management seed catalog (`gmStore`):
 * - `lucky-lanterns` is initially installed + unpublished -> scheduled to publish (+1 day)
 * - `tiger-clash` & `skyfall` are initially published -> scheduled to unpublish (+3 days, +7 days)
 * - Historical entries (`roulette` published, `lucky-lanterns` unpublished, `pharaohs-fortune` cancelled, `midnight-poker` failed)
 *
 * Seeded only once when no schedules exist in localStorage.
 */
export function buildSeedSchedules(timezone: string, anchorDate: Date = new Date()): ScheduledGameAction[] {
  const { date: today } = formatPartsInTimezone(anchorDate, timezone);

  const atDay = (deltaDays: number, time: string) => {
    const date = addDaysToDateString(today, deltaDays);
    return {
      date,
      time,
      iso: zonedDateTimeToIso(date, time, timezone),
    };
  };

  const tomorrow = atDay(1, "10:00");
  const plus3 = atDay(3, "18:30");
  const plus7 = atDay(7, "09:00");
  const minus1 = atDay(-1, "16:15");
  const minus2 = atDay(-2, "14:00");
  const minus3 = atDay(-3, "11:00");
  const minus6 = atDay(-6, "20:00");

  return [
    {
      id: "SCH-1007",
      gameId: "lucky-lanterns",
      gameName: "Lucky Lanterns",
      gameCategory: "Arcade",
      actionType: "publish",
      scheduledDate: tomorrow.date,
      scheduledTime: tomorrow.time,
      timezone,
      scheduledAt: tomorrow.iso,
      description: "Scheduled weekend festival rollout once seasonal banner assets go live.",
      status: "upcoming",
      createdAt: minus1.iso,
      updatedAt: minus1.iso,
      createdBy: "Super Admin",
      executedAt: null,
      cancelledAt: null,
      cancellationReason: null,
      failureReason: null,
      source: "seed",
    },
    {
      id: "SCH-1006",
      gameId: "tiger-clash",
      gameName: "TIGER CLASH",
      gameCategory: "Arcade",
      actionType: "unpublish",
      scheduledDate: plus3.date,
      scheduledTime: plus3.time,
      timezone,
      scheduledAt: plus3.iso,
      description: "Temporary catalog removal for card balance tuning and lobby rotation.",
      status: "upcoming",
      createdAt: minus2.iso,
      updatedAt: minus2.iso,
      createdBy: "Super Admin",
      executedAt: null,
      cancelledAt: null,
      cancellationReason: null,
      failureReason: null,
      source: "seed",
    },
    {
      id: "SCH-1005",
      gameId: "skyfall",
      gameName: "SKYFALL",
      gameCategory: "Crash",
      actionType: "unpublish",
      scheduledDate: plus7.date,
      scheduledTime: plus7.time,
      timezone,
      scheduledAt: plus7.iso,
      description: "Planned off-peak unpublish window prior to next major crash engine update.",
      status: "upcoming",
      createdAt: minus3.iso,
      updatedAt: minus3.iso,
      createdBy: "Super Admin",
      executedAt: null,
      cancelledAt: null,
      cancellationReason: null,
      failureReason: null,
      source: "seed",
    },
    {
      id: "SCH-1004",
      gameId: "midnight-poker",
      gameName: "Midnight Poker",
      gameCategory: "Card Duel",
      actionType: "publish",
      scheduledDate: minus1.date,
      scheduledTime: minus1.time,
      timezone,
      scheduledAt: minus1.iso,
      description: "Attempted scheduled debut for Midnight Poker v0.4.2.",
      status: "failed",
      createdAt: minus2.iso,
      updatedAt: minus1.iso,
      createdBy: "Super Admin",
      executedAt: minus1.iso,
      cancelledAt: null,
      cancellationReason: null,
      failureReason: "Install the game before publishing it (package v0.4.2 failed manifest validation).",
      source: "seed",
    },
    {
      id: "SCH-1003",
      gameId: "pharaohs-fortune",
      gameName: "Pharaoh's Fortune",
      gameCategory: "Slots",
      actionType: "unpublish",
      scheduledDate: minus2.date,
      scheduledTime: minus2.time,
      timezone,
      scheduledAt: minus2.iso,
      description: "Originally planned rotation window; cancelled so flagship tournament stayed open.",
      status: "cancelled",
      createdAt: minus6.iso,
      updatedAt: minus3.iso,
      createdBy: "Super Admin",
      executedAt: null,
      cancelledAt: minus3.iso,
      cancellationReason: "Cancelled by Super Admin before VIP slots promotion.",
      failureReason: null,
      source: "seed",
    },
    {
      id: "SCH-1002",
      gameId: "roulette",
      gameName: "Roulette",
      gameCategory: "Table",
      actionType: "publish",
      scheduledDate: minus3.date,
      scheduledTime: minus3.time,
      timezone,
      scheduledAt: minus3.iso,
      description: "Promoted European single-zero roulette v1.0.0 to the player lobby.",
      status: "published",
      createdAt: minus6.iso,
      updatedAt: minus3.iso,
      createdBy: "Super Admin",
      executedAt: minus3.iso,
      cancelledAt: null,
      cancellationReason: null,
      failureReason: null,
      source: "seed",
    },
    {
      id: "SCH-1001",
      gameId: "lucky-lanterns",
      gameName: "Lucky Lanterns",
      gameCategory: "Arcade",
      actionType: "unpublish",
      scheduledDate: minus6.date,
      scheduledTime: minus6.time,
      timezone,
      scheduledAt: minus6.iso,
      description: "Ended autumn arcade spotlight while keeping package installed for upcoming event.",
      status: "unpublished",
      createdAt: minus6.iso,
      updatedAt: minus6.iso,
      createdBy: "Super Admin",
      executedAt: minus6.iso,
      cancelledAt: null,
      cancellationReason: null,
      failureReason: null,
      source: "seed",
    },
  ];
}

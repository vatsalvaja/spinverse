"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CalendarClock, Globe } from "lucide-react";
import { AButton, AInput, ASelect, Badge } from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useGames } from "@/features/game-management/store/useGm";
import { cn } from "@/lib/utils";
import { createScheduledAction, updateScheduledAction } from "../schedulerEngine";
import { addDaysToDateString, formatPartsInTimezone, formatTimezoneDisplay } from "../timezone";
import type { ScheduleActionType, ScheduledGameAction } from "../types";
import { getGameEligibility, validateScheduleForm } from "../validation";
import { ACTION_META, CATALOG_STATUS_LABEL } from "./scheduleMeta";

interface ScheduleFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initialActionType: ScheduleActionType;
  editingSchedule: ScheduledGameAction | null;
  existingSchedules: ScheduledGameAction[];
  timezone: string;
  onClose: () => void;
}

export function ScheduleFormModal({
  open,
  mode,
  initialActionType,
  editingSchedule,
  existingSchedules,
  timezone,
  onClose,
}: ScheduleFormModalProps) {
  const games = useGames();
  const toast = useToast();

  const [actionType, setActionType] = useState<ScheduleActionType>(initialActionType);
  const [gameId, setGameId] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("10:00");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const todayInTz = useMemo(() => formatPartsInTimezone(new Date(), timezone).date, [timezone]);

  const gameOptions = useMemo(() => {
    return games.map((g) => {
      const eligibility = getGameEligibility(g, actionType);
      const hasActiveConflict = existingSchedules.some(
        (s) => s.status === "upcoming" && s.gameId === g.id && s.actionType === actionType && s.id !== editingSchedule?.id,
      );
      const disabledReason = !eligibility.eligible
        ? eligibility.reason
        : hasActiveConflict
          ? `Already has an upcoming ${actionType} schedule`
          : null;
      return { game: g, eligible: disabledReason === null, disabledReason };
    });
  }, [games, actionType, existingSchedules, editingSchedule]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);

    if (mode === "edit" && editingSchedule) {
      setActionType(editingSchedule.actionType);
      setGameId(editingSchedule.gameId);
      setScheduledDate(editingSchedule.scheduledDate);
      setScheduledTime(editingSchedule.scheduledTime);
      setDescription(editingSchedule.description);
      return;
    }

    const nextAction = initialActionType;
    setActionType(nextAction);
    const tomorrow = addDaysToDateString(formatPartsInTimezone(new Date(), timezone).date, 1);
    setScheduledDate(tomorrow);
    setScheduledTime("10:00");
    setDescription("");

    const firstEligible = games.find((g) => {
      const el = getGameEligibility(g, nextAction);
      const conflict = existingSchedules.some((s) => s.status === "upcoming" && s.gameId === g.id && s.actionType === nextAction);
      return el.eligible && !conflict;
    });
    setGameId(firstEligible?.id ?? "");
  }, [open, mode, initialActionType, editingSchedule, games, existingSchedules, timezone]);

  const handleActionTypeChange = (next: ScheduleActionType) => {
    if (mode === "edit") return;
    setActionType(next);
    setError(null);
    const currentStillValid = games.find((g) => g.id === gameId);
    const currentEligible = currentStillValid && getGameEligibility(currentStillValid, next).eligible;
    if (!currentEligible) {
      const firstEligible = games.find((g) => {
        const el = getGameEligibility(g, next);
        const conflict = existingSchedules.some((s) => s.status === "upcoming" && s.gameId === g.id && s.actionType === next);
        return el.eligible && !conflict;
      });
      setGameId(firstEligible?.id ?? "");
    }
  };

  const selectedGame = useMemo(() => games.find((g) => g.id === gameId), [games, gameId]);
  const noEligibleGames = mode === "create" && gameOptions.every((o) => !o.eligible);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const validationError = validateScheduleForm({
      game: selectedGame,
      actionType,
      scheduledDate,
      scheduledTime,
      timezone,
      existingSchedules,
      editingScheduleId: mode === "edit" ? editingSchedule?.id : undefined,
      now: new Date(),
    });

    if (validationError) {
      setError(validationError);
      return;
    }
    if (!selectedGame) return;

    setSubmitting(true);
    try {
      if (mode === "edit" && editingSchedule) {
        const updated = updateScheduledAction(editingSchedule.id, {
          scheduledDate,
          scheduledTime,
          timezone,
          description,
        });
        if (!updated) {
          setError("This schedule could not be updated because it is no longer upcoming.");
          setSubmitting(false);
          return;
        }
        toast(`Schedule updated for ${updated.gameName}.`, "success");
      } else {
        const created = createScheduledAction({
          gameId: selectedGame.id,
          gameName: selectedGame.name,
          gameCategory: selectedGame.category,
          actionType,
          scheduledDate,
          scheduledTime,
          timezone,
          description,
        });
        toast(
          `${ACTION_META[actionType].label} scheduled for ${created.gameName} on ${created.scheduledDate}.`,
          "success",
        );
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      theme="light"
      size="md"
      title={
        mode === "edit"
          ? `Edit Schedule (${editingSchedule?.id ?? ""})`
          : actionType === "publish"
            ? "Schedule Game Publishing"
            : "Schedule Game Unpublishing"
      }
      description={
        mode === "edit"
          ? "Update the scheduled date, time, or note. Game selection and action type stay locked for consistency."
          : "Pick an eligible game from the Game Catalog and set a future date and time."
      }
      footer={
        <>
          <AButton type="button" onClick={onClose} disabled={submitting}>
            Cancel
          </AButton>
          <AButton type="submit" form="schedule-form" variant="primary" disabled={submitting || noEligibleGames}>
            <CalendarClock className="h-4 w-4" />
            {submitting ? "Saving…" : mode === "edit" ? "Save changes" : `Schedule ${ACTION_META[actionType].label}`}
          </AButton>
        </>
      }
    >
      <form id="schedule-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Action Type</label>
          <div className="grid grid-cols-2 gap-2">
            {(["publish", "unpublish"] as const).map((type) => {
              const meta = ACTION_META[type];
              const Icon = meta.Icon;
              const active = actionType === type;
              return (
                <button
                  key={type}
                  type="button"
                  disabled={mode === "edit"}
                  onClick={() => handleActionTypeChange(type)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition",
                    active
                      ? type === "publish"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "border-amber-500 bg-amber-50 text-amber-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                    mode === "edit" && "cursor-not-allowed opacity-70",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <ASelect
            id="schedule-game"
            label="Game (from Game Catalog)"
            value={gameId}
            disabled={mode === "edit"}
            onChange={(e) => {
              setGameId(e.target.value);
              setError(null);
            }}
            className="w-full"
          >
            <option value="">Select a game…</option>
            {gameOptions.map(({ game, eligible, disabledReason }) => {
              const statusLabel = CATALOG_STATUS_LABEL[game.publishing.status].label;
              const suffix = !eligible && mode === "create" ? ` — Unavailable (${disabledReason})` : "";
              return (
                <option key={game.id} value={game.id} disabled={mode === "create" && !eligible}>
                  {game.name} ({game.category} · {statusLabel}){suffix}
                </option>
              );
            })}
          </ASelect>

          {selectedGame && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <div>
                <p className="font-semibold text-slate-900">{selectedGame.name}</p>
                <p className="text-slate-500">
                  Category: {selectedGame.category} · Version: {selectedGame.installation.installedVersion ?? "Not installed"}
                </p>
              </div>
              <Badge tone={CATALOG_STATUS_LABEL[selectedGame.publishing.status].tone} dot>
                {CATALOG_STATUS_LABEL[selectedGame.publishing.status].label}
              </Badge>
            </div>
          )}

          {noEligibleGames && (
            <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              No catalog games are currently eligible for scheduled {actionType}. You can install or update publishing status in{" "}
              <Link href="/super-admin/game-management" className="font-semibold underline" onClick={onClose}>
                Game Packages &amp; Versions
              </Link>
              .
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <AInput
            id="schedule-date"
            label="Schedule Date"
            type="date"
            min={todayInTz}
            value={scheduledDate}
            onChange={(e) => {
              setScheduledDate(e.target.value);
              setError(null);
            }}
            required
          />
          <AInput
            id="schedule-time"
            label="Schedule Time"
            type="time"
            value={scheduledTime}
            onChange={(e) => {
              setScheduledTime(e.target.value);
              setError(null);
            }}
            required
          />
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <Globe className="h-4 w-4 shrink-0 text-slate-400" />
          <div>
            <span className="font-medium text-slate-800">Application Timezone: </span>
            <span>{formatTimezoneDisplay(timezone)}</span>
          </div>
        </div>

        <div>
          <label htmlFor="schedule-description" className="mb-1.5 block text-xs font-medium text-slate-700">
            Description / Note <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="schedule-description"
            rows={3}
            maxLength={300}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add context such as seasonal launch notes, maintenance coordination, or promo timing…"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
          />
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </Modal>
  );
}

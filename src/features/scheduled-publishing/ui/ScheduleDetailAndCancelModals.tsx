"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Ban, ExternalLink, Pencil } from "lucide-react";
import { AButton, Badge } from "@/components/admin/ui";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useGame } from "@/features/game-management/store/useGm";
import { formatDateTime } from "@/lib/utils";
import { cancelScheduledAction } from "../schedulerEngine";
import { formatReadableDate, formatScheduleTime12h, formatTimezoneDisplay } from "../timezone";
import { SCHEDULE_STATUS_LABEL, type ScheduledGameAction } from "../types";
import { ACTION_META, CATALOG_STATUS_LABEL, SCHEDULE_STATUS_TONE } from "./scheduleMeta";

interface DetailsModalProps {
  schedule: ScheduledGameAction | null;
  onClose: () => void;
  onEdit: (s: ScheduledGameAction) => void;
  onRequestCancel: (s: ScheduledGameAction) => void;
}

export function ScheduleDetailsModal({ schedule, onClose, onEdit, onRequestCancel }: DetailsModalProps) {
  const catalogGame = useGame(schedule?.gameId);
  if (!schedule) return null;

  const actionMeta = ACTION_META[schedule.actionType];
  const ActionIcon = actionMeta.Icon;

  return (
    <Modal
      open={Boolean(schedule)}
      onClose={onClose}
      theme="light"
      size="md"
      title={schedule.gameName}
      description={`Schedule ${schedule.id} · ${schedule.gameCategory}`}
      footer={
        <>
          <Link
            href={`/super-admin/game-management/${schedule.gameId}`}
            onClick={onClose}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Open Game Record <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          {schedule.status === "upcoming" && (
            <>
              <AButton
                onClick={() => {
                  onClose();
                  onEdit(schedule);
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </AButton>
              <AButton
                variant="danger"
                onClick={() => {
                  onClose();
                  onRequestCancel(schedule);
                }}
              >
                <Ban className="h-3.5 w-3.5" /> Cancel Schedule
              </AButton>
            </>
          )}
          <AButton variant="primary" onClick={onClose}>
            Close
          </AButton>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={actionMeta.tone}>
            <ActionIcon className="h-3 w-3" /> {actionMeta.label}
          </Badge>
          <Badge tone={SCHEDULE_STATUS_TONE[schedule.status]} dot>
            {SCHEDULE_STATUS_LABEL[schedule.status]}
          </Badge>
          {catalogGame && (
            <Badge tone={CATALOG_STATUS_LABEL[catalogGame.publishing.status].tone}>
              Catalog now: {CATALOG_STATUS_LABEL[catalogGame.publishing.status].label}
            </Badge>
          )}
        </div>

        <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Scheduled Date &amp; Time</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {formatReadableDate(schedule.scheduledDate)} · {formatScheduleTime12h(schedule.scheduledTime)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Timezone</dt>
            <dd className="mt-0.5 text-slate-700">{formatTimezoneDisplay(schedule.timezone)}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Created Date</dt>
            <dd className="mt-0.5 text-slate-700">{formatDateTime(schedule.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Created By</dt>
            <dd className="mt-0.5 text-slate-700">{schedule.createdBy}</dd>
          </div>
          {schedule.executedAt && (
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Processed At</dt>
              <dd className="mt-0.5 text-slate-700">{formatDateTime(schedule.executedAt)}</dd>
            </div>
          )}
          {schedule.cancelledAt && (
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Cancelled At</dt>
              <dd className="mt-0.5 text-slate-700">{formatDateTime(schedule.cancelledAt)}</dd>
            </div>
          )}
        </dl>

        <div>
          <p className="text-xs font-medium text-slate-500">Description / Notes</p>
          <p className="mt-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700">
            {schedule.description || "No description provided."}
          </p>
        </div>

        {schedule.status === "cancelled" && schedule.cancellationReason && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
            <strong className="block font-semibold">Cancellation Note</strong>
            {schedule.cancellationReason}
          </div>
        )}

        {schedule.status === "failed" && schedule.failureReason && (
          <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <strong className="block font-semibold">Failure Reason</strong>
              {schedule.failureReason}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

interface CancelModalProps {
  schedule: ScheduledGameAction | null;
  onClose: () => void;
}

export function CancelScheduleModal({ schedule, onClose }: CancelModalProps) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!schedule) return null;

  const handleConfirm = () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = cancelScheduledAction(
        schedule.id,
        reason.trim() || "Cancelled by Super Admin.",
      );
      if (res) {
        toast(`Schedule ${schedule.id} for ${schedule.gameName} was cancelled.`, "info");
      }
      setReason("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(schedule)}
      onClose={() => {
        setReason("");
        onClose();
      }}
      theme="light"
      size="sm"
      title="Cancel Scheduled Action?"
      description={`${schedule.gameName} (${ACTION_META[schedule.actionType].label}) on ${formatReadableDate(schedule.scheduledDate)} at ${formatScheduleTime12h(schedule.scheduledTime)}`}
      footer={
        <>
          <AButton
            onClick={() => {
              setReason("");
              onClose();
            }}
            disabled={submitting}
          >
            Keep Schedule
          </AButton>
          <AButton variant="danger" onClick={handleConfirm} disabled={submitting}>
            <Ban className="h-4 w-4" /> Confirm Cancel
          </AButton>
        </>
      }
    >
      <div className="space-y-3 text-sm text-slate-600">
        <p>
          Cancelling changes this record&apos;s status to <strong className="text-slate-900">Cancelled</strong> and ensures it will never execute, while preserving its history.
        </p>
        <div>
          <label htmlFor="cancel-reason" className="mb-1 block text-xs font-medium text-slate-700">
            Cancellation Reason <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="cancel-reason"
            rows={2}
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Postponed until next patch deployment…"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-gold-500 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
          />
        </div>
      </div>
    </Modal>
  );
}

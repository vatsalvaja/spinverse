import { EyeOff, UploadCloud } from "lucide-react";
import type { PublishingState } from "@/features/game-management/types";
import type { ScheduleActionType, ScheduleStatus } from "../types";

export type BadgeTone = "green" | "amber" | "red" | "blue" | "slate" | "gold";

export const SCHEDULE_STATUS_TONE: Record<ScheduleStatus, BadgeTone> = {
  upcoming: "blue",
  published: "green",
  unpublished: "slate",
  cancelled: "amber",
  failed: "red",
};

export const ACTION_META: Record<
  ScheduleActionType,
  { label: string; tone: BadgeTone; Icon: typeof UploadCloud; pillClass: string }
> = {
  publish: {
    label: "Publish",
    tone: "green",
    Icon: UploadCloud,
    pillClass: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  },
  unpublish: {
    label: "Unpublish",
    tone: "amber",
    Icon: EyeOff,
    pillClass: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  },
};

export const CATALOG_STATUS_LABEL: Record<PublishingState, { label: string; tone: BadgeTone }> = {
  published: { label: "Published", tone: "green" },
  unpublished: { label: "Unpublished", tone: "slate" },
  draft: { label: "Draft", tone: "amber" },
};

import { Coins, Gamepad2, Settings, UserCheck, UserCog, Users, type LucideIcon } from "lucide-react";
import type { Tone } from "@/components/admin/ui";
import type { ActivityActionType, ActivityCategory, ActivityStatus } from "../types";

export const ACTIVITY_CATEGORY_META: Record<
  ActivityCategory,
  { icon: LucideIcon; tone: Tone; iconWrapClass: string; nodeClass: string }
> = {
  user_management: {
    icon: Users,
    tone: "blue",
    iconWrapClass: "bg-sky-50 text-sky-700 ring-sky-600/20",
    nodeClass: "border-sky-300 bg-sky-50 text-sky-700",
  },
  master_management: {
    icon: UserCog,
    tone: "gold",
    iconWrapClass: "bg-gold-50 text-gold-700 ring-gold-500/30",
    nodeClass: "border-gold-400 bg-gold-50 text-gold-700",
  },
  client_management: {
    icon: UserCheck,
    tone: "green",
    iconWrapClass: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    nodeClass: "border-emerald-300 bg-emerald-50 text-emerald-700",
  },
  coin_transactions: {
    icon: Coins,
    tone: "amber",
    iconWrapClass: "bg-amber-50 text-amber-700 ring-amber-600/20",
    nodeClass: "border-amber-300 bg-amber-50 text-amber-700",
  },
  game_management: {
    icon: Gamepad2,
    tone: "slate",
    iconWrapClass: "bg-violet-50 text-violet-700 ring-violet-600/20",
    nodeClass: "border-violet-300 bg-violet-50 text-violet-700",
  },
  platform_settings: {
    icon: Settings,
    tone: "slate",
    iconWrapClass: "bg-slate-100 text-slate-700 ring-slate-500/20",
    nodeClass: "border-slate-300 bg-slate-100 text-slate-700",
  },
};

export const ACTION_TONE: Record<ActivityActionType, Tone> = {
  created: "green",
  updated: "blue",
  deleted: "red",
  activated: "green",
  deactivated: "amber",
  published: "gold",
  unpublished: "slate",
  transaction: "gold",
  system: "slate",
};

export const STATUS_TONE: Record<ActivityStatus, Tone> = {
  completed: "green",
  failed: "red",
  pending: "amber",
  active: "green",
  inactive: "slate",
  blocked: "red",
  published: "gold",
  unpublished: "slate",
};

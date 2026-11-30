import { Coins, Gamepad2, Settings, ShieldAlert, UsersRound, type LucideIcon } from "lucide-react";
import type { Tone } from "@/components/admin/ui";
import type { NotificationCategory, NotificationSeverity } from "../types";

export const CATEGORY_META: Record<
  NotificationCategory,
  { icon: LucideIcon; tone: Tone; iconWrapClass: string }
> = {
  hierarchy: {
    icon: UsersRound,
    tone: "blue",
    iconWrapClass: "bg-sky-50 text-sky-600 ring-sky-600/15",
  },
  coins: {
    icon: Coins,
    tone: "gold",
    iconWrapClass: "bg-gold-50 text-gold-700 ring-gold-500/25",
  },
  games: {
    icon: Gamepad2,
    tone: "slate",
    iconWrapClass: "bg-violet-50 text-violet-600 ring-violet-600/15",
  },
  security: {
    icon: ShieldAlert,
    tone: "red",
    iconWrapClass: "bg-rose-50 text-rose-600 ring-rose-600/15",
  },
  system: {
    icon: Settings,
    tone: "slate",
    iconWrapClass: "bg-slate-100 text-slate-600 ring-slate-500/15",
  },
};

export const SEVERITY_TONE: Record<NotificationSeverity, Tone> = {
  info: "blue",
  success: "green",
  warning: "amber",
  critical: "red",
};

export type NotificationCategory = "hierarchy" | "coins" | "games" | "security" | "system";

export type NotificationSeverity = "info" | "success" | "warning" | "critical";

export type NotificationReadFilter = "all" | "unread" | "read";

export interface SuperAdminNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  read: boolean;
  createdAt: string;
  actor?: string;
  href?: string;
  actionLabel?: string;
}

export interface NotificationStoreSnapshot {
  schema: number;
  items: SuperAdminNotification[];
}

export const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  hierarchy: "Hierarchy",
  coins: "Coins & Ledger",
  games: "Games & Packages",
  security: "Security & Audit",
  system: "System",
};

export const SEVERITY_LABEL: Record<NotificationSeverity, string> = {
  info: "Info",
  success: "Success",
  warning: "Warning",
  critical: "Critical",
};

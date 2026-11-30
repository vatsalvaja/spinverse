export type ActivityCategory =
  | "user_management"
  | "master_management"
  | "client_management"
  | "coin_transactions"
  | "game_management"
  | "platform_settings";

export type ActivityActionType =
  | "created"
  | "updated"
  | "deleted"
  | "activated"
  | "deactivated"
  | "published"
  | "unpublished"
  | "transaction"
  | "system";

export type ActivityStatus =
  | "completed"
  | "failed"
  | "pending"
  | "active"
  | "inactive"
  | "blocked"
  | "published"
  | "unpublished";

export interface AdminActivityRecord {
  id: string;
  title: string;
  description: string;
  category: ActivityCategory;
  actionType: ActivityActionType;
  actor: string;
  actorRole?: string;
  entityName?: string;
  entityId?: string;
  timestamp: string;
  status?: ActivityStatus;
  /** Optional explicit metadata included in the record (never fabricated). */
  metadata?: Record<string, string | number | boolean>;
  /** Indicates whether this record came from initial demo seed or a live UI action. */
  source?: "seed" | "live";
}

export interface ActivityStoreSnapshot {
  schema: number;
  items: AdminActivityRecord[];
}

export const ACTIVITY_CATEGORY_LABEL: Record<ActivityCategory, string> = {
  user_management: "User Management",
  master_management: "Master Management",
  client_management: "Client Management",
  coin_transactions: "Coin & Transactions",
  game_management: "Game Management",
  platform_settings: "Platform Settings",
};

export const ACTIVITY_ACTION_LABEL: Record<ActivityActionType, string> = {
  created: "Created",
  updated: "Updated",
  deleted: "Deleted",
  activated: "Activated",
  deactivated: "Deactivated",
  published: "Published",
  unpublished: "Unpublished",
  transaction: "Transaction",
  system: "System",
};

export const ACTIVITY_STATUS_LABEL: Record<ActivityStatus, string> = {
  completed: "Completed",
  failed: "Failed",
  pending: "Pending",
  active: "Active",
  inactive: "Inactive",
  blocked: "Blocked",
  published: "Published",
  unpublished: "Unpublished",
};

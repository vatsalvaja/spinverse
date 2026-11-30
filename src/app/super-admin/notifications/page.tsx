import type { Metadata } from "next";
import { NotificationCenterView } from "@/features/notifications/ui/NotificationCenterView";

export const metadata: Metadata = { title: "Notification Center" };

export default function SuperAdminNotificationsPage() {
  return <NotificationCenterView />;
}

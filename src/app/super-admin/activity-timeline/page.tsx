import type { Metadata } from "next";
import { ActivityTimelineView } from "@/features/activity-timeline/ui/ActivityTimelineView";

export const metadata: Metadata = { title: "Admin Activity Timeline" };

export default function SuperAdminActivityTimelinePage() {
  return <ActivityTimelineView />;
}

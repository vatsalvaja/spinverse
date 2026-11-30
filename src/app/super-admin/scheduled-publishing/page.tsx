import type { Metadata } from "next";
import { ScheduledPublishingView } from "@/features/scheduled-publishing/ui/ScheduledPublishingView";

export const metadata: Metadata = { title: "Scheduled Publishing" };

export default function SuperAdminScheduledPublishingPage() {
  return <ScheduledPublishingView />;
}

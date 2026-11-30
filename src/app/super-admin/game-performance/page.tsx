import type { Metadata } from "next";
import { GamePerformanceView } from "@/features/game-performance/ui/GamePerformanceView";

export const metadata: Metadata = { title: "Game Performance Dashboard" };

export default function SuperAdminGamePerformancePage() {
  return <GamePerformanceView />;
}

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { scheduleStore } from "./scheduleStore";
import type { ScheduledGameAction } from "./types";

export function useScheduledPublishing(): {
  schedules: ScheduledGameAction[];
  hydrated: boolean;
} {
  const snapshot = useSyncExternalStore(
    scheduleStore.subscribe,
    scheduleStore.getSnapshot,
    scheduleStore.getServerSnapshot,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return {
    schedules: snapshot.items,
    hydrated,
  };
}

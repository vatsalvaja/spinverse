"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { activityStore } from "./activityStore";

export function useAdminActivities() {
  const snap = useSyncExternalStore(
    activityStore.subscribe,
    activityStore.getSnapshot,
    activityStore.getServerSnapshot,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return {
    activities: snap.items,
    hydrated,
    logActivity: activityStore.log,
    restoreSeed: activityStore.restoreSeed,
  };
}

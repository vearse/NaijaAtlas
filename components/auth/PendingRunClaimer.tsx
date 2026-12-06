"use client";

import { useEffect, useRef } from "react";
import { useSession } from "@/lib/auth/client";
import { claimPendingRun, readPendingRun } from "@/lib/learn/pendingRun";

/** After sign-in, sync a guest quiz stored in localStorage. */
export default function PendingRunClaimer() {
  const { data: session } = useSession();
  const claimed = useRef(false);

  useEffect(() => {
    if (!session?.user || claimed.current) return;
    if (!readPendingRun()) return;
    claimed.current = true;
    void claimPendingRun();
  }, [session?.user]);

  return null;
}
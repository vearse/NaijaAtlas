"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { restorePathFromState } from "@/lib/projects/restorePath";
import type { ProjectType } from "@/lib/db/schema";

export default function ProjectOpenClient({
  projectId,
}: {
  projectId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}`);
        const data = (await res.json()) as {
          project?: {
            type: ProjectType;
            state: Record<string, unknown>;
          };
          error?: string;
        };
        if (!res.ok || !data.project) {
          if (!cancelled) setError(data.error ?? "Could not open project.");
          return;
        }
        const path = restorePathFromState(data.project.type, data.project.state);
        if (!path) {
          if (!cancelled) setError("This project has no valid restore path.");
          return;
        }
        router.replace(path);
      } catch {
        if (!cancelled) setError("Could not open project.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId, router]);

  return (
    <main className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="text-sm text-text-secondary">
        {error ?? "Restoring your saved view…"}
      </p>
    </main>
  );
}
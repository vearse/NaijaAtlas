import type { ProjectType } from "@/lib/db/schema";
import { sanitizeSharePath } from "@/lib/links/validatePath";

export function restorePathFromState(
  type: ProjectType,
  state: Record<string, unknown>
): string | null {
  const direct =
    typeof state.restorePath === "string"
      ? state.restorePath
      : typeof state.href === "string"
        ? state.href
        : typeof state.path === "string"
          ? state.path
          : null;
  if (direct) {
    const clean = sanitizeSharePath(direct);
    if (clean) return clean;
  }
  if (type === "quiz_result" && typeof state.modeId === "string") {
    const q = new URLSearchParams({ mode: state.modeId });
    if (typeof state.difficulty === "string") q.set("diff", state.difficulty);
    return sanitizeSharePath(`/learn/play?${q.toString()}`);
  }
  return null;
}
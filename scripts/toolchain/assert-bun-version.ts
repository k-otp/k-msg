import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Fails fast when `check:ci` runs on a Bun other than the one CI pins
 * (`BUN_VERSION` in .github/workflows/ci.yml). Bun releases differ in build
 * output (1.3.10–1.4.0 dropped re-exported bindings from ESM/CJS bundles), so a
 * local pass on another Bun proves little. Set KMSG_ALLOW_ANY_BUN=1 to skip.
 */
export function readPinnedBunVersion(workflow: string): string | undefined {
  return workflow.match(
    /^\s*BUN_VERSION:\s*["']?([0-9][\w.+-]*)["']?\s*$/m,
  )?.[1];
}

export function bunVersionMismatch(
  running: string,
  pinned: string | undefined,
): string | undefined {
  if (!pinned) {
    return "BUN_VERSION is not set in .github/workflows/ci.yml";
  }
  if (running === pinned) return undefined;
  return [
    `Bun ${running} is running, but CI pins Bun ${pinned}.`,
    `Run the check with CI's Bun, for example: mise exec bun@${pinned} -- bun run check:ci`,
    "(set KMSG_ALLOW_ANY_BUN=1 to skip this check)",
  ].join("\n");
}

if (import.meta.main && process.env.KMSG_ALLOW_ANY_BUN !== "1") {
  const workflow = await readFile(
    path.join(import.meta.dir, "../../.github/workflows/ci.yml"),
    "utf8",
  );
  const problem = bunVersionMismatch(
    Bun.version,
    readPinnedBunVersion(workflow),
  );
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
}

import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { bunVersionMismatch, readPinnedBunVersion } from "./assert-bun-version";

describe("assert-bun-version", () => {
  test("reads the pin from CI's workflow", async () => {
    const workflow = await readFile(
      path.join(import.meta.dir, "../../.github/workflows/ci.yml"),
      "utf8",
    );
    expect(readPinnedBunVersion(workflow)).toMatch(/^\d+\.\d+\.\d+/);
  });

  test("parses quoted and bare values", () => {
    expect(readPinnedBunVersion('env:\n  BUN_VERSION: "1.4.2"\n')).toBe(
      "1.4.2",
    );
    expect(readPinnedBunVersion("env:\n  BUN_VERSION: 1.4.5\n")).toBe("1.4.5");
    expect(readPinnedBunVersion("env:\n  NODE: 1\n")).toBeUndefined();
  });

  test("passes on the pinned Bun and names the fix otherwise", () => {
    expect(bunVersionMismatch("1.4.2", "1.4.2")).toBeUndefined();
    const problem = bunVersionMismatch("1.4.0", "1.4.2");
    expect(problem).toContain("CI pins Bun 1.4.2");
    expect(problem).toContain("mise exec bun@1.4.2 -- bun run check:ci");
    expect(bunVersionMismatch("1.4.2", undefined)).toContain("BUN_VERSION");
  });
});

import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { readSampoBunVersion } from "./check-release-lockfile";

describe("check-release-lockfile", () => {
  test("reads SAMPO_BUN_VERSION from the release workflow", async () => {
    const workflow = await readFile(
      path.join(import.meta.dir, "../../.github/workflows/release.yml"),
      "utf8",
    );
    expect(readSampoBunVersion(workflow)).toMatch(/^\d+\.\d+\.\d+/);
    expect(readSampoBunVersion('env:\n  SAMPO_BUN_VERSION: "1.4.2"\n')).toBe(
      "1.4.2",
    );
    expect(readSampoBunVersion("env:\n  BUN_VERSION: 1.4.5\n")).toBeUndefined();
  });
});

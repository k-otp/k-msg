import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Glob } from "bun";

// Biome 2.6's Markdown formatter does not recognize frontmatter: it turns a
// one-key block into a heading. biome.json therefore leaves out every file
// that carries frontmatter; this test keeps new ones from slipping in.
const repoRoot = path.resolve(import.meta.dir, "../..");

async function biomeExclusions(): Promise<Glob[]> {
  const config = JSON.parse(
    await readFile(path.join(repoRoot, "biome.json"), "utf8"),
  ) as { files: { includes: string[] } };
  return config.files.includes
    .filter((pattern) => pattern.startsWith("!"))
    .map((pattern) => pattern.slice(1))
    .flatMap((pattern) => [pattern, `${pattern}/**`])
    .map((pattern) => new Glob(pattern));
}

describe("Markdown that Biome formats", () => {
  test("has no frontmatter", async () => {
    const tracked = Bun.spawnSync(["git", "ls-files", "*.md"], {
      cwd: repoRoot,
    })
      .stdout.toString()
      .split("\n")
      .filter(Boolean);
    const exclusions = await biomeExclusions();
    const formatted = tracked.filter(
      (file) => !exclusions.some((glob) => glob.match(file)),
    );

    const withFrontmatter: string[] = [];
    for (const file of formatted) {
      const head = (await readFile(path.join(repoRoot, file), "utf8")).slice(
        0,
        4,
      );
      if (head === "---\n" || head === "---\r") withFrontmatter.push(file);
    }

    expect(formatted.length).toBeGreaterThan(0);
    expect(withFrontmatter).toEqual([]);
  });
});

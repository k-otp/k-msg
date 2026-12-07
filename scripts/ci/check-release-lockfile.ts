/**
 * Checks that the Bun the release workflow runs Sampo with refreshes
 * workspace versions in bun.lock. Sampo bumps package versions, then runs
 * `bun update --lockfile-only --no-save` and fails the release if bun.lock
 * still records the old versions. Bun 1.4.5 does not refresh them (1.4.2
 * does), so the release workflow pins SAMPO_BUN_VERSION; this check catches a
 * pin, or a Bun, that stops doing it before it reaches main.
 */
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dir, "../..");

export function readSampoBunVersion(workflow: string): string | undefined {
  return workflow.match(
    /^\s*SAMPO_BUN_VERSION:\s*["']?([0-9][\w.+-]*)["']?\s*$/m,
  )?.[1];
}

function lockedWorkspaceVersion(
  lock: string,
  workspace: string,
): string | undefined {
  const at = lock.indexOf(`"${workspace}": {`);
  if (at === -1) return undefined;
  return lock.slice(at, at + 400).match(/"version":\s*"([^"]+)"/)?.[1];
}

async function run(command: string[], cwd: string): Promise<void> {
  const proc = Bun.spawn(command, { cwd, stdout: "pipe", stderr: "pipe" });
  const code = await proc.exited;
  if (code !== 0) {
    throw new Error(
      `${command.join(" ")} exited ${code}: ${await new Response(proc.stderr).text()}`,
    );
  }
}

if (import.meta.main) {
  const workflow = await readFile(
    path.join(repoRoot, ".github/workflows/release.yml"),
    "utf8",
  );
  const bunVersion = readSampoBunVersion(workflow);
  if (!bunVersion) {
    console.error(
      "SAMPO_BUN_VERSION is not set in .github/workflows/release.yml",
    );
    process.exit(1);
  }

  const dir = await mkdtemp(path.join(tmpdir(), "kmsg-release-lock-"));
  try {
    // The lockfile and every workspace manifest is all `bun update` reads.
    for (const entry of [
      "package.json",
      "bun.lock",
      "packages",
      "apps",
      "examples",
    ]) {
      await cp(path.join(repoRoot, entry), path.join(dir, entry), {
        recursive: true,
        filter: (source) =>
          !source.includes(`${path.sep}node_modules`) &&
          !source.includes(`${path.sep}dist`),
      });
    }

    const manifestPath = path.join(dir, "packages/core/package.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    const bumped = `${manifest.version}-release-lock-check`;
    manifest.version = bumped;
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

    await run(
      [
        "bun",
        "x",
        `bun@${bunVersion}`,
        "update",
        "--lockfile-only",
        "--no-save",
      ],
      dir,
    );

    const locked = lockedWorkspaceVersion(
      await readFile(path.join(dir, "bun.lock"), "utf8"),
      "packages/core",
    );
    if (locked !== bumped) {
      console.error(
        `Bun ${bunVersion} left packages/core at ${locked} in bun.lock after a bump to ${bumped}; Sampo would fail the release. Pin SAMPO_BUN_VERSION in .github/workflows/release.yml to a Bun that refreshes workspace versions.`,
      );
      process.exit(1);
    }
    console.log(
      `ok: Bun ${bunVersion} refreshes workspace versions in bun.lock, as Sampo needs`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

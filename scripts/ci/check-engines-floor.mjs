#!/usr/bin/env node

// Loads every ESM export of each publishable package that declares
// `engines.node`, on the oldest Node that range allows. CI runs it with
// actions/setup-node pinned to that floor; `check-package-artifacts.mjs`
// covers the current Node. Each artifact loads in a fresh process through
// `load-package-artifact.mjs`, the loader the artifact gate uses.

import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  BUN_ONLY_EXPORTS,
  collectPackageArtifactTargets,
  listPublishablePackageDirs,
  normalizePackageTarget,
} from "./package-artifacts-lib.mjs";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const LOADER_SCRIPT = fileURLToPath(
  new URL("./load-package-artifact.mjs", import.meta.url),
);
// Only a plain lower bound names one floor version to test on.
const FLOOR_RANGE = /^>=\s*(\d+\.\d+\.\d+)$/;
const NODE_TIMEOUT_MS = 30_000;

function load(file) {
  const run = spawnSync(process.execPath, [LOADER_SCRIPT, "import", file], {
    encoding: "utf8",
    timeout: NODE_TIMEOUT_MS,
  });
  if (run.status !== 0) {
    const lines = (run.stderr || run.stdout || "").trim().split("\n");
    return [
      run.error?.message ||
        lines.find((line) => /^(?:[A-Z]\w*)?Error\b/.test(line)) ||
        lines[0] ||
        `exit code ${run.status}`,
    ];
  }
  try {
    // The loader prints its result last, after anything the module printed.
    const result = JSON.parse(run.stdout.trim().split("\n").at(-1));
    if (typeof result?.error === "string") return [result.error];
    if (Array.isArray(result?.problems)) return result.problems;
  } catch {
    // Reported below.
  }
  return ["the artifact loader printed no result"];
}

function checkPackage(packageDir, errors) {
  const manifest = JSON.parse(
    readFileSync(path.join(packageDir, "package.json"), "utf8"),
  );
  const range = manifest.engines?.node;
  if (range === undefined) return 0;

  const floor = FLOOR_RANGE.exec(String(range).trim())?.[1];
  if (!floor) {
    errors.push(
      `${manifest.name}: engines.node "${range}" is not a plain ">=x.y.z" floor this check can test`,
    );
    return 0;
  }
  if (floor !== process.versions.node) {
    errors.push(
      `${manifest.name}: engines.node is ${range}, but this check runs on Node ${process.versions.node}; run it on Node ${floor} (the setup-node step in .github/workflows/ci.yml)`,
    );
    return 0;
  }

  const bunOnly = new Set(
    (BUN_ONLY_EXPORTS[manifest.name] ?? []).map(
      (subpath) => `exports[${subpath}]`,
    ),
  );
  const targets = new Set(
    collectPackageArtifactTargets(manifest)
      .filter(
        ({ condition, source }) =>
          condition === "import" &&
          source.startsWith("exports[") &&
          !bunOnly.has(source),
      )
      .map(({ target }) => target),
  );
  if (targets.size === 0) {
    errors.push(`${manifest.name}: no ESM exports to load`);
    return 0;
  }

  for (const target of targets) {
    let relativeTarget;
    try {
      relativeTarget = normalizePackageTarget(target);
    } catch (error) {
      errors.push(`${manifest.name}: ${error.message}`);
      continue;
    }
    const file = path.join(packageDir, relativeTarget);
    try {
      if (!statSync(file).isFile()) throw new Error("not a file");
    } catch {
      errors.push(
        `${manifest.name}: artifact is missing: ${relativeTarget} (run bun run build:all first)`,
      );
      continue;
    }
    for (const problem of load(file)) {
      errors.push(
        `${manifest.name}: ${relativeTarget} on Node ${process.versions.node}: ${problem}`,
      );
    }
  }
  return targets.size;
}

if (process.versions.bun) {
  console.error("Run this check with Node, not Bun.");
  process.exitCode = 2;
} else {
  const errors = [];
  let loaded = 0;
  let packages = 0;
  for (const packageDir of listPublishablePackageDirs(repositoryRoot)) {
    const count = checkPackage(packageDir, errors);
    if (count > 0) packages += 1;
    loaded += count;
  }
  if (errors.length > 0) {
    for (const error of errors) console.error(`::error::${error}`);
    process.exitCode = 1;
  } else if (packages === 0) {
    console.log("ok: no publishable package declares engines.node");
  } else {
    console.log(
      `ok: loaded ${loaded} ESM exports of ${packages} ${packages === 1 ? "package" : "packages"} with import() on Node ${process.versions.node}`,
    );
  }
}

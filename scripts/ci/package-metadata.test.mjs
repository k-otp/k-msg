// Metadata every published package shares: the root LICENSE (npm only ships
// a LICENSE that sits in the package directory, so each package keeps a copy),
// the files every tarball carries, one supported Node.js range, and the docs
// site as homepage. Runs with `node --test` in `check:package-artifacts`.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const HOMEPAGE = "https://k-msg.and.guide";
const REQUIRED_FILES = ["README.md", "CHANGELOG.md", "LICENSE"];
const OPTIONAL_FILES = ["README_ko.md"];

function readManifest(packageDir) {
  return JSON.parse(
    readFileSync(path.join(packageDir, "package.json"), "utf8"),
  );
}

/** Directories under packages/ and apps/ whose package is not private. */
function publishedPackageDirs() {
  return ["packages", "apps"]
    .flatMap((parent) =>
      readdirSync(path.join(repositoryRoot, parent), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(repositoryRoot, parent, entry.name)),
    )
    .filter(
      (dir) =>
        existsSync(path.join(dir, "package.json")) &&
        readManifest(dir).private !== true,
    )
    .sort();
}

function expectedFiles(packageDir) {
  return [
    ...REQUIRED_FILES,
    ...OPTIONAL_FILES.filter((file) => existsSync(path.join(packageDir, file))),
  ];
}

const packageDirs = publishedPackageDirs();
const label = (dir) => path.relative(repositoryRoot, dir);

test("finds the published packages", () => {
  assert.ok(packageDirs.includes(path.join(repositoryRoot, "packages/k-msg")));
  assert.ok(packageDirs.includes(path.join(repositoryRoot, "apps/cli")));
  assert.ok(!packageDirs.includes(path.join(repositoryRoot, "apps/docs")));
});

test("the root LICENSE is the MIT license every manifest declares", () => {
  const license = readFileSync(path.join(repositoryRoot, "LICENSE"), "utf8");
  assert.match(license, /^MIT License\n\nCopyright \(c\) \d{4}(-\d{4})? \S/);
  for (const dir of packageDirs) {
    assert.equal(readManifest(dir).license, "MIT", label(dir));
  }
});

test("every published package keeps an identical copy of the root LICENSE", () => {
  const root = readFileSync(path.join(repositoryRoot, "LICENSE"));
  for (const dir of packageDirs) {
    const copy = path.join(dir, "LICENSE");
    assert.ok(
      existsSync(copy),
      `${label(dir)}/LICENSE is missing; copy it from the repository root`,
    );
    assert.ok(
      readFileSync(copy).equals(root),
      `${label(dir)}/LICENSE differs from the root LICENSE; copy it again`,
    );
  }
});

test("every published package lists LICENSE, CHANGELOG.md and its READMEs in files", () => {
  for (const dir of packageDirs) {
    const { files = [] } = readManifest(dir);
    for (const file of expectedFiles(dir)) {
      assert.ok(existsSync(path.join(dir, file)), `${label(dir)}/${file}`);
      assert.ok(
        files.includes(file),
        `${label(dir)}/package.json "files" does not list ${file}`,
      );
    }
  }
});

test("every published package declares the same engines.node range", () => {
  const ranges = new Map(
    packageDirs.map((dir) => [label(dir), readManifest(dir).engines?.node]),
  );
  for (const [name, range] of ranges) {
    assert.equal(typeof range, "string", `${name} declares no engines.node`);
  }
  assert.equal(
    new Set(ranges.values()).size,
    1,
    `engines.node differs: ${JSON.stringify(Object.fromEntries(ranges))}`,
  );
});

test("every package.json points homepage at the docs site", () => {
  for (const dir of [repositoryRoot, ...packageDirs]) {
    assert.equal(readManifest(dir).homepage, HOMEPAGE, label(dir) || "root");
  }
});

function packedFiles(dir, command, args) {
  const run = spawnSync(command, args, { cwd: dir, encoding: "utf8" });
  assert.equal(
    run.status,
    0,
    `${command} ${args.join(" ")} failed in ${label(dir)}: ${run.error?.message ?? run.stderr}`,
  );
  return run;
}

test("npm pack includes LICENSE, CHANGELOG.md and the READMEs", () => {
  for (const dir of packageDirs) {
    const run = packedFiles(dir, "npm", [
      "pack",
      "--dry-run",
      "--json",
      "--ignore-scripts",
    ]);
    const [result] = JSON.parse(run.stdout);
    const packed = new Set(result.files.map((file) => file.path));
    for (const file of expectedFiles(dir)) {
      assert.ok(packed.has(file), `npm pack of ${label(dir)} misses ${file}`);
    }
  }
});

// scripts/publish-oidc.sh packs the libraries with `bun pm pack`.
test("bun pm pack includes LICENSE, CHANGELOG.md and the READMEs", () => {
  for (const dir of packageDirs.filter((dir) =>
    label(dir).startsWith("packages/"),
  )) {
    const run = packedFiles(dir, "bun", [
      "pm",
      "pack",
      "--dry-run",
      "--ignore-scripts",
    ]);
    const packed = new Set(
      [...run.stdout.matchAll(/^packed \S+ (.+)$/gm)].map((match) => match[1]),
    );
    for (const file of expectedFiles(dir)) {
      assert.ok(
        packed.has(file),
        `bun pm pack of ${label(dir)} misses ${file}`,
      );
    }
  }
});

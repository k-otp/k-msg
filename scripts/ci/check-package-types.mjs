#!/usr/bin/env node
// Checks the type declarations of every publishable package as consumers
// install them. Run after `bun run build:all`.
//
// For each package it packs a tarball with `bun pm pack` (what
// scripts/publish-oidc.sh publishes), then:
//   1. arethetypeswrong (`attw --profile node16`) must find no problem for
//      node16 from ESM, node16 from CommonJS, and bundler resolution;
//   2. publint (`--strict`) must report no error or warning, including the
//      type-condition warnings;
//   3. a consumer project with the tarballs extracted into node_modules must
//      type-check, without skipLibCheck, under module/moduleResolution
//      nodenext from an ESM file (esm.ts) and a CommonJS file (cjs.cts), and
//      under bundler resolution (bundler.ts), with TypeScript resolving each
//      require() import to the package's .d.cts declarations.
//
// Usage: node scripts/ci/check-package-types.mjs [--keep]
//   --keep  keep the temporary directory with the tarballs and the consumer

import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  listPublishablePackageDirs,
  normalizePackageTarget,
} from "./package-artifacts-lib.mjs";
import {
  attwIgnoredRules,
  renderConsumerSources,
  validateTypeConditions,
} from "./package-types-lib.mjs";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const bin = (name) => path.join(repositoryRoot, "node_modules", ".bin", name);
// Ambient types the packages' declarations rely on: Node globals for the
// node16/nodenext consumer, and Bun's for the Bun-only subpaths it leaves out.
const NODE_CONSUMER_TYPES = ["node"];
const BUNDLER_CONSUMER_TYPES = ["node", "bun"];

const args = process.argv.slice(2);
const keep = args.includes("--keep");
if (args.some((arg) => arg !== "--keep")) {
  console.error("Usage: check-package-types.mjs [--keep]");
  process.exit(1);
}

const errors = [];

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
  if (result.error) throw result.error;
  return {
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim(),
    status: result.status,
  };
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function packTarball(packageDir, destination) {
  const result = run(
    "bun",
    ["pm", "pack", "--destination", destination, "--quiet"],
    { cwd: packageDir },
  );
  const tarball = result.output.split("\n").at(-1)?.trim();
  if (result.status !== 0 || !tarball || !existsSync(tarball)) {
    throw new Error(
      `bun pm pack failed in ${path.relative(repositoryRoot, packageDir)}: ${result.output}`,
    );
  }
  return tarball;
}

// Finds an installed dependency the way Node does, from the package's own
// node_modules up to the repository root.
function findInstalledPackage(fromDir, name) {
  for (let dir = fromDir; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, "node_modules", name);
    if (existsSync(path.join(candidate, "package.json"))) {
      return realpathSync(candidate);
    }
    if (dir === repositoryRoot || path.dirname(dir) === dir) return undefined;
  }
}

function linkPackage(nodeModules, name, target) {
  const link = path.join(nodeModules, name);
  if (existsSync(link)) return;
  mkdirSync(path.dirname(link), { recursive: true });
  symlinkSync(target, link, "dir");
}

function checkTarball(manifest, tarball) {
  const ignored = attwIgnoredRules(manifest);
  const attw = run(bin("attw"), [
    tarball,
    "--profile",
    "node16",
    "--format",
    "table",
    ...(ignored.length > 0 ? ["--ignore-rules", ...ignored] : []),
  ]);
  if (attw.status !== 0) {
    console.log(attw.output);
    errors.push(`${manifest.name}: arethetypeswrong reported problems`);
  } else {
    console.log(
      `ok: ${manifest.name} attw (node16 from ESM and CJS, bundler)${ignored.length > 0 ? `; ignored ${ignored.join(", ")}: ESM-only package` : ""}`,
    );
  }

  const publint = run(bin("publint"), ["run", tarball, "--strict"]);
  // publint prints suggestions (for example a missing engines.node) without
  // failing; show them, but only errors and warnings fail the gate.
  const messages = publint.output
    .split("\n")
    .filter((line) => !/^(Running publint|Linting\.\.\.)/.test(line))
    .join("\n")
    .trim();
  if (publint.status !== 0) {
    console.log(publint.output);
    errors.push(`${manifest.name}: publint reported errors or warnings`);
  } else {
    console.log(`ok: ${manifest.name} publint --strict`);
    if (messages) console.log(messages.replace(/^/gm, "  "));
  }
}

function typecheck(consumerDir, tsconfigName, compilerOptions, files) {
  writeFileSync(
    path.join(consumerDir, tsconfigName),
    `${JSON.stringify(
      {
        compilerOptions: {
          lib: ["ES2023"],
          noEmit: true,
          skipLibCheck: false,
          strict: true,
          target: "ES2022",
          ...compilerOptions,
        },
        files,
      },
      null,
      2,
    )}\n`,
  );
  return run(
    bin("tsc"),
    ["-p", tsconfigName, "--listFiles", "--pretty", "false"],
    {
      cwd: consumerDir,
    },
  );
}

const tempDir = mkdtempSync(path.join(os.tmpdir(), "kmsg-package-types-"));
try {
  const tarballDir = path.join(tempDir, "tarballs");
  const consumerDir = path.join(tempDir, "consumer");
  const nodeModules = path.join(consumerDir, "node_modules");
  mkdirSync(tarballDir, { recursive: true });
  mkdirSync(nodeModules, { recursive: true });

  const packages = listPublishablePackageDirs(repositoryRoot).map((dir) => ({
    dir,
    manifest: readJson(path.join(dir, "package.json")),
  }));
  const packageNames = new Set(packages.map(({ manifest }) => manifest.name));

  for (const { dir, manifest } of packages) {
    errors.push(...validateTypeConditions(manifest));
    const tarball = packTarball(dir, tarballDir);
    checkTarball(manifest, tarball);

    const installDir = path.join(nodeModules, manifest.name);
    mkdirSync(installDir, { recursive: true });
    const extracted = run("tar", [
      "-xzf",
      tarball,
      "-C",
      installDir,
      "--strip-components=1",
    ]);
    if (extracted.status !== 0) {
      throw new Error(`cannot extract ${tarball}: ${extracted.output}`);
    }
  }

  // Third-party dependencies come from the workspace install; the consumer
  // only needs their declarations.
  for (const { dir, manifest } of packages) {
    const optionalPeers = new Set(
      Object.entries(manifest.peerDependenciesMeta ?? {})
        .filter(([, meta]) => meta?.optional)
        .map(([name]) => name),
    );
    for (const field of ["dependencies", "peerDependencies"]) {
      for (const name of Object.keys(manifest[field] ?? {})) {
        if (packageNames.has(name)) continue;
        const target = findInstalledPackage(dir, name);
        if (target) linkPackage(nodeModules, name, target);
        else if (field === "dependencies" || !optionalPeers.has(name)) {
          errors.push(
            `${manifest.name}: ${field} ${name} is not installed in the workspace`,
          );
        }
      }
    }
  }
  for (const name of ["@types/node", "@types/bun"]) {
    const target = findInstalledPackage(repositoryRoot, name);
    if (target) linkPackage(nodeModules, name, target);
  }

  const consumer = renderConsumerSources(packages.map((pkg) => pkg.manifest));
  writeFileSync(
    path.join(consumerDir, "package.json"),
    `${JSON.stringify({ name: "kmsg-types-consumer", private: true, type: "module" }, null, 2)}\n`,
  );
  for (const [file, source] of Object.entries(consumer.files)) {
    writeFileSync(path.join(consumerDir, file), source);
  }

  const nodenext = typecheck(
    consumerDir,
    "tsconfig.nodenext.json",
    {
      module: "nodenext",
      moduleResolution: "nodenext",
      types: NODE_CONSUMER_TYPES,
    },
    ["esm.ts", "cjs.cts"],
  );
  const loaded = new Set(
    nodenext.output
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => /\.d\.c?ts$/.test(line))
      .map((line) => path.resolve(consumerDir, line)),
  );
  if (nodenext.status !== 0) {
    console.log(
      nodenext.output
        .split("\n")
        .filter((line) => /error TS\d+/.test(line))
        .join("\n"),
    );
    errors.push(
      "consumer with module/moduleResolution nodenext and no skipLibCheck failed to type-check (esm.ts, cjs.cts)",
    );
  } else {
    // macOS places os.tmpdir() behind a symlink, and tsc prints real paths.
    const realConsumerDir = realpathSync(consumerDir);
    const missing = consumer.expectations.filter(({ specifier, types }) => {
      const name = specifier.startsWith("@")
        ? specifier.split("/").slice(0, 2).join("/")
        : specifier.split("/")[0];
      const file = path.join(
        realConsumerDir,
        "node_modules",
        name,
        normalizePackageTarget(types),
      );
      return !loaded.has(file);
    });
    for (const { condition, file, specifier, types } of missing) {
      errors.push(
        `consumer ${file}: TypeScript did not load ${types} for the ${condition} condition of ${specifier}`,
      );
    }
    if (missing.length === 0) {
      const count = (file) =>
        consumer.expectations.filter((entry) => entry.file === file).length;
      console.log(
        `ok: nodenext consumer without skipLibCheck (${count("esm.ts")} ESM imports resolve to .d.ts, ${count("cjs.cts")} require() imports to .d.cts)`,
      );
    }
  }

  const bundler = typecheck(
    consumerDir,
    "tsconfig.bundler.json",
    {
      module: "preserve",
      moduleResolution: "bundler",
      types: BUNDLER_CONSUMER_TYPES,
    },
    ["bundler.ts"],
  );
  if (bundler.status !== 0) {
    console.log(
      bundler.output
        .split("\n")
        .filter((line) => /error TS\d+/.test(line))
        .join("\n"),
    );
    errors.push(
      "consumer with moduleResolution bundler and no skipLibCheck failed to type-check (bundler.ts)",
    );
  } else {
    console.log("ok: bundler consumer without skipLibCheck (every export)");
  }
} catch (error) {
  errors.push(error instanceof Error ? error.message : String(error));
} finally {
  if (keep) console.log(`kept ${tempDir}`);
  else rmSync(tempDir, { recursive: true, force: true });
}

if (errors.length > 0) {
  for (const error of errors) console.error(`::error::${error}`);
  process.exitCode = 1;
} else {
  console.log("ok: published type declarations");
}

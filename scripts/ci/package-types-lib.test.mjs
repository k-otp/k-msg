import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { listPublishablePackageDirs } from "./package-artifacts-lib.mjs";
import {
  attwIgnoredRules,
  collectTypeEntrypoints,
  ESM_ONLY_PACKAGES,
  renderConsumerSources,
  validateTypeConditions,
} from "./package-types-lib.mjs";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

function dualManifest(overrides = {}) {
  return {
    name: "@k-msg/fixture",
    exports: {
      ".": {
        import: { types: "./dist/index.d.ts", default: "./dist/index.mjs" },
        require: { types: "./dist/index.d.cts", default: "./dist/index.cjs" },
      },
      "./sub": {
        import: {
          types: "./dist/sub/index.d.ts",
          default: "./dist/sub/index.mjs",
        },
        require: {
          types: "./dist/sub/index.d.cts",
          default: "./dist/sub/index.cjs",
        },
      },
    },
    ...overrides,
  };
}

test("accepts per-condition declarations for dual packages", () => {
  assert.deepEqual(validateTypeConditions(dualManifest()), []);
  assert.deepEqual(attwIgnoredRules(dualManifest()), []);
});

test("rejects a shared .d.ts for the require condition", () => {
  const errors = validateTypeConditions(
    dualManifest({
      exports: {
        ".": {
          types: "./dist/index.d.ts",
          import: "./dist/index.mjs",
          require: "./dist/index.cjs",
        },
      },
    }),
  );
  assert.equal(errors.length, 1);
  assert.match(
    errors[0],
    /exports\[\.\]\.require must select its own \.d\.cts/,
  );
});

test("rejects require.types that do not mirror import.types", () => {
  const manifest = dualManifest();
  manifest.exports["./sub"].require.types = "./dist/index.d.cts";
  assert.deepEqual(validateTypeConditions(manifest), [
    "@k-msg/fixture: exports[./sub].require.types (./dist/index.d.cts) does not mirror import.types (./dist/sub/index.d.ts)",
  ]);
});

test("requires a require condition unless the package is ESM-only", () => {
  const manifest = dualManifest({
    exports: {
      ".": { types: "./dist/index.d.ts", import: "./dist/index.mjs" },
    },
  });
  assert.match(
    validateTypeConditions(manifest)[0],
    /has no require condition; build CommonJS for it or list @k-msg\/fixture in ESM_ONLY_PACKAGES/,
  );

  const webhookLike = { ...manifest, name: ESM_ONLY_PACKAGES[0] };
  assert.deepEqual(validateTypeConditions(webhookLike), []);
  assert.deepEqual(attwIgnoredRules(webhookLike), ["cjs-resolves-to-esm"]);
});

test("rejects an ESM_ONLY_PACKAGES entry that ships CommonJS", () => {
  const errors = validateTypeConditions(
    dualManifest({ name: ESM_ONLY_PACKAGES[0] }),
  );
  assert.equal(errors.length, 2);
  assert.match(errors[0], /remove it from the list/);
});

test("renders ESM, CommonJS and bundler consumers", () => {
  const bunOnly = dualManifest({ name: "k-msg" });
  bunOnly.exports["./adapters/bun"] = bunOnly.exports["./sub"];
  delete bunOnly.exports["./sub"];
  const esmOnly = {
    name: "@k-msg/webhook",
    exports: {
      ".": { types: "./dist/index.d.ts", import: "./dist/index.mjs" },
    },
  };

  const { expectations, files } = renderConsumerSources([bunOnly, esmOnly]);
  assert.match(files["esm.ts"], /import \* as m0 from "k-msg";/);
  assert.match(files["esm.ts"], /import \* as m1 from "@k-msg\/webhook";/);
  assert.doesNotMatch(files["esm.ts"], /adapters\/bun/);
  assert.match(files["cjs.cts"], /import m0 = require\("k-msg"\);/);
  assert.doesNotMatch(files["cjs.cts"], /webhook|adapters\/bun/);
  assert.match(files["bundler.ts"], /from "k-msg\/adapters\/bun";/);
  assert.deepEqual(expectations, [
    {
      condition: "import",
      file: "esm.ts",
      specifier: "k-msg",
      types: "./dist/index.d.ts",
    },
    {
      condition: "import",
      file: "esm.ts",
      specifier: "@k-msg/webhook",
      types: "./dist/index.d.ts",
    },
    {
      condition: "require",
      file: "cjs.cts",
      specifier: "k-msg",
      types: "./dist/index.d.cts",
    },
  ]);
});

test("every publishable package declares per-condition types", () => {
  const manifests = listPublishablePackageDirs(repositoryRoot).map((dir) =>
    JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")),
  );
  assert.deepEqual(manifests.flatMap(validateTypeConditions), []);
  for (const name of ESM_ONLY_PACKAGES) {
    assert.ok(
      manifests.some((manifest) => manifest.name === name),
      `ESM_ONLY_PACKAGES lists ${name}, which is not a publishable package`,
    );
  }
  assert.ok(
    manifests
      .flatMap(collectTypeEntrypoints)
      .some((entry) => entry.require?.types?.endsWith(".d.cts")),
  );
});

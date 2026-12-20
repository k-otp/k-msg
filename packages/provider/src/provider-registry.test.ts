import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { providerConfigFieldSpecs } from "./config-fields.js";
import { providerOnboardingSpecs } from "./onboarding/specs.js";
import { providerCliMetadata } from "./provider-cli-metadata.js";

// Directories under src/ that are not vendor providers.
const NON_VENDOR_DIRS = new Set(["shared", "onboarding", "providers"]);

const srcDir = import.meta.dir;
const vendors = readdirSync(srcDir)
  .filter((name) => statSync(path.join(srcDir, name)).isDirectory())
  .filter((name) => !NON_VENDOR_DIRS.has(name))
  .sort();

const packageJson = JSON.parse(
  readFileSync(path.join(srcDir, "../package.json"), "utf8"),
) as { exports: Record<string, unknown> };

describe("every vendor provider is registered everywhere", () => {
  test("vendor directories and registries list the same providers", () => {
    const registered = Object.keys(providerConfigFieldSpecs)
      .filter((id) => id !== "mock")
      .sort();
    expect(vendors).toEqual(registered);
    expect(vendors.length).toBeGreaterThan(0);
  });

  for (const vendor of vendors) {
    describe(vendor, () => {
      test("has an onboarding spec, CLI metadata and config fields", () => {
        expect(
          providerOnboardingSpecs[
            vendor as keyof typeof providerOnboardingSpecs
          ]?.providerId,
        ).toBe(vendor);
        expect(
          providerCliMetadata[vendor as keyof typeof providerCliMetadata],
        ).toBeDefined();
        expect(
          providerConfigFieldSpecs[
            vendor as keyof typeof providerConfigFieldSpecs
          ],
        ).toBeDefined();
      });

      test("has a facade, an entry point, a subpath export and a gated live test", () => {
        for (const file of [
          "provider.ts",
          "index.ts",
          "provider.integration.test.ts",
        ]) {
          expect(existsSync(path.join(srcDir, vendor, file))).toBe(true);
        }
        expect(packageJson.exports[`./${vendor}`]).toBeDefined();
      });

      test("keeps its modules named provider.* or <vendor>.*", () => {
        const allowed = new RegExp(
          `^(index|send|template|provider(\\.[\\w-]+)*|${vendor}(\\.[\\w-]+)+)\\.ts$|\\.md$`,
        );
        const files = readdirSync(path.join(srcDir, vendor)).filter((name) =>
          statSync(path.join(srcDir, vendor, name)).isFile(),
        );
        expect(files.filter((name) => !allowed.test(name))).toEqual([]);
      });
    });
  }
});

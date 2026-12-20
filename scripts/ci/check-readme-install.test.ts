import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  checkReadme,
  checkRepository,
  createWorkspacePeerResolver,
  findQuickstartArea,
  type PeerResolver,
  packageNameOf,
  parseInstallCommands,
  REQUIRED_QUICKSTART_READMES,
  readmeImports,
} from "./check-readme-install";

const repoRoot = path.resolve(import.meta.dir, "../..");
const noPeers: PeerResolver = () => [];
const fence = "```";

function readme(parts: string[]): string {
  return `${parts.join("\n\n")}\n`;
}

const installBlock = (packages: string) =>
  `${fence}bash\nnpm install ${packages}\n# or\nbun add ${packages}\n${fence}`;
const tsBlock = (code: string) => `${fence}ts\n${code}\n${fence}`;

describe("findQuickstartArea", () => {
  test("covers the start of the README through the quick start section", () => {
    const area = findQuickstartArea(
      readme([
        "# pkg",
        tsBlock('import { a } from "intro";'),
        "## Installation",
        installBlock("pkg"),
        "## Quick Start",
        tsBlock('import { b } from "quick";'),
        "### Variant",
        tsBlock('import { c } from "variant";'),
        "## Advanced",
        tsBlock('import { d } from "advanced";'),
      ]),
    );
    expect(area?.quickstartHeading).toBe("Quick Start");
    expect(area?.blocks.map((block) => block.code)).toEqual([
      'import { a } from "intro";',
      "npm install pkg\n# or\nbun add pkg",
      'import { b } from "quick";',
      'import { c } from "variant";',
    ]);
  });

  test("ends after the first section past the install section without a quick start", () => {
    const area = findQuickstartArea(
      readme([
        "# pkg",
        "## 설치",
        installBlock("pkg"),
        "## Runtime API",
        tsBlock('import { b } from "usage";'),
        "## Toolkit",
        tsBlock('import { c } from "toolkit";'),
      ]),
    );
    expect(area?.installHeading).toBe("설치");
    expect(area?.quickstartHeading).toBe("Runtime API");
    expect(area?.blocks.at(-1)?.code).toBe('import { b } from "usage";');
  });

  test("recognizes Korean quick start headings", () => {
    const area = findQuickstartArea(
      readme([
        "# pkg",
        "## 설치",
        installBlock("pkg"),
        "## 런타임 어댑터",
        "## 빠른 시작",
        tsBlock('import { b } from "quick";'),
        "## 고급",
        tsBlock('import { c } from "advanced";'),
      ]),
    );
    expect(area?.quickstartHeading).toBe("빠른 시작");
    expect(area?.blocks.at(-1)?.code).toBe('import { b } from "quick";');
  });

  test("ignores headings inside code fences", () => {
    const area = findQuickstartArea(
      readme([
        "# pkg",
        "## Install",
        `${fence}bash\n## Quick Start\nnpm install pkg\n${fence}`,
        "## Usage",
        tsBlock('import "usage";'),
        "## Quick Start",
        tsBlock('import "quick";'),
      ]),
    );
    expect(area?.quickstartHeading).toBe("Quick Start");
    expect(area?.blocks).toHaveLength(3);
  });

  test("returns null without an install section", () => {
    expect(findQuickstartArea("# pkg\n\n## Usage\n")).toBeNull();
    expect(findQuickstartArea("# pkg\n\n## Installer notes\n")).toBeNull();
  });
});

describe("parseInstallCommands", () => {
  test("reads packages per manager, without versions or flags", () => {
    const commands = parseInstallCommands({
      lang: "bash",
      line: 10,
      code: [
        "# Bun",
        "bun add k-msg@^0.37 @k-msg/provider@latest",
        "$ npm i -D @k-msg/core --save-exact",
        "pnpm add solapi && yarn add k-msg # trailing comment",
        "npm install",
        "npx k-msg send",
      ].join("\n"),
    });
    expect(commands).toEqual([
      { manager: "bun", packages: ["k-msg", "@k-msg/provider"], line: 11 },
      { manager: "npm", packages: ["@k-msg/core"], line: 12 },
      { manager: "pnpm", packages: ["solapi"], line: 13 },
      { manager: "yarn", packages: ["k-msg"], line: 13 },
    ]);
  });

  test("ignores non-shell blocks", () => {
    expect(
      parseInstallCommands({ lang: "ts", line: 1, code: "// npm install x" }),
    ).toEqual([]);
  });
});

describe("packageNameOf", () => {
  test("maps specifiers to package names", () => {
    expect(packageNameOf("k-msg")).toBe("k-msg");
    expect(packageNameOf("k-msg/core")).toBe("k-msg");
    expect(packageNameOf("@k-msg/provider/solapi")).toBe("@k-msg/provider");
    expect(packageNameOf("./local")).toBeNull();
    expect(packageNameOf("node:crypto")).toBeNull();
    expect(packageNameOf("crypto")).toBeNull();
    expect(packageNameOf("bun:sqlite")).toBeNull();
  });
});

describe("readmeImports", () => {
  test("drops type-only imports", () => {
    expect(
      readmeImports(
        'import type { A } from "types-only";\nimport { b } from "runtime";\nconsole.log(b);',
        "ts",
      ),
    ).toEqual(["runtime"]);
  });

  test("falls back to matching specifiers in a block that does not parse", () => {
    expect(
      readmeImports(
        [
          'import { TemplateLifecycleService } from "@k-msg/template";',
          '// import { nope } from "commented-out";',
          "const provider = /* your provider */;",
          'const lazy = await import("lazy-pkg");',
        ].join("\n"),
        "ts",
      ),
    ).toEqual(["@k-msg/template", "lazy-pkg"]);
  });
});

describe("checkReadme", () => {
  const quickstart = readme([
    "# pkg",
    "## Installation",
    installBlock("k-msg"),
    "## Quick Start",
    tsBlock(
      'import { KMsg } from "k-msg";\nimport { IWINVProvider } from "@k-msg/provider";\nimport { readFile } from "node:fs/promises";',
    ),
    "## Advanced",
    tsBlock('import { x } from "not-in-quick-start";'),
  ]);

  test("reports quick start imports that an install command misses", () => {
    expect(checkReadme("README.md", quickstart, noPeers)).toEqual([
      'README.md: the npm install commands do not install "@k-msg/provider" (imported at README.md:14)',
      'README.md: the bun install commands do not install "@k-msg/provider" (imported at README.md:14)',
    ]);
  });

  test("passes when every manager installs every import", () => {
    expect(
      checkReadme(
        "README.md",
        quickstart.replace(/k-msg\n/g, "k-msg @k-msg/provider\n"),
        noPeers,
      ),
    ).toEqual([]);
  });

  test("requires optional peers that the imported entry loads", () => {
    const markdown = readme([
      "# pkg",
      "## Installation",
      installBlock("k-msg @k-msg/provider"),
      "## Quick Start",
      tsBlock('import { SolapiProvider } from "@k-msg/provider/solapi";'),
    ]);
    const resolver: PeerResolver = (specifier) =>
      specifier === "@k-msg/provider/solapi"
        ? [{ name: "solapi", requiredBy: "@k-msg/provider" }]
        : [];
    expect(checkReadme("README.md", markdown, resolver)).toEqual([
      'README.md: the npm install commands do not install "solapi" (optional peer of @k-msg/provider, loaded by "@k-msg/provider/solapi" (README.md:14))',
      'README.md: the bun install commands do not install "solapi" (optional peer of @k-msg/provider, loaded by "@k-msg/provider/solapi" (README.md:14))',
    ]);

    const withPeer = markdown.replace(
      "## Quick Start",
      `${installBlock("solapi")}\n\n## Quick Start`,
    );
    expect(checkReadme("README.md", withPeer, resolver)).toEqual([]);
  });

  test("reports a quick start area without an install command", () => {
    expect(
      checkReadme(
        "README.md",
        readme(["# pkg", "## Installation", "Use your package manager."]),
        noPeers,
      ),
    ).toEqual([
      'README.md: no npm/bun/pnpm/yarn install command before the end of "## Installation"',
    ]);
  });

  test("skips a README without an install section unless it is required", () => {
    expect(checkReadme("a.md", "# pkg\n", noPeers)).toEqual([]);
    expect(
      checkReadme("a.md", "# pkg\n", noPeers, { requireQuickstart: true }),
    ).toEqual(['a.md: no "## Installation" (or "## 설치") section found']);
  });
});

describe("createWorkspacePeerResolver", () => {
  const workspace = mkdtempSync(path.join(tmpdir(), "readme-install-"));
  afterAll(() => rmSync(workspace, { recursive: true, force: true }));

  function writePackage(
    dir: string,
    manifest: Record<string, unknown>,
    files: Record<string, string>,
  ): string {
    const root = path.join(workspace, dir);
    for (const [file, content] of Object.entries({
      "package.json": JSON.stringify(manifest),
      ...files,
    })) {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), content);
    }
    return root;
  }

  const exportsOf = (...subpaths: string[]) =>
    Object.fromEntries(
      subpaths.map((subpath) => {
        const stem = subpath === "." ? "index" : `${subpath.slice(2)}/index`;
        return [
          subpath,
          {
            types: `./dist/${stem}.d.ts`,
            import: `./dist/${stem}.mjs`,
            require: `./dist/${stem}.cjs`,
          },
        ];
      }),
    );

  const provider = writePackage(
    "provider",
    {
      name: "@fixture/provider",
      exports: exportsOf(".", "./vendor", "./typed", "./lazy"),
      peerDependencies: { "vendor-sdk": "*", "required-peer": "*" },
      peerDependenciesMeta: { "vendor-sdk": { optional: true } },
    },
    {
      "src/index.ts":
        'export * from "./shared";\nimport "required-peer";\nimport "regular-dep";',
      "src/shared.ts": "export const shared = 1;",
      "src/vendor/index.ts": 'export * from "./client.js";',
      "src/vendor/client.ts":
        'import { Sdk } from "vendor-sdk";\nexport const client = new Sdk();',
      "src/typed/index.ts":
        'import type { Sdk } from "vendor-sdk";\nexport const typed = (sdk: Sdk) => sdk;',
      "src/lazy/index.ts":
        'export async function load() { return import("vendor-sdk"); }',
    },
  );
  const facade = writePackage(
    "facade",
    { name: "fixture-facade", exports: exportsOf(".") },
    { "src/index.ts": 'export * from "@fixture/provider/vendor";' },
  );
  const resolve = createWorkspacePeerResolver([provider, facade]);

  test("reports an optional peer reached through relative imports", () => {
    expect(resolve("@fixture/provider/vendor")).toEqual([
      { name: "vendor-sdk", requiredBy: "@fixture/provider" },
    ]);
  });

  test("follows imports across workspace packages", () => {
    expect(resolve("fixture-facade")).toEqual([
      { name: "vendor-sdk", requiredBy: "@fixture/provider" },
    ]);
  });

  test("ignores type-only and dynamic imports, required peers and dependencies", () => {
    expect(resolve("@fixture/provider")).toEqual([]);
    expect(resolve("@fixture/provider/typed")).toEqual([]);
    expect(resolve("@fixture/provider/lazy")).toEqual([]);
  });

  test("ignores packages outside the workspace", () => {
    expect(resolve("left-pad")).toEqual([]);
  });

  test("fails on a subpath the package does not export", () => {
    expect(() => resolve("@fixture/provider/missing")).toThrow(
      '@fixture/provider does not export "./missing"',
    );
  });
});

describe("this repository", () => {
  test("@k-msg/provider/solapi needs solapi; the root entry does not", () => {
    const resolve = createWorkspacePeerResolver(
      ["provider", "core", "template"].map((dir) =>
        path.join(repoRoot, "packages", dir),
      ),
    );
    expect(resolve("@k-msg/provider/solapi")).toEqual([
      { name: "solapi", requiredBy: "@k-msg/provider" },
    ]);
    expect(resolve("@k-msg/provider")).toEqual([]);
  });

  test("every README install command covers its quick start", () => {
    const { checked, problems } = checkRepository(repoRoot);
    expect(checked).toEqual(
      expect.arrayContaining(REQUIRED_QUICKSTART_READMES),
    );
    expect(problems).toEqual([]);
  });
});

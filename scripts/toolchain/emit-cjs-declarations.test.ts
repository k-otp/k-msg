import { describe, expect, test } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  emitCjsDeclarations,
  findModuleSpecifiers,
  toCjsDeclaration,
} from "./emit-cjs-declarations";

describe("findModuleSpecifiers", () => {
  test("finds every module specifier position tsc emits", () => {
    const source = [
      'import type { A } from "./a.js";',
      "import { B } from './b.js';",
      'import "./side-effect.js";',
      'export * from "./c.js";',
      'export type { D } from "@scope/pkg/sub";',
      'export declare const e: typeof import("./e.js").E;',
      'import f = require("./f.js");',
      'declare module "./g.js" {}',
    ].join("\n");

    expect(findModuleSpecifiers(source).map(({ value }) => value)).toEqual([
      "./a.js",
      "./b.js",
      "./side-effect.js",
      "./c.js",
      "@scope/pkg/sub",
      "./e.js",
      "./f.js",
      "./g.js",
    ]);
  });

  test("ignores comments and string literal types", () => {
    const source = [
      '/** @example import { x } from "./docs"; */',
      '// export * from "./line-comment";',
      'export type Path = "./not-a-module";',
      `export type Template = \`from \${"./inside-template"}\`;`,
      'export interface O { from: "./property"; import: "./other"; }',
      'export declare function f(a: string): void; export * from "./real.js";',
    ].join("\n");

    expect(findModuleSpecifiers(source).map(({ value }) => value)).toEqual([
      "./real.js",
    ]);
  });
});

describe("toCjsDeclaration", () => {
  test("points relative specifiers at .d.cts siblings and keeps the rest", () => {
    const { code, relative } = toCjsDeclaration(
      [
        'export * from "./a.js";',
        "import type { Z } from 'zod/mini';",
        'export declare const b: typeof import("../b/index.js").B;',
        '/** see "./a.js" */',
      ].join("\n"),
    );

    expect(code).toBe(
      [
        'export * from "./a.cjs";',
        "import type { Z } from 'zod/mini';",
        'export declare const b: typeof import("../b/index.cjs").B;',
        '/** see "./a.js" */',
      ].join("\n"),
    );
    expect(relative).toEqual(["./a.js", "../b/index.js"]);
  });

  test("rejects relative specifiers without a .js extension", () => {
    expect(() =>
      toCjsDeclaration('export * from "./crypto/errors";', "dist/index.d.ts"),
    ).toThrow(
      'dist/index.d.ts: relative specifier "./crypto/errors" needs an explicit .js extension',
    );
  });
});

describe("emitCjsDeclarations", () => {
  function fixture(files: Record<string, string>) {
    const dir = mkdtempSync(path.join(tmpdir(), "kmsg-dcts-"));
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), content);
    }
    return dir;
  }

  test("writes a .d.cts per .d.ts and removes stale ones", () => {
    const dir = fixture({
      "index.d.ts": 'export * from "./sub/index.js";\n',
      "sub/index.d.ts": "export declare const x = 1;\n",
      "index.mjs": "export {};\n",
      "removed.d.cts": "export {};\n",
    });
    try {
      expect(emitCjsDeclarations(dir)).toEqual({ removed: 1, written: 2 });
      expect(readFileSync(path.join(dir, "index.d.cts"), "utf8")).toBe(
        'export * from "./sub/index.cjs";\n',
      );
      expect(existsSync(path.join(dir, "sub/index.d.cts"))).toBe(true);
      expect(existsSync(path.join(dir, "removed.d.cts"))).toBe(false);
      expect(existsSync(path.join(dir, "index.mjs.d.cts"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("fails when a relative specifier has no declaration target", () => {
    const dir = fixture({ "index.d.ts": 'export * from "./missing.js";\n' });
    try {
      expect(() => emitCjsDeclarations(dir)).toThrow(
        '"./missing.js" does not resolve to a declaration file',
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

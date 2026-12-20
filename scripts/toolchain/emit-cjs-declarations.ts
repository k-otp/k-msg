#!/usr/bin/env bun
/**
 * Writes a CommonJS declaration file (`.d.cts`) next to every ESM declaration
 * file (`.d.ts`) that `tsc` emitted into a package's `dist`.
 *
 * Packages keep `"type": "module"`, so TypeScript reads every `.d.ts` in them
 * as ESM. A `require` export condition that points its `types` at a `.d.ts`
 * therefore describes the CommonJS build as ESM ("masquerading as ESM" in
 * arethetypeswrong), and node16/nodenext consumers that `require()` the
 * package see the wrong module format. TypeScript only emits `.d.cts` for
 * `.cts` sources, so this copies each emitted `.d.ts` to `.d.cts` and points
 * its relative module specifiers at the `.d.cts` siblings (`./x.js` becomes
 * `./x.cjs`, which node16 resolution maps to `./x.d.cts`).
 *
 * The rewrite reads the declaration with a small lexer instead of a regular
 * expression over the whole file: it skips comments and only rewrites string
 * literals in module specifier positions (`from "…"`, `import "…"`,
 * `import("…")`, `require("…")`, `declare module "…"`). It fails on a relative
 * specifier that does not end in `.js` or whose `.d.ts` target does not exist,
 * since node16/nodenext cannot resolve either; source files must import
 * siblings with explicit `.js` extensions (Biome's useImportExtensions rule
 * enforces this under packages/*\/src).
 *
 * Usage: bun scripts/toolchain/emit-cjs-declarations.ts <dist-dir>
 */
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

export interface ModuleSpecifier {
  /** The specifier text without quotes. */
  value: string;
  /** Offset of the opening quote. */
  start: number;
  /** Offset just past the closing quote. */
  end: number;
}

const IDENTIFIER_START = /[A-Za-z_$]/;
const IDENTIFIER_PART = /[\w$]/;

function skipString(source: string, start: number): number {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length) {
    const char = source[index];
    if (char === "\\") {
      index += 2;
      continue;
    }
    if (char === quote) return index + 1;
    if (char === "\n" && quote !== "`") {
      throw new Error(`unterminated string literal at offset ${start}`);
    }
    if (quote === "`" && char === "$" && source[index + 1] === "{") {
      index = skipCode(source, index + 2, "}");
      continue;
    }
    index += 1;
  }
  throw new Error(`unterminated string literal at offset ${start}`);
}

// Skips nested code inside a template literal placeholder until `terminator`.
function skipCode(source: string, start: number, terminator: string): number {
  let depth = 0;
  let index = start;
  while (index < source.length) {
    const char = source[index];
    if (char === "'" || char === '"' || char === "`") {
      index = skipString(source, index);
      continue;
    }
    if (char === "/" && source[index + 1] === "/") {
      const end = source.indexOf("\n", index);
      index = end === -1 ? source.length : end;
      continue;
    }
    if (char === "/" && source[index + 1] === "*") {
      const end = source.indexOf("*/", index + 2);
      if (end === -1) throw new Error(`unterminated comment at ${index}`);
      index = end + 2;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      if (depth === 0 && terminator === "}") return index + 1;
      depth -= 1;
    }
    index += 1;
  }
  throw new Error(`unterminated template placeholder at offset ${start}`);
}

function isSpecifierPosition(tokens: string[]): boolean {
  const last = tokens.at(-1);
  // A keyword, not a property access such as `a.from`.
  if (last === "from" || last === "import" || last === "module") {
    return tokens.at(-2) !== ".";
  }
  if (last === "(") {
    const callee = tokens.at(-2);
    return (
      (callee === "import" || callee === "require") && tokens.at(-3) !== "."
    );
  }
  return false;
}

/**
 * Returns the module specifiers of a declaration file, in source order.
 */
export function findModuleSpecifiers(source: string): ModuleSpecifier[] {
  const specifiers: ModuleSpecifier[] = [];
  const tokens: string[] = [];
  let index = 0;

  while (index < source.length) {
    const char = source[index];

    if (/\s/.test(char)) {
      index += 1;
      continue;
    }
    if (char === "/" && source[index + 1] === "/") {
      const end = source.indexOf("\n", index);
      index = end === -1 ? source.length : end;
      continue;
    }
    if (char === "/" && source[index + 1] === "*") {
      const end = source.indexOf("*/", index + 2);
      if (end === -1) throw new Error(`unterminated comment at ${index}`);
      index = end + 2;
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      const end = skipString(source, index);
      if (char !== "`" && isSpecifierPosition(tokens)) {
        specifiers.push({
          value: source.slice(index + 1, end - 1),
          start: index,
          end,
        });
      }
      tokens.push("<string>");
      index = end;
      continue;
    }
    if (IDENTIFIER_START.test(char)) {
      let end = index + 1;
      while (end < source.length && IDENTIFIER_PART.test(source[end])) {
        end += 1;
      }
      tokens.push(source.slice(index, end));
      index = end;
      continue;
    }
    tokens.push(char);
    index += 1;
  }

  return specifiers;
}

export function isRelativeSpecifier(specifier: string): boolean {
  return specifier.startsWith("./") || specifier.startsWith("../");
}

/**
 * Rewrites the relative module specifiers of an ESM declaration file so they
 * point at CommonJS declaration siblings. Throws when a relative specifier
 * does not end in `.js`, which node16/nodenext resolution rejects.
 */
export function toCjsDeclaration(source: string, fileLabel = "<input>") {
  const relative: string[] = [];
  let output = "";
  let cursor = 0;

  for (const specifier of findModuleSpecifiers(source)) {
    if (!isRelativeSpecifier(specifier.value)) continue;
    if (!specifier.value.endsWith(".js")) {
      throw new Error(
        `${fileLabel}: relative specifier "${specifier.value}" needs an explicit .js extension for node16/nodenext resolution`,
      );
    }
    relative.push(specifier.value);
    const quote = source[specifier.start];
    output += source.slice(cursor, specifier.start);
    output += `${quote}${specifier.value.slice(0, -".js".length)}.cjs${quote}`;
    cursor = specifier.end;
  }

  return { code: output + source.slice(cursor), relative };
}

function walkFiles(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(entryPath, files);
    else if (entry.isFile()) files.push(entryPath);
  }
  return files;
}

export function emitCjsDeclarations(distDir: string) {
  if (!existsSync(distDir) || !statSync(distDir).isDirectory()) {
    throw new Error(`declaration directory does not exist: ${distDir}`);
  }

  const files = walkFiles(distDir);
  const declarations = files.filter((file) => file.endsWith(".d.ts"));
  if (declarations.length === 0) {
    throw new Error(`no .d.ts files found under ${distDir}; run tsc first`);
  }

  const written = new Set<string>();
  for (const file of declarations) {
    const label = path.relative(process.cwd(), file);
    const { code, relative } = toCjsDeclaration(
      readFileSync(file, "utf8"),
      label,
    );
    for (const specifier of relative) {
      const target = path.resolve(
        path.dirname(file),
        `${specifier.slice(0, -".js".length)}.d.ts`,
      );
      if (!existsSync(target)) {
        throw new Error(
          `${label}: "${specifier}" does not resolve to a declaration file (${path.relative(process.cwd(), target)} is missing)`,
        );
      }
    }
    const output = `${file.slice(0, -".d.ts".length)}.d.cts`;
    writeFileSync(output, code);
    written.add(output);
  }

  // A .d.cts left over from a deleted source would ship stale types.
  let removed = 0;
  for (const file of files) {
    if (file.endsWith(".d.cts") && !written.has(file)) {
      rmSync(file);
      removed += 1;
    }
  }

  return { removed, written: written.size };
}

if (import.meta.main) {
  const [distArg, ...rest] = process.argv.slice(2);
  if (!distArg || rest.length > 0) {
    console.error(
      "Usage: bun scripts/toolchain/emit-cjs-declarations.ts <dist-dir>",
    );
    process.exit(1);
  }
  try {
    const distDir = path.resolve(distArg);
    const { removed, written } = emitCjsDeclarations(distDir);
    console.log(
      `emit-cjs-declarations: wrote ${written} .d.cts files to ${path.relative(process.cwd(), distDir) || "."}${removed > 0 ? `, removed ${removed} stale` : ""}`,
    );
  } catch (error) {
    console.error(
      `emit-cjs-declarations: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  }
}

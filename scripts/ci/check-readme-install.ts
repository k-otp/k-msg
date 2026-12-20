/**
 * Checks that the install commands in each README install every package its
 * quick start needs: the packages the quick start code imports, plus the
 * optional peer dependencies that the imported k-msg entry points load.
 *
 * See scripts/ci/README.md (`check-readme-install.ts`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import path from "node:path";

export type PackageManager = "npm" | "bun" | "pnpm" | "yarn";

export type CodeBlock = {
  lang: string;
  code: string;
  /** 1-based line number of the first code line. */
  line: number;
};

export type InstallCommand = {
  manager: PackageManager;
  packages: string[];
  line: number;
};

export type QuickstartArea = {
  blocks: CodeBlock[];
  /** Heading text of the install section. */
  installHeading: string;
  /** Heading text of the section that ends the area. */
  quickstartHeading: string;
};

/** An optional peer dependency that an imported entry point loads. */
export type RequiredPeer = {
  name: string;
  /** The package whose source imports the peer. */
  requiredBy: string;
};

export type PeerResolver = (specifier: string) => RequiredPeer[];

// No `\b`: JavaScript word boundaries do not see Hangul as word characters.
const INSTALL_HEADING = /^(install|installation|설치)(?![\p{L}\p{N}])/iu;
const QUICKSTART_HEADING = /^(quick ?start|빠른 시작|basic usage|기본 사용)/i;
const SHELL_LANGS = new Set(["bash", "sh", "shell", "zsh", "console"]);
const CODE_LANGS: Record<string, "ts" | "tsx" | "js" | "jsx"> = {
  ts: "ts",
  typescript: "ts",
  mts: "ts",
  tsx: "tsx",
  js: "js",
  javascript: "js",
  mjs: "js",
  jsx: "jsx",
};

type Heading = { depth: number; text: string; line: number };

function scanMarkdown(markdown: string): {
  headings: Heading[];
  blocks: CodeBlock[];
} {
  const lines = markdown.split(/\r?\n/);
  const headings: Heading[] = [];
  const blocks: CodeBlock[] = [];
  let fence: {
    marker: string;
    lang: string;
    line: number;
    body: string[];
  } | null = null;

  lines.forEach((text, index) => {
    const lineNumber = index + 1;
    if (fence) {
      if (
        text.trimStart().startsWith(fence.marker) &&
        text.trim().replace(/^[`~]+/, "") === ""
      ) {
        blocks.push({
          lang: fence.lang,
          code: fence.body.join("\n"),
          line: fence.line + 1,
        });
        fence = null;
      } else {
        fence.body.push(text);
      }
      return;
    }

    const open = text.match(/^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)/);
    if (open?.[1]) {
      fence = {
        marker: open[1],
        lang: (open[2] ?? "").toLowerCase(),
        line: lineNumber,
        body: [],
      };
      return;
    }

    const heading = text.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading?.[1] && heading[2]) {
      headings.push({
        depth: heading[1].length,
        text: heading[2],
        line: lineNumber,
      });
    }
  });

  return { headings, blocks };
}

/**
 * Returns the code blocks from the start of the README to the end of its quick
 * start: the first `##` section whose heading reads like "Quick Start", or,
 * when there is none, the first `##` section after the install section.
 * Returns null when the README has no install section.
 */
export function findQuickstartArea(markdown: string): QuickstartArea | null {
  const { headings, blocks } = scanMarkdown(markdown);
  const sections = headings.filter((heading) => heading.depth <= 2);
  const install = sections.find(
    (heading) => heading.depth === 2 && INSTALL_HEADING.test(heading.text),
  );
  if (!install) return null;

  const quickstart =
    sections.find(
      (heading) => heading.depth === 2 && QUICKSTART_HEADING.test(heading.text),
    ) ??
    sections.find(
      (heading) => heading.depth === 2 && heading.line > install.line,
    );
  const end = quickstart
    ? (sections.find((heading) => heading.line > quickstart.line)?.line ??
      Number.POSITIVE_INFINITY)
    : Number.POSITIVE_INFINITY;

  return {
    blocks: blocks.filter((block) => block.line < end),
    installHeading: install.text,
    quickstartHeading: quickstart?.text ?? install.text,
  };
}

/** `@scope/name/sub@1` -> `@scope/name`; null for relative and built-in. */
export function packageNameOf(specifier: string): string | null {
  if (
    specifier.startsWith(".") ||
    specifier.startsWith("/") ||
    specifier.startsWith("bun:") ||
    specifier.startsWith("node:") ||
    isBuiltin(specifier)
  ) {
    return null;
  }
  const parts = specifier.split("/");
  const name = specifier.startsWith("@")
    ? `${parts[0]}/${parts[1] ?? ""}`
    : (parts[0] ?? "");
  return name || null;
}

function stripVersion(spec: string): string {
  const at = spec.indexOf("@", spec.startsWith("@") ? 1 : 0);
  return at === -1 ? spec : spec.slice(0, at);
}

export function parseInstallCommands(block: CodeBlock): InstallCommand[] {
  if (!SHELL_LANGS.has(block.lang)) return [];
  const commands: InstallCommand[] = [];

  block.code.split("\n").forEach((rawLine, offset) => {
    const line = rawLine.replace(/#.*$/, "").replace(/^\s*\$\s+/, "");
    for (const segment of line.split(/&&|;|\|\|/)) {
      const tokens = segment.trim().split(/\s+/).filter(Boolean);
      const [tool, verb, ...rest] = tokens;
      let manager: PackageManager | null = null;
      if (tool === "npm" && (verb === "install" || verb === "i")) {
        manager = "npm";
      } else if (tool === "bun" && (verb === "add" || verb === "install")) {
        manager = "bun";
      } else if (tool === "pnpm" && verb === "add") {
        manager = "pnpm";
      } else if (tool === "yarn" && verb === "add") {
        manager = "yarn";
      }
      if (!manager) continue;

      const packages = rest
        .filter((token) => !token.startsWith("-"))
        .map(stripVersion)
        .filter(Boolean);
      if (packages.length > 0) {
        commands.push({ manager, packages, line: block.line + offset });
      }
    }
  });

  return commands;
}

type ScannedImport = { path: string; kind: string };

function scanImports(
  code: string,
  loader: "ts" | "tsx" | "js" | "jsx",
): ScannedImport[] {
  return new Bun.Transpiler({ loader }).scanImports(code);
}

/**
 * Import specifiers of a README code block. Blocks may hold sketches that do
 * not parse (`const provider = /* your provider *\/;`); those fall back to
 * matching `from "x"`, `import "x"` and `import("x")` outside comments.
 */
export function readmeImports(
  code: string,
  loader: "ts" | "tsx" | "js" | "jsx",
): string[] {
  try {
    return scanImports(code, loader).map((entry) => entry.path);
  } catch {
    const withoutComments = code
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:"'])\/\/.*$/gm, "$1");
    const pattern = /(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\n]+)["']/g;
    return [...withoutComments.matchAll(pattern)].flatMap((match) =>
      match[1] ? [match[1]] : [],
    );
  }
}

/** Checks one README; returns human-readable problems (empty when fine). */
export function checkReadme(
  file: string,
  markdown: string,
  resolvePeers: PeerResolver,
  options: { requireQuickstart?: boolean } = {},
): string[] {
  const area = findQuickstartArea(markdown);
  if (!area) {
    return options.requireQuickstart
      ? [`${file}: no "## Installation" (or "## 설치") section found`]
      : [];
  }

  const problems: string[] = [];
  const commands = area.blocks.flatMap(parseInstallCommands);
  if (commands.length === 0) {
    return [
      `${file}: no npm/bun/pnpm/yarn install command before the end of "## ${area.quickstartHeading}"`,
    ];
  }

  // Package name -> why the quick start needs it.
  const required = new Map<string, string>();
  for (const block of area.blocks) {
    const loader = CODE_LANGS[block.lang];
    if (!loader) continue;

    for (const specifier of readmeImports(block.code, loader)) {
      const name = packageNameOf(specifier);
      if (!name) continue;
      if (!required.has(name)) {
        required.set(name, `imported at ${file}:${block.line}`);
      }
      for (const peer of resolvePeers(specifier)) {
        if (!required.has(peer.name)) {
          required.set(
            peer.name,
            `optional peer of ${peer.requiredBy}, loaded by "${specifier}" (${file}:${block.line})`,
          );
        }
      }
    }
  }

  const byManager = new Map<PackageManager, Set<string>>();
  for (const command of commands) {
    const installed = byManager.get(command.manager) ?? new Set<string>();
    for (const name of command.packages) installed.add(name);
    byManager.set(command.manager, installed);
  }

  for (const [manager, installed] of byManager) {
    for (const [name, reason] of required) {
      if (!installed.has(name)) {
        problems.push(
          `${file}: the ${manager} install commands do not install "${name}" (${reason})`,
        );
      }
    }
  }

  return problems;
}

type WorkspacePackage = {
  dir: string;
  manifest: {
    name: string;
    exports?: Record<string, unknown> | string;
    peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  };
};

const SOURCE_EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs"];

function resolveSourceFile(base: string): string | null {
  const stem = base.replace(/\.(m?js|cjs)$/, "");
  const candidates = [
    base,
    ...SOURCE_EXTENSIONS.map((ext) => `${stem}${ext}`),
    ...SOURCE_EXTENSIONS.map((ext) => path.join(stem, `index${ext}`)),
  ];
  return (
    candidates.find(
      (candidate) =>
        existsSync(candidate) &&
        SOURCE_EXTENSIONS.includes(path.extname(candidate)),
    ) ?? null
  );
}

function exportTargets(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(exportTargets);
  }
  return [];
}

/**
 * Builds a resolver over the workspace packages in `packageDirs`. A specifier
 * that names a workspace package resolves to the source file behind its
 * export (`./dist/x/index.mjs` -> `src/x/index.ts`); the resolver then follows
 * the static imports of that file, across workspace packages, and reports
 * every optional peer dependency that it reaches. Type-only and dynamic
 * imports load nothing up front, so they are not followed.
 */
export function createWorkspacePeerResolver(
  packageDirs: string[],
): PeerResolver {
  const packages = new Map<string, WorkspacePackage>();
  for (const dir of packageDirs) {
    const manifestPath = path.join(dir, "package.json");
    if (!existsSync(manifestPath)) continue;
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (typeof manifest.name === "string") {
      packages.set(manifest.name, { dir, manifest });
    }
  }

  function entrySource(specifier: string): {
    pkg: WorkspacePackage;
    file: string;
  } | null {
    const name = packageNameOf(specifier);
    const pkg = name ? packages.get(name) : undefined;
    if (!name || !pkg) return null;

    const subpath = `.${specifier.slice(name.length)}`;
    const { exports } = pkg.manifest;
    const entry =
      typeof exports === "string"
        ? subpath === "."
          ? exports
          : undefined
        : exports?.[subpath];
    const targets = exportTargets(entry);
    if (targets.length === 0) {
      throw new Error(`${pkg.manifest.name} does not export "${subpath}"`);
    }
    for (const target of targets) {
      const relative = target
        .replace(/^\.\/dist\//, "./src/")
        .replace(/\.d\.(m|c)?ts$/, ".ts");
      const file = resolveSourceFile(path.join(pkg.dir, relative));
      if (file) return { pkg, file };
    }
    throw new Error(
      `cannot find the source file behind ${specifier} (${targets.join(", ")})`,
    );
  }

  const cache = new Map<string, RequiredPeer[]>();

  return (specifier) => {
    const start = entrySource(specifier);
    if (!start) return [];
    const cached = cache.get(specifier);
    if (cached) return cached;

    const peers = new Map<string, RequiredPeer>();
    const visited = new Set<string>();
    const queue: Array<{ pkg: WorkspacePackage; file: string }> = [start];

    while (queue.length > 0) {
      const current = queue.pop();
      if (!current || visited.has(current.file)) continue;
      visited.add(current.file);

      const ext = path.extname(current.file);
      const loader = ext === ".tsx" ? "tsx" : ext.includes("j") ? "js" : "ts";
      const imports = scanImports(readFileSync(current.file, "utf8"), loader);

      for (const entry of imports) {
        if (entry.kind !== "import-statement") continue;
        if (entry.path.startsWith(".")) {
          const file = resolveSourceFile(
            path.resolve(path.dirname(current.file), entry.path),
          );
          if (!file) {
            throw new Error(
              `cannot resolve "${entry.path}" from ${current.file}`,
            );
          }
          queue.push({ pkg: current.pkg, file });
          continue;
        }

        const workspaceEntry = entrySource(entry.path);
        if (workspaceEntry) {
          queue.push(workspaceEntry);
          continue;
        }

        const name = packageNameOf(entry.path);
        if (
          name &&
          current.pkg.manifest.peerDependenciesMeta?.[name]?.optional &&
          !peers.has(name)
        ) {
          peers.set(name, { name, requiredBy: current.pkg.manifest.name });
        }
      }
    }

    const result = [...peers.values()];
    cache.set(specifier, result);
    return result;
  };
}

/** READMEs whose quick start must exist, so the check cannot pass vacuously. */
export const REQUIRED_QUICKSTART_READMES = [
  "README.md",
  "README_ko.md",
  "packages/k-msg/README.md",
  "packages/k-msg/README_ko.md",
];

export function listReadmes(repoRoot: string): string[] {
  const packageReadmes = readdirSync(path.join(repoRoot, "packages"), {
    withFileTypes: true,
  })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => [
      `packages/${entry.name}/README.md`,
      `packages/${entry.name}/README_ko.md`,
    ])
    .filter((file) => existsSync(path.join(repoRoot, file)));
  return [...new Set(["README.md", "README_ko.md", ...packageReadmes])].sort();
}

export function checkRepository(repoRoot: string): {
  checked: string[];
  problems: string[];
} {
  const packageDirs = readdirSync(path.join(repoRoot, "packages"), {
    withFileTypes: true,
  })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(repoRoot, "packages", entry.name));
  const resolvePeers = createWorkspacePeerResolver(packageDirs);
  const checked = listReadmes(repoRoot);
  const problems = checked.flatMap((file) =>
    checkReadme(
      file,
      readFileSync(path.join(repoRoot, file), "utf8"),
      resolvePeers,
      { requireQuickstart: REQUIRED_QUICKSTART_READMES.includes(file) },
    ),
  );
  return { checked, problems };
}

if (import.meta.main) {
  const repoRoot = path.resolve(import.meta.dir, "../..");
  const { checked, problems } = checkRepository(repoRoot);
  if (problems.length > 0) {
    console.error("README install commands miss quick start packages:");
    for (const problem of problems) console.error(`- ${problem}`);
    process.exit(1);
  }
  console.log(
    `README install commands cover their quick starts (${checked.length} READMEs).`,
  );
}

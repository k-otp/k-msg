/**
 * Generates apps/docs/public/llms.txt (https://llmstxt.org) from the docs
 * content: the guide list and order come from the Starlight sidebar in
 * apps/docs/astro.config.mjs, titles and descriptions from each page, the
 * message types from @k-msg/core and the providers from the onboarding specs
 * in @k-msg/provider. Every link is built from a content file that exists, so
 * a renamed or removed page fails the generator instead of shipping a 404.
 *
 * `--check` fails when the committed file is out of date (run by
 * `scripts/docs/run-generate.ts --check` in `docs:check`).
 */
import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { KMSG_MESSAGE_TYPES } from "../../packages/core/src/types/message";
import { providerOnboardingSpecs } from "../../packages/provider/src/onboarding/specs";

type Locale = "en" | "ko";

type Page = {
  title: string;
  description: string;
  url: string;
};

const repoRoot = path.resolve(import.meta.dir, "../..");
const docsRoot = path.join(repoRoot, "apps/docs/src/content/docs");
const astroConfigPath = path.join(repoRoot, "apps/docs/astro.config.mjs");
const outputPath = path.join(repoRoot, "apps/docs/public/llms.txt");
const siteUrl = "https://k-msg.and.guide";
const checkMode = process.argv.includes("--check");

/**
 * One line per provider in `providerOnboardingSpecs`. The generator fails when
 * a provider has no line here, so a new provider cannot be left out.
 */
const providerLines: Record<string, string> = {
  iwinv:
    "`IWINVProvider` (`@k-msg/provider`): AlimTalk; SMS, LMS and MMS with SMS v2 keys; RCS templates with an RCS key.",
  aligo:
    "`AligoProvider` (`@k-msg/provider`): AlimTalk, FriendTalk, SMS, LMS and MMS.",
  solapi:
    "`SolapiProvider` (`@k-msg/provider/solapi`, needs the `solapi` SDK installed): every message type k-msg defines.",
  mock: "`MockProvider` (`@k-msg/provider`): no vendor calls, for tests and local runs without credentials.",
};

/** For pages whose own description or first sentence does not summarize them. */
const descriptionOverrides: Record<string, string> = {
  "en:cli": "Commands, options and configuration of the `k-msg` CLI.",
  "ko:cli": "`k-msg` CLI의 명령, 옵션, 설정 레퍼런스.",
};

function toPosix(value: string): string {
  return value.replaceAll(path.sep, "/");
}

function localeRoot(locale: Locale): string {
  return locale === "ko" ? docsRoot : path.join(docsRoot, "en");
}

function urlFor(locale: Locale, slug: string): string {
  return `${siteUrl}${locale === "ko" ? "" : "/en"}/${slug}/`;
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function resolvePageFile(locale: Locale, slug: string): Promise<string> {
  const base = path.join(localeRoot(locale), slug);
  const candidates = [
    `${base}.md`,
    `${base}.mdx`,
    path.join(base, "index.md"),
    path.join(base, "index.mdx"),
  ];
  for (const candidate of candidates) {
    if (await exists(candidate)) return candidate;
  }
  throw new Error(
    `llms.txt links to /${locale === "ko" ? "" : "en/"}${slug}/, but none of these exist:\n${candidates
      .map((candidate) => `- ${toPosix(path.relative(repoRoot, candidate))}`)
      .join("\n")}`,
  );
}

function frontmatterValue(frontmatter: string, key: string): string | null {
  const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
  const raw = match?.[1]?.trim();
  if (!raw) return null;
  if (raw.startsWith('"')) return JSON.parse(raw) as string;
  if (raw.startsWith("'")) return raw.slice(1, -1).replaceAll("''", "'");
  return raw;
}

/** First sentence of the first prose paragraph after the frontmatter. */
function firstSentence(body: string): string {
  const paragraphs = body.split(/\n\s*\n/);
  for (const paragraph of paragraphs) {
    const text = paragraph.trim();
    if (
      !text ||
      /^(#|>|```|~~~|-|\*|\||<|import |export |!\[|\d+\.)/.test(text)
    ) {
      continue;
    }
    const joined = text.replace(/\s*\n\s*/g, " ");
    const sentence = (joined.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? joined).replace(
      /:$/,
      ".",
    );
    return sentence.length > 240
      ? `${sentence.slice(0, 237).trimEnd()}...`
      : sentence;
  }
  return "";
}

async function readPage(
  locale: Locale,
  slug: string,
  fallbackTitle?: string,
): Promise<Page> {
  const file = await resolvePageFile(locale, slug);
  const source = await readFile(file, "utf8");
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const frontmatter = match?.[1] ?? "";
  const body = match?.[2] ?? source;

  const title = frontmatterValue(frontmatter, "title") ?? fallbackTitle;
  if (!title) {
    throw new Error(`${toPosix(path.relative(repoRoot, file))} has no title`);
  }
  const declared = frontmatterValue(frontmatter, "description");
  // Pages generated from a README describe their source, not their content.
  const description =
    descriptionOverrides[`${locale}:${slug}`] ??
    (declared && !declared.startsWith("Generated from")
      ? declared
      : firstSentence(body));

  return { title, description, url: urlFor(locale, slug) };
}

function link(page: Page): string {
  return page.description
    ? `- [${page.title}](${page.url}): ${page.description}`
    : `- [${page.title}](${page.url})`;
}

/** Guide ids in sidebar order, e.g. `guides/use-cases/k-otp`. */
async function sidebarGuideIds(): Promise<string[]> {
  const config = await readFile(astroConfigPath, "utf8");
  const ids = new Set<string>();
  for (const match of config.matchAll(/["'](guides\/[^"']+)["']/g)) {
    if (match[1]) ids.add(match[1].replace(/\/+$/, ""));
  }
  if (ids.size === 0) {
    throw new Error("found no guide ids in the sidebar of astro.config.mjs");
  }
  return [...ids];
}

type GuideGroups = {
  guides: string[];
  providers: string[];
  useCases: string[];
  packages: string[];
  examples: string[];
  security: string[];
};

function groupGuides(ids: string[]): GuideGroups {
  const groups: GuideGroups = {
    guides: [],
    providers: [],
    useCases: [],
    packages: [],
    examples: [],
    security: [],
  };
  for (const id of ids) {
    const [, section] = id.split("/");
    if (id === "guides/provider-selection" || id === "guides/packages/provider")
      groups.providers.push(id);
    else if (section === "use-cases") groups.useCases.push(id);
    else if (section === "packages") groups.packages.push(id);
    else if (section === "examples") groups.examples.push(id);
    else if (section === "security") groups.security.push(id);
    else groups.guides.push(id);
  }
  return groups;
}

async function pages(locale: Locale, ids: string[]): Promise<string[]> {
  const result: string[] = [];
  for (const id of ids) result.push(link(await readPage(locale, id)));
  return result;
}

async function apiReference(locale: Locale): Promise<Page> {
  // The API pages are generated by starlight-typedoc at build time into
  // `api/` (Korean site, git-ignored) and copied to `en/api/` (committed), so
  // the committed English README stands for both.
  await resolvePageFile("en", "api/readme");
  return locale === "en"
    ? {
        title: "API reference",
        description:
          "TypeDoc reference for every public export of the k-msg packages.",
        url: urlFor("en", "api/readme"),
      }
    : {
        title: "API 레퍼런스",
        description: "k-msg 패키지의 공개 export 전체에 대한 TypeDoc 레퍼런스.",
        url: urlFor("ko", "api/readme"),
      };
}

function summaryLines(): string[] {
  const providerIds = Object.keys(providerOnboardingSpecs);
  const undocumented = providerIds.filter((id) => !providerLines[id]);
  const stale = Object.keys(providerLines).filter(
    (id) => !providerIds.includes(id),
  );
  if (undocumented.length > 0 || stale.length > 0) {
    throw new Error(
      `providerLines in scripts/docs/generate-llms-txt.ts must match providerOnboardingSpecs (missing: ${undocumented.join(", ") || "none"}; stale: ${stale.join(", ") || "none"})`,
    );
  }

  return [
    "# k-msg",
    "",
    "> k-msg is a TypeScript toolkit for Korean multi-channel messaging. One `KMsg` API sends SMS, LMS, Kakao AlimTalk, FriendTalk and other message types through pluggable providers (SOLAPI, IWINV, Aligo), with routing, failover and delivery tracking.",
    "",
    "- Install: `npm install k-msg @k-msg/provider` or `bun add k-msg @k-msg/provider`. SOLAPI's SDK is an optional peer dependency of `@k-msg/provider`: to use SOLAPI, also install `solapi`.",
    "- Send: `new KMsg({ providers, routing, defaults })`, then `kmsg.send({ type, to, ... })`. Without `type` it sends SMS, and text longer than `defaults.sms.autoLmsBytes` (90 bytes by default) goes as LMS. `send()` returns a `Result` rather than throwing; check `result.isFailure` and `result.error.code`.",
    `- Message types (\`type\`): ${KMSG_MESSAGE_TYPES.map((type) => `\`${type}\``).join(", ")}. Which types work depends on the provider.`,
    "- Providers:",
    ...providerIds.map((id) => `  - ${providerLines[id]}`),
    "- The documentation is in Korean at the site root and in English under `/en/`. Both locales have the same pages.",
  ];
}

async function buildLlmsTxt(): Promise<string> {
  const groups = groupGuides(await sidebarGuideIds());
  const sections: string[][] = [summaryLines()];

  sections.push(
    ["## Guides", "", ...(await pages("en", groups.guides))],
    ["## Providers", "", ...(await pages("en", groups.providers))],
    ["## Use cases", "", ...(await pages("en", groups.useCases))],
    ["## Packages", "", ...(await pages("en", groups.packages))],
    ["## Examples", "", ...(await pages("en", groups.examples))],
    [
      "## API reference",
      "",
      link(await apiReference("en")),
      link(await readPage("en", "cli")),
      link(await apiReference("ko")),
    ],
    [
      "## 한국어 문서",
      "",
      ...(await pages("ko", [
        ...groups.guides,
        ...groups.providers,
        ...groups.useCases,
        ...groups.packages,
      ])),
    ],
    [
      "## Optional",
      "",
      ...(await pages("en", groups.security)),
      link(await readPage("en", "snippets")),
      // The Korean example pages show the English READMEs, so only the
      // English ones are listed (under Examples).
      ...(await pages("ko", groups.security)),
      link(await readPage("ko", "cli")),
      link(await readPage("ko", "snippets")),
      "- [GitHub repository](https://github.com/k-otp/k-msg): source, issues and changelogs.",
    ],
  );

  return `${sections.map((lines) => lines.join("\n")).join("\n\n")}\n`;
}

async function main(): Promise<void> {
  const content = await buildLlmsTxt();
  const relative = toPosix(path.relative(repoRoot, outputPath));
  let current = "";
  try {
    current = await readFile(outputPath, "utf8");
  } catch {
    current = "";
  }

  if (checkMode) {
    if (current !== content) {
      // Same wording as generate-guides.ts, which docs-check-with-retry.sh
      // treats as a deterministic failure (no retry).
      console.error(
        `generated guide out of date: ${relative} (run bun run docs:generate)`,
      );
      process.exit(1);
    }
    console.log(`ok: ${relative}`);
    return;
  }

  if (current === content) {
    console.log(`unchanged: ${relative}`);
    return;
  }
  await writeFile(outputPath, content, "utf8");
  console.log(`generated: ${relative}`);
}

await main();

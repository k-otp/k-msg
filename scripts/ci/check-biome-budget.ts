/**
 * Keeps Biome warnings from growing. CI runs Biome with
 * `--diagnostic-level=error`, so warnings never fail it; this script counts
 * the remaining warning and info diagnostics per rule and fails when a rule
 * exceeds its budget in biome-warning-budget.json, or when a rule without a
 * budget reports anything. A count below its budget passes with a note to
 * lower it; `--write` rewrites the budget to the current counts.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dir, "../..");
const budgetPath = path.join(import.meta.dir, "biome-warning-budget.json");

export type Budget = Record<string, number>;

interface BiomeDiagnostic {
  category?: string;
  severity?: string;
}

interface BiomeReport {
  summary?: { diagnosticsNotPrinted?: number };
  diagnostics?: BiomeDiagnostic[];
}

export function countByRule(report: BiomeReport): Budget {
  if ((report.summary?.diagnosticsNotPrinted ?? 0) > 0) {
    throw new Error(
      "Biome left diagnostics unprinted; raise --max-diagnostics in check-biome-budget.ts",
    );
  }
  const counts: Budget = {};
  for (const diagnostic of report.diagnostics ?? []) {
    if (diagnostic.severity !== "warning" && diagnostic.severity !== "info") {
      continue;
    }
    const rule = diagnostic.category ?? "unknown";
    counts[rule] = (counts[rule] ?? 0) + 1;
  }
  return counts;
}

export interface BudgetComparison {
  over: Array<{ rule: string; count: number; budget: number }>;
  under: Array<{ rule: string; count: number; budget: number }>;
}

export function compareToBudget(
  counts: Budget,
  budget: Budget,
): BudgetComparison {
  const over: BudgetComparison["over"] = [];
  const under: BudgetComparison["under"] = [];
  const rules = new Set([...Object.keys(counts), ...Object.keys(budget)]);
  for (const rule of [...rules].sort()) {
    const count = counts[rule] ?? 0;
    const allowed = budget[rule] ?? 0;
    if (count > allowed) over.push({ rule, count, budget: allowed });
    else if (count < allowed) under.push({ rule, count, budget: allowed });
  }
  return { over, under };
}

function sortBudget(budget: Budget): Budget {
  return Object.fromEntries(
    Object.entries(budget)
      .filter(([, count]) => count > 0)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

async function runBiome(): Promise<BiomeReport> {
  const proc = Bun.spawn(
    [
      path.join(repoRoot, "node_modules/.bin/biome"),
      "check",
      ".",
      "--reporter=json",
      "--max-diagnostics=100000",
    ],
    { cwd: repoRoot, stdout: "pipe", stderr: "pipe" },
  );
  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  await proc.exited;
  try {
    return JSON.parse(stdout) as BiomeReport;
  } catch {
    throw new Error(`Could not parse Biome's JSON report: ${stderr || stdout}`);
  }
}

if (import.meta.main) {
  const counts = countByRule(await runBiome());

  if (process.argv.includes("--write")) {
    await writeFile(
      budgetPath,
      `${JSON.stringify(sortBudget(counts), null, 2)}\n`,
    );
    console.log(`wrote ${path.relative(repoRoot, budgetPath)}`);
    process.exit(0);
  }

  const budget = JSON.parse(await readFile(budgetPath, "utf8")) as Budget;
  const { over, under } = compareToBudget(counts, budget);
  for (const { rule, count, budget: allowed } of under) {
    console.log(
      `note: ${rule} is down to ${count} (budget ${allowed}); lower it with \`bun run scripts/ci/check-biome-budget.ts --write\``,
    );
  }
  if (over.length > 0) {
    for (const { rule, count, budget: allowed } of over) {
      console.error(`${rule}: ${count} diagnostics, budget ${allowed}`);
    }
    console.error(
      "Biome warnings grew. Fix the new ones (`./node_modules/.bin/biome check <files>` lists them) rather than raising the budget.",
    );
    process.exit(1);
  }
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  console.log(`ok: ${total} Biome warnings, within budget`);
}

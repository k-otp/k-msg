import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { compareToBudget, countByRule } from "./check-biome-budget";

describe("check-biome-budget", () => {
  test("counts warnings and infos per rule, ignoring errors", () => {
    expect(
      countByRule({
        diagnostics: [
          { category: "lint/a", severity: "warning" },
          { category: "lint/a", severity: "warning" },
          { category: "lint/b", severity: "info" },
          { category: "lint/c", severity: "error" },
        ],
      }),
    ).toEqual({ "lint/a": 2, "lint/b": 1 });
  });

  test("refuses a truncated report", () => {
    expect(() =>
      countByRule({ summary: { diagnosticsNotPrinted: 3 }, diagnostics: [] }),
    ).toThrow("unprinted");
  });

  test("flags rules over budget and rules without one", () => {
    const { over, under } = compareToBudget(
      { "lint/a": 3, "lint/new": 1, "lint/b": 1 },
      { "lint/a": 2, "lint/b": 4 },
    );
    expect(over).toEqual([
      { rule: "lint/a", count: 3, budget: 2 },
      { rule: "lint/new", count: 1, budget: 0 },
    ]);
    expect(under).toEqual([{ rule: "lint/b", count: 1, budget: 4 }]);
  });

  test("the committed budget only lists positive counts", async () => {
    const budget = JSON.parse(
      await readFile(
        path.join(import.meta.dir, "biome-warning-budget.json"),
        "utf8",
      ),
    ) as Record<string, number>;
    for (const count of Object.values(budget)) {
      expect(Number.isInteger(count) && count > 0).toBe(true);
    }
  });
});

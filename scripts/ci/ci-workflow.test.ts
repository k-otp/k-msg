import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Guards the CI triggers that branch protection relies on. The push trigger
// was reverted once by a rebase that kept a stale copy of ci.yml (#320 undid
// #316), and nothing noticed: main pushes simply stopped running CI.

interface Job {
  concurrency?: { group?: string; "cancel-in-progress"?: unknown };
}

interface Workflow {
  on?: {
    push?: { branches?: string[] };
    pull_request?: { branches?: string[] };
  };
  jobs?: Record<string, Job>;
}

const workflow = Bun.YAML.parse(
  await readFile(
    path.join(import.meta.dir, "../../.github/workflows/ci.yml"),
    "utf8",
  ),
) as Workflow;

// The checks main's branch protection requires.
const REQUIRED_JOBS = ["ci", "docs-check", "bundle-size", "crypto-regression"];

describe("ci.yml", () => {
  test("runs on pushes to main and on pull requests to main", () => {
    expect(workflow.on?.push?.branches).toContain("main");
    expect(workflow.on?.pull_request?.branches).toContain("main");
  });

  test("defines every job main's branch protection requires", () => {
    for (const job of REQUIRED_JOBS) {
      expect(workflow.jobs?.[job]).toBeDefined();
    }
  });

  test("cancels superseded runs on pull requests only, keeping every main run", () => {
    for (const [name, job] of Object.entries(workflow.jobs ?? {})) {
      if (!job.concurrency) continue;
      // A group shared by main pushes would let a newer push cancel a queued
      // older one, so outside pull requests it must be keyed by commit.
      expect(job.concurrency.group, name).toContain("github.sha");
      // A GitHub expression, not a JS template: it must be false outside PRs.
      expect(String(job.concurrency["cancel-in-progress"]), name).toMatch(
        /^\$\{\{\s*github\.event_name == 'pull_request'\s*\}\}$/,
      );
    }
  });
});

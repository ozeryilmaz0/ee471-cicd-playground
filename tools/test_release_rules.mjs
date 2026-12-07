// Calls @semantic-release/commit-analyzer (and release-notes-generator) with the
// plugin options from ../release.config.js and checks the release type of the
// commit messages used in the Week 11 exercise.
//
// Usage:  cd tools && npm install && npm test
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { analyzeCommits } from "@semantic-release/commit-analyzer";
import { generateNotes } from "@semantic-release/release-notes-generator";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const require = createRequire(import.meta.url);
const config = require(path.join(repoRoot, "release.config.js"));

function pluginOptions(name) {
  const entry = config.plugins.find((p) => (Array.isArray(p) ? p[0] : p) === name);
  assert.ok(entry, `${name} is missing from release.config.js`);
  return Array.isArray(entry) ? entry[1] : {};
}

const silentLogger = { log() {}, error() {}, warn() {}, success() {} };
const context = (messages) => ({
  cwd: here, // resolve the preset from tools/node_modules
  logger: silentLogger,
  options: { repositoryUrl: "https://github.com/x/y.git" },
  commits: messages.map((message, i) => ({
    message,
    hash: `${i}`.padStart(40, "a"),
    commit: { short: "aaaaaaa", long: `${i}`.padStart(40, "a") },
    committerDate: "2026-12-07T00:00:00Z",
  })),
  lastRelease: { gitTag: "v1.0.0", version: "1.0.0" },
  nextRelease: { gitTag: "v2.0.0", version: "2.0.0" },
});

const cases = [
  ["fix: Readme file changed fix.", "patch"],
  ["feat: Readme file changed feature.", "minor"],
  ["BREAKING CHANGE: Readme file changed major.", "major"],
  ["Merge pull request #1 from x/y", null],
  ["chore(release): 1.0.1 [skip ci]", null],
  ["ci: add pipelines", null],
  ["docs: add CI/CD documentation", null],
  ["feat!: drop endpoint", "major"],
  ["fix: something\n\nBREAKING CHANGE: footer form", "major"],
];

const analyzerOptions = pluginOptions("@semantic-release/commit-analyzer");
let failed = 0;
for (const [message, expected] of cases) {
  const actual = await analyzeCommits(analyzerOptions, context([message]));
  const ok = (actual ?? null) === expected;
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${JSON.stringify(message.split("\n")[0])} -> ${actual ?? "no release"} (expected ${expected ?? "no release"})`);
}

// A PR merge pushes the branch commit together with the merge commit.
const merged = await analyzeCommits(
  analyzerOptions,
  context(["Merge pull request #3 from x/break", "BREAKING CHANGE: Readme file changed major."]),
);
console.log(`${merged === "major" ? "PASS" : "FAIL"}  merge + breaking commit -> ${merged}`);
if (merged !== "major") failed += 1;

// The breaking commit must be listed under "⚠ BREAKING CHANGES" in the notes.
const notes = await generateNotes(
  pluginOptions("@semantic-release/release-notes-generator"),
  context(["BREAKING CHANGE: Readme file changed major.", "fix: Readme file changed fix."]),
);
const notesOk = /### ⚠ BREAKING CHANGES\s+\* Readme file changed major\./.test(notes)
  && /### Bug Fixes/.test(notes);
console.log(`${notesOk ? "PASS" : "FAIL"}  release notes contain "⚠ BREAKING CHANGES"`);
if (!notesOk) {
  failed += 1;
  console.log(notes);
}

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log("\nAll release rule checks passed.");

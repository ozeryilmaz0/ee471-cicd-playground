/**
 * semantic-release configuration.
 *
 * - Conventional Commits decide the next version (fix -> patch, feat -> minor,
 *   breaking -> major).
 * - CHANGELOG.md is generated, VERSION is bumped by publish/bump_version.py and
 *   both files are committed back to main with "[skip ci]".
 * - A git tag (vX.Y.Z) and a GitHub Release are created.
 */

// The default Conventional Commits header pattern is /^(\w*)(?:\((.*)\))?!?: (.*)$/.
// "\w*" cannot match a type containing a space, so a header such as
// "BREAKING CHANGE: Readme file changed major." would get no type and no release.
// This pattern additionally accepts "BREAKING CHANGE" as the commit type.
const parserOpts = {
  headerPattern: /^(BREAKING CHANGE|\w*)(?:\((.*)\))?!?: (.*)$/,
  headerCorrespondence: ["type", "scope", "subject"],
};

// Changelog sections. The preset lower-cases the type before matching, hence
// "breaking change". "effect" is used by the current preset, "hidden" by older ones.
const presetConfig = {
  types: [
    { type: "breaking change", section: "⚠ BREAKING CHANGES" },
    { type: "feat", section: "Features" },
    { type: "feature", section: "Features" },
    { type: "fix", section: "Bug Fixes" },
    { type: "perf", section: "Performance Improvements" },
    { type: "revert", section: "Reverts" },
    { type: "docs", section: "Documentation", hidden: true, effect: "hidden" },
    { type: "style", section: "Styles", hidden: true, effect: "hidden" },
    { type: "chore", section: "Miscellaneous Chores", hidden: true, effect: "hidden" },
    { type: "refactor", section: "Code Refactoring", hidden: true, effect: "hidden" },
    { type: "test", section: "Tests", hidden: true, effect: "hidden" },
    { type: "build", section: "Build System", hidden: true, effect: "hidden" },
    { type: "ci", section: "Continuous Integration", hidden: true, effect: "hidden" },
  ],
};

// Custom rules are checked first; commits that match none of them fall back to the
// default rules (breaking -> major, feat -> minor, fix/perf/revert -> patch).
const releaseRules = [{ type: "BREAKING CHANGE", release: "major" }];

module.exports = {
  branches: ["main"],
  tagFormat: "v${version}",
  plugins: [
    [
      "@semantic-release/commit-analyzer",
      { preset: "conventionalcommits", parserOpts, releaseRules },
    ],
    [
      "@semantic-release/release-notes-generator",
      { preset: "conventionalcommits", parserOpts, presetConfig },
    ],
    [
      "@semantic-release/changelog",
      { changelogFile: "CHANGELOG.md", changelogTitle: "# Changelog" },
    ],
    [
      "@semantic-release/exec",
      { prepareCmd: "python publish/bump_version.py ${nextRelease.version}" },
    ],
    [
      "@semantic-release/git",
      {
        assets: ["CHANGELOG.md", "VERSION"],
        message: "chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}",
      },
    ],
    // GitHub sometimes rejects the tag push that follows the release-commit push
    // ("missing necessary objects"). A short pause after @semantic-release/git avoids it.
    ["@semantic-release/exec", { prepareCmd: "sleep 15" }],
    "@semantic-release/github",
  ],
};

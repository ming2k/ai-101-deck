#!/usr/bin/env node
/**
 * Point git at `.githooks/` so the pre-commit check runs for everyone who installs the repo.
 *
 * Run from `npm install` (the `prepare` script). It is intentionally silent and non-fatal:
 * a tarball install, a CI checkout with a read-only `.git`, or a machine without git all
 * continue working — the CI job is the actual gate, the hook is a convenience.
 */
import { execFileSync } from "node:child_process";

function git(args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

try {
  // Only inside a work tree, and not when the user has deliberately configured their own hooks.
  const topLevel = git(["rev-parse", "--show-toplevel"]);
  if (!topLevel) process.exit(0);

  const current = (() => {
    try {
      return git(["config", "--get", "core.hooksPath"]);
    } catch {
      return "";
    }
  })();

  if (current === ".githooks" || current.startsWith(".husky") || current.startsWith(".git/hooks")) {
    process.exit(0);
  }

  git(["config", "core.hooksPath", ".githooks"]);
  console.log("git hooks: core.hooksPath → .githooks");
} catch {
  // No git, no repository, or a read-only config: not an error worth failing an install over.
  process.exit(0);
}

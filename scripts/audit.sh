#!/usr/bin/env bash
# Local Git diagnostics. No fetch, network, staging, commits or file contents.
set -eu
export GIT_OPTIONAL_LOCKS=0
git rev-parse --show-toplevel >/dev/null
cd "$(git rev-parse --show-toplevel)"
echo "Working tree (including untracked files)"
git status --short --branch --untracked-files=all
if git rev-parse --verify --quiet refs/remotes/origin/main >/dev/null; then
  echo "Commit counts: only local HEAD, then only last fetched origin/main"
  git rev-list --left-right --count HEAD...refs/remotes/origin/main
  echo "Paths changed on this branch since the common ancestor"
  git diff --name-status refs/remotes/origin/main...HEAD
else
  echo "No origin/main snapshot. Cannot check for unpushed commits."
fi
echo "Ignored paths (review privately; backups and credentials belong here)"
git ls-files --others --ignored --exclude-standard --directory

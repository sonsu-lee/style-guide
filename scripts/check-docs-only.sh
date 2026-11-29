#!/bin/sh
# Prints `docs-only=true` when a change touches nothing but documentation: Markdown files anywhere
# in the tree, or files under docs/. The `changes` job of ci.yml writes the result to its outputs,
# and the build, typecheck, lint, and test jobs skip a documentation-only change.
#
# BASE and HEAD are commit SHAs: the base branch and the pull request head, or the previous and the
# current tip of a push.
set -eu

if [ -z "${BASE:-}" ] || [ -z "${HEAD:-}" ]; then
  echo 'check-docs-only.sh: BASE and HEAD are required.' >&2
  exit 2
fi

# Fail toward running the checks. A push that creates a ref reports the null SHA, a diff against it
# would be the whole tree, and a failed diff says nothing about the change.
null_sha=0000000000000000000000000000000000000000
if [ "$BASE" = "$null_sha" ]; then
  echo 'docs-only=false'
  exit 0
fi
if ! changed=$(git diff --name-only --diff-filter=d "$BASE...$HEAD" 2>/dev/null); then
  echo 'docs-only=false'
  exit 0
fi
if [ -z "$changed" ]; then
  echo 'docs-only=false'
  exit 0
fi

# Deleted files are left out by --diff-filter=d, so a change that only removes files lands in the
# empty diff above and runs the checks.
if printf '%s\n' "$changed" | grep -qvE '(\.md$|^docs/)'; then
  echo 'docs-only=false'
else
  echo 'docs-only=true'
fi

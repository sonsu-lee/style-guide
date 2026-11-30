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
if [ "${MERGE_BASE:-false}" = "true" ]; then
  # A pull request compares from the merge base, as GitHub shows it.
  range="$BASE...$HEAD"
else
  # A push compares the two tips: a force-push can remove code that the previous tip added.
  range="$BASE..$HEAD"
fi
if ! changed=$(git diff --name-only --no-renames "$range" 2>/dev/null); then
  echo 'docs-only=false'
  exit 0
fi
if [ -z "$changed" ]; then
  echo 'docs-only=false'
  exit 0
fi

# A deleted path and both sides of a rename are in the list: removing or moving a source or
# configuration file has to run the checks.
if printf '%s\n' "$changed" | grep -qvE '(\.md$|^docs/)'; then
  echo 'docs-only=false'
else
  echo 'docs-only=true'
fi

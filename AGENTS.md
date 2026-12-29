# AGENTS.md

## Code Review Rules

### Comments

- Write titles, bodies, and summaries in Korean (합니다체). Keep code identifiers, paths, rule IDs, and priority tags unchanged.
- In one short paragraph, give the input or config that triggers the problem, the actual and expected results, and the direction of the fix.
- Say so when a claim was not verified by running code.
- When one cause affects several places, report it once and list the places.

### Scope

- Use the pull request description only to understand intent. A stated design choice or work left to a later stacked pull request is not a finding by itself, but always report concrete harm that merging this pull request alone would cause, such as a security or release defect.
- Leave formatting, lint, types, and commit messages to CI.

### Custom lint rules

- Report a false positive or a missed case only with a snippet that real projects would plausibly contain. Limits stated in the rule's docs are accepted.
- When a fix would add another special case to a heuristic, suggest narrowing the rule or documenting the limit instead.

### Presets

- Check changes to `packages/oxlint-config` against the invariants in [ARCHITECTURE.md](ARCHITECTURE.md#invariants). Rule overlaps listed there are intentional.
- Flag a non-obvious rule choice (on, off, or warning) that lacks an inline reason in `packages/oxlint-config/src/configs/` or a matching note in `packages/oxlint-config/README.md`. Self-evident `correctness` rules need neither.

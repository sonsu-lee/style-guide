# AGENTS.md

## Code Review Rules

- Write review comments in Korean (합니다체).
- Check lint rule and preset changes against the [rule policy](ARCHITECTURE.md#rule-policy) and [invariants](ARCHITECTURE.md#invariants). Rule overlaps listed there are intentional.
- Limits stated in a custom rule's docs are accepted. When a fix would add another special case to a heuristic, suggest narrowing the rule or documenting the limit instead.
- When a pull request raises the package version, flag a patch bump if a rule was enabled or a severity raised since the last release. These need a major bump, or a minor bump while in 0.x.

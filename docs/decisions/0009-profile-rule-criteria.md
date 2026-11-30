# 0009: Choose profile rules against written criteria

- Status: accepted; the severity and convention boundary is extended by [0010](0010-lint-severity-and-conventions.md)
- Date: 2026-11-29

## Context and problem statement

[0005](0005-profile-rule-sources.md) starts every profile from Oxlint's `correctness`, `suspicious`, `perf`, and `pedantic` categories and leaves the criteria for choosing rules for later. Without them, a rule is on because Oxlint filed it under a category, and nobody can say why a deviation is allowed. [#23](https://github.com/sonsu-lee/style-guide/issues/23) asks for the criteria.

## Considered options

1. Keep the categories and write no criteria, which is the state 0005 left.
2. Replace the categories with an explicit list of every enabled rule, generated from `--print-config` and reviewed line by line.
3. Keep the categories as the default set and govern every deviation with written criteria.

## Decision outcome

Option 3.

The criteria, applied when a profile admits, removes, or relaxes a rule:

- **A rule reports a defect.** The code it reports can be wrong in a consumer project. Layout and ordering belong to oxfmt ([0004](0004-format-with-oxfmt.md)).
- **One diagnostic per problem.** A rule that reports the same code as another enabled rule stays off; when a type-aware version exists, it replaces the core rule.
- **No language bans.** A rule that forbids a language feature because it is newer or rarer stays off; this style guide does not choose a subset of TypeScript or JavaScript.
- **Severity follows [0006](0006-rule-severity-and-policy-rules.md).** A convention of this repository is `error`; a rule that reports standard code of a stack is relaxed with the reason next to it.
- **Standard stack code passes.** When a rule reports code that a stack's official documentation or generated templates write, the profile relaxes it and says why.
- **Every deviation is written down.** A rule that differs from the categories carries a one-line reason in `packages/oxlint-config/src/configs/`, and a plugin rule that the categories do not cover enters only through a profile.

Changing a rule:

1. Check the criteria above.
2. Put the reason next to the change.
3. Add a case to `packages/oxlint-config/src/profiles.test.ts` or a fixture under `packages/scenarios` when the reported code changes.

46 rules are set explicitly in `packages/oxlint-config/src/configs/`, and the reasons are in the comments there. Option 2 stays available: pinning the full set would make every enabled rule an explicit line, at the cost of regenerating and reviewing that list on each Oxlint upgrade.

### Consequences

- Good: a rule that deviates has a criterion and a recorded reason a reviewer can point at.
- Good: the categories stay a starting set, so an Oxlint upgrade may bring rules this repository has not reviewed, and the criteria say what to do when they report.
- Bad: the criteria are checked when a rule reports, not when Oxlint adds it, so an upgrade still needs a review pass.
- Bad: the 46 explicit rule settings live in the profile files, so no single file lists them.

## More information

- Oxlint's categories: [Oxlint documentation](https://oxc.rs/docs/guide/usage/linter/config.html#enable-groups-of-rules-with-categories)
- The deviations and their reasons: `packages/oxlint-config/src/configs/`.

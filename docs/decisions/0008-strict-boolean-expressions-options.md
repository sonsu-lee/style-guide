# 0008: Disallow nullable booleans in `typescript/strict-boolean-expressions`

- Status: accepted
- Date: 2026-11-29

## Context and problem statement

[0005](0005-profile-rule-sources.md) records that the type-aware profile keeps `typescript/strict-boolean-expressions` with numbers disallowed and nullable booleans allowed. The code sets `allowNullableBoolean: false` (`packages/oxlint-config/src/configs/type-aware.ts`), and the package README and `docs/reference/oxlint-constraints.md` describe that stricter option. An accepted decision is not rewritten, so 0005 still says the opposite of the code and of the documentation a consumer reads.

## Considered options

1. Rewrite the bullet in 0005.
2. Keep 0005 and record the option in a new decision that supersedes only that bullet.
3. Change the code to allow nullable booleans.

## Decision outcome

Option 2, and `allowNullableBoolean` stays `false`.

- A nullable boolean carries a third state, and a bare check silently picks one. `enabled && <Badge />` with a `boolean | undefined` prop renders the falsy value instead of nothing, and `if (enabled)` treats "not decided" as "off" without saying so. `enabled === true` and `enabled ?? fallback` state which way a missing value falls.
- Option 1 breaks the rule in CONTRIBUTING.md that an accepted decision keeps its text: the file is the record of what was decided and when.
- Option 3 would make the code match 0005, but it would restore the defect the option exists to catch.

### Consequences

- Good: the code, the package README, the constraints reference, and the decision agree.
- Bad: the rule reports comparisons that a project may consider noise where `undefined` deliberately means "off". Those places write `?? false` once and the report stops.
- The rule reports more code than the default of its category.

## More information

- [typescript-eslint's rule reference](https://typescript-eslint.io/rules/strict-boolean-expressions/)

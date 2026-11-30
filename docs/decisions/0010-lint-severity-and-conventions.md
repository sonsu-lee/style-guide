# 0010: Grade fixed conventions and context-dependent rules

- Status: accepted
- Date: 2026-12-01

## Context and problem statement

[0006](0006-rule-severity-and-policy-rules.md) grades a rule by the action its diagnostic requires, and [0009](0009-profile-rule-criteria.md) admits a profile rule only when it reports a defect. That boundary leaves out patterns this configuration wants to keep fixed for readability and review: for example, using `queryOptions()` for every query or keeping a fixed order of mutation callbacks. Those rules cannot point to a runtime failure, so they do not fit the defect-only criterion.

The opposite failure is also real. Some rules have upstream false positives, or report code whose context decides whether the finding matters. Treating every one of them as an error blocks standard stack code, and turning them off hides a useful review signal.

## Considered options

1. Keep the defect-only criterion and leave convention rules off.
2. Treat convention rules and context-dependent rules exactly like defect rules.
3. Add a written grade for convention rules and a separate grade for rules whose finding needs review.

## Decision outcome

Option 3.

A rule takes one of three grades:

- **Error** when the diagnostic is a defect, or when the rule enforces a convention this configuration fixes on purpose. A consumer fixes the code before merging. A suppression needs a reason on the same line, and an exception listed in [lint exceptions](../reference/lint-exceptions.md).
- **Warning** when the finding needs review, or when the rule itself has a known false positive or an unverified edge case. Warnings alone do not fail the command.
- **Off** when the rule reports standard code of a stack, belongs to a project's own layout, or is an unstable upstream rule.

The criteria from 0009 still apply to defect rules:

- A rule reports a defect, one diagnostic per problem, no language bans, and standard stack code passes.
- A convention rule is an error only when it replaces an accepted pattern with one shape and the shape does not depend on project layout. The reason goes next to the rule in `packages/oxlint-config/src/configs/`.
- A context-dependent rule stays a warning, or moves to the project's own configuration. It is not promoted to an error to make a command fail.

### Suppressions

A suppression carries the rule name and a reason:

```ts
// oxlint-disable-next-line @tanstack/query/no-rest-destructuring -- A copied result array does not read the result fields. See #12419.
```

The exception list records the rule, the approved code shape, why the rule reports it, and when to remove the exception. A suppression without a listed exception is a review finding, not an accepted state.

### Consequences

- Good: convention rules have a written basis, so a reviewer can point at this record instead of arguing about style.
- Good: a rule with an upstream false positive stays visible as a warning instead of being turned off or forced on.
- Good: every suppression has a place to live and a removal condition.
- Bad: the configuration is more opinionated than 0009 alone. A consumer that does not want the conventions must override them or use a narrower profile.
- Bad: an exception list needs maintenance when an upstream rule changes.

## More information

- Severity grades: [0006](0006-rule-severity-and-policy-rules.md)
- Profile rule criteria: [0009](0009-profile-rule-criteria.md)
- Approved suppressions: [lint exceptions](../reference/lint-exceptions.md)

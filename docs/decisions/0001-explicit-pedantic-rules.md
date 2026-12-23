# 0001. Select Oxlint's `pedantic` rules per profile

## Status

Accepted

## Problem and constraints

Oxlint applies an enabled category to every active plugin. With `pedantic` enabled in the base preset, a preference for `querySelector()` over `getElementById()` had the same severity as a broken React Hook call. The core `no-redeclare` rule caught duplicate declarations in JavaScript but also flagged TypeScript values and types that legally share a name.

Dropping the category without replacing any checks would lose `react/rules-of-hooks` and `typescript/no-unsafe-assignment`. Projects that lint without type information also need syntax checks where a type-aware rule cannot run.

## Options considered

- Keep `pedantic` and list exceptions. Each plugin or Oxlint upgrade can introduce new requirements before we review them.
- List every rule individually. This gives us control over every change, but we would have to maintain our own copy of the baseline and opt in to each new correctness check.
- Keep the three baseline categories and select `pedantic` rules per profile. This lets us review the mix of safety checks and style preferences without freezing the baseline.

## Decision and rationale

Keep `correctness`, `suspicious`, and `perf` as category defaults. Enable individual `pedantic` rules where the preset knows which language, framework, and type information are available. For example, the React profile enables the Hooks check, and the base preset keeps `no-redeclare` for JavaScript but not TypeScript. When a type-aware rule replaces a syntax check, keep the syntax check available without type information.

## Consequences

Adding a plugin no longer enables all its `pedantic` rules. New checks in that category require an explicit decision, even when they prevent real bugs. The default rule snapshot tracks changes to the baseline. Profile tests and scenario fixtures cover file overrides and framework behavior that the snapshot cannot show.

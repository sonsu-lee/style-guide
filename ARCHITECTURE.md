# Architecture

This document describes how the packages in this repository fit together, the rule policy they enforce, and the invariants they must keep. Upstream behavior that the design depends on is in [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md), and what each document owns is defined in [CONTRIBUTING.md](CONTRIBUTING.md#documentation).

## Bird's eye view

Oxlint is the primary linter: it runs built-in rules (including type-aware rules through tsgolint) and custom AST rules through `jsPlugins`, which do not receive TypeScript type information. ESLint runs only custom rules that need type information and external plugins that Oxlint cannot run (such as Astro). oxfmt handles formatting, including `.astro` files. Lint rules do not format code.

| Layer | Runs in | Type information |
| --- | --- | --- |
| Oxlint built-in rules | Oxlint | Yes, through tsgolint |
| `@sonsu-lee/oxlint-plugin` (custom AST rules) | Oxlint as a JS plugin; also runs in ESLint | No |
| `@sonsu-lee/eslint-plugin` (custom typed rules) | ESLint only | Yes, through typescript-eslint |

Packages are split by the linter that runs them, not by rule topic.

| Package | Rule namespace | What it provides |
| --- | --- | --- |
| `@sonsu-lee/oxlint-config` | — | Preset with selectable profiles |
| `@sonsu-lee/oxlint-plugin` | `sonsu-lee` | AST rules for assertions, conditions, Effects, XState, TanStack Query, TanStack Router, React Router route modules, Panda CSS class names, and `fetch` |
| `@sonsu-lee/eslint-plugin` | `sonsu-lee-eslint` | Typed rules: `no-ignored-rejection`, `no-query-rest-destructuring`, and `no-void-query-fn` |
| `@sonsu-lee/eslint-config` | — | Flat config for TypeScript files, with an Astro subpath |
| `@sonsu-lee/oxfmt-config` | — | Planned when formatter settings need to be shared |
| `@sonsu-lee/stylelint-config` | — | Stylelint preset for CSS, CSS Modules, Tailwind CSS v4, and Astro components |

```mermaid
flowchart LR
  OXC[oxlint-config] --> OXP[oxlint-plugin]
  ESC[eslint-config] --> ESP[eslint-plugin]
```

## Where a new rule goes

```mermaid
flowchart TD
  A[Needed rule] --> B{Oxlint built-in?}
  B -- yes --> P[Enable in oxlint-config]
  B -- no --> C{Exists in an ESLint plugin?}
  C -- yes --> D{Works through jsPlugins?}
  D -- yes --> P
  D -- no --> E[Enable in eslint-config]
  C -- no --> F{Needs type information?}
  F -- no --> G[Implement in oxlint-plugin]
  F -- yes --> H[Implement in eslint-plugin]
```

An external ESLint plugin is enabled in exactly one of `oxlint-config` and `eslint-config`. `eslint-plugin-oxlint` does not turn off rules that Oxlint runs through `jsPlugins`, so enabling it in both runs the rules twice.

## Rule policy

### Rule sources

- `base` starts from Oxlint's `correctness`, `suspicious`, and `perf` categories for the plugins of every selected profile, and explicitly disables the few `correctness` and `suspicious` rules that conflict with conventions, standard stack code, or modern runtimes, or that another check already covers. These stay on as categories so that new upstream checks apply without a change here. The cost is that an Oxlint upgrade can bring in rules this repository has not reviewed.
- `pedantic` stays off as a category, and profiles opt in to its useful rules one by one, because it mixes safety checks such as `eqeqeq` and `react/rules-of-hooks` with style preferences and duplicate checks across plugins. `style` stays off because its rules hold opposing preferences and overlap with oxfmt. `restriction` stays off because it bans language features wholesale. `nursery` stays off because its rules are unstable.
- Rules outside the enabled categories (including cherry-picked `pedantic` rules, baseline safety rules like `no-var`, `prefer-const`, `import/no-cycle`, and `typescript/no-explicit-any`, and deliberate conventions like `no-nested-ternary`) are enabled individually with the reason next to the rule in `packages/oxlint-config/src/configs/` and in `packages/oxlint-config/README.md`.

### Selection and relaxation criteria

Apply these criteria when admitting, removing, or relaxing a rule:

- **Defects or deliberate conventions only.** A rule either catches a real failure mode or enforces a single fixed shape that does not depend on project layout. Formatting and ordering belong to oxfmt; layout rules that a formatter does not cover may still be custom lint rules.
- **One diagnostic per problem.** A rule that reports the same code as another enabled rule stays off. When a type-aware replacement exists, it replaces the core rule.
- **No language bans.** Rules that forbid a TypeScript or JavaScript feature solely because it is newer or rarer stay off.
- **Standard stack code passes.** When a rule reports code that a stack's project generator creates (such as `nest new` or `create-next-app`), or a shape its official documentation requires, the profile relaxes it and explains why. Framework profiles follow upstream recommended severities where applicable. What still reports is listed with its reason in the package README: generator stubs meant to be filled in (such as `nest g resource`), deprecated APIs that a template has not caught up with, rules kept at an upstream recommended severity (such as `react/jsx-no-target-blank` in the `create-vite` React template), rules newer than the oldest supported Oxlint, which a profile cannot declare, and deliberate conventions such as `no-shadow` and `typescript/no-explicit-any` where generated code or documentation examples merely use another spelling.
- **Every deviation is documented inline.** Any rule that differs from the categories carries a brief reason beside it in `packages/oxlint-config/src/configs/`.
- **Every behavioral change has a test.** Changing what is reported requires a case in `packages/oxlint-config/src/profiles.test.ts` or a fixture under `packages/scenarios` distinguishing reported and allowed code.

### Severity grades and suppressions

| Grade | Meaning | Consumer action |
| --- | --- | --- |
| `error` | A defect, or a convention this configuration fixes on purpose. | Fix before merging. A suppression requires a matching entry in [lint exceptions](docs/reference/lint-exceptions.md) and a reason on the same line. |
| `warn` | A context-dependent review signal, or a rule with a known upstream false positive or unverified edge case. | Review the code; keep it if the alternative is no clearer. Shared scripts and CI do not pass `--max-warnings 0`. |
| `off` | Reports standard stack code, belongs to a project's own layout, overlaps with the formatter, or is unstable upstream. | Not reported. |

Suppressions name the rule and give the reason on the same line:

```ts
// oxlint-disable-next-line sonsu-lee/no-action-only-route -- Only posted to through `fetcher.Form`, never navigated to.
```

A suppression for an error rule without a listed exception in [lint exceptions](docs/reference/lint-exceptions.md) is a review finding. Context-dependent rules stay warnings or move to the project's own config rather than being promoted to errors.

## Code map

### `packages/oxlint-config`

| Path | Contents |
| --- | --- |
| `src/index.ts` | Public API. Exports only `preset` and the `Options` type |
| `src/preset.ts` | Builds the root config: root-only fields, then the selected configs, then the user's config |
| `src/configs/*.ts` | One file per profile with inherited fields; `browser` has none and only sets `env.browser` |
| `src/ignores.ts` | Default ignore patterns |
| `src/profiles.test.ts` | Lints generated files with each option to check which plugins, files, and environments a profile covers |

### `packages/oxlint-plugin`

| Path                          | Contents                                      |
| ----------------------------- | --------------------------------------------- |
| `src/index.ts`                | `eslintCompatPlugin({ meta, rules })`         |
| `src/rules/<rule-id>.ts`      | One rule, written with `createOnce`           |
| `src/rules/<rule-id>.test.ts` | `RuleTester` cases taken from the rule's docs |
| `src/utils/`                  | Shared AST helpers for rules                  |
| `docs/rules/<rule-id>.md`     | Code the rule reports and code it allows      |

### `packages/eslint-plugin`

`src/rules/` implements rules that need a TypeScript checker. Each rule has typed RuleTester cases and a corresponding page in `docs/rules/`.

### `packages/eslint-config`

`src/preset.ts` configures the TypeScript parser and enables only the typed custom rules. `src/typed-rules.ts` shares that rule list with `src/astro.ts`, which exports the `@sonsu-lee/eslint-config/astro` subpath: the astro-eslint-parser config, the plugin's recommended rules, and the typed rules for frontmatter. `src/a11y.ts` selects the a11y rules so the base config's unrelated rules do not make a missing peer look installed. User configs come last. The preset does not depend on the Oxlint packages at runtime.

### `packages/stylelint-config`

`src/index.ts` exports the Stylelint preset for CSS, CSS Modules, Tailwind CSS v4, and Astro components. `src/index.test.ts` checks diagnostics against fixture markers.

### `packages/scenarios`

Each app under `apps/` runs the preset, or the ESLint Astro subpath, against a small consumer project. Tests in `src/` compare the file, line, rule, and severity of every diagnostic with fixture markers, scan both `src/` and `app/`, and check the exit status.

## Invariants

- **`preset()` returns a root config.** It is never meant to be placed inside another config's `extends`.
- **Fields go where Oxlint inherits them.** `src/configs/` holds only `rules`, `plugins`, `jsPlugins`, `overrides`, and `categories`. `src/preset.ts` builds `ignorePatterns`, `env`, and `options`, because `extends` does not inherit them. `globals` and `settings` are root-only as well, and the preset passes the user's values through without setting its own.
- **Profile configs are not exported.** Exporting them would invite use through `extends`, which loses the root-only fields.
- **Profiles own their plugins.** Root-level `plugins` replaces Oxlint's default plugin set, while `plugins` inside `extends` can only add to it. `preset()` sets the root `plugins` to `[]` (or the user's list) to remove the defaults, and each config in `src/configs/` adds the plugins it needs. Every config sets `plugins`, even to `[]`, because Oxlint adds its default plugins for a config that omits it.
- **Profile order is fixed**: base, typescript, typeAware, node, server, react, nextjs, tanstackQuery, tanstackRouter, reactRouter, xstate, stylex, panda, vitest, nestjs, then the user's `extends`. Later configs win, so a framework profile can change the rules of the language and runtime profiles before it.
- **Rules come from Oxlint categories plus explicit `pedantic` opt-ins.** `base` turns on `correctness`, `suspicious`, and `perf`; profiles add plugins and adjust rules according to [Rule policy](#rule-policy), with the reason next to each change. Approved exceptions for error rules and context notes for warning rules live in [lint exceptions](docs/reference/lint-exceptions.md).
- **Type-aware linting is the default.** `typescript: false` turns it off along with TypeScript rules. For TypeScript projects, set `typeAware: false` to turn it off, or set `userConfig.options.typeAware: false`, which takes precedence. The `nextjs`, `server`, `vitest`, and `nestjs` profiles adjust their rules based on the effective `typeAware` value.
- **The custom plugin is registered with an alias and a resolved URL**: `{ name: 'sonsu-lee', specifier: import.meta.resolve('@sonsu-lee/oxlint-plugin') }`. Oxlint resolves a package name from the directory of the user's root config, so a project that installs only the preset finds the plugin only through the `NODE_PATH` that pnpm's bin shim sets. Relative specifiers are rejected inside `extends`. An unaliased scoped package gets the namespace `@sonsu-lee`. The plugin sets `preferUnplugged` because Oxlint cannot load a JS plugin from the zip cache of Yarn PnP.
- **External JS plugins live only in the profiles that need them.** `tanstackQuery`, `tanstackRouter`, `stylex`, and `panda` resolve their optional peer only when selected. `reactRouter` has no peer. `base` registers only `@sonsu-lee/oxlint-plugin`.
- **`sonsu-lee/no-double-assertion` overlaps `typescript/no-unsafe-type-assertion` on purpose.** Outside test files both report a double assertion. The custom rule stays on everywhere because it still checks two places the type-aware rule does not: test files, where the vitest profile turns that rule off, and lines where a disable comment turns it off. Allowing a narrowing assertion does not also allow throwing the type away through `unknown`.
- **`typescript/prefer-nullish-coalescing` overlaps `typescript/strict-boolean-expressions` on purpose.** Both report a nullable primitive on the left of `||` or as the test of a fallback ternary, such as `name ? name : 'Guest'`. The nullish rule keeps its default primitive handling because it is the only rule that reports `||=`, which overwrites a real `0`, `''`, or `false`.
- **`typescript/prefer-nullish-coalescing` overlaps `no-nested-ternary` on purpose.** Both report the outer ternary of a fallback chain such as `a ? a : b ? b : c`, and `a ?? b ?? c` fixes both. The only way to separate them, `ignoreTernaryTests`, would also miss a single `a ? a : b`.
- **`typescript/no-explicit-any` overlaps other rules on purpose.** Rules that inspect the same `any` can report it too, for example `no-unsafe-type-assertion` on `value as any`, `use-unknown-in-catch-callback-variable` on `.catch((error: any) => …)`, and `no-redundant-type-constituents` on `string | any`. The syntax rule stays because it is the only check of explicit `any` without type information and in test files, where the vitest profile turns `no-unsafe-type-assertion` off.
- **`no-param-reassign` overlaps `react/immutability` on purpose.** Both can report a reassigned parameter in a component or custom Hook, for example one that an Effect reads. Neither replaces the other: only `no-param-reassign` reports a reassigned destructured prop, and only `react/immutability` reports writes to a Hook argument's properties.
- **The `@pandacss` token rules overlap on purpose.** A missing or deprecated token can get two reports, such as `color: '{colors.missing}'` from `no-invalid-token-paths` and `prefer-token`, or a deprecated token in a `token()` call inside a style value from `no-deprecated` and `extraction-diagnostics`. Each rule also reports code that the other misses, and no option separates the shared cases.
- **Lint does not do the formatter's job.** Rules that overlap with oxfmt, such as `sort-imports`, stay off. For CSS, Stylelint checks for mistakes and oxfmt handles formatting.

## Merging `userConfig`

| Field                 | Behavior                                                             |
| --------------------- | -------------------------------------------------------------------- |
| `options.ignores`     | Appended after the default ignore patterns                           |
| `ignorePatterns`      | Appended after `options.ignores`                                     |
| `extends`             | Placed after the preset's configs, so it takes precedence            |
| `rules`               | Kept at the root, where it overrides inherited rules                 |
| `plugins`             | Kept at the root; Oxlint adds the plugins of the selected profiles   |
| `env`                 | Merged by key over the profiles' environments; user values win       |
| `globals`, `settings` | Merged by key, user values win (when the preset starts setting them) |
| `options`             | User values win                                                      |

`packages/oxlint-config/src/preset.test.ts` covers the merge rules except `globals` and `settings`, which are exercised in `packages/oxlint-config/src/profiles.test.ts`.

## Cross-cutting concerns

- **Versions.** `oxlint`, `@oxlint/plugins`, and `oxlint-tsgolint` move together; all three come from the workspace catalog. The published plugin depends on the catalog range of `@oxlint/plugins`, so a project with an older supported Oxlint gets a newer `@oxlint/plugins`; CI tests the older Oxlint versions with the locked one. All published packages share one version number.
- **Breaking changes.** Enabling a rule or raising a severity changes users' results. Such changes bump the major version, or the minor version while in 0.x.
- **TypeScript.** tsgolint ships its own TypeScript 7 compiler, so type-aware rules work in projects that install TypeScript 6. The ESLint packages use TypeScript 6 because typescript-eslint does not support TypeScript 7.
- **Development toolchain.** Node.js is pinned by `.node-version` and `devEngines.runtime`; pnpm by `packageManager`. Tool-specific files such as `mise.toml` are not committed. Setup details are in [CONTRIBUTING.md](CONTRIBUTING.md#setup).

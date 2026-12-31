# @sonsu-lee/oxlint-config

An Oxlint root preset with opt-in profiles for TypeScript stacks. It bundles [`@sonsu-lee/oxlint-plugin`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/README.md) under the `sonsu-lee` namespace and handles built-in, type-aware, and custom AST rules in one place.

## Install

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

- **Node.js**: Requires Node.js 20.6+ (for `import.meta.resolve`) and Node.js 22.18+ when loading `.ts`/`.mts` configs directly. JSON configs cannot call `preset()`.
- **TypeScript 7 tsconfig**: Type-aware linting is enabled by default via `oxlint-tsgolint` (an optional peer dependency), which bundles TypeScript 7. Remove options dropped in TypeScript 7 from your `tsconfig.json`, such as `baseUrl` and `moduleResolution: "node"`. If you drop `baseUrl`, fold its prefix into relative `paths` entries, and switch `moduleResolution` to `bundler` or `nodenext`. Your project's own `typescript` package can stay on an older version. For plain JavaScript (`typescript: false`) or when `typeAware: false`, you do not need to install `oxlint-tsgolint`.
- **Upgrade as a pair**: Always upgrade `oxlint` and `oxlint-tsgolint` together so `oxlint-tsgolint` satisfies the installed Oxlint release's peer range. If `oxlint-tsgolint` falls behind, it can panic and exit without printing a report while package managers only log a peer warning.

## Usage

```ts
// oxlint.config.mts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(
  preset({ node: true, vitest: true, ignores: ['gen/**'] }, { rules: { 'no-ternary': 'off' } }),
);
```

- **Export as the root config**: Call `preset()` directly in your root config rather than placing it inside `extends`. Oxlint does not inherit `ignorePatterns`, `env`, `globals`, or `settings` through `extends`, and `options.typeAware` is root-only.
- **Severities and suppressions**: Rules set to `error` fail lint and guard against bugs or deliberate conventions. Rules set to `warn` are review signals and do not fail lint (avoid passing `--max-warnings 0`). When suppressing a rule inline, name it and include the reason on the same line:

```ts
// oxlint-disable-next-line node/no-sync -- Startup reads config before accepting requests.
```

- **Overriding profile rules**: Root `userConfig.rules` override inherited rules, but they do not override file-scoped `overrides` added by a profile (such as `vitest` or `reactRouter`). To adjust one of those rules, add a matching entry in `userConfig.overrides` and declare the plugin:

```ts
preset(
  { vitest: true },
  {
    overrides: [
      {
        files: ['**/*.test.ts'],
        plugins: ['vitest'],
        rules: { 'vitest/no-focused-tests': 'off' },
      },
    ],
  },
);
```

## AI agents

This package ships a setup skill at `skills/sonsu-lee-lint-setup/SKILL.md`. Ask your coding agent to run:

> Read `node_modules/@sonsu-lee/oxlint-config/skills/sonsu-lee-lint-setup/SKILL.md` and follow it to set up or migrate linting in this project.

## Options

### `preset(options?, userConfig?)`

Returns a complete Oxlint root config. For every plugin enabled by the selected profiles, Oxlint's `correctness`, `suspicious`, and `perf` categories are turned on, while `pedantic`, `style`, `restriction`, and `nursery` remain off; high-value rules from `pedantic` (such as `eqeqeq`, `typescript/no-unsafe-*`, and `react/rules-of-hooks`) are opted in individually per profile.

| Option | Default | Dependencies / Peers | Summary |
| --- | --- | --- | --- |
| [`ignores`](#base--ignores) | `[]` | — | Extra ignore globs appended after `**/dist/**`, `**/coverage/**`, and `**/*.astro` |
| [`typescript`](#typescript) | `true` | — | TypeScript plugin |
| [`typeAware`](#typeaware) | `typescript` | Requires `typescript`; optional peer `oxlint-tsgolint` | Type-aware rules replacing overlapping core rules |
| [`browser`](#browser) | `false` | — | Browser globals (`env.browser`) |
| [`node`](#node) | `false` | — | Node.js plugin and globals |
| [`server`](#server) | `false` | — | Long-running server handler and promise rules |
| [`react`](#react) | `false` | — | React, React Hooks, and Effect reason rules |
| [`nextjs`](#nextjs) | `false` | Enables & requires `react` | Next.js `core-web-vitals` severities |
| [`tanstackQuery`](#tanstackquery) | `false` | Enables & requires `react`; peer `@tanstack/eslint-plugin-query` | TanStack Query cache, hook, and import rules |
| [`tanstackRouter`](#tanstackrouter) | `false` | Peer `@tanstack/eslint-plugin-router` | TanStack Router property-order, param, and import rules |
| [`reactRouter`](#reactrouter) | `false` | — | React Router route-module rules (`**/app/routes/**`) and `react-router-dom` ban |
| [`xstate`](#xstate) | `false` | — | Five XState v5 machine rules (React-independent) |
| [`stylex`](#stylex) | `false` | Peer `@stylexjs/eslint-plugin` | StyleX compilation and prop-conflict rules; the recommended styling library for new projects |
| [`panda`](#panda) | `false` | Peer `@pandacss/eslint-plugin`; needs a `panda.config` file | Panda CSS v2 extraction, token, and class-conflict rules |
| [`cdk`](#cdk) | `false` | Enables & requires `node` | AWS CDK v2 construct, folder, naming, and import rules |
| [`vitest`](#vitest) | `false` | — | Vitest rules for `*.test.*`, `*.spec.*`, and `*.e2e-spec.*` |
| [`nestjs`](#nestjs) | `false` | Requires `typescript`; enables & requires `node`, `server` | Adapts TS and `main.ts` rules for NestJS CLI patterns |

`preset()` throws immediately on conflicting option pairs or missing optional peer plugins:

- `typescript: false` with `typeAware: true` or `nestjs: true`
- `node: false` or `server: false` with `nestjs: true`
- `node: false` with `cdk: true`
- `react: false` with `nextjs: true` or `tanstackQuery: true`

If both arguments set `typeAware`, `userConfig.options.typeAware` wins and still enforces the `typescript` requirement.

### Merging `userConfig`

| Field | Behavior |
| --- | --- |
| `ignorePatterns` | Appended after default ignores and `options.ignores` |
| `extends` | Applied after the preset's profiles so your entries take precedence |
| `plugins` | Added to the plugins enabled by selected profiles |
| `env` | Merged by key over profile environments; user values win |
| `options` | User values win |
| Other fields (`rules`, `overrides`, `globals`, `settings`, etc.) | Passed through on the root config |

If an `extends` entry omits `plugins`, Oxlint re-enables its default plugins (`unicorn`, `typescript`, `oxc`). Set `plugins: []` or list only the plugins that entry needs.

## Base & option rationale

### Base & ignores

Every project starts from Oxlint's `correctness`, `suspicious`, and `perf` categories across ESLint core, `unicorn`, `oxc`, and `import`. The `pedantic`, `style`, `restriction`, and `nursery` categories stay off: `pedantic` mixes critical bug/type rules with stylistic preferences and cross-plugin duplicates (so its high-value rules are opted in explicitly per profile instead), `style` overlaps with `oxfmt`, `restriction` bans language features wholesale, and `nursery` is unstable.

Default ignores exclude `**/dist/**`, `**/coverage/**`, and `**/*.astro`. Oxlint parses `.astro` files as plain JavaScript and produces false positives, so Astro files are linted through `@sonsu-lee/eslint-config/astro` instead.

Key opt-in baseline rules:

- `no-var` (`error`): Disallows function-scoped `var` declarations that hoist silently; use `const` or `let`.
- `prefer-const` (`error`): Keeps bindings immutable unless reassigned.
- `no-param-reassign` (`error`): Opted in from `restriction` because reassigning a parameter loses the original argument for the rest of the function; assign to a new `const` or use a default parameter instead. Writes to a parameter's properties (`options.retries = 3`) stay allowed because the `props` option is off.
- `no-empty` (`error`): Opted in from `restriction` because an empty `catch` block hides a failure, and other empty blocks, such as `if (isReady) {}`, are usually unfinished code. If a block is empty on purpose, write the reason in it as a comment and the rule passes. The exception is a `switch` without cases, which is reported even with a comment. Empty functions are not reported.
- `no-ternary` (`error`, including JSX): Prevents nested or hard-to-scan conditional expressions (`no-unneeded-ternary` is turned `off` because it is a subset).
- `no-implicit-coercion` (`error`, `{ boolean: true, number: false, string: false }`): Requires explicit `Boolean(value)` instead of `!!value`, while allowing numeric and string shorthand such as `+quantityText`.
- `import/no-cycle` (`error`): Opted in from `restriction` because a circular import can leave a binding uninitialized while modules load, and whether it fails depends on which file loads first. Cycles made only of `import type` do not exist at runtime and stay allowed. The other `import` rules in the enabled categories are `off`; see below.
- `sonsu-lee/no-double-assertion` (`error`): Blocks `value as unknown as Foo` everywhere, including tests and lines where `typescript/no-unsafe-type-assertion` is disabled.
- `sonsu-lee/prefer-named-conditions` (`warn`): Flags mixed boolean operators or multi-predicate inline conditions for readability review. It stays a warning because extracting a helper can obscure short-circuit order.
- Selected defect-prevention rules from `pedantic`: core safety checks (`eqeqeq`, `array-callback-return`, `no-array-constructor`, `no-case-declarations`, `no-constructor-return`, `no-fallthrough`, `no-loop-func`, `no-new-wrappers`, `no-object-constructor`, `no-prototype-builtins`, `no-redeclare` (off in TypeScript files; see below), `no-self-compare`, `no-useless-return`, `radix`, plus `no-promise-executor-return`/`no-throw-literal`/`prefer-promise-reject-errors`/`require-await` as JS/`typeAware: false` fallbacks), `oxc/branches-sharing-code` (keeping all non-restriction `oxc` rules except the Express v4 check below), and targeted `unicorn` checks (`no-array-callback-reference`, `no-negation-in-equality-check`, `explicit-length-check` and `no-new-buffer` as JS/`typeAware: false` fallbacks (the former catches `{items.length && <List />}`, which renders `0`), `no-object-as-default-parameter`, `no-useless-promise-resolve-reject`, `prefer-array-some`, `prefer-date-now`, `prefer-regexp-test`). Stylistic and overlapping `pedantic` rules (such as line-count caps, comment bans, `unicorn/new-for-builtins`, `unicorn/no-useless-switch-case`, `unicorn/no-useless-undefined`, and DOM/API style preferences like `unicorn/prefer-query-selector` or `unicorn/prefer-number-coercion`) stay off without needing per-rule suppressions.

Excluded from `suspicious` (`off`):

- `no-underscore-dangle`: Conflicts with `no-unused-vars`'s `_` prefix convention and rejects standard keys such as `_id` or `__typename`.
- `block-scoped-var`: `no-var` already reports every `var` this rule could report.
- `oxc/no-async-endpoint-handlers`: Targets Express v4's unhandled async rejections; modern servers (Express v5, Hono, NestJS) handle async handlers natively and the rule runs globally outside Express apps.
- `unicorn/consistent-function-scoping`: Keeping a stateless helper scoped inside a component or test is often intentional locality.

Excluded from the `import` plugin's `correctness` and `suspicious` rules (`off`):

- `import/no-unassigned-import`: Stylesheets and polyfills are imported for their side effects (`import './styles.css'`).
- `import/no-absolute-path`: Vite serves files in `public/` from absolute paths (`import logo from '/logo.svg'`).
- `import/no-named-as-default`, `import/no-named-as-default-member`: Reject libraries that export the same API as default and by name, such as `import userEvent from '@testing-library/user-event'`.
- `import/namespace`: Rejects every computed access such as `icons[name]` on a namespace import; TypeScript already reports missing members.
- `import/default`: TypeScript reports a missing default export, and an ES module that imports one fails to load.
- `import/no-self-import`, `import/no-empty-named-blocks`: `import/no-cycle` and `unicorn/require-module-specifiers` report the same code.

Fixing an `import/no-cycle` report: remove the cycle rather than suppressing the rule, even when the code follows a library's documentation.

- **Shared value**: Move what both files need into a third file. For example, a `queryClient` exported from `main.tsx` and imported by a route belongs in its own file.
- **TypeORM bidirectional relations**: Importing both entity classes can throw `Cannot access 'User' before initialization` in ES modules. TypeORM's `Relation<>` type avoids that error but keeps the cycle. Import the type and name the entity instead, as in [TypeORM's relations FAQ](https://github.com/typeorm/typeorm/blob/master/apps/website/docs/relations/6-relations-faq.md#avoid-circular-import-errors). The string must match the entity's class name or its explicit table name (`@Entity('user')`). Use the table name if your build minifies class names.
- **NestJS `forwardRef()`**: It defers the injection, not the import. Move the shared logic into a provider or module that both sides import; Nest also recommends restructuring.
- **`export type * from`**: Oxlint reports cycles made of these even though they do not exist at runtime ([oxc#31459](https://github.com/oxc-project/oxc/issues/31459)). List the names instead: `export type { User } from './user.js'`.

File-type exemptions, which apply with or without the `typescript` profile:

- `**/*.{ts,tsx,mts,cts}`: `no-redeclare` is `off` because TypeScript catches true redeclarations and allows value+type merging (`const User = ...; type User = ...`), which the core rule rejects. JavaScript files keep the rule.
- `**/*.d.{ts,mts,cts}`: `no-var` and `unicorn/require-module-specifiers` are `off` so script-context ambient declarations (`declare var ...`) and the `export {}` that makes a declaration file a module stay valid.

**Limits**: `import/no-cycle` does not follow `import()` or `require()`, and it reports a cycle of types imported without the `type` keyword even though TypeScript may remove those imports; write `import type`. `no-empty` accepts any comment in a `catch` block and does not judge whether a non-empty one handles the error. Check the result before you apply its editor quick fix or `--fix-suggestions`: they can delete the statement around the block, such as all of `if (await save()) {}`, including the call. `--fix` does not change these blocks. `sonsu-lee-eslint/no-ignored-rejection` in `@sonsu-lee/eslint-config` is stricter for Promises and reports a rejection handler that contains only a comment. `no-ternary` and `prefer-named-conditions` inspect syntax only and cannot judge domain clarity or short-circuit cost. `Boolean({ ok: false })` still evaluates to `true`.

### Language & types

#### `typescript`

Enables Oxlint's `typescript` plugin so the base categories cover TypeScript syntax and safety checks. It is on by default; pass `typescript: false` for plain JavaScript projects.

Uses the enabled categories (`correctness`, `suspicious`, `perf`) for `typescript`, plus:

- `typescript/no-explicit-any` (`error`, `{ ignoreRestArgs: true }`): Opted in from `restriction` because explicit `any` turns off type checking and hides promises from type-aware rules such as `no-floating-promises`; rest args stay allowed for contravariant generic function constraints (`(...args: any[]) => unknown`) and mixin constructors. With `typeAware` on, `value as any` and `.catch((error: any) => …)` are also reported by `no-unsafe-type-assertion` and `use-unknown-in-catch-callback-variable`. The `nestjs` profile turns this rule off.
- `typescript/ban-ts-comment`, `typescript/no-unsafe-function-type` (`error`): Syntax-only safety rules opted in from `pedantic` (`ban-ts-comment` already forbids `@ts-ignore` in favor of `@ts-expect-error`).

**Limits**: Without `typeAware`, rules that depend on the TypeScript type checker do not run. `no-var` still reports `declare var` outside `.d.ts` files; declare such globals in a `.d.ts` file, or in `declare global` inside a module that imports or exports something (outside declaration files, a bare `export {}` reports `unicorn/require-module-specifiers`).

#### `typeAware`

Runs type-checked rules through `oxlint-tsgolint` to catch unhandled promises, ambiguous boolean branches, and unsafe `any` flows without bringing in ESLint.

Key rules:

- `typescript/no-floating-promises` (`error`, `{ ignoreVoid: false }`): Disallows `void promise()` so rejections are never silently dropped.
- `typescript/strict-boolean-expressions` (`error`, `{ allowNumber: false, allowNullableBoolean: false }`): Catches `0` treated as falsy (including React `{count && <List />}`) and optional booleans whose missing value silently picks a branch. Strings stay allowed because `""` is the only falsy string.
- `typescript/no-misused-promises` (`error`, `checksVoidReturn` off except `inheritedMethods: true`): Prevents duplicate diagnostics alongside `strict-void-return` on JSX handlers and `forEach`, while keeping interface signature checks intact.
- `typescript/use-unknown-in-catch-callback-variable`, `typescript/prefer-optional-chain`, `typescript/prefer-string-starts-ends-with` (`error`): Cherry-picked from `typescript-eslint`'s strict and stylistic type-checked sets (`prefer-optional-chain` is opted in individually even though Oxlint currently classifies it under `nursery`).
- Type-aware `pedantic` safety rules opted in explicitly (`no-confusing-void-expression` with `{ ignoreArrowShorthand: true }` so concise callbacks such as `items.forEach((item) => log(item))` and `onClick={() => setCount(count + 1)}` pass, `no-deprecated`, `no-mixed-enums`, `no-unsafe-*`, `only-throw-error`, `prefer-includes`, `prefer-nullish-coalescing` with `{ ignoreTernaryTests: true }` so `no-ternary` is not duplicated (it still reports nullable primitives in `||` alongside `strict-boolean-expressions` because it is the only rule that catches `||=`), `prefer-promise-reject-errors`, `related-getter-setter-pairs`, `require-await`, `restrict-plus-operands`, `return-await`, `strict-void-return`, `switch-exhaustiveness-check`); `prefer-readonly-parameter-types` stays out.
- Excluded from `suspicious` (`off`): `typescript/consistent-return` (TypeScript's return-type checks and `noImplicitReturns` already validate return paths) and `typescript/no-unnecessary-type-parameters` (flags legitimate single-use type parameters in typed parsers/helpers such as `parse<T>(json: string): T`).
- Turns off overlapping core and `unicorn` rules (`no-implied-eval`, `prefer-promise-reject-errors`, `no-throw-literal`, `require-await`, `unicorn/prefer-string-starts-ends-with`, plus `no-promise-executor-return` covered by `strict-void-return`, `unicorn/explicit-length-check` covered by `strict-boolean-expressions`, and, in TypeScript files, `unicorn/no-new-buffer` covered by `typescript/no-deprecated`).

```ts
// Reported
void pushToWarehouse(order);
if (flags.betaCheckout) enable(); // flags.betaCheckout: boolean | undefined

// Allowed
await pushToWarehouse(order);
if (flags.betaCheckout === true) enable();
```

**Limits**: Expressions typed as `any` bypass promise checks such as `no-floating-promises`, although `typescript/strict-boolean-expressions` still reports them in conditions. Custom rules that need the TypeScript type checker, such as `no-ignored-rejection`, cannot run in Oxlint JS plugins and live in `@sonsu-lee/eslint-config`. JavaScript files are type-checked too: untyped parameters are implicit `any`, and files outside the tsconfig (such as `scripts/*.mjs`) are checked without `@types/node`, so Node built-in imports resolve to error types. `no-unsafe-*` rules and `typescript/strict-boolean-expressions` report both; if the project does not type its JavaScript, turn these rules off for JavaScript files in `userConfig.overrides`.

### Runtime

#### `browser`

Turns on root `env.browser: true` so `no-global-assign` recognizes browser globals (`window`, `document`, etc.). It adds no plugins or rule overrides.

**Limits**: Applies globals across the entire config. Avoid enabling it in mixed server/client repositories unless client files use a separate config.

#### `node`

Enables Oxlint's `node` plugin and Node.js globals (`env.node: true`) to catch Node API misuse and blocking synchronous I/O.

Uses category defaults for `node` and opts in `node/no-sync` (`style`) as `warn`, because synchronous reads are normal during startup bootstrap even though they block request handlers. Test files (`*.{test,spec,e2e-spec}.*`) disable `node/no-sync` completely for fixture setup.

**Limits**: Static analysis cannot tell startup bootstrap code apart from a live request handler, which is why `node/no-sync` stays a warning.

#### `server`

Tunes async, promise, and process rules for long-running HTTP and RPC servers (such as Hono or NestJS) so standard async handlers pass while concurrency and shutdown hazards still surface.

- Turns `require-await` (and `typescript/require-await` when `typeAware` is on) `off`, since route handlers are routinely declared `async` even when returning a plain value.
- Enables the `promise` plugin (`error` by default), relaxing `promise/no-multiple-resolved` (pending false-positive review) and `promise/always-return` (cannot tell whether the returned chain is consumed) to `warn`.
- `no-await-in-loop` (`warn`): Highlights sequential awaits that could run concurrently without blocking intentional serialized transactions or rate-limited loops.
- `unicorn/no-process-exit` (`warn`): Direct `process.exit()` calls inside request paths cut off in-flight work (`process.on` handlers stay allowed).
- `sonsu-lee/no-unchecked-fetch` (`warn`): Flags reading a `fetch()` response body without checking `response.ok` or `status`.

```ts
// Reported (warning)
for (const id of ids) {
  await notify(id);
}

// Allowed
app.get('/health', async (context) => context.json({ status: 'ok' }));
```

**Limits**: `no-await-in-loop` only checks direct `await` expressions inside the loop body, not nested callbacks. `no-unchecked-fetch` only recognizes direct `fetch` and `globalThis.fetch` calls, not custom wrappers.

### Frameworks & libraries

#### `react`

Enables Oxlint's `react` plugin (including React Hooks and React Compiler rules such as `purity`, `immutability`, `refs`, `static-components`, and `capitalized-calls`) and requires every Effect to document the external system it synchronizes with.

- Explicitly enables high-value `pedantic` React rules (`react/rules-of-hooks`, `react/jsx-no-target-blank`, `react/checked-requires-onchange-or-readonly`, and `react/jsx-no-useless-fragment` with `{ allowExpressions: true }` so `<>{children}</>` passes) and follows upstream React Hooks recommended severities (`react/set-state-in-effect` and `react/set-state-in-render` are `error`; `react/exhaustive-deps` and `react/incompatible-library` are `warn`).
- Disables duplicate and legacy rules (`react/hooks`, `react/react-in-jsx-scope`, `react/exhaustive-effect-dependencies`, `react/memo-dependencies`, `react/no-deriving-state-in-effects`). `react/display-name` stays off because a missing display name only affects debugging labels such as React DevTools names.
- `react/jsx-no-target-blank` keeps eslint-plugin-react's recommended `error`, so scaffolds that write `target="_blank"` without `rel` (such as the `create-vite` React template) need `rel="noreferrer"`. The `nextjs` profile turns it off to match `eslint-config-next`.
- `no-shadow` (from `suspicious`) reports a state updater whose parameter repeats the state name, such as the same template's `setCount((count) => count + 1)`. React's documentation lists that spelling alongside first-letter and `prev`-prefixed names, which pass (`setCount((c) => c + 1)`).
- `react/immutability` and the base `no-param-reassign` can both report one reassignment, such as a custom Hook parameter that is reassigned and then read in an Effect. Both stay on: only `no-param-reassign` reports a reassigned destructured prop, and only `react/immutability` reports writes to a Hook argument's properties.
- `sonsu-lee/require-effect-reason` (`error`): Requires a `// effect: <reason>` comment above `useEffect`, `useLayoutEffect`, and `useInsertionEffect`.

```tsx
// Allowed
// effect: Keep the chat connection subscribed to the active room.
useEffect(() => connect(roomId), [roomId]);
```

**Limits**: `require-effect-reason` does not follow re-exports or destructured namespace calls, and it cannot verify whether the stated reason is accurate.

#### `nextjs`

Enables Oxlint's `nextjs` plugin and turns on `react`, matching the severities of `@next/eslint-plugin-next`'s `core-web-vitals` config.

Critical rules (`no-sync-scripts`, `no-html-link-for-pages`, `no-head-import-in-document`, and peers) stay `error`. Upstream warning rules (`no-img-element`, `no-head-element`, `no-async-client-component`, `google-font-display`, and the rest) are relaxed to `warn`, `react/jsx-no-target-blank` is turned `off` to match `eslint-config-next`, and `require-await` (plus `typescript/require-await` when `typeAware` is on) is turned `off` because `'use server'` Server Functions must be `async` and App Router Route Handlers are conventionally declared `async`, even without an `await`.

**Limits**: Does not include `jsx-a11y` or import rules, and does not set a global `env` because Next.js mixes server and client files. Templates can lag behind their own deprecations: with `typeAware` on, `typescript/no-deprecated` reports the `<Image priority />` that recent `create-next-app` templates write, because Next.js replaced `priority` with `preload`.

#### `tanstackQuery`

Loads `@tanstack/eslint-plugin-query` (peer) and enables `react` to prevent shared cache corruption, unstable query clients or dependencies, and in-place mutation of cached query data.

- Upstream rules enabled as `error`: `@tanstack/query/exhaustive-deps`, `stable-query-client`, `no-unstable-deps`, `prefer-query-options`, `infinite-query-property-order`, and `mutation-property-order`.
- `sonsu-lee/no-query-data-mutation` (`error`): Blocks direct mutation of cached data from a query hook, `getQueryData`, or an inline `setQueryData` or `setQueriesData` updater.
- `sonsu-lee/no-query-import-alias` (`error`): Blocks aliases, namespace imports, and re-exports that would hide hooks from upstream AST checks.
- `@tanstack/query/no-rest-destructuring` (`off`): Disabled because the upstream rule false-positives on copied `useQueries` arrays (#12419). Use `@sonsu-lee/eslint-config` for the typed replacements `sonsu-lee-eslint/no-query-rest-destructuring` and `sonsu-lee-eslint/no-void-query-fn`.

**Limits**: Because Oxlint JS plugins cannot read TypeScript types, typed query checks (`no-query-rest-destructuring`, `no-void-query-fn`) require `@sonsu-lee/eslint-config`.

#### `tanstackRouter`

Loads `@tanstack/eslint-plugin-router` (peer) to keep route definition properties in the order TypeScript needs for inference and to ensure route params are valid JavaScript identifiers.

Enables `@tanstack/router/create-route-property-order` (`warn`, upstream severity, autofixable), `@tanstack/router/route-param-names` (`error`), and `sonsu-lee/no-router-import-alias` (`error`, preventing aliases or re-exports from hiding route creators).

**Limits**: Does not trace route creators wrapped in custom factories or re-exported through external barrel files.

#### `reactRouter`

Protects React Router route modules against broken `GET` requests from action-only routes, silent export typos, and imports from the removed `react-router-dom` package.

- `no-restricted-imports` (`error`): Bans `react-router-dom` in favor of `react-router` or `react-router/dom`.
- Scoped override on `**/app/routes/**/*.{js,jsx,ts,tsx}`: enables `sonsu-lee/no-action-only-route` (`error`) and `sonsu-lee/no-misnamed-route-export` (`warn`, supporting an `allow` option for intentional near-miss helper names).

**Limits**: Defining a root `no-restricted-imports` rule in `userConfig` replaces the `react-router-dom` ban, so keep that entry when adding your own boundaries. Route rules also apply to colocated helpers inside `**/app/routes/**`; add a narrower override to adjust `allow` or exclude helper folders. A named `Component` export is not treated as a default component.

#### `xstate`

Enables five XState v5 AST rules from `@sonsu-lee/oxlint-plugin` (without requiring `react`) to catch actor leaks during render, direct context mutations, and unguarded invokes or selectors:

- `error`: `sonsu-lee/no-machine-in-render`, `sonsu-lee/no-machine-context-mutation`
- `warn`: `sonsu-lee/require-invoke-on-error`, `sonsu-lee/prefer-machine-setup`, `sonsu-lee/no-unstable-actor-selector`

**Limits**: Syntax-only; does not follow re-exports, context aliases, or selector types imported from other modules. If you also want to ban competing state libraries (Redux, Zustand, Jotai, etc.), add them to `userConfig.rules['no-restricted-imports']`.

#### `stylex`

Loads `@stylexjs/eslint-plugin` (peer) because invalid StyleX properties, multi-value shorthands, and conflicting `className`/`style` props compile silently into broken CSS. StyleX is the styling library this preset recommends for a new project. If your project already uses Panda CSS, select [`panda`](#panda) instead.

- `error`: `stylex/valid-styles`, `valid-shorthands`, `no-conflicting-props`, `no-nonstandard-styles`, `no-legacy-contextual-styles`, and `no-unused`.
- `warn`: `stylex/no-lookahead-selectors` (browser `:has()` support is a project decision rather than a code defect).
- `off`: `stylex/sort-keys` (formatter concern) and `stylex/enforce-extension` (file-naming layout choice).

**Limits**: Does not trace style objects imported across files; any exported style object is treated as used by `no-unused`.

#### `panda`

Loads `@pandacss/eslint-plugin` (peer) for Panda CSS v2. Panda generates CSS at build time: when it cannot read a style, the element keeps a class name that has no CSS, and the build still succeeds.

Setup:

- Install `@pandacss/eslint-plugin` 2.6.0 or later. It needs Node.js 22 or later. By default, npm and pnpm also install ESLint, a required peer of the plugin. The profile loads the plugin's Oxlint entry point, so ESLint does not run and needs no config.
- Run Oxlint from the folder that the Panda `include` is relative to, usually the one that holds `panda.config`. Through 2.8.0, the plugin loads one config, from the folder Oxlint runs in or the nearest parent. If the config is somewhere else, set `PANDA_CONFIG_PATH` to it.
- Do not set `cwd` in the Panda config only to lint from another folder. It also applies to the CSS build, which can lose styles without an error.
- When the config is missing or does not load, the CLI fails without linting, and an editor shows an error and falls back to Oxlint's default rules. Restart the editor's Oxlint server after you change `panda.config`.
- Run `panda codegen` before type-aware linting, and keep `styled-system` in `.gitignore` or `ignores`.

Rules:

- `error`: `@pandacss/no-invalid-token-paths`, `@pandacss/no-invalid-nesting` (styles under a selector without `&` never apply), and `sonsu-lee/no-panda-class-conflict` (`cx()` does not merge classes, so the stylesheet order decides which value applies).
- `warn`, as upstream recommends: `@pandacss/no-dynamic-styling`, `extraction-diagnostics`, `no-unsafe-token-fn-usage`, `no-debug`, `prefer-token` for colors, and `no-deprecated` for tokens, recipes, and patterns (`extraction-diagnostics` already reports deprecated utilities).
- `warn`, chosen here: `@pandacss/file-not-included` (upstream uses `error`, but the rule also reports files that have no Panda styles, and an inline comment cannot turn it off), `no-important` (`!important` reverses the cascade layer order, so it still loses to one in a config recipe), and `no-descendant-selectors` (the style depends on the markup around the element).
- Left out: `sort-properties` (formatter concern), `no-shorthand-longhand-mix` (the order that Panda generates decides the result, not the source order), and `no-primitive-token`, `prefer-text-style`, `no-margin-properties`, `no-physical-properties`, and `consistent-property-style` (design system choices).

Some token mistakes get two reports, such as `'{colors.missing}'` from `no-invalid-token-paths` and `prefer-token`. Each rule also finds mistakes that the other misses.

Some warnings are about correct code. Common cases:

- `no-dynamic-styling` on `css()` that merges the `raw()` styles of a `cva` or `sva` recipe or of a pattern, such as `css(recipe.raw(), styles)`. For a recipe, the Panda build can also print `panda_call_unextractable` when the config does not set `jsxFramework`. Panda generates the CSS anyway.
- `no-dynamic-styling` on styles that a component forwards, such as `css(styles, props.css)`. Check the callers: Panda does not read a plain style object there unless the config sets `jsxFramework` and the prop is named `css` or ends in `Css`. With `css.raw()`, any prop name works.
- `no-dynamic-styling` on the `shouldForwardProp` option of `styled()`.
- `extraction-diagnostics` on the order of two conditions that never match the same element, such as `&[data-state=open]` and `&[data-state=closed]`.
- `extraction-diagnostics` and `prefer-token` on a `background` value that is not a color, such as `url(/hero.png) center / cover`.

Code to write instead:

```tsx
// Share styles with css.raw(): css() drops a class name that another css() call returned.
const card = css.raw({ color: 'gray.900', px: '4' });
const button = cva({
  base: { bg: 'red.500' },
  variants: { isWide: { true: { width: 'full' } } },
});

// Merge style objects in one css() call instead of joining classes with cx().
css(card, isActive && { color: 'blue.500' });
css(button.raw({ isWide }), { bg: 'orange.500' });

// A recipe from the Panda config is in an earlier cascade layer, so a joined class overrides it.
cx(badge(), css({ color: 'blue.500' }));

// Pass a value known only at run time through a CSS variable.
<div className={css({ width: 'var(--percent)' })} style={{ '--percent': `${percent}%` }} />;
```

TypeScript rejects CSS variables in `style` until a module that imports React declares them:

```ts
import 'react';

declare module 'react' {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined;
  }
}
```

With `jsxFramework` in the Panda config, Panda by default reads style props on any component, so a rule can report one that is not Panda's, such as `<Banner content="Hello {user.name}" />`. Exclude it in the Panda config, which also stops Panda from generating CSS for it:

```ts
jsxMatchTag: [
  { tag: 'Banner', ignore: true },
  { from: '@react-email/components', ignore: true },
],
```

For a component that also takes Panda style props, list those props with `props: ['px']` instead of `ignore: true`.

**Limits**:

- The `@pandacss` rules check only JavaScript and TypeScript files. They report nothing in `.vue` files, and in `.svelte` files `extraction-diagnostics` can report false parse errors. The preset ignores `.astro` files.
- A spread that Panda cannot read, such as `css({ ...props.styles })`, gets no CSS and no report.
- `file-not-included` also reports a file that only calls `token()`. Add the file to `include`.
- Plain token names are checked only for colors, so `fontSize: 'xll'` passes. `strictTokens: true` in the Panda config makes it a type error.
- `sonsu-lee/no-panda-class-conflict` only follows imports from a path that ends in `styled-system/css` or from a module in that folder.
- Styles inside `panda.config` and config recipes are not checked. `panda doctor --max-warnings 0` catches some mistakes there, such as an unknown condition, but not a mistyped token in a recipe.
- List the run-time variants of a config recipe in `staticCss`, and do not pass its `raw()` to `css()`: lint does not catch either mistake reliably.
- In `panda.config.ts`, add your own types to the `value` parameter of a utility's `transform` and to both parameters of a pattern's `transform`. Without them, the values are `any`, which `typescript/no-unsafe-assignment` reports.
- npm can stop with `ERESOLVE` when this preset is installed next to `@pandacss/eslint-plugin` older than 2.6.0, even with `panda` off. If it does, update the plugin on Panda v2. On Panda v1 (`0.3.x`), add `"overrides": { "@sonsu-lee/oxlint-config": { "@pandacss/eslint-plugin": "$@pandacss/eslint-plugin" } }` to `package.json`.

### Testing & backend

#### `cdk`

Adapts the preset to AWS CDK v2 apps and turns on `node`. In a monorepo, select it in the config of the infrastructure package: `preset({ cdk: true })`. Give the package with the Lambda or API code its own config with `preset({ node: true, server: true })`.

- `off`: `no-new`. A construct adds itself to the tree when it is created, so `cdk init` and the CDK documentation write `new OrdersStack(app, 'Orders')` without using the result.
- `off`: `node/no-sync`. CDK code runs before deployment, not in a request path, and a constructor cannot `await`.
- `warn`: `sonsu-lee/no-parent-construct-scope`. Passing `scope` instead of `this` creates the construct next to the current one, not inside it. It stays a warning because fixing a deployed resource can change its logical ID and replace it.
- `error`: `sonsu-lee/no-env-in-construct`. A stack or construct that reads `process.env` gives another template on another machine. Read the variable in the app file and pass it through props.
- `error`, conventions: `sonsu-lee/require-construct-file`, `sonsu-lee/require-construct-names`, `sonsu-lee/require-pascal-case-construct-id`, `sonsu-lee/require-readonly-construct-props`, and `sonsu-lee/require-cdk-import-style` (`import { Stack } from 'aws-cdk-lib'` for the core, `import * as sqs from 'aws-cdk-lib/aws-sqs'` for a service, as the CDK documentation recommends). They fix one layout, one set of names, and one import form, so every CDK project looks the same:

```text
bin/orders.ts                         new App()
lib/stacks/orders-stack.ts            class OrdersStack, OrdersStackProps
lib/stages/prod-stage.ts              class ProdStage
lib/constructs/order-queue.ts         class OrderQueue, OrderQueueProps
```

`cdk init` puts its stack in `lib/` and writes `import * as cdk`. Move the stack to `lib/stacks/` and import the names it uses. The folder rule is off under `test/` and `tests/`. In a project that is already deployed, check `cdk diff` before you change a construct ID.

**Limits**: The profile checks CDK code, not the infrastructure it creates; check encryption, IAM permissions, and removal policies with CDK assertions or `cdk-nag`. `no-new` and `node/no-sync` are also off for Lambda handlers that the same config covers. If the handlers stay in the infrastructure package, turn both rules on again for their folder in `userConfig.overrides`. A new `cdk init` stack reports `no-useless-constructor` until you add a resource to it.

#### `vitest`

Enables Oxlint's `vitest` plugin only on test files (`**/*.{test,spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}` and `**/*.e2e-spec.{js,jsx,ts,tsx,mjs,cjs,mts,cts}`), while relaxing production rules that get in the way of clear tests and stubs.

- Applies category defaults for `vitest`, configuring `vitest/expect-expect` to recognize supertest chains (`request.**.expect`) alongside Vitest's built-in assertions.
- When `typeAware` is on, disables `typescript/no-unsafe-type-assertion` (tests routinely stub partial objects and parsed JSON; `sonsu-lee/no-double-assertion` remains `error`) and `typescript/no-unsafe-assignment` (asymmetric matchers such as `expect.any(String)` return `any` inside expected objects).

**Limits**: Because the `vitest` plugin is added inside an override, changing any `vitest/*` rule from `userConfig` requires an override entry that also declares `plugins: ['vitest']`.

#### `nestjs`

Adapts TypeScript and server rules for NestJS CLI (`@nestjs/schematics`) conventions so decorated empty module classes and CommonJS `main.ts` bootstrap files pass without inline suppressions. Requires `typescript` and turns on both `node` and `server`.

- Sets `typescript/no-extraneous-class` to `error` with `{ allowWithDecorator: true }` so `@Module({}) export class AppModule {}` is valid.
- Turns `typescript/no-explicit-any` off: the NestJS CLI generates `any` in pipes, middleware, interceptors, and gateways (`transform(value: any, …)`, `use(req: any, res: any, …)`), and its own template disables the rule. Type-aware `no-unsafe-*` rules still report unsafe uses of those values.
- On `**/main.ts` (when `typeAware` is enabled): sets `typescript/no-floating-promises` to `{ ignoreVoid: true }` so CommonJS templates ending in `void bootstrap()` are accepted.

**Limits**: Setting `ignoreVoid: true` on `**/main.ts` allows any voided promise in that file, not only `bootstrap()`. Generator stubs are placeholders: `nest g` output for resources, pipes, guards, filters, and gateways reports until implemented, through unused stub parameters, empty DTO classes (`typescript/no-extraneous-class`), and a pipe's pass-through `return value` (`typescript/no-unsafe-return`). On Oxlint 1.95 and later, `typescript/no-unsafe-class-instance-assignment` (`suspicious`) reports options objects passed to `NestFactory.create`, such as `{ cors: true }` or the `instrument` option that `nest new` writes when it sets up `@nestjs/observe`, because Nest declares its application options as a class. The rule is newer than the oldest supported Oxlint, so the profile cannot declare it; turn it off for `**/main.ts` in `userConfig.overrides`.

## Import boundaries

Projects define their own import restrictions through `userConfig.rules['no-restricted-imports']`:

```ts
preset(
  { node: true },
  {
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@/vendor/analytics-sdk',
              message: 'Send events through @/logging/track so every event is masked the same way.',
            },
          ],
          patterns: [
            {
              group: ['@/features/*/internal', '@/features/*/internal/**'],
              message: 'Import from the feature entry point, for example @/features/orders.',
            },
          ],
        },
      ],
    },
    overrides: [
      { files: ['src/boundaries/logging/**'], rules: { 'no-restricted-imports': 'off' } },
    ],
  },
);
```

`paths` matches exact specifiers, while `patterns[].group` uses `fast_glob` (`*` does not cross `/`), so include both `internal` and `internal/**`. A root `no-restricted-imports` rule replaces any inherited entries (including `reactRouter`'s `react-router-dom` ban), and turning the rule off in a file override lifts all entries for those files.

## Related

- [Root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Lint exceptions](https://github.com/sonsu-lee/style-guide/blob/main/docs/reference/lint-exceptions.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

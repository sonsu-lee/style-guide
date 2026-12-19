# @sonsu-lee/oxlint-config

Oxlint root preset with opt-in profiles for TypeScript stacks. Bundles [`@sonsu-lee/oxlint-plugin`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/README.md) under the `sonsu-lee` namespace. For the overall harness philosophy, see the [root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md).

## Install

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

- **Node.js**: Node.js 20.6+ is required (`import.meta.resolve`), and Node.js 22.18+ is required for Oxlint to load `.ts`/`.mts` configs. A JSON config cannot call `preset()`.
- **TypeScript 7 tsconfig**: Type-aware rules are on by default through `oxlint-tsgolint`, which bundles TypeScript 7. Your `tsconfig.json` must avoid removed options (`baseUrl`, `moduleResolution: "node"`). If you remove `baseUrl`, fold its prefix into relative `paths` entries; use `bundler` or `nodenext` for `moduleResolution`. Your installed `typescript` package may be older. For plain JavaScript, pass `typescript: false` (`oxlint-tsgolint` remains a required peer).
- **Upgrade as a pair**: Always upgrade `oxlint` and `oxlint-tsgolint` together to match Oxlint's peer range (1.90.0–1.93.0: 7.0.2005, 1.94.0: 7.0.2007, 1.95.0+: 7.0.2008). A stale tsgolint can panic and leave Oxlint with no report; pnpm only prints a peer warning.

## Usage

```ts
// oxlint.config.mts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(
  preset({ node: true, vitest: true, ignores: ['gen/**'] }, { rules: { 'no-ternary': 'off' } }),
);
```

- **Root config only**: Export `preset()` as the root config, never inside another config's `extends`. Oxlint does not inherit `ignorePatterns`, `env`, `globals`, or `settings` through `extends`, and `options.typeAware` is root-only.
- **Severities and suppressions**: `error` rules fail lint and cover defects or deliberate conventions; `warn` rules are review signals and do not fail lint (do not pass `--max-warnings 0`). When suppressing a rule, name the rule and state the reason on the same line:

```ts
// oxlint-disable-next-line node/no-sync -- Startup reads config before accepting requests.
```

- **Overriding rules**: Root `userConfig.rules` override inherited rules, but not matching `overrides` from a profile (such as `vitest` or `reactRouter`). To adjust a rule inside a profile override, add a matching entry in `userConfig.overrides` and list the plugin:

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

The package ships a setup skill at `skills/sonsu-lee-lint-setup/SKILL.md`. In your agent, run:

> Read `node_modules/@sonsu-lee/oxlint-config/skills/sonsu-lee-lint-setup/SKILL.md` and follow it to set up or migrate linting in this project.

## Options

### `preset(options?, userConfig?)`

Returns a complete Oxlint root config. Oxlint's `correctness`, `suspicious`, `perf`, and `pedantic` categories are enabled for the plugins of every selected profile; `style`, `restriction`, and `nursery` stay off.

| Option | Default | Dependencies / Peers | Summary |
| --- | --- | --- | --- |
| [`ignores`](#base--ignores) | `[]` | — | Extra ignore globs appended after `**/dist/**`, `**/coverage/**`, `**/*.astro` |
| [`typescript`](#typescript) | `true` | — | TypeScript plugin |
| [`typeAware`](#typeaware) | `typescript` | Requires `typescript`, `oxlint-tsgolint` | Type-aware rules replacing overlapping core rules |
| [`browser`](#browser) | `false` | — | Browser globals (`env.browser`) |
| [`node`](#node) | `false` | — | Node.js plugin and globals |
| [`server`](#server) | `false` | — | Long-running server handler and promise rules |
| [`react`](#react) | `false` | — | React, React Hooks, and Effect reason rules |
| [`nextjs`](#nextjs) | `false` | Enables & requires `react` | Next.js `core-web-vitals` severities |
| [`tanstackQuery`](#tanstackquery) | `false` | Enables & requires `react`; peer `@tanstack/eslint-plugin-query` | TanStack Query cache, hook, and import rules |
| [`tanstackRouter`](#tanstackrouter) | `false` | Peer `@tanstack/eslint-plugin-router` | TanStack Router property-order, param, and import rules |
| [`reactRouter`](#reactrouter) | `false` | — | React Router route-module rules (`**/app/routes/**`) and `react-router-dom` ban |
| [`xstate`](#xstate) | `false` | — | Five XState v5 machine rules (React-independent) |
| [`stylex`](#stylex) | `false` | Peer `@stylexjs/eslint-plugin` | StyleX compilation and prop-conflict rules |
| [`vitest`](#vitest) | `false` | — | Vitest rules for `*.test.*`, `*.spec.*`, and `*.e2e-spec.*` |
| [`nestjs`](#nestjs) | `false` | Requires `typescript`; enables & requires `node`, `server` | Adjusts TS and `main.ts` rules for NestJS CLI patterns |

`preset()` throws on contradictory combinations: `typescript: false` with `typeAware: true` or `nestjs: true`; `node: false` or `server: false` with `nestjs: true`; `react: false` with `nextjs: true` or `tanstackQuery: true`. It also throws if a profile's optional peer plugin is missing.

If both arguments set `typeAware`, `userConfig.options.typeAware` takes precedence (and enforces the same `typescript` requirement).

### Merging `userConfig`

| Field | Behavior |
| --- | --- |
| `ignorePatterns` | Appended after default ignores and `options.ignores` |
| `extends` | Applied after the preset's profiles, so it takes precedence |
| `plugins` | Added to the plugins enabled by selected profiles |
| `env` | Merged by key over profile environments; user values win |
| `options` | User values win |
| Other fields (`rules`, `overrides`, `globals`, `settings`, etc.) | Passed through on the root config |

An `extends` entry that omits `plugins` turns Oxlint's defaults (`unicorn`, `typescript`, `oxc`) back on; set `plugins: []` or list the plugins it needs.

## Base & option rationale

### Base & ignores

- **Why**: Every project starts from Oxlint's `correctness`, `suspicious`, `perf`, and `pedantic` categories (`unicorn` and `oxc` plugins plus ESLint core). `style` overlaps with oxfmt, `restriction` bans language features wholesale, and `nursery` is unstable, so all three stay off. Default ignores exclude `**/dist/**`, `**/coverage/**`, and `**/*.astro` (Oxlint parses `.astro` as JavaScript and emits false positives; use `@sonsu-lee/eslint-config/astro` for Astro).
- **Rules & severity**:
  - `no-ternary` (`error`, including JSX): Prevents nested or obscured conditional branches (`no-unneeded-ternary` is `off` as a subset).
  - `no-implicit-coercion` (`error`, `{ boolean: true, number: false, string: false }`): Requires `Boolean(value)` instead of `!!value`, while leaving numeric/string shorthand such as `+quantityText` allowed.
  - `sonsu-lee/no-double-assertion` (`error`): Blocks `value as unknown as Foo` everywhere, including test files and lines where `typescript/no-unsafe-type-assertion` is disabled.
  - `unicorn/no-useless-undefined` (`error`, `{ checkArrowFunctionBody: false }`): Allows `() => undefined` as an explicit recovery fallback so developers do not replace it with an empty catch block.
  - `sonsu-lee/prefer-named-conditions` (`warn`): Flags mixed boolean operators or multi-predicate inline conditions for readability review; stays a warning because extracting a helper can obscure short-circuit order.
- **Limits**: `no-ternary` and `prefer-named-conditions` inspect syntax only and cannot judge domain clarity or short-circuit cost. `Boolean({ ok: false })` is still `true`.

### Language & types

#### `typescript`

- **Why**: Enables Oxlint's `typescript` plugin so the base categories cover TypeScript syntax and safety rules. Enabled by default; pass `typescript: false` for plain JavaScript projects.
- **Rules & severity**: Category defaults for `typescript`, with `typescript/ban-types` set to `off` because it is deprecated and duplicates `typescript/no-wrapper-object-types` and `typescript/no-unsafe-function-type`.
- **Limits**: Without `typeAware`, rules that need the TypeScript type checker do not run.

#### `typeAware`

- **Why**: Runs type-checked rules through `oxlint-tsgolint` to catch unhandled promises, ambiguous boolean branches, and unsafe `any` flows without installing ESLint.
- **Rules & severity**:
  - `typescript/no-floating-promises` (`error`, `{ ignoreVoid: false }`): Disallows `void promise()` so rejections are never silently discarded.
  - `typescript/strict-boolean-expressions` (`error`, `{ allowNumber: false, allowNullableBoolean: false }`): Catches `0` treated as falsy (including React `{count && <List />}`) and optional booleans whose missing state silently picks a branch. Strings stay allowed (`""` is the only falsy string).
  - `typescript/no-misused-promises` (`error`, `checksVoidReturn` off except `inheritedMethods: true`): Avoids duplicate diagnostics alongside `strict-void-return` on JSX handlers and `forEach`, while preserving interface signature checks.
  - `typescript/use-unknown-in-catch-callback-variable`, `typescript/prefer-optional-chain`, `typescript/prefer-string-starts-ends-with` (`error`): Selected individually from typescript-eslint's strict/stylistic type-checked sets.
  - `typescript/prefer-readonly-parameter-types` (`off`): Too noisy for ordinary option objects, third-party types, and DI constructors.
  - Core/unicorn duplicates (`no-implied-eval`, `prefer-promise-reject-errors`, `no-throw-literal`, `require-await`, `unicorn/explicit-length-check`, `unicorn/no-this-assignment`, `unicorn/prefer-string-starts-ends-with`) are `off` because the type-aware rules replace them.

```ts
// Reported
void pushToWarehouse(order);
if (flags.betaCheckout) enable(); // flags.betaCheckout: boolean | undefined

// Allowed
await pushToWarehouse(order);
if (flags.betaCheckout === true) enable();
```

- **Limits**: Calls typed as `any` bypass promise and boolean checks. Custom typed rules such as `no-ignored-rejection` cannot run in Oxlint JS plugins and live in `@sonsu-lee/eslint-config`.

### Runtime

#### `browser`

- **Why**: Exposes browser environment globals (`window`, `document`, etc.) via root `env.browser: true` so `no-undef` and `no-global-assign` recognize them.
- **Rules & severity**: Adds no extra plugin or rule overrides.
- **Limits**: Sets globals for the whole config; avoid turning it on for mixed server/client repos unless scoped via separate configs.

#### `node`

- **Why**: Enables Oxlint's `node` plugin and Node.js globals (`env.node: true`) to catch Node API misuse and event-loop blocking I/O.
- **Rules & severity**: Category defaults for `node`, with `node/no-sync` set to `warn` because synchronous reads are valid during startup bootstrap even though they block requests in handlers. Test files (`*.{test,spec,e2e-spec}.*`) turn `node/no-sync` `off` for fixture setup.
- **Limits**: Static analysis cannot distinguish startup bootstrap from a request path, which is why `node/no-sync` remains a warning.

#### `server`

- **Why**: Tailors async, promise, and process rules for long-running HTTP/RPC servers (such as Hono or NestJS) so standard async route handlers pass while real concurrency and shutdown hazards surface.
- **Rules & severity**:
  - `require-await` and (when `typeAware` is on) `typescript/require-await` (`off`): Nest and Hono route handlers are idiomatically declared `async` even when returning a plain value.
  - Enables the `promise` plugin (category rules as `error`), with `promise/no-multiple-resolved` (`warn`, pending false-positive review) and `promise/always-return` (`warn`, cannot tell whether the chain value is used).
  - `no-await-in-loop` (`warn`): Flags serialized awaits that could run concurrently, while allowing deliberate sequential transactions or rate-limited loops.
  - `unicorn/no-process-exit` (`warn`): Direct `process.exit()` in request paths truncates in-flight work (`process.on` handlers stay allowed).
  - `sonsu-lee/no-unchecked-fetch` (`warn`): Flags reading a `fetch()` response body without checking `response.ok` or `status`.

```ts
// Reported (warning)
for (const id of ids) {
  await notify(id);
}

// Allowed
app.get('/health', async (context) => context.json({ status: 'ok' }));
```

- **Limits**: `no-await-in-loop` checks only direct awaits in the loop body (not nested callbacks). `no-unchecked-fetch` recognizes direct `fetch` calls, not custom wrappers.

### Frameworks & libraries

#### `react`

- **Why**: Enables Oxlint's `react` plugin (including React Hooks rules) and requires every Effect to state the external system it synchronizes with.
- **Rules & severity**:
  - Follows the upstream React Hooks recommended severities: `react/rules-of-hooks`, `react/set-state-in-effect`, `react/set-state-in-render` (`error`); `react/exhaustive-deps`, `react/incompatible-library` (`warn`).
  - Duplicate/legacy rules (`react/hooks`, `react/react-in-jsx-scope`, `react/exhaustive-effect-dependencies`, `react/memo-dependencies`, `react/no-deriving-state-in-effects`) are `off`.
  - `sonsu-lee/require-effect-reason` (`error`): Requires a `// effect: <reason>` comment above `useEffect`, `useLayoutEffect`, and `useInsertionEffect`.
  - `typescript/no-confusing-void-expression` (`error`, `{ ignoreArrowShorthand: true }`): Allows concise JSX handlers such as `onClick={() => setCount(count + 1)}`.

```tsx
// Allowed
// effect: Keep the chat connection subscribed to the active room.
useEffect(() => connect(roomId), [roomId]);
```

- **Limits**: `require-effect-reason` does not trace re-exports, destructured namespace calls, or whether the stated reason is truthful.

#### `nextjs`

- **Why**: Enables Oxlint's `nextjs` plugin and automatically turns on `react`, aligning severities with `@next/eslint-plugin-next`'s `core-web-vitals` config.
- **Rules & severity**: Keeps `no-sync-scripts`, `no-html-link-for-pages`, `no-head-import-in-document`, and other critical rules as `error`; relaxes `no-img-element`, `no-head-element`, `no-async-client-component`, `google-font-display`, and the remaining upstream warning rules to `warn`; turns `react/jsx-no-target-blank` `off` to match `eslint-config-next`.
- **Limits**: Does not include `jsx-a11y` or import rules, and sets no global `env` because Next.js mixes server and client files.

#### `tanstackQuery`

- **Why**: Loads `@tanstack/eslint-plugin-query` (peer) and enables `react` to prevent shared cache corruption, unstable query clients/dependencies, and direct mutation of cached query data.
- **Rules & severity**:
  - `@tanstack/query/exhaustive-deps`, `stable-query-client`, `no-unstable-deps`, `prefer-query-options`, `infinite-query-property-order`, `mutation-property-order` (`error`).
  - `sonsu-lee/no-query-data-mutation` (`error`): Prevents mutating query result data in place.
  - `sonsu-lee/no-query-import-alias` (`error`): Prevents aliases, namespace imports, or re-exports that hide hooks from the upstream AST rules.
  - `@tanstack/query/no-rest-destructuring` (`off`): Upstream false-positives on copied `useQueries` arrays (#12419). Use `@sonsu-lee/eslint-config` for the typed replacement `sonsu-lee-eslint/no-query-rest-destructuring` and `sonsu-lee-eslint/no-void-query-fn`.
- **Limits**: Oxlint JS plugins lack TypeScript types, so typed checks (`no-query-rest-destructuring`, `no-void-query-fn`) require `@sonsu-lee/eslint-config`.

#### `tanstackRouter`

- **Why**: Loads `@tanstack/eslint-plugin-router` (peer) to protect type-inference property order in route definitions and ensure route params are valid JavaScript identifiers.
- **Rules & severity**: `@tanstack/router/create-route-property-order` (`warn`, upstream severity, autofixable); `@tanstack/router/route-param-names` (`error`); `sonsu-lee/no-router-import-alias` (`error`, prevents aliases/re-exports from hiding route creators from upstream rules).
- **Limits**: Does not trace route creators wrapped in custom factories or reached through external barrel files.

#### `reactRouter`

- **Why**: Guards React Router route modules against broken `GET` requests (action-only routes), silent export typos, and imports from the removed `react-router-dom` package.
- **Rules & severity**:
  - `no-restricted-imports` (`error`): Bans `react-router-dom` (use `react-router` or `react-router/dom`).
  - Scoped override on `**/app/routes/**/*.{js,jsx,ts,tsx}`: `sonsu-lee/no-action-only-route` (`error`) and `sonsu-lee/no-misnamed-route-export` (`warn`, accepts an `allow` option for deliberate near-miss helper names).
- **Limits**: A project root `no-restricted-imports` replaces the `react-router-dom` ban, so repeat it when adding project boundaries. Route rules match colocated helpers under `**/app/routes/**`; add a narrower `overrides` entry to customize `allow` or disable them for helper folders. A named `Component` export is not counted as a default component.

#### `xstate`

- **Why**: Enables five XState v5 AST rules from `@sonsu-lee/oxlint-plugin` (independent of `react`) to prevent actor leaks during render, context mutation, and unguarded invokes/selectors.
- **Rules & severity**: `sonsu-lee/no-machine-in-render` and `sonsu-lee/no-machine-context-mutation` (`error`); `sonsu-lee/require-invoke-on-error`, `sonsu-lee/prefer-machine-setup`, and `sonsu-lee/no-unstable-actor-selector` (`warn`).
- **Limits**: Syntax-only; does not track re-exports, context aliases, or selector types imported from other files. To ban competing state libraries (Redux, Zustand, Jotai, etc.), add them to `userConfig.rules['no-restricted-imports']`.

#### `stylex`

- **Why**: Loads `@stylexjs/eslint-plugin` (peer) because invalid StyleX properties, multi-value shorthands, and conflicting `className`/`style` props compile silently to broken CSS.
- **Rules & severity**:
  - `stylex/valid-styles`, `valid-shorthands`, `no-conflicting-props`, `no-nonstandard-styles`, `no-legacy-contextual-styles`, `no-unused` (`error`).
  - `stylex/no-lookahead-selectors` (`warn`): Browser `:has()` support is a project decision, not a code defect.
  - `stylex/sort-keys` (`off`, formatter concern) and `stylex/enforce-extension` (`off`, project file-naming layout choice).
- **Limits**: Does not trace style objects imported across files; exported style objects count as used for `no-unused`.

### Testing & backend

#### `vitest`

- **Why**: Enables Oxlint's `vitest` plugin only on test files (`**/*.{test,spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}` and `**/*.e2e-spec.{js,jsx,ts,tsx,mjs,cjs,mts,cts}`) while relaxing production rules that impede test readability and stubbing.
- **Rules & severity**:
  - Category defaults for `vitest`, with `vitest/expect-expect` configured to recognize supertest chains (`request.**.expect`) alongside Vitest's default assertion names.
  - `typescript/no-unsafe-type-assertion` (`off`, tests frequently stub partial objects and parsed JSON; `sonsu-lee/no-double-assertion` stays `error`).
  - `max-lines-per-function` (`off`, `describe` suites routinely exceed 50 lines).
- **Limits**: Because the plugin is enabled inside an override, overriding a `vitest/*` rule from `userConfig` requires an override entry that also lists `plugins: ['vitest']`.

#### `nestjs`

- **Why**: Adapts TypeScript and server rules for NestJS CLI (`@nestjs/schematics`) patterns so decorated empty module classes and CommonJS `main.ts` bootstrap files pass without suppressions. Requires `typescript` and turns on `node` and `server`.
- **Rules & severity**:
  - `typescript/no-extraneous-class` (`error`, `{ allowWithDecorator: true }`): Allows `@Module({}) export class AppModule {}`.
  - Override on `**/main.ts`: `unicorn/prefer-top-level-await` (`off`) and, when `typeAware` is on, `typescript/no-floating-promises` (`error`, `{ ignoreVoid: true }`) for `void bootstrap()`.
- **Limits**: Setting `ignoreVoid: true` on `**/main.ts` permits any voided promise in that file, not only `bootstrap()`.

## Import boundaries

Projects own their restricted paths via `userConfig.rules['no-restricted-imports']`:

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

`paths` matches exact specifiers, and `patterns[].group` uses `fast_glob` (`*` does not cross `/`), so list both `internal` and `internal/**`. A root `no-restricted-imports` replaces any inherited entry (including `reactRouter`'s `react-router-dom` ban), and disabling the rule in a file override lifts all entries for those files.

## Related

- [Root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Lint exceptions](https://github.com/sonsu-lee/style-guide/blob/main/docs/reference/lint-exceptions.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

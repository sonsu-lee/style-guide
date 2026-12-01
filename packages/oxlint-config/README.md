# @sonsu-lee/oxlint-config

Oxlint preset with selectable profiles and per-project rule settings.

## Install

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

Type-aware rules are on by default and run through `oxlint-tsgolint`. Your tsconfig must be compatible with TypeScript 7; the installed `typescript` package may be older. For a JavaScript project, pass `typescript: false` and skip `oxlint-tsgolint`.

Upgrade `oxlint-tsgolint` together with `oxlint`: each Oxlint release sets the minimum in its peer range (1.90.0–1.93.0: 7.0.2005, 1.94.0: 7.0.2007, 1.95.0 and newer: 7.0.2008). An older tsgolint panics on a rule that a newer Oxlint hands it, and Oxlint then prints no report at all. npm reports the mismatch as a peer conflict; pnpm installs it with only a warning, so check the pair when you upgrade.

The preset requires Node.js 20.6 or newer: it resolves `@sonsu-lee/oxlint-plugin` with `import.meta.resolve`, which works without a CLI flag from that version.

## Usage

```ts
// oxlint.config.ts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(
  preset({ node: true, vitest: true, ignores: ['gen/**'] }, { rules: { 'no-console': 'off' } }),
);
```

Use `preset()` as the root config. Do not put it inside another config's `extends`: Oxlint does not inherit `ignorePatterns`, `env`, `globals`, or `settings` through `extends`, so those settings would be lost.

The preset includes the rules of [`@sonsu-lee/oxlint-plugin`](../oxlint-plugin) under the `sonsu-lee` namespace. The plugin is installed with the preset, so you do not need to install it separately. To turn a rule off:

```ts
preset({}, { rules: { 'sonsu-lee/no-double-assertion': 'off' } });
```

Root `rules` take precedence over rule settings in extended configs, but not over their matching `overrides`. To change a rule for those files, add a matching entry to `userConfig.overrides` and list the plugin in that entry. For example, to allow `it.only` in `*.test.ts` files:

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

## API

### `preset(options?, userConfig?)`

Returns a complete Oxlint root config. Oxlint's `correctness`, `suspicious`, `perf`, and `pedantic` categories are on for the plugins of every selected profile; `style`, `restriction`, and `nursery` are off.

| Option | Default | Description |
| --- | --- | --- |
| `ignores` | `[]` | Paths to ignore in addition to `**/dist/**` and `**/coverage/**` |
| `typescript` | `true` | TypeScript plugin |
| `typeAware` | same as `typescript` | Type-aware rules, replacing overlapping rules. Needs `typescript` |
| `node` | `false` | Node.js plugin and globals |
| `server` | `false` | Server handler rules: `require-await` off, `no-await-in-loop` and `no-unchecked-fetch` warnings |
| `browser` | `false` | Browser globals |
| `react` | `false` | React and React Hooks plugin |
| `nextjs` | `false` | Next.js core-web-vitals rules; enables React |
| `tanstackQuery` | `false` | Enables React and two cache rules. Install the peer with `pnpm add -D @tanstack/eslint-plugin-query` |
| `tanstackRouter` | `false` | TanStack Router rules; install the peer with `pnpm add -D @tanstack/eslint-plugin-router` |
| `reactRouter` | `false` | React Router route-module rules for `app/routes`; bans `react-router-dom` |
| `tanstackRouter` | `false` | TanStack Router rules; install the peer with `pnpm add -D @tanstack/eslint-plugin-router` |
| `reactRouter` | `false` | React Router route-module rules for `app/routes`; bans `react-router-dom` |
| `xstate` | `false` | Five XState v5 machine rules; independent of React |
| `stylex` | `false` | StyleX rules; install the peer with `pnpm add -D @stylexjs/eslint-plugin` |
| `vitest` | `false` | Vitest plugin for `*.test.*`, `*.spec.*`, and `*.e2e-spec.*` files |
| `nestjs` | `false` | Allows code the NestJS CLI generates. Needs `typescript` and turns on `node` and `server` |

Passing `typescript: false` with `typeAware: true` or `nestjs: true`, or `node: false` or `server: false` with `nestjs: true`, throws an error. Why the preset uses these categories, and when a profile changes a rule, is described in [ADR 0005](../../docs/decisions/0005-profile-rule-sources.md).

If both arguments set `typeAware`, `userConfig.options.typeAware` wins. The same TypeScript requirement applies to that value.

`userConfig` is merged as follows:

| Field            | Behavior                                                       |
| ---------------- | -------------------------------------------------------------- |
| `ignorePatterns` | Appended after the defaults and `ignores`                      |
| `extends`        | Applied after the preset, so it takes precedence               |
| `plugins`        | Added to the plugins that the selected profiles enable         |
| `env`            | Merged by key over the profiles' environments; user values win |
| `options`        | Overrides the preset                                           |
| Other fields     | Used as given                                                  |

A config in `extends` that omits `plugins` turns Oxlint's default plugins (`unicorn`, `typescript`, `oxc`) back on, so set `plugins: []` or list the plugins it needs.

## What the preset reports

### Promises nobody waits for

**Failure it prevents.** The warehouse rejects a transfer after the order has already been marked as synced.

**Reported**

```ts
void pushToWarehouse(order);
markSynced(order);
```

**Allowed**

```ts
await pushToWarehouse(order);
markSynced(order);
```

**Profile and severity.** The type-aware profile reports an error. Return the promise, await it, or attach a rejection handler. For `main.ts`, the NestJS profile sets `ignoreVoid`, because the CLI's CommonJS template ends with `void bootstrap()`; any voided promise in that file is allowed.

**What it cannot see.** JavaScript-only presets without type-aware linting and calls on `any` do not provide the promise type this check needs.

### Rejections that are silently dropped

**Failure it prevents.** Cache warmup fails but the caller still marks the region ready.

**Reported**

```ts
await warmCache(region).catch(() => {});
markWarm(region);
```

**Allowed**

```ts
const cached = await readCache(key).catch(() => undefined);
return cached ?? loadFromDatabase(key);
```

**Profile and severity.** `@sonsu-lee/eslint-config`, not Oxlint, reports `sonsu-lee-eslint/no-ignored-rejection` as an error.

**What it cannot see.** The rule does not follow a handler passed by reference or decide whether a log message provides adequate recovery.

### Server handlers

**Failure it prevents.** A loop serializes calls that could run concurrently.

**Reported**

```ts
for (const id of ids) {
  await notify(id);
}
```

**Allowed**

```ts
app.get('/health', async (context) => context.json({ status: 'ok' }));
```

**Profile and severity.** `server` turns off `require-await`, and `typescript/require-await` when type-aware, so an `async` route handler can return a value without awaiting. It warns on `no-await-in-loop`; some loops must await in order, so the rule is a review warning, not an error. It also enables the promise plugin and warns on `promise/always-return`, `unicorn/no-process-exit`, and `sonsu-lee/no-unchecked-fetch`. `nestjs: true` turns on `server`.

**What it cannot see.** The rule reports an `await` directly in the loop body. An `await` inside a nested function in the loop is not an `await` in the loop.

### Promise misuse on servers

**Failure it prevents.** A callback resolves a promise twice, or a callback API and a promise are mixed, so a caller hangs or observes a late value.

**Reported**

```ts
resolve(value);
resolve(other);
```

```ts
readFile(path, (error, data) => {
  if (error) return;
  void Promise.resolve(data);
});
```

**Allowed**

```ts
if (error) {
  reject(error);
  return;
}
resolve(value);
```

**Profile and severity.** `server` loads the promise plugin. The plugin's rules are errors except `promise/no-multiple-resolved` and `promise/always-return`, which are warnings: the first while its upstream false-positive history is reviewed, the second because it cannot tell whether the chain value is read.

**What it cannot see.** A callback passed by reference, a promise handed to an external scheduler, or a reject path that only a runtime branch reaches.

### Blocking and process exit

**Failure it prevents.** A request path calls `readFileSync` and blocks every request; a request handler calls `process.exit()` and truncates in-flight work.

**Reported**

```ts
import { readFileSync } from 'node:fs';
const config = readFileSync('/etc/app/config.json', 'utf8');
```

```ts
process.exit(1);
```

**Allowed**

```ts
process.on('SIGTERM', () => process.exit(0));
```

Startup reads still warn. Suppress the warning on the line before the read and give the reason on the same comment line; see [lint exceptions](../../docs/reference/lint-exceptions.md).

```ts
// oxlint-disable-next-line node/no-sync -- Startup reads config before the server accepts requests.
const config = readFileSync('/etc/app/config.json', 'utf8');
```

**Profile and severity.** `node` warns on `node/no-sync`; test files are exempt because they set up fixtures before the test body. `server` warns on `unicorn/no-process-exit` and `sonsu-lee/no-unchecked-fetch`.

**What it cannot see.** The rule cannot tell startup code from a request path, which is why both stay warnings.

### Ternaries

**Failure it prevents.** A second shipping threshold can be added to the wrong arm of a nested fee calculation.

**Reported:** `return member ? 0 : subtotal >= 50 ? 0 : 5;`

**Allowed:** `if (member || subtotal >= 50) return 0; return 5;`

**Profile and severity.** Base, error, including JSX.

**What it cannot see.** The rule detects the operator, not whether the thresholds are correct.

### Implicit boolean checks

**Failure it prevents.** A missing feature flag takes the disabled path instead of using the account default.

**Reported:** `if (flags.betaCheckout)` for an optional boolean; `!!coupon`.

**Allowed:** `flags.betaCheckout === true`, `flags.betaCheckout ?? defaults.betaCheckout`, and `Boolean(coupon)`.

**Profile and severity.** Base reports double negation; the type-aware profile reports nullable booleans in conditions. Both are errors.

**What it cannot see.** `Boolean({ ok: false })` is true. Read `.ok` when the result object carries a success flag. Numeric conversion such as `+quantityText` remains allowed.

### Complex inline conditions

**Failure it prevents.** A reviewer can miss which checks apply to an administrator and which apply only to the owner.

**Reported:** `if (isAdmin || (ownerId === userId && !lockedAt))`.

**Allowed:** `if (isAdmin || canEditOwnOrder)`; a two-sided range check such as `price >= min && price <= max`.

**Profile and severity.** Base, warning. Keep a short-circuit check inline if extracting it would evaluate a costly callback early and a helper would obscure the order.

**What it cannot see.** The rule does not judge names or know what a callback costs. It does not rewrite the expression.

### React Hooks

**Failure it prevents.** A memo or callback keeps the previous search term when its dependency array omits that term.

**Reported:** `useMemo(() => search(term), [])`.

**Allowed:** `useMemo(() => search(term), [term])`.

**Profile and severity.** The React profile follows the [React Hooks recommended config](https://github.com/facebook/react/blob/main/packages/eslint-plugin-react-hooks/src/index.ts) for these rules:

| Rule | Severity |
| --- | --- |
| `rules-of-hooks`, `set-state-in-effect`, `set-state-in-render` | Error |
| `exhaustive-deps`, `incompatible-library` | Warning |
| `exhaustive-effect-dependencies`, `memo-dependencies`, `no-deriving-state-in-effects` | Off; duplicate findings |

**What it cannot see.** A complete dependency list does not establish that a component needs an Effect.

### Effects

**Failure it prevents.** Copying a derived prop to state in an Effect makes the first render show the previous value.

**Reported:** a call to `useEffect`, `useLayoutEffect`, or `useInsertionEffect` without a reason.

**Allowed:**

```tsx
// effect: Keep the chat connection subscribed to the room on screen.
useEffect(() => connect(roomId), [roomId]);
```

**Profile and severity.** React, error. The reason does not suppress dependency or state checks.

**What it cannot see.** Re-exports, destructured namespace members, and whether a stated reason is true. For alternatives, see [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect).

### Next.js

**Failure it prevents.** A synchronous script delays rendering, and a plain image bypasses Next.js image optimization.

**Reported:** `<script src="/checkout.js" />` and `<img src="/hero.png" alt="" />`.

**Allowed:** `next/script` and `next/image`.

**Profile and severity.** `nextjs` follows the supported rules in `@next/eslint-plugin-next`'s `core-web-vitals` config:

| Examples                                                                  | Severity |
| ------------------------------------------------------------------------- | -------- |
| `no-img-element`, `no-head-element`, `no-async-client-component`          | Warning  |
| `no-sync-scripts`, `no-html-link-for-pages`, `no-head-import-in-document` | Error    |

**What it cannot see.** This is not the full `eslint-config-next`: it does not add jsx-a11y or import rules. It sets no global environment because server and client files share a project.

### TanStack Query

**Failure it prevents.** Orders with different IDs share a cache entry if the query key omits the ID. Creating a new client on render discards that cache. A query result in a dependency array makes every render a dependency change.

**Reported:** inline `useQuery({ queryKey: ['order'], queryFn: () => fetchOrder(orderId) })`; `useMemo(() => query.data, [query])`. The typed `sonsu-lee-eslint/no-query-rest-destructuring` reports `const { data, ...rest } = useQuery(...)` in TypeScript files when the project runs ESLint with `@sonsu-lee/eslint-config`.

**Allowed:** `useQuery(queryOptions({ queryKey: ['order', orderId], queryFn: () => fetchOrder(orderId) }))`; `useMemo(() => query.data, [query.data])`; destructure only the fields the component reads.

**Profile and severity.** `tanstackQuery` reports `exhaustive-deps`, `stable-query-client`, `no-unstable-deps`, `prefer-query-options`, the two property-order rules, and `sonsu-lee/no-query-data-mutation` as errors. The upstream `no-rest-destructuring` is off; the typed `sonsu-lee-eslint/no-query-rest-destructuring` reports object rest without the `useQueries` array false positive (#12419) in TypeScript files when the project runs ESLint with `@sonsu-lee/eslint-config`. `sonsu-lee/no-query-import-alias` is an error, because an alias or re-export hides the call from these rules.

**What it cannot see.** `no-void-query-fn` needs types; Oxlint does not supply them to JS plugins, so the profile does not enable it. A query result returned from a custom hook is covered by the typed rest rule when the project runs ESLint.

### TanStack Router

**Failure it prevents.** Route properties that read inferred types must come before the ones that provide them; reversing the order changes what `loader`, `context`, and search parameters resolve to. A path parameter that is not a JavaScript identifier cannot be read from `params`.

**Reported:** `createFileRoute('/path')({ loader, beforeLoad })`; `createFileRoute('/posts/$post-id')`; an aliased or re-exported `createFileRoute`.

**Allowed:** `beforeLoad` before `loader`; `$postId`; importing each router API under its own name from `@tanstack/*-router`.

**Profile and severity.** `tanstackRouter` warns about `create-route-property-order` (the upstream severity; the rule is fixable) and reports `route-param-names` and `sonsu-lee/no-router-import-alias` as errors. The alias rule exists because the upstream rules find a route creator by its imported name; an alias, a namespace import, or a re-export makes them miss the call.

**What it cannot see.** A wrapper or barrel file that re-exports the router package, and a route creator reached through a variable.

### React Router

**Failure it prevents.** A route module with only an `action` cannot answer a `GET`, so a refresh or a history navigation fails. A typo such as `Loader` or `ErrorBoundry` is an unknown export React Router silently ignores. v8 removed `react-router-dom`, the v6-to-v7 mirror.

**Reported:** a route module that exports `action` or `clientAction` and no loader and no default component; `Loader` or another near miss for a route export; `import { Link } from 'react-router-dom'`.

**Allowed:** an action with a loader or a default component; the documented route exports and helper exports such as `formatPrice`; `react-router/dom`.

**Profile and severity.** `reactRouter` reports `sonsu-lee/no-action-only-route` and the `react-router-dom` ban as errors, and warns about `sonsu-lee/no-misnamed-route-export`. The route-module rules apply to `app/routes/**`, the framework's file-routes layout; a project that keeps route modules elsewhere adds its own `overrides` entry with the same files. `no-misnamed-route-export` reports only near misses; a named `Component` export is not reported and does not count as a component for `no-action-only-route`. Its `allow` option silences a deliberate near-miss name.

**What it cannot see.** A resource route that always redirects before the browser sends a `GET`; a named `Component` export, which React Router v8 does not document and the rules do not count; an unknown export that is not close to a route export.

### TanStack Router

**Failure it prevents.** Route properties that read inferred types must come before the ones that provide them; reversing the order changes what `loader`, `context`, and search parameters resolve to. A path parameter that is not a JavaScript identifier cannot be read from `params`.

**Reported:** `createFileRoute('/path')({ loader, beforeLoad })`; `createFileRoute('/posts/$post-id')`; an aliased or re-exported `createFileRoute`.

**Allowed:** `beforeLoad` before `loader`; `$postId`; importing each router API under its own name from `@tanstack/*-router`.

**Profile and severity.** `tanstackRouter` warns about `create-route-property-order` (the upstream severity; the rule is fixable) and reports `route-param-names` and `sonsu-lee/no-router-import-alias` as errors. The alias rule exists because the upstream rules find a route creator by its imported name; an alias, a namespace import, or a re-export makes them miss the call.

**What it cannot see.** A wrapper or barrel file that re-exports the router package, and a route creator reached through a variable.

### React Router

**Failure it prevents.** A route module with only an `action` cannot answer a `GET`, so a refresh or a history navigation fails. A typo such as `Loader` or `ErrorBoundry` is an unknown export React Router silently ignores. v8 removed `react-router-dom`, the v6-to-v7 mirror.

**Reported:** a route module that exports `action` or `clientAction` and no loader and no default component; `Loader` or another near miss for a route export; `import { Link } from 'react-router-dom'`.

**Allowed:** an action with a loader or a default component; the documented route exports and helper exports such as `formatPrice`; `react-router/dom`.

**Profile and severity.** `reactRouter` reports `sonsu-lee/no-action-only-route` and the `react-router-dom` ban as errors, and warns about `sonsu-lee/no-misnamed-route-export`. The route-module rules apply to `app/routes/**`, the framework's file-routes layout; a project that keeps route modules elsewhere adds its own `overrides` entry with the same files. `no-misnamed-route-export` reports only near misses; a named `Component` export is not reported and does not count as a component for `no-action-only-route`. Its `allow` option silences a deliberate near-miss name.

**What it cannot see.** A resource route that always redirects before the browser sends a `GET`; a named `Component` export, which React Router v8 does not document and the rules do not count; an unknown export that is not close to a route export.

### XState

**Failure it prevents.** Creating an actor during render can leave actors behind. Mutating context changes what earlier snapshots show. An unhandled reservation failure can leave the checkout screen waiting for a transition.

**Reported:** `context.items.push(item)` inside `assign`; `createActor(machine)` directly inside a component.

**Allowed:** return a new array from `assign`; create the machine at module scope and pass changing values as `input`.

**Profile and severity.** `xstate` reports mutation and creation during render as errors. It warns about bare `createMachine`, an invoke with `onDone` but no `onError`, and an object or array selector without a comparator.

**What it cannot see.** Re-exports, mutation through a context alias, and selectors on actor contexts imported from another file are outside these syntax checks.

Projects that reserve state management for XState can restrict competing packages in their root config:

```ts
preset(
  { xstate: true },
  {
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            'redux',
            '@reduxjs/toolkit',
            'react-redux',
            'zustand',
            'jotai',
            'recoil',
            'mobx',
            'mobx-react-lite',
            'valtio',
          ],
        },
      ],
    },
  },
);
```

The profile does not impose this list: a project's root `no-restricted-imports` replaces the whole inherited rule.

### StyleX

**Failure it prevents.** A property or value that StyleX cannot compile never reaches the stylesheet, and nothing else reports it. A multi-value shorthand such as `padding: '10px 20px'` is one of those: StyleX wants one property per value. A `className` or `style` prop next to a `stylex.props()` spread competes with the compiled class, and which one wins depends on the order of the rules in the stylesheet.

**Reported:** `disply: 'flex'`, `padding: '10px 20px'`, and `<div {...stylex.props(styles.root)} className="row" />`.

**Allowed:** the supported property, `paddingTop` and `paddingBottom` in place of the shorthand, and the spread alone.

**Profile and severity.** `stylex` reports `valid-styles`, `valid-shorthands`, `no-conflicting-props`, `no-nonstandard-styles`, `no-legacy-contextual-styles`, and `no-unused` as errors. It warns about `no-lookahead-selectors`, which reports the browser support of `stylex.when.*` rather than a defect in the code. The profile loads `@stylexjs/eslint-plugin` as a JS plugin: that package is the official StyleX lint, and Oxlint has no built-in equivalent.

Two rules stay off. `sort-keys` orders the keys of a style object, which is the formatter's job and does not change the compiled output. `enforce-extension` requires every exported StyleX value to live in a `*.stylex.js` file: that is a project layout choice, and its options name the imports to track.

**What it cannot see.** A style object reached only through another file's import. `no-unused` treats an exported object as used, so the profile does not report that object as dead code.

## Import boundaries

Projects own their restricted paths. Use `paths` to prevent callers from bypassing an SDK wrapper or importing a retired package. Use `patterns` to keep another feature's internal modules private.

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

The rule compares import strings: a relative path is not the same as an alias, and a `paths` entry matches the whole specifier, so cover subpaths with `patterns`. Root rules replace the entire inherited entry, including its path list. The example maps `@/*` to `src/boundaries/*`; override `files` are paths relative to the config, not aliases, and disabling the rule there also lifts the feature pattern. For APIs whose declarations you own, `@deprecated` also lets `typescript/no-deprecated` report use of retired symbols.

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).

## License

[MIT](LICENSE) © Sonsu Lee

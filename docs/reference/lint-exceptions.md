# Lint exceptions

Approved suppressions for rules that stay errors, and rules that stay warnings because their finding depends on context or the rule has a known false positive. A suppression without an entry here is a review finding unless noted below.

Use the rule name and a reason on the same line:

```ts
// oxlint-disable-next-line node/no-sync -- Startup reads config before the server accepts requests.
```

For an ESLint rule, use the same shape with an `eslint-disable-next-line` comment.

## Error rules

| Rule | Approved shape | Why | Remove when |
| --- | --- | --- | --- |
| `sonsu-lee-eslint/no-void-query-fn` | None. A `queryFn` that resolves `undefined` is always a defect. | React Query treats the query as failed. | Never. |
| `sonsu-lee/no-action-only-route` | A resource route that is only posted to through `useFetcher` or `fetcher.Form` and is never navigated to. | The rule cannot know navigation intent, and React Router documents fetcher-only resource routes. | The route gains a loader or a component, or the route is removed. |

## Warning rules

These rules stay warnings; they do not need a suppression to pass. Record a suppression only when the warning should be explained in place.

The `react` and `nextjs` profiles keep upstream recommended warnings: `react/exhaustive-deps`, `react/incompatible-library`, and the Next.js rules that `core-web-vitals` ships as warnings. Give the reason for any allowed suppression in place; these rules are not listed in the table. Do not suppress `react/exhaustive-deps`; fix the dependency array. For an Effect, name the external system with `sonsu-lee/require-effect-reason`.

| Rule | Context | Why it is a warning | Remove when |
| --- | --- | --- | --- |
| `node/no-sync` | Bootstrap and configuration code reads a file synchronously before the server accepts requests. | The rule cannot tell startup code from a request path. A synchronous read in a request path is a real defect; a startup read is not. | The read becomes asynchronous or moves into a request path. |
| `no-await-in-loop` | In the `server` profile, a loop awaits each operation before starting the next. | Transactions, rate limits, or ordering can require sequential work. | The operations no longer need to run sequentially. |
| `unicorn/no-process-exit` | A CLI entry point or a startup failure exits the process. | The rule already allows `process.exit()` inside `process.on` handlers. A direct exit can be the intended shutdown path. | The code no longer needs a direct exit. |
| `sonsu-lee/no-unchecked-fetch` | An API returns an error payload as data and the caller handles it. | The rule recognizes a direct `fetch` call, not a wrapper or a deliberate error-response contract. | The API or caller stops treating error responses as data. |
| `promise/always-return` | A fire-and-forget `.then` chain whose result is never read. | The rule cannot tell whether the chain value is used. Prefer an async function when the result is ignored. | An async function replaces the chain or a caller starts using its result. |
| `promise/no-multiple-resolved` | A `try`/`catch` executor shape the rule reports even though `resolve` and `reject` cannot both run. | The rule has a history of path-analysis false positives. The `server` profile can promote it to an error once the scenario and consumer projects confirm it. | The rule no longer reports the safe executor shape or the executor changes so both callbacks can run. |
| `sonsu-lee/prefer-named-conditions` | An inline condition groups several checks that are clear together. | Extracting a name does not always make a condition easier to read. | A name would make the condition easier to understand. |
| `sonsu-lee/no-misnamed-route-export` | A deliberate helper whose name is close to a route export, such as `loaders`. | The rule reports near misses so a typo does not disappear. Add the name to the rule's `allow` option. | The helper is renamed or its name is added to `allow`. |
| `@tanstack/router/create-route-property-order` | A route object whose properties are ordered for readability. | Upstream ships the rule as a warning; the rule is fixable and the order changes type inference. | The route object follows the required order. |
| `astro/no-set-html-directive` | Rendering trusted HTML from a CMS or a local template. | `set:html` is an XSS risk only for untrusted content. | The template stops using `set:html` or the HTML source is no longer trusted. |
| `astro/no-unsafe-inline-scripts` | An inline script the project's CSP policy allows. | The rule points at a CSP-safe pattern, not a defect. | The script moves to an external file or the CSP no longer allows it. |
| `sonsu-lee/no-unstable-actor-selector` | An XState selector returns a fresh object or array. | The cost of extra renders from the default reference comparison depends on the component. | The selector returns a stable value or the extra renders become costly. |
| `sonsu-lee/prefer-machine-setup` | A simple XState machine calls `createMachine` directly. | `setup` groups typed implementations, which not every machine needs. | The machine needs typed implementations grouped in `setup`. |
| `sonsu-lee/require-invoke-on-error` | An XState invocation handles success but lets failures propagate. | Whether a failure should stop the actor or trigger a recovery transition depends on the machine. | The machine needs to handle the invocation failure locally. |
| `stylex/no-lookahead-selectors` | A style uses `stylex.when.anySibling`, `stylex.when.descendant`, or `stylex.when.siblingAfter`, which require `:has()`. | The project decides whether its target browsers support these selectors. | The style no longer uses a lookahead selector or the project adds a target browser without `:has()` support. |

## Repository suppressions

These suppressions apply only to this repository's own code and are not consumer guidance.

| Rule | File | Approved shape | Why | Remove when |
| --- | --- | --- | --- | --- |
| `typescript/no-unsafe-type-assertion` | `packages/eslint-plugin/src/index.ts` | Asserting the typed plugin as the intersection of the two plugin types. | The declarations disagree on rule contexts, but both provide `sourceCode` and `report()`. | The plugin declarations become compatible. |
| `typescript/no-unsafe-assignment` | `packages/scenarios/src/lint.ts` (`runOxlint`) | Assigning the parsed Oxlint stdout to `{ diagnostics: Diagnostic[] }`. | Oxlint defines the JSON report shape, but `JSON.parse` returns `any`. | The runner validates the report shape or uses a typed API. |
| `typescript/no-unsafe-assignment` | `packages/scenarios/src/lint.ts` (`runEslint`) | Assigning the parsed ESLint stdout to `EslintResult[]`. | ESLint defines the JSON report shape, but `JSON.parse` returns `any`. | The runner validates the report shape or uses a typed API. |

## Profile relaxations

These are not suppressions. The profile turns the rule off because the stack's official documentation or generated code uses the reported shape.

| Rule | Profile | Reason |
| --- | --- | --- |
| `require-await` (core and typescript) | `server`, `nextjs` | Nest and Hono route handlers, and Next.js App Router Route Handlers and `'use server'` Server Functions, are declared `async` even when returning a value without an `await`. |
| `typescript/no-explicit-any` | `nestjs` | The NestJS CLI generates `any` in pipes, middleware, interceptors, and gateways, and its own template turns the rule off. |
| `typescript/no-unsafe-assignment` | `vitest` (test files) | Vitest's asymmetric matchers such as `expect.any(String)` return `any`, and its documentation places them inside expected objects. |
| `@tanstack/query/no-rest-destructuring` | `tanstackQuery` | The upstream rule reports a copied `useQueries` array (#12419), so the profile turns it off. The typed `sonsu-lee-eslint/no-query-rest-destructuring` covers object rest in TypeScript files when the project runs ESLint with `@sonsu-lee/eslint-config`. |

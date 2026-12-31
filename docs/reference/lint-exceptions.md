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
| `sonsu-lee/no-panda-class-conflict` | Two values of one utility that set different CSS properties, such as the values of a custom utility. | The rule compares names and values as written and cannot read the Panda config, so it cannot tell that both classes apply. | The values set the same CSS property, or the classes are no longer joined. |
| `sonsu-lee/require-pascal-case-construct-id` | The ID of a deployed AWS CDK resource or stack for which `cdk diff` shows a replacement or a new stack. | A new ID can change the logical ID, and CloudFormation then replaces the resource. A stack without `stackName` takes its name from the ID, so a new ID creates a second stack. | The resource or stack can be replaced. |
| `@pandacss/no-invalid-token-paths`, `@pandacss/no-invalid-nesting` | None. Exclude a component that is not Panda's with `jsxMatchTag` in the Panda config. | With `jsxFramework`, Panda by default reads style props on any component and generates CSS for them, so excluding the component removes the report and the unused CSS. | Never. |

## Warning rules

These rules stay warnings; they do not need a suppression to pass. Record a suppression only when the warning should be explained in place.

The `react` and `nextjs` profiles keep upstream recommended warnings: `react/exhaustive-deps`, `react/incompatible-library`, and the Next.js rules that `core-web-vitals` ships as warnings. Give the reason for any allowed suppression in place; these rules are not listed in the table. Do not suppress `react/exhaustive-deps`; fix the dependency array. For an Effect, name the external system with `sonsu-lee/require-effect-reason`.

The `panda` profile keeps upstream recommended warnings too. The table lists only the ones that also report correct code, and the rules this repository added or lowered from an error. With `jsxFramework`, a rule can also report a prop of a component that is not Panda's, such as `prefer-token` on `<Check color="#22c55e" />` or `no-debug` on `<Physics debug />`. Exclude such a component with `jsxMatchTag` in the Panda config.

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
| `sonsu-lee/no-parent-construct-scope` | A deployed AWS CDK resource was created in the parent's scope, or an output is placed there on purpose. | Moving a deployed resource to `this` can change its logical ID, and CloudFormation then replaces it. | The resource can be replaced, or the code no longer passes the parent's scope. |
| `stylex/no-lookahead-selectors` | A style uses `stylex.when.anySibling`, `stylex.when.descendant`, or `stylex.when.siblingAfter`, which require `:has()`. | The project decides whether its target browsers support these selectors. | The style no longer uses a lookahead selector or the project adds a target browser without `:has()` support. |
| `@pandacss/file-not-included` | A file outside the Panda config `include` that has no Panda styles: it only calls `token()`, or it renders another library's components, such as `<Img width="40" />` in an email template. | Upstream ships an error, but the rule cannot tell these files from one whose styles are missing. Add the first kind to `include`, and exclude the components of the second with `jsxMatchTag`. An inline comment has no effect. | The file is in `include`, or its components are excluded. |
| `@pandacss/no-dynamic-styling` | `css()` merges styles that Panda reads elsewhere: the `raw()` styles of a `cva` or `sva` recipe or of a pattern, such as `css(recipe.raw(), styles)`, or styles that a component forwards, such as `css(styles, props.css)`. Also a value that `staticCss` already generates, and the `shouldForwardProp` option of `styled()`. | The rule checks the call, not `staticCss` or the place where the styles are written. Check the callers of a forwarded prop: Panda does not read a plain style object there unless the config sets `jsxFramework` and the prop is named `css` or ends in `Css`. With `css.raw()`, any prop name works. | Panda cannot read the styles where they are written, and `staticCss` does not generate them. |
| `@pandacss/extraction-diagnostics` | Two conditions set the same property and never match the same element, such as `_odd` and `_even` or two `data-state` values, or a `background` value contains `/`, such as `url(/hero.png) center / cover`. | The rule compares the order of the conditions, not the elements they match, and reads `/` as a color opacity. | The conditions can match the same element, or the value is a color. |
| `@pandacss/prefer-token` | A `background` value that is not a color, such as `url(/hero.png)`. | The rule treats every `background` value as a color. | The value is a color. |
| `@pandacss/no-important` | A style has to override CSS that the project does not control. | The rule cannot tell that case from one that merging style objects solves. | The other CSS is gone, or a merged style object is enough. |
| `@pandacss/no-descendant-selectors` | A component styles markup that it receives as HTML, such as CMS content. | The rule cannot tell that markup from elements that can take their own class. | The component renders the elements itself. |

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
| `no-new` | `cdk` | A construct adds itself to the tree when it is created, so `cdk init` and the AWS CDK documentation create stacks and resources without using the result. |
| `node/no-sync` | `cdk` | CDK code runs before deployment, not in a request path, and a constructor cannot `await`. |
| `sonsu-lee/require-construct-file` | `cdk` (`test/` and `tests/` folders) | Stacks and constructs that only tests use stay next to the tests. |
| `@tanstack/query/no-rest-destructuring` | `tanstackQuery` | The upstream rule reports a copied `useQueries` array (#12419), so the profile turns it off. The typed `sonsu-lee-eslint/no-query-rest-destructuring` covers object rest in TypeScript files when the project runs ESLint with `@sonsu-lee/eslint-config`. |

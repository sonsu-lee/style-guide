# Oxlint constraints

Upstream behavior the design depends on. Checked with oxlint 1.90.0, oxlint-tsgolint 7.0.2005, eslint 10.14.0, and eslint-plugin-oxlint 1.90.0 on 2026-10-31 and 2026-11-01, and with eslint 10.15.0 on 2026-11-27. JS plugin resolution was checked with pnpm 12.16.1, and with the package managers listed under JS plugins on 2026-11-27. Re-check when upgrading Oxlint.

Evidence: **experiment** = reproduced locally with a minimal config; **docs** = official documentation; **issue** = upstream issue tracker.

## `extends` inheritance

Each field was placed alone in an extended config, with an empty root config. `oxlint.config.ts` and `.oxlintrc.json` behaved the same. (experiment)

| Field | Inherited through `extends` | Upstream |
| --- | --- | --- |
| `rules`, `plugins`, `jsPlugins`, `overrides`, `categories` | Yes |  |
| `globals` | No | [oxc#16662](https://github.com/oxc-project/oxc/issues/16662) |
| `env` | No | [oxc#20087](https://github.com/oxc-project/oxc/issues/20087) |
| `settings` | No | [oxc#28047](https://github.com/oxc-project/oxc/issues/28047) |
| `ignorePatterns` | No | [oxc#10223](https://github.com/oxc-project/oxc/issues/10223), [oxc#16079](https://github.com/oxc-project/oxc/issues/16079) |
| `options.typeAware` | Root config only (docs) |  |

This looks like an implementation gap, not a design choice:

- The docs describe `extends` as inheriting configs merged first to last, with no excluded fields. (docs)
- Fix PR [oxc#24337](https://github.com/oxc-project/oxc/pull/24337) says `Oxlintrc::merge` copies `settings`, `env`, and `globals` only from the extending config. As of 2026-10-31 it is neither reviewed nor merged. (issue)
- An extended config's `globals` do not apply: `globals: { __NESTED__: 'readonly' }` inside an `extends` entry leaves `__NESTED__ = 1` unreported, while the same field on the root reports it. `profiles.test.ts` pins both halves. (experiment)
- The `ignorePatterns` issue has been open since 2025-04 with no merged fix. (issue)

Related: [oxc#20067](https://github.com/oxc-project/oxc/issues/20067) reports extended rules taking precedence over root rules. Locally, root `rules` did override extended rules. (experiment)

## Plugins

| Config | Enabled plugins |
| --- | --- |
| No `plugins` field | Default set: `unicorn`, `typescript`, `oxc`, plus ESLint core rules |
| Root `plugins: ["eslint"]` | Only the listed plugins; defaults are removed |
| `plugins` only inside `extends` | Default set plus the listed plugins; defaults cannot be removed |
| Root `plugins: []` and `extends` with `["typescript"]` | Only the plugins listed in `extends` |
| Root `plugins: []` and an extended config without `plugins` | Default set plus the plugins other extended configs list |

An extended config with `plugins: []` adds nothing. ESLint core rules stayed available in every case. (experiment)

## Categories, overrides, and rule names

- `categories` in any extended config apply to the plugins of every config, regardless of order. (experiment)
- A plugin enabled only in `overrides` gets category rules for the matching files only when at least one plugin is enabled outside `overrides`. (experiment)
- A rule of a plugin enabled only in `overrides` can be configured only in an override that lists that plugin in `plugins`. A later override, extended or root, that sets the rule without listing the plugin had no effect, even with `'off'`. (experiment)
- Brace globs work in override `files`, for example `**/*.{test,spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}`. (experiment)
- In `extends`, a later config wins: a later `'off'` beats an earlier `'error'`. Root `rules` win over inherited `rules`, but matching `overrides` still win over root `rules`. (experiment)
- A rule name that does not exist fails config loading: `Rule 'no-such-rule' not found in plugin 'typescript'`. The same holds for a rule of a JS plugin, even when it is set to `'off'`. (experiment)
- With the typescript plugin enabled, core `correctness` rules did not report TypeScript overloads, declaration merging, or abstract classes, so the `off` entries of typescript-eslint's `eslint-recommended` are not needed. (experiment)
- Oxlint loads an `oxlint.config.ts` in a subdirectory as a nested config even when the subdirectory matches `ignorePatterns`. A nested config with `options.typeAware` fails loading. A config passed with `-c` under another file name is not picked up this way. (experiment)

## Environments

- Root `env: { node: true }` or `{ browser: true }` keeps the ECMAScript built-in globals. `no-global-assign` (a `correctness` rule) reports `process = {}` with `node` and `window = {}` with `browser`. (experiment)
- Root `env`, `globals`, and `settings` apply together, and an `overrides` entry from an extended config still applies next to them: `window = {}` and a readonly `__APP__` both report `no-global-assign`, and the override turns the rule off only for the files it matches. `profiles.test.ts` pins this. (experiment)

## Rule reporting

- `react/rules-of-hooks` reports with the diagnostic code `react-hooks(rules-of-hooks)`. (experiment)
- In `*.e2e-spec.ts`, `vitest/no-focused-tests` reports a global `it.only` only when `it` is imported from `vitest`; `vitest/no-identical-title` reports in both cases. In `*.spec.ts`, both rules report. (experiment)
- With type-aware linting on, core `require-await` and `typescript/require-await` both reported the same async function. The base config also enables other core rules that have type-aware replacements (`no-implied-eval`, `prefer-promise-reject-errors`, and `no-throw-literal`, replaced by `typescript/only-throw-error`), as well as `no-promise-executor-return` (covered by `typescript/strict-void-return`). (experiment, docs)
- `typescript/ban-types` is deprecated and reports `String` together with `typescript/no-wrapper-object-types`. `react/hooks` overlaps with `react/rules-of-hooks`, and `react/react-in-jsx-scope` reports JSX without `React` in scope; both are in `suspicious`. (experiment, docs)
- `--print-config` shows a rule turned off in an extended config as `"allow"`, not as a missing key. (experiment)
- `vitest/expect-expect` with `assertFunctionNames: ['request.**.expect']` accepts supertest chains such as `request(server).get('/').expect(200)`. (experiment)
- An unawaited call and, with `ignoreVoid: false`, a voided promise report `typescript(no-floating-promises)`. On async `forEach` callbacks and JSX event handlers, `checksVoidReturn: false` removes the duplicate `typescript(no-misused-promises)` without suppressing `typescript(strict-void-return)`. (experiment)
- Missing Effect dependencies triggered both `react-hooks(exhaustive-deps)` and `react(exhaustive-effect-dependencies)`; missing memo or callback dependencies also triggered `react(memo-dependencies)`. Synchronous state derived from props in an Effect triggered both `react(set-state-in-effect)` and `react(no-deriving-state-in-effects)`. (experiment)
- `checksVoidReturn: false` also drops inherited void method signatures. Keeping `inheritedMethods: true` preserves the interface diagnostic without reintroducing duplicate reports for JSX handlers and `forEach`. (experiment)
- Empty rejection handlers, including comment-only blocks, were not diagnosed by Oxlint. The ESLint scenario distinguishes used and discarded `undefined` fallbacks. (experiment)
- A switch with a `default` still reports a missing union member. Nullable booleans report with `allowNullableBoolean: false`; non-null strings and nullable objects remain allowed. `!!value` reports with Boolean coercion enabled, while unary `+` remains allowed by `number: false`. Both JS and JSX ternaries report `eslint(no-ternary)`. (experiment)
- With default options, `no-param-reassign` reports a reassigned parameter, including a destructured one, but not a write to its property. `react/immutability` also reports the reassignment when an Effect reads the parameter, but not a reassigned destructured prop or a Hook parameter that is only returned. (experiment, Oxlint 1.99.0)
- `no-empty` reports an empty `catch`, `try`, `finally`, `if`, `else`, loop, `switch`, `case`, or standalone block. A comment inside the block stops the report, except in a `switch` without cases. Empty functions and empty static blocks are not reported; `no-empty-static-block` covers the latter. `--fix-suggestions` and the editor quick fix delete a whole loop, `switch`, or `if` without `else`, including calls in its condition, such as `if (await save()) {}`. In 1.90.0 and 1.95.0 they also delete all of `if (isDirty) { save(); } else {}`; 1.96.0 and 1.99.0 delete only its `else {}` ([oxc#30413](https://github.com/oxc-project/oxc/pull/30413)). `--fix` changes nothing. Checked on 2026-12-28 with oxlint 1.90.0, 1.95.0, 1.96.0, and 1.99.0. (experiment)
- Direct component calls report `react(capitalized-calls)`; `Boolean` and `Number` calls do not. Array indices used as list keys report `react(no-array-index-key)`. (experiment)
- Restricting `useEffect` from `react` with `paths: [{ name: 'react', importNames: ['useEffect'] }]` also reports `import * as React`, at the import rather than the call. A call-specific `oxlint-disable-next-line` with a reason still suppresses the rule at that call. Import boundaries can instead use `paths`, `patterns[].group`, messages and a folder override. (experiment)
- `patterns[].group` uses `fast_glob`, where `*` does not cross `/`: `@/features/*/internal/*` misses `internal` itself and nested folders. List `@/features/*/internal` and `@/features/*/internal/**` together. (experiment)
- `nextjs/no-img-element` reports `next(no-img-element)`. JSON diagnostics give a cwd-relative `filename`, `code`, `severity` (`warning` or `error`) and one-based `labels[0].span.line`. Warnings alone exit 0, or 1 with `--max-warnings 0`. (experiment)
- `import/no-cycle` reports every import on a cycle, including cycles through `export * from`, tsconfig `paths` aliases, and a module that imports itself. It does not report cycles made only of `import type` or inline `type` specifiers, or cycles closed by `import()` or `require()`. Type imports without the `type` keyword do report, and so do type-only cycles through `export type * from` ([oxc#31459](https://github.com/oxc-project/oxc/issues/31459)). Checked on 2026-12-28 with oxlint 1.90.0 and 1.99.0. (experiment, issue)
- With TypeORM 1.1.4 compiled by `tsc` to ES modules with `emitDecoratorMetadata`, two entities that import each other's class threw `Cannot access 'User' before initialization` on load. `Relation<>` avoided the error but `import/no-cycle` still reported both files. `import type` with the entity name as a string ran and passed the rule. Checked on 2026-12-28. (experiment)

## JS plugins

- Relative specifiers such as `./plugin.js` are rejected inside a config provided through `extends`. Package names work. (experiment)
- A package name specifier is resolved from the directory of the root config file, also when it comes from a config provided through `extends` (`set_config_dir` and `load_external_plugin` at oxc tag `oxlint_v1.90.0`). A plugin installed only as a dependency of a preset is found only through the `NODE_PATH` that pnpm's bin shim sets (`node_modules/.pnpm/node_modules`). Run without the shim (`node node_modules/oxlint/bin/oxlint`), Oxlint fails with `Cannot find module`. Installing the plugin directly in the project fixes it. (experiment)
- A `file://` URL specifier works inside a config provided through `extends`, with or without the shim. (experiment)
- A preset that registers its plugin with `import.meta.resolve` loads it in a project that installs only Oxlint and the preset, both from the CLI and in `oxlint --lsp`, the language server that editor extensions start. Checked on macOS and Windows with npm, pnpm, Yarn 4.12.0 (`node-modules` and PnP), Bun 1.4.5 on the Node and Bun runtimes, and Deno 2.9, including a project path with a space and `#`. (experiment)
- Under Yarn PnP, a package name specifier fails with `Cannot find module`, also when the plugin is a direct dependency and unplugged. A `file://` URL into the zip cache fails the same way. A plugin whose `package.json` sets `"preferUnplugged": true` is extracted to `.yarn/unplugged`, so `import.meta.resolve` returns a path on disk and the plugin loads with no setup in the project. (experiment)
- A scoped package registered without an alias gets the namespace `@<scope>`. Register it as `{ name, specifier }`. (experiment)
- The same JS plugin registered by several extended configs reports each problem once. (experiment)
- JS plugins do not receive TypeScript type information. (docs)
- A rule written with `createOnce` and wrapped in `eslintCompatPlugin` reported the same location in ESLint 10. (experiment)
- Rule visitors can resolve import definitions through `sourceCode.getScope(node)`, `scope.set`, and `scope.upper`, and inspect comments via `getCommentsBefore(statement)`. Parentheses do not introduce a separate expression node. The alias `@tanstack/query` yields diagnostics such as `@tanstack/query(exhaustive-deps)`. (experiment)
- Performance: in 2025-10 a user reported built-in rules taking 500–700 ms and the same run with JS plugins taking up to 8 s; an Oxc team member called this expected and planned work on it ([antfu/eslint-config#767](https://github.com/antfu/eslint-config/issues/767)). Not re-measured with the current version.

## Panda CSS plugin

Checked with `@pandacss/dev` and `@pandacss/eslint-plugin` 2.6.0, 2.7.0, and 2.8.0 and oxlint 1.98.0 on 2026-12-24 and 2026-12-27.

- `@pandacss/eslint-plugin/oxlint` finds its Panda config when it loads: the nearest `panda.config.*` in the working directory or above it, or the file in `PANDA_CONFIG_PATH`. It uses one config per run and resolves `include` from the working directory, so in a folder that `include` is not relative to, `file-not-included` reports files that `include` lists. (experiment)
- From 2.7.0, `cwd: import.meta.dirname` in the Panda config makes `include` resolve from the config's folder, for the plugin, for `panda`, and for Panda's PostCSS plugin. `panda` also writes `styled-system` there. A preset given as a string still resolves from the working directory, so elsewhere the config can fail to load with `Failed to resolve preset`. If packages share a root config with globs relative to each package, their styles disappear from the CSS, with exit code 0 and no warning. In 2.6.0, `import.meta.dirname` is the project's `node_modules/.panda` folder, so this drops the styles of any project. (experiment)
- Without a config, or with one that does not load, the CLI prints `Failed to parse oxlint configuration file` and exits 1 without linting. `oxlint --lsp` shows `Failed to build config` and lints with Oxlint's default rules instead of the preset. A running server keeps the Panda config it loaded first. (experiment)
- Loading every config of a workspace was merged on 2026-12-23, after 2.8.0 ([panda#4189](https://github.com/chakra-ui/panda/pull/4189)). (issue)
- Without generated code, type-aware rules see `styled-system` imports as `any`: 9 files gave 117 `typescript/no-unsafe-*` reports. Linting the generated folder itself gave 1,730 reports. `panda init` adds it to `.gitignore`, which Oxlint follows. (experiment)
- `no-dynamic-styling` reports calls that merge styles Panda reads elsewhere: `css(recipe.raw(), styles)` with a `cva` recipe, also when every variant is a literal, `css(slots.raw().root, styles)`, and `css(row, styles)` with `const row = stack.raw({ gap: '4' })`. It also reports a value that `staticCss` already generates, and the `shouldForwardProp` option of `styled()`. Without `jsxFramework` in the Panda config, `panda` can also print `panda_call_unextractable` for a merged `cva` or `sva` recipe, although it generates the CSS. (experiment)
- `no-dynamic-styling` reports styles that a component forwards, such as `css(styles, props.css)`. From 2.8.0 with `jsxFramework` set, it skips props named `css` or ending in `Css`, unless `jsxStyleProps` is `'none'`. At the callers, Panda reads a plain style object only with `jsxFramework` and one of those names, and `raw()` styles under any name. (experiment)
- `extraction-diagnostics` reports the order of two conditions that set the same property with equal specificity, without checking that they can match the same element: `_odd` and `_even`, or `&[data-state=open]` and `&[data-state=closed]`. Before 2.8.0 it also reports `_before` and `_after` ([panda#4120](https://github.com/chakra-ui/panda/issues/4120)). (experiment)
- `background: 'url(/hero.png) center / cover no-repeat'` compiles correctly, but `extraction-diagnostics` reads `/` as a color opacity and `prefer-token` asks for a color token. (experiment)
- Oxlint passes a JS plugin only the `<script>` content of `.vue` and `.svelte` files, and Panda expects the whole file. The `@pandacss` rules report nothing in `.vue` files, and miss mistakes in `.svelte` files while `extraction-diagnostics` can report `Panda could not fully parse this file`. (experiment)
- `css({ ...styles, width: '2' })` with a `styles` value that Panda cannot read loses the spread styles without a lint or build diagnostic. (experiment)
- `file-not-included` reports at the first character of the file, and no `oxlint-disable` comment turns it off. A matching `overrides` entry does. (experiment)
- With `jsxFramework` in the Panda config and the default `jsxStyleProps`, the plugin reads CSS-named props of any component, and components named like a pattern or a recipe. `<Img width="40" />` outside `include` reports `file-not-included`, `<Banner content="Hello {user.name}" />` reports `no-invalid-token-paths`, and Emotion's `css={{ ':hover': … }}` reports `no-invalid-nesting`. `jsxMatchTag` entries with `ignore: true`, by `tag` or by `from`, remove these reports and the CSS that Panda generates for the components, and a file outside `include` that calls `css()` is still reported. (experiment)
- A file outside `include` that only calls `token()` or `token.var()` is reported too. With `optimize.removeUnusedTokens`, the CSS variable of a `token.var()` call exists only if the file is in `include`. (experiment)

## AWS CDK plugin

Checked with `oxlint-plugin-awscdk` 1.0.6, `aws-cdk-lib` 2.280.1, and oxlint 1.99.0 on 2026-12-31.

- The plugin gets types from its own checker, `corsa-oxlint` 1.15.0, not from tsgolint. With TypeScript 7.0.2 it works. With 7.1.2, every checked CDK file fails with ``missing field `useCaseSensitiveFileNames` `` and Oxlint exits 1. The `cdk` profile therefore does not load it. (experiment)
- `no-construct-stack-suffix` in its recommended config reports the stack that `cdk init` generates. (experiment)

## Type-aware linting

- tsgolint supports 59 of the 61 type-aware typescript-eslint rules; `naming-convention` and `prefer-destructuring` are missing. (docs)
- tsgolint bundles a TypeScript 7 compiler. Type-aware rules ran in a project that installs `typescript@6.0.3`. The tsconfig must not use options removed in TypeScript 7. (experiment, docs)
- With type-aware linting off, type-aware rules in the config are skipped without an error. (experiment)
- With `options.typeAware: true`, `--print-config` works without `oxlint-tsgolint`. Linting fails with `Failed to find tsgolint executable`. (experiment)
- tsgolint has to track Oxlint: with oxlint 1.95.0 and oxlint-tsgolint 7.0.2005, tsgolint panics on `no-unsafe-class-instance-assignment` and Oxlint prints no report; 7.0.2009 works with the same code. (experiment)
- `OXLINT_TSGOLINT_PATH` can specify the executable directly. TypeScript 7 rejected `baseUrl` and `moduleResolution: node`; removing the former or switching the latter to `bundler` fixed the run without changing application code. (experiment)
- tsgolint also lints JavaScript files outside the tsconfig `include`: `typescript/require-await` reported a `.js` file in a project whose tsconfig includes only `src/**/*.ts`. (experiment)

## ESLint interop

- typescript-eslint refuses to run with TypeScript 7. (experiment)
- `eslint-plugin-oxlint`'s `buildFromConfigFile("./oxlint.config.ts")` turns off rules that come from `extends`, but not rules run through `jsPlugins`. (experiment)

## Rules that conflict with NestJS

The `ts` and `ts-esm` templates of the NestJS CLI 12 (`@nestjs/schematics` 12.0.12) generate an `.oxlintrc.json` with `typescript/no-explicit-any: off`, `typescript/no-floating-promises: error`, and `env.node: true`, and lint with `oxlint --type-aware src/ test/`. Test files are `*.spec.ts` and `*.e2e-spec.ts`, and the Vitest template uses `globals: true`. (docs: package contents)

| Rule | Behavior in Nest code |
| --- | --- |
| `typescript/consistent-type-imports` | Reports a class imported only for constructor injection, even with `emitDecoratorMetadata` enabled. Applying the fix makes the injection metadata `Object` and breaks DI at runtime |
| `typescript/no-extraneous-class` | Reports `@Module({}) export class AppModule {}`; `allowWithDecorator: true` avoids it |
| `typescript/no-explicit-any` | Reports the `any` that `nest g pipe`, `middleware`, `interceptor`, and `gateway` generate (`@nestjs/schematics` 12.1.0); the CLI template and the `nestjs` profile turn it off |
| `class-methods-use-this` | Reports controller and service methods that do not use `this` |

(experiment)

## Rules that conflict with server frameworks

Nest and Hono documentation declare route handlers `async` even when the handler returns a value without awaiting. A TypeScript AST scan of the Nest documentation found 121 async functions without an `await` across 48 files, and the Hono documentation 19 across 11 files; code blocks are parsed without a full project, so the counts are approximate. The server profile turns `require-await` off for both the core and type-aware rules. (experiment: documentation sources; docs: Nest controllers, Hono context)

`no-await-in-loop` reports an `await` in a regular loop body, a `while` condition, and a `for` condition. It does not report `for await...of` or an `await` inside a nested function. The server profile keeps it as a warning because a transaction, rate limit, or ordering can require sequential awaits. (experiment)

Large Nest or Hono code can still need an exception for a handler that is `async` for an interface reason outside the documented pattern; the server profile's off decision covers the documented code, not every handler. (inference)

## Router and Astro checks

Checked on 2026-12-02 with oxlint 1.90.0, `@tanstack/eslint-plugin-router` 1.162.0, `eslint-plugin-astro` 3.2.3, `astro-eslint-parser` 3.2.0, eslint 10.15.0, and TypeScript 6.0.3. (experiment)

- `@tanstack/eslint-plugin-router` loads as a JS plugin. `create-route-property-order` reports at the configured severity, fixes under `--fix`, and `route-param-names` reports through the same import detection. An aliased import such as `createFileRoute as route` hides both rules, which is why `sonsu-lee/no-router-import-alias` exists.
- A JS plugin receives its options after `createOnce` runs: read `context.options` inside a visitor. In Oxlint's JS `RuleTester`, `context.options` stays `null` even when a test case sets options; the CLI passes them. Test option behavior through a config file and the CLI, not the JS `RuleTester`.
- Oxlint parses a `.astro` file in a scanned directory as JavaScript and reports meaningless diagnostics there. `@sonsu-lee/oxlint-config` adds `**/*.astro` to its default ignores for this reason.
- oxfmt formats `.astro` files natively, without a Prettier plugin, and `sortImports` also sorts the imports in the frontmatter. Its output differs from `prettier-plugin-astro` on some markup, such as the whitespace around a `<style>` element, so the two cannot both format a file: `oxfmt --check` rejects what Prettier writes after oxfmt. Checked on 2026-12-21 with oxfmt 0.83.0 and `prettier-plugin-astro` 1.1.2. (experiment)
- oxfmt's option description says `htmlWhitespaceSensitivity` applies to `.astro` files only under `astro.compressHTML: 'html'` and `'none'`, but under `'jsx'` it still applies to whitespace next to an element, though not next to an expression. This matches `prettier-plugin-astro` and the `astro-jsx-whitespace-sensitivity-ignore` entry of oxc's `DIVERGENCES.md` as updated after 0.83.0. With `'ignore'`, `<span>a</span> <span>b</span>` is split onto two lines, which `@astrojs/compiler-rs` 0.5.3 with `compact: 'jsx'` renders without the space. `oxfmt.config.ts` sets the default `'css'`. Checked on 2026-12-21 with oxfmt 0.83.0. (experiment, docs)
- `astro-eslint-parser` does not support `parserOptions.projectService`; it warns and behaves as `project: true`. Type information reaches `.astro` frontmatter when the tsconfig `include` covers the component (Astro's default `**/*` does) and `parserOptions: { parser, project, extraFileExtensions: ['.astro'] }` is set. The parser temporarily writes a `.tsx` file for parsing.

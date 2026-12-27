---
name: sonsu-lee-lint-setup
description: >-
  Set up or migrate linting in a consumer JavaScript or TypeScript project with @sonsu-lee/oxlint-config, @sonsu-lee/eslint-config, or @sonsu-lee/stylelint-config. Use for consumer projects, not for contributing to the style-guide repository.
---

# Set up consumer linting

## Hard rules

- Use Oxlint as the primary JS/TS linter. Use ESLint only for custom typed rules Oxlint cannot run and for Astro. Use Stylelint for styles; leave formatting to the formatter.
- Export the Oxlint `preset()` result as the root config, never inside `extends`. It returns `ignorePatterns`, `env`, and `options.typeAware`, which Oxlint does not inherit through `extends`.
- Do not add `eslint-plugin-oxlint` or typescript-eslint recommended configs. Do not re-enable rules that Oxlint already runs. Pass project-specific ESLint rules to `preset(...configs)`.
- Keep warnings non-blocking. Do not add `--max-warnings 0` to lint scripts or CI.

## Detect

1. Read the consumer's manifests, lockfile, Node pin, workspace layout, lint configs, scripts, and CI. Choose the package or workspace that owns each config.
2. Check source extensions, framework dependencies, and tsconfig coverage. Identify JavaScript, TypeScript, Astro, CSS, Tailwind CSS v4, StyleX, and Panda CSS.
3. In a migration, keep project-specific rules, ignores, and globals. Remove replaced configs and dependencies and update scripts and CI.

## Decision table

| Detected | Select |
| --- | --- |
| JavaScript only | `preset({ typescript: false })` disables both TypeScript and type-aware rules. |
| TypeScript | Keep the defaults: `typescript` and `typeAware` are on. Set `typeAware: false` only to disable type-aware rules while keeping the TypeScript plugin. |
| Runtime or framework | Select only matching profiles. Read the option table in the installed `node_modules/@sonsu-lee/oxlint-config/README.md`: options missing from the installed version are ignored without an error. |
| Next.js or TanStack Query | Select `nextjs` or `tanstackQuery`. Both enable and require `react`. |
| NestJS | Select `nestjs`. It requires `typescript` and enables and requires `node` (and `server` on 0.2.0+). |
| StyleX | Select `stylex`. StyleX is the styling library this preset recommends for a new project, but do not add or replace a styling library to set up linting. |
| Panda CSS v2 | Select `panda` and install `@pandacss/eslint-plugin`. If the installed README has no `panda` option, report that instead of configuring it. Report that the `@pandacss` rules do not check `.vue`, `.svelte`, and `.astro` components. For Panda CSS v1, report that no profile covers it. If npm then refuses the preset with `ERESOLVE`, keep the installed `@pandacss/eslint-plugin` 0.3.x, because 2.x is for Panda v2, and add `"overrides": { "@sonsu-lee/oxlint-config": { "@pandacss/eslint-plugin": "$@pandacss/eslint-plugin" } }` to `package.json`. |
| TypeScript with `sonsu-lee-eslint` typed rules needed for ignored rejections, TanStack Query rest destructuring, or void `queryFn` | Add `@sonsu-lee/eslint-config` by default when `tanstackQuery` is selected in a TypeScript project; otherwise add the typed layer only on request. |
| Astro components | Use the ESLint `./astro` export if supported. |
| CSS, CSS Modules, Tailwind CSS v4, or Astro styles | Add `@sonsu-lee/stylelint-config`. Astro styles require 0.2.0+. |

Explicitly disabling a required profile throws, as does `{ typescript: false, typeAware: true }`.

`server`, `tanstackRouter`, `reactRouter`, `stylex`, the typed TanStack Query ESLint rules, and Astro support start in 0.2.0. If the installed version is older, report any missing profile or Astro support instead of configuring it. Do not add ESLint for `tanstackQuery` by default when the installed version lacks those rules. If the installed Oxlint preset lacks the `.astro` ignore, pass `ignores: ['**/*.astro']` to `preset` so Oxlint does not parse components as JavaScript.

## Install

Use the consumer's package manager. Install only the selected linters as dev dependencies. The Oxlint and ESLint presets install their own `@sonsu-lee` plugins.

```sh
pnpm add -D oxlint @sonsu-lee/oxlint-config
pnpm add -D oxlint-tsgolint # Only when Oxlint type-aware rules are on.
pnpm add -D eslint @sonsu-lee/eslint-config # ESLint layer.
pnpm add -D stylelint @sonsu-lee/stylelint-config # Styles.
```

Treat `oxlint` and `oxlint-tsgolint` as a pair when installing or upgrading. Check the selected Oxlint release's peer range before resolving tsgolint. A stale tsgolint can panic and leave Oxlint with no report.

If a selected Oxlint profile needs a missing peer, the preset throws an error naming the peer.

When adding ESLint, keep an installed TypeScript version below 6.1 if it satisfies the preset's peer range. If TypeScript is absent, install `typescript@6`. If the installed version is unsupported (including TypeScript 7 or later), report that the ESLint layer needs a supported compiler and ask before replacing it. This applies with `typed: false` too.

When `.astro` files are present and the installed version supports Astro, follow the Astro section of the installed `@sonsu-lee/eslint-config` README.

## Config skeletons

`oxlint.config.mts` (Node.js 22.18+). On older Node.js versions, use `oxlint.config.mjs` and pass `-c oxlint.config.mjs` in every Oxlint script. The `-c` flag disables nested config lookup, so use one root config with this fallback. Pass the selected profiles as the first argument and project-specific Oxlint config as the second.

```ts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset());
```

`eslint.config.mjs` (only if ESLint was selected):

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

For Astro, compose the two exports as shown in the installed README:

```js
import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [...preset(), ...astro()];
```

`stylelint.config.mjs`:

```js
export default { extends: ['@sonsu-lee/stylelint-config'] };
```

## Pitfalls

- Oxlint auto-discovers `.oxlintrc.json`, `.oxlintrc.jsonc`, `oxlint.config.ts`, and `oxlint.config.mts` (not `oxlint.config.mjs`, which silently falls back to Oxlint defaults unless passed via `-c`). Retire old configs when switching.
- With type-aware Oxlint on, tsgolint uses bundled TypeScript 7. If the tsconfig sets `rootDir` (such as `"rootDir": "./src"` in `create-hono` templates) without `include`, a root `oxlint.config.ts`/`oxlint.config.mts` triggers `tsconfig-error`; add `"include": ["src"]` (or exclude the config file) in `tsconfig.json`, or use `oxlint.config.mjs` with `-c oxlint.config.mjs`. If the tsconfig has `baseUrl`, fold its prefix into `paths` (e.g. `"@/*": ["*"]` under `baseUrl: './src'` becomes `"@/*": ["./src/*"]`) and remove `baseUrl`. If it has `moduleResolution: node`, use `bundler` or `nodenext` to match the project. After edits, run the project's typecheck and build. If the tsconfig cannot change, set `typeAware: false` and report it.
- Run ESLint from the project root with paths covered by the tsconfig, for example `eslint src`. Do not run bare `eslint`: it can pick up config files outside the tsconfig. For Astro without typed linting and no tsconfig, target the component directory.
- In a monorepo, run Oxlint per package for package-specific profiles, or use `--disable-nested-config` for a single root config. A nested config with `options.typeAware` fails to load.
- With `panda`, run Oxlint from the folder that the Panda `include` is relative to: usually the one that holds `panda.config`, or each package when packages share a config with globs such as `./src/**`. Oxlint does not lint at all when neither that folder nor a parent holds the config, unless `PANDA_CONFIG_PATH` points to it. Do not set `cwd` in the Panda config only to lint from another folder: it also applies to the CSS build, which can lose styles without an error. Run `panda codegen` before type-aware linting, in CI too, and keep `styled-system` ignored.
- When ESLint also runs, it reports an `eslint-disable` naming an Oxlint-only rule as an unknown rule. Use `// oxlint-disable-next-line <rule> -- <reason>` instead.

## Verify

1. Wire the selected commands into the consumer's lint scripts and CI: `oxlint`, `eslint src` (substitute the actual paths), and Stylelint with the quoted glob `"**/*.{css,astro}"` on 0.2.0+ or `"**/*.css"` before it.
2. Create temporary canaries inside the paths those scripts lint:
   - Type-aware Oxlint: `Promise.resolve('canary');` in a TypeScript file must trigger `typescript(no-floating-promises)`.
   - Any Oxlint configuration: a ternary such as `flag ? 1 : 0` must trigger `no-ternary`.
   - Typed ESLint: `await Promise.resolve('canary').catch(() => {});` in a TypeScript module or Astro frontmatter must trigger `sonsu-lee-eslint/no-ignored-rejection`.
   - Untyped Astro: `<div set:html={"<b>"} />` must trigger `astro/no-set-html-directive`.
   - Stylelint: `.lint-canary { colr: red; }` in CSS or (on 0.2.0+) in an Astro `<style>` block must trigger `property-no-unknown`.
3. Run each linter separately with its intended arguments. Check the expected diagnostic, not just the exit code, and confirm Oxlint ignores Astro components. Delete all canaries even on failure, then run the normal scripts and report project findings separately from setup failures.

## Read more

Read the installed `node_modules/@sonsu-lee/*/README.md` for the presets in use.

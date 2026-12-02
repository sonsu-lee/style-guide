---
name: sonsu-lee-lint-setup
description: >-
  Set up or migrate linting in a consumer JavaScript or TypeScript project with @sonsu-lee/oxlint-config, @sonsu-lee/eslint-config, or @sonsu-lee/stylelint-config (including the bundled @sonsu-lee/oxlint-plugin and @sonsu-lee/eslint-plugin). Use for consumer projects, not for contributing to the style-guide repository.
---

# Set up consumer linting

## Hard rules

- Use Oxlint as the primary JS/TS linter. Use ESLint only for custom typed rules Oxlint cannot run and for Astro. Use Stylelint for styles; leave formatting to the formatter.
- Export the Oxlint `preset()` result as the root config, never inside `extends`. It returns `ignorePatterns`, `env`, and `options.typeAware`, which Oxlint does not inherit through `extends`.
- Do not add `eslint-plugin-oxlint`, typescript-eslint recommended configs, or other ESLint configs. They duplicate rules Oxlint already runs, and `eslint-plugin-oxlint` does not account for rules loaded through `jsPlugins`.
- Keep warnings non-blocking. Do not add `--max-warnings 0` to lint scripts or CI.

## Detect

1. Read the consumer's manifests, lockfile, Node pin, workspace layout, lint configs, and lint scripts or CI jobs. Use its package manager and choose the package or workspace that owns each config.
2. Check actual source extensions, framework dependencies, and tsconfig coverage. Distinguish JavaScript-only packages, TypeScript packages, Astro components, and CSS or Tailwind CSS v4.
3. For a migration, separate project-specific rules, ignores, and globals from generic lint presets. Carry over project policy in the new configs, retire the replaced configs and dependencies, and update script and CI entry points.

## Decision table

| Detected | Select |
| --- | --- |
| JavaScript only | `preset({ typescript: false })` disables both TypeScript and type-aware rules. |
| TypeScript | Keep the defaults: `typescript` and `typeAware` are on. Set `typeAware: false` only to disable type-aware rules while keeping the TypeScript plugin. |
| Runtime or framework | Select only matching profiles, such as `node`, `browser`, `server`, `react`, or `vitest`. |
| Next.js or TanStack Query | Select `nextjs` or `tanstackQuery`. Both enable and require `react`. |
| NestJS | Select `nestjs`. It requires `typescript` and enables and requires `node` and `server`. |
| Custom rules that need types | Add `@sonsu-lee/eslint-config` alongside Oxlint. |
| Astro components | Use the ESLint `./astro` export; Oxlint ignores `**/*.astro` starting in 0.2.0. |
| CSS, CSS Modules, Tailwind CSS v4, or Astro styles | Add `@sonsu-lee/stylelint-config`. Astro styles require 0.2.0+. |

Explicitly disabling a required profile throws, as does `{ typescript: false, typeAware: true }`.

## Install

Use the consumer's package manager; these commands use pnpm. Install only the selected linters as dev dependencies. The Oxlint and ESLint configs install their own `@sonsu-lee` plugins.

```sh
pnpm add -D oxlint @sonsu-lee/oxlint-config
pnpm add -D oxlint-tsgolint # Only when Oxlint type-aware rules are on.
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config # Custom typed rules.
pnpm add -D stylelint @sonsu-lee/stylelint-config # Styles.
```

Treat `oxlint` and `oxlint-tsgolint` as a pair when installing or upgrading. Check the selected Oxlint release's peer range before resolving tsgolint. A stale tsgolint can panic and leave Oxlint with no report.

Install the optional peers only for the profiles that use them: `tanstackQuery` needs `@tanstack/eslint-plugin-query`, `tanstackRouter` needs `@tanstack/eslint-plugin-router`, and `stylex` needs `@stylexjs/eslint-plugin`. The preset resolves each peer only when its profile is selected and throws an error naming the missing peer.

The 0.2.0 release is not yet on npm. Check availability before using its Astro support: the ESLint `./astro` export, Oxlint's `**/*.astro` ignore, and Stylelint's Astro handling require 0.2.0+. If it is still unpublished, report that Astro support is unavailable from npm.

For Astro on 0.2.0+, install `eslint@10`, `@sonsu-lee/eslint-config`, `eslint-plugin-astro`, `astro-eslint-parser`, and `@typescript-eslint/parser`. Keep the TypeScript parser even with Astro typed rules disabled. Install `typescript@6` for typed ESLint; its parser does not support TypeScript 7. If enabling `a11y`, also install `eslint-plugin-jsx-a11y-x`.

## Config skeletons

`oxlint.config.mts` (Node.js 22.18+). Pass the selected profiles as the first argument and project-specific Oxlint config as the second.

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

For Astro, replace that ESLint config with the following. The tsconfig must include the `.astro` files for typed frontmatter; use `astro({ typed: false })` if there is no tsconfig.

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

- Oxlint auto-discovers only `.oxlintrc.json`, `.oxlintrc.jsonc`, `oxlint.config.ts`, and `oxlint.config.mts`. The `.mjs` and `.js` variants require `-c`. Retire old config files when switching to `oxlint.config.mts`.
- tsgolint bundles TypeScript 7 even when the project installs TypeScript 6. Remove `baseUrl` and fold its prefix into `paths` targets (for example, `baseUrl: './src'` with `"@/*": ["*"]` becomes `"@/*": ["./src/*"]`). Replace `moduleResolution: node` with `bundler` or `nodenext` to match the project.
- Run ESLint from the project root with paths covered by the tsconfig, for example `eslint src`. Do not run bare `eslint`: it can pick up config files outside the tsconfig. For Astro without typed linting and no tsconfig, target the component directory.
- In a monorepo, run Oxlint per package for package-specific profiles, or use `--disable-nested-config` for a single root config. A nested config with `options.typeAware` fails to load.
- For approved Oxlint-only suppressions, use `// oxlint-disable-next-line <rule> -- <reason>`, not `eslint-disable`.

## Verify

1. Wire the selected commands into the consumer's lint scripts and CI: `oxlint`, `eslint src` (substitute the actual paths), and Stylelint with the quoted glob `'**/*.{css,astro}'` on 0.2.0+ or `'**/*.css'` before it.
2. Create temporary canary files inside the paths those scripts actually lint. For type-aware Oxlint, use an unawaited promise such as `Promise.resolve('canary');` in a TypeScript file. For typed ESLint, use `await Promise.resolve('canary').catch(() => {});` in a TypeScript module or Astro frontmatter, whichever the setup targets. For untyped Astro, use an installed Astro rule's documented failing example. For Stylelint, use `.lint-canary { colr: red; }` in a CSS file or an Astro `<style>` block.
3. Run each linter separately with its intended arguments and check for the expected diagnostic on the canary, not just an exit code. For Astro, confirm Oxlint does not report on the component. Delete all canaries even if a check fails, then run the normal lint scripts and report remaining project findings separately from setup failures.

## Read more

Read the installed `node_modules/@sonsu-lee/*/README.md` for the package in use: `oxlint-config` for profile options and tsgolint compatibility, `eslint-config` for typed and Astro configuration, `stylelint-config` for supported styles, and the two plugin READMEs for rule names and examples.

# style-guide

English | [한국어](README.ko.md) | [日本語](README.ja.md)

Shared configs for Oxlint, ESLint, and Stylelint, plus custom lint rules.

This repository publishes the Oxlint, ESLint, and Stylelint configs and custom rules I use across my JavaScript and TypeScript projects.

## Why

- **Fast by default.** Oxlint runs the built-in rules, including type-aware rules through tsgolint. ESLint is used only for rules Oxlint cannot run.
- **One call to configure.** `preset()` returns a complete Oxlint root config with `ignorePatterns`, `env`, and the `options.typeAware` option that `extends` does not inherit.
- **Rules, not formatting.** Use oxfmt for formatting and Prettier for `.astro` files.

## Getting started

### Oxlint

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

```ts
// oxlint.config.mts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true }, { rules: { 'no-ternary': 'off' } }));
```

`oxlint.config.mts` (and `oxlint.config.ts`) needs Node.js 22.18 or newer.

Type-aware rules are on by default and need `oxlint-tsgolint`. Your tsconfig must be compatible with TypeScript 7, which rejects `baseUrl` and `moduleResolution: node`. If you remove `baseUrl`, add its old prefix to relative `paths` targets so your aliases still resolve. Use a `moduleResolution` that matches how your project runs: `bundler` is one option, but projects run directly by Node.js may need `nodenext`.

Upgrade `oxlint` and `oxlint-tsgolint` together: each Oxlint release sets the minimum in its peer range (1.90.0–1.93.0: 7.0.2005, 1.94.0: 7.0.2007, 1.95.0 and newer: 7.0.2008). An older tsgolint can panic and leave Oxlint without a report. For a JavaScript project, pass `typescript: false`.

From the project root, run `pnpm exec oxlint`.

### ESLint

Add ESLint for custom rules that read types. From `@sonsu-lee/eslint-config` 0.2.0, it also lints Astro components; see [Astro](#astro). Oxlint runs its built-in type-aware rules without ESLint. Install `typescript@6` because the ESLint parser does not support TypeScript 7.

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

Create `eslint.config.mjs`:

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

From the directory containing `tsconfig.json`, run `pnpm exec eslint src`. Replace `src` with the source paths included in your tsconfig. If your project also uses Oxlint from the section above, run `pnpm exec oxlint && pnpm exec eslint src`.

### Stylelint

```sh
pnpm add -D stylelint @sonsu-lee/stylelint-config
```

Create `stylelint.config.mjs`:

```js
export default { extends: ['@sonsu-lee/stylelint-config'] };
```

Run `pnpm exec stylelint '**/*.css'`.

### Astro

From `@sonsu-lee/oxlint-config` 0.2.0, the Oxlint preset ignores `**/*.astro`. To lint Astro components, use the `@sonsu-lee/eslint-config/astro` export.

The Astro setup below needs `@sonsu-lee/eslint-config` 0.2.0 or newer. If the project also uses `@sonsu-lee/oxlint-config` or `@sonsu-lee/stylelint-config`, upgrade those to 0.2.0 as well.

If your project already uses the Oxlint or Stylelint config at 0.1.0, run `pnpm update --latest @sonsu-lee/oxlint-config @sonsu-lee/stylelint-config`, omitting any config your project does not use.

Start with the ESLint setup above, which installs `typescript@6` and `@sonsu-lee/eslint-config`. Then install ESLint 10 and the Astro peers:

```sh
pnpm add -D eslint@10 eslint-plugin-astro astro-eslint-parser @typescript-eslint/parser @sonsu-lee/eslint-config
```

In `eslint.config.mjs`, add `astro()` after `preset()`:

```js
import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [...preset(), ...astro()];
```

From the project root, run `pnpm exec eslint src`.

For type-aware linting, the tsconfig must include `.astro` files. Astro's default `include` covers them. Pass `{ typed: false }` to `astro()` when the project has no tsconfig. See the [ESLint package README](packages/eslint-config/README.md#astro) for `astro()` options such as `project`.

With `@sonsu-lee/stylelint-config` 0.2.0 or newer, run `pnpm exec stylelint '**/*.{css,astro}'` to check `<style>` blocks.

### Packages

Install each linter you use separately. The configs do not install one another. Each package README documents its options and full setup.

| Package | Description |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config) | Oxlint preset factory |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin) | Custom lint rules, run by Oxlint as a JS plugin |
| [`@sonsu-lee/eslint-config`](packages/eslint-config) | ESLint flat config for custom rules that read types, and Astro components from 0.2.0 |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin) | Typed rules, including `no-ignored-rejection` |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config) | Stylelint config for CSS, CSS Modules, Tailwind CSS v4, and Astro components from 0.2.0 |

`@sonsu-lee/oxlint-config` installs `@sonsu-lee/oxlint-plugin`, and `@sonsu-lee/eslint-config` installs `@sonsu-lee/eslint-plugin`.

AI agents: the setup skill ships with `@sonsu-lee/oxlint-config`; see [its README](packages/oxlint-config/README.md#ai-agents) for the prompt.

How the packages fit together: [ARCHITECTURE.md](ARCHITECTURE.md). Why they are built this way: [docs/decisions](docs/decisions).

## What a diagnostic means

| Severity | Action |
| --- | --- |
| Error | Fix the violation before merging. A disable comment needs an approved exception and a reason on the same line. |
| Warning | Review the code; keep it if the alternative is no clearer. |

Warnings alone do not fail the lint command. Error rules include fixed conventions as well as defects; approved suppressions are in [lint exceptions](docs/reference/lint-exceptions.md). See [ADR 0006](docs/decisions/0006-rule-severity-and-policy-rules.md) and [ADR 0010](docs/decisions/0010-lint-severity-and-conventions.md).

## Getting help

Open an issue on [GitHub Issues](https://github.com/sonsu-lee/style-guide/issues).

## Maintainers and contributing

Maintained by [@sonsu-lee](https://github.com/sonsu-lee). This is a personal configuration: suggestions are welcome, but pull requests that change the intended style may be declined. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and conventions.

## License

[MIT](LICENSE) © Sonsu Lee

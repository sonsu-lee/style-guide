# style-guide

English | [한국어](README.ko.md) | [日本語](README.ja.md)

Shared lint and formatter configs, plus custom lint rules.

This repository publishes the Oxlint preset and custom rules I use across my JavaScript and TypeScript projects.

## Why

- **Fast by default.** Oxlint runs the built-in rules, including type-aware rules through tsgolint. ESLint is used only for rules Oxlint cannot run.
- **One call to configure.** `preset()` returns a complete Oxlint config, including the ignore patterns and settings that Oxlint's `extends` would drop.
- **Rules, not formatting.** Formatting belongs to oxfmt, so the lint preset never fights the formatter.

## Getting started

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

```ts
// oxlint.config.ts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true }, { rules: { 'no-console': 'off' } }));
```

TypeScript with type-aware rules is on by default, which needs `oxlint-tsgolint`. Upgrade `oxlint` and `oxlint-tsgolint` together: each Oxlint release sets the minimum in its peer range (1.90.0–1.93.0: 7.0.2005, 1.94.0: 7.0.2007, 1.95.0 and newer: 7.0.2008); a stale tsgolint panics and Oxlint prints no report. Pass `typescript: false` for a JavaScript project.

| Package | Description |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config) | Oxlint preset factory |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin) | Custom lint rules, run by Oxlint as a JS plugin |
| [`@sonsu-lee/eslint-config`](packages/eslint-config) | ESLint flat config for custom rules that read types |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin) | Typed rules, including `no-ignored-rejection` |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config) | Stylelint config for CSS, CSS Modules, Tailwind CSS v4, and Astro components |

Install ESLint only for custom rules that read types. Oxlint runs its built-in type-aware rules without ESLint. Each linter is a separate install, and the configs do not pull each other in.

```sh
# CSS, CSS Modules, and Tailwind CSS v4
pnpm add -D stylelint @sonsu-lee/stylelint-config

# Custom rules that read types, on top of Oxlint
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

`@sonsu-lee/oxlint-config` installs `@sonsu-lee/oxlint-plugin`, and `@sonsu-lee/eslint-config` installs `@sonsu-lee/eslint-plugin`.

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

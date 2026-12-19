# style-guide

English | [한국어](README.ko.md) | [日本語](README.ja.md)

Strict, stack-aware lint presets and custom rules for TypeScript projects — built on Oxlint, with ESLint and Stylelint where needed.

## Table of contents

- [Overview](#overview)
- [What it aims to do](#what-it-aims-to-do)
- [Getting Started](#getting-started)
- [Docs](#docs)

## Overview

This repository publishes three linter layers across five npm packages. Install only the linters your project needs; config packages do not install one another.

| Package | Role |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config/README.md) | Oxlint root preset factory with 15 stack and runtime profiles (installs `@sonsu-lee/oxlint-plugin`) |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin/README.md) | Custom AST lint rules run by Oxlint as a JS plugin (also works in ESLint) |
| [`@sonsu-lee/eslint-config`](packages/eslint-config/README.md) | ESLint flat config for typed custom rules and Astro components (installs `@sonsu-lee/eslint-plugin`) |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin/README.md) | Type-aware custom rules (`no-ignored-rejection`, `no-query-rest-destructuring`, `no-void-query-fn`) |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config/README.md) | Stylelint preset for CSS, CSS Modules, Tailwind CSS v4, and Astro `<style>` blocks |

### So... what is this?

Setting up linting from scratch every time a new project starts is repetitive and easy to drift. This repository packages my personal setup as a **strict harness**: a modular set of presets and custom rules that enforces the same tight guardrails across projects—for both human contributors and AI coding agents.

- **Not a formatter or an all-in-one template.** Formatting belongs to oxfmt (and Prettier for `.astro` files). Lint rules focus on real failure modes and deliberate conventions.
- **Not one monolithic ruleset.** TypeScript is the baseline, and stack-specific rules (`node`, `server`, `react`, `nextjs`, `tanstackQuery`, `tanstackRouter`, `reactRouter`, `xstate`, `stylex`, `vitest`, `nestjs`, Astro) are split into opt-in profiles so each project pays only for what it uses.

## What it aims to do

### 1. Zero repeat setup

No copying plugin lists, ignore patterns, environments, or type-aware flags between repos. One `preset()` call returns a complete Oxlint root config, including root-only fields that Oxlint's `extends` does not inherit.

### 2. Strict harness by default

The goal is mechanical prevention of common failure modes—unhandled promises, ambiguous boolean checks, silent rejection drops, unintended state mutations, and undocumented `useEffect` calls—before code is merged.

- **Error**: A defect or a convention fixed on purpose. Fix it before merging; a disable comment requires an approved entry in [lint exceptions](docs/reference/lint-exceptions.md) and a reason on the same line.
- **Warning**: A context-dependent review signal. Keep the code if the alternative is no clearer. Warnings alone do not fail lint, and shared commands do not use `--max-warnings 0`.

### 3. Split by TypeScript stack

TypeScript and type-aware linting are on by default (`typescript: false` for plain JavaScript). Runtime, framework, and test rules live in separate profiles so backend, frontend, library, and test targets each get rules that match their idioms without fighting standard framework code.

### 4. Fast first, ESLint only for the gap

Oxlint runs built-in rules, type-aware rules through `oxlint-tsgolint`, and custom AST rules through `jsPlugins`. ESLint runs only where Oxlint cannot—custom rules that need the TypeScript type checker and `.astro` components.

## Getting Started

### Oxlint

```sh
pnpm add -D oxlint oxlint-tsgolint @sonsu-lee/oxlint-config
```

```ts
// oxlint.config.mts
import { preset } from '@sonsu-lee/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig(preset({ node: true, vitest: true }));
```

```sh
pnpm exec oxlint
```

> Requires Node.js 22.18+ for `.ts`/`.mts` configs and a TypeScript 7-compatible `tsconfig.json`. Always upgrade `oxlint` and `oxlint-tsgolint` together. See [@sonsu-lee/oxlint-config](packages/oxlint-config/README.md) for all 15 options and rationale.

### Optional layers

- **ESLint (typed custom rules & Astro)**: `pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config` — [setup & Astro guide](packages/eslint-config/README.md)
- **Stylelint (CSS, CSS Modules, Tailwind v4 & Astro)**: `pnpm add -D stylelint @sonsu-lee/stylelint-config` — [setup & targets](packages/stylelint-config/README.md)
- **AI agents**: A setup skill ships with `@sonsu-lee/oxlint-config` — [prompt](packages/oxlint-config/README.md#ai-agents)

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — package layout, invariants, and [rule policy](ARCHITECTURE.md#rule-policy)
- [docs/reference/lint-exceptions.md](docs/reference/lint-exceptions.md) — approved error suppressions, warning contexts, and profile relaxations
- [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md) — upstream Oxlint, tsgolint, ESLint, and Astro behavior notes
- [CONTRIBUTING.md](CONTRIBUTING.md) — local setup, rule authoring checklist, verification, and release steps

## Maintainers and contributing

Maintained by [@sonsu-lee](https://github.com/sonsu-lee). Questions and issues are welcome on [GitHub Issues](https://github.com/sonsu-lee/style-guide/issues). Because this is a personal configuration, pull requests that change the intended style may be declined.

## License

[MIT](LICENSE) © Sonsu Lee

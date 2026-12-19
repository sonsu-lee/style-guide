# style-guide

English | [한국어](README.ko.md) | [日本語](README.ja.md)

Strict, stack-aware lint presets and custom rules for TypeScript projects. Built on Oxlint, with ESLint and Stylelint added only where needed.

## Table of contents

- [Overview](#overview)
- [What it aims to do](#what-it-aims-to-do)
- [Getting Started](#getting-started)
- [Docs](#docs)

## Overview

This repository publishes three linter layers across five npm packages. Config packages do not install one another, so you only add the linters your project actually uses.

| Package | Role |
| --- | --- |
| [`@sonsu-lee/oxlint-config`](packages/oxlint-config/README.md) | Oxlint root preset factory with 15 stack and runtime profiles (includes `@sonsu-lee/oxlint-plugin`) |
| [`@sonsu-lee/oxlint-plugin`](packages/oxlint-plugin/README.md) | Custom AST rules loaded by Oxlint as a JS plugin (also works in ESLint) |
| [`@sonsu-lee/eslint-config`](packages/eslint-config/README.md) | ESLint flat config for typed custom rules and Astro components (includes `@sonsu-lee/eslint-plugin`) |
| [`@sonsu-lee/eslint-plugin`](packages/eslint-plugin/README.md) | Type-aware custom rules (`no-ignored-rejection`, `no-query-rest-destructuring`, `no-void-query-fn`) |
| [`@sonsu-lee/stylelint-config`](packages/stylelint-config/README.md) | Stylelint preset for CSS, CSS Modules, Tailwind CSS v4, and Astro `<style>` blocks |

### So... what is this?

Rebuilding a lint setup from scratch every time a new project starts gets old fast, and small tweaks quickly drift across repositories. This repository turns my personal setup into a modular **strict harness**: a shared set of presets and custom rules that keeps the same tight guardrails in place for both human contributors and AI coding agents.

- **Not a formatter or a starter template.** Formatting stays with `oxfmt` (and Prettier for `.astro` files). These rules focus on real failure modes and conventions chosen on purpose.
- **Not a single monolithic ruleset.** TypeScript is the baseline, and stack-specific rules (`node`, `server`, `react`, `nextjs`, `tanstackQuery`, `tanstackRouter`, `reactRouter`, `xstate`, `stylex`, `vitest`, `nestjs`, Astro) live in opt-in profiles so each project only enables what it uses.

## What it aims to do

### 1. Skip repeat setup

No more copying plugin lists, ignore patterns, globals, or type-aware flags from repo to repo. Calling `preset()` once returns a complete Oxlint root config, including root-only fields that Oxlint's `extends` does not inherit.

### 2. Stay strict by default

Rather than debating formatting or style preferences, this setup catches common failure modes before code gets merged: unhandled promises, ambiguous boolean checks, silently dropped rejections, unintended state mutations, and undocumented `useEffect` calls.

- **Error**: A bug or an intentional convention. Fix it before merging. Inline disable comments are allowed only for entries approved in [lint exceptions](docs/reference/lint-exceptions.md), with a reason on the same line.
- **Warning**: A context-dependent review signal. Keep the code as-is when rewriting it would not make things clearer. Warnings alone do not fail lint, and shared scripts do not pass `--max-warnings 0`.

### 3. Split rules by TypeScript stack

TypeScript and type-aware linting are on by default (pass `typescript: false` for plain JavaScript). Runtime, framework, and test rules live in separate profiles so backend services, frontends, libraries, and test suites get checks tailored to their idioms without fighting standard framework patterns.

### 4. Start fast with Oxlint, use ESLint only for the gap

Oxlint handles built-in rules, type-aware rules through `oxlint-tsgolint`, and custom AST rules through `jsPlugins`. ESLint stays small and runs only where Oxlint cannot: custom rules that require the TypeScript type checker and `.astro` components.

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

> `.ts`/`.mts` configs require Node.js 22.18+ and a TypeScript 7-compatible `tsconfig.json`. Always upgrade `oxlint` and `oxlint-tsgolint` together. See [@sonsu-lee/oxlint-config](packages/oxlint-config/README.md) for all 15 options and their rationale.

### Optional layers

- **ESLint (typed custom rules & Astro)**: `pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config` ([setup & Astro guide](packages/eslint-config/README.md))
- **Stylelint (CSS, CSS Modules, Tailwind v4 & Astro)**: `pnpm add -D stylelint @sonsu-lee/stylelint-config` ([setup & targets](packages/stylelint-config/README.md))
- **AI agents**: `@sonsu-lee/oxlint-config` ships with a setup skill ([prompt](packages/oxlint-config/README.md#ai-agents))

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md): package layout, invariants, and [rule policy](ARCHITECTURE.md#rule-policy)
- [docs/reference/lint-exceptions.md](docs/reference/lint-exceptions.md): approved error suppressions, warning contexts, and profile relaxations
- [docs/reference/oxlint-constraints.md](docs/reference/oxlint-constraints.md): upstream Oxlint, tsgolint, ESLint, and Astro behavior notes
- [CONTRIBUTING.md](CONTRIBUTING.md): local setup, rule authoring checklist, verification, and release steps

## Maintainers and contributing

Maintained by [@sonsu-lee](https://github.com/sonsu-lee). Questions and bug reports are welcome on [GitHub Issues](https://github.com/sonsu-lee/style-guide/issues). Because this is a personal configuration, pull requests that change the intended style may be declined.

## License

[MIT](LICENSE) © Sonsu Lee

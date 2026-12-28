# @sonsu-lee/stylelint-config

A Stylelint preset for CSS, CSS Modules, Tailwind CSS v4, and Astro `<style>` blocks. Formatting is left to `oxfmt`.

## Install

```sh
pnpm add -D stylelint @sonsu-lee/stylelint-config
```

## Usage

```js
// stylelint.config.mjs
export default { extends: ['@sonsu-lee/stylelint-config'] };
```

```sh
pnpm exec stylelint '**/*.{css,astro}'
```

All rules run as `error`. When an exception is intentional, name the rule and give the reason on the same line (`/* stylelint-disable-next-line <rule> -- <reason> */`).

## Scope & rationale

This preset extends `stylelint-config-recommended` instead of `stylelint-config-standard`. The goal is catching real CSS bugs (unknown properties, invalid units, and shorthand overrides that browsers silently ignore) without enforcing notation preferences or duplicating `oxfmt`'s formatting work.

Property ordering, code formatting, and SCSS are intentionally out of scope.

## Targets

### CSS

Catches typos like `colr: red` or `padding: 10pixels`, invalid syntax, and shorthand overrides such as a later `margin: 0` resetting an earlier `margin-top: 8px` in the same block.

### Tailwind CSS v4

Allows Tailwind v4 directives (`@theme`, `@apply`, `@utility`, `@custom-variant`, `@variant`), nested selectors and media queries inside `@utility` and `@custom-variant`, `@import` modifiers (`prefix(tw) source(none)`), declarations using `--spacing()`, `--alpha()`, or `theme()`, and `theme()` inside media queries. Misspelled at-rules like `@tailwnd` and top-level `&` are still reported.

**Limits**: Stylelint treats declarations placed directly inside Tailwind at-rules (`@variant`, `@utility`) as descriptors and skips property/value validation there (`colr: red` directly inside `@utility` is not flagged, though declarations inside a nested `&:hover` block are validated as normal CSS). Also, `color: --value(--color-*)` triggers `custom-property-no-missing-var-function` when the same file declares `--color-*` in `@theme`.

### CSS Modules

Allows `:global`, `:local`, `:export`, `:import()`, `composes`, and `@value` inside `*.module.css`, along with arbitrary token names inside `:export` and `:import()`.

**Limits**: If an `:export` or `:import()` token name matches a standard CSS property, Stylelint validates its value against that property's syntax. Stylelint also does not substitute `@value` tokens during validation (`@value accent: #246` passes, while `color: accent` reports `declaration-property-value-no-unknown`; the rule stays enabled so real value typos are still caught).

### Astro

Parses `<style>` blocks in `*.astro` via `stylelint-config-html/astro` and `postcss-html` (bundled with the preset), and supports `:global` inside Astro components.

**Limits**: Include `.astro` in the CLI glob (`**/*.{css,astro}`). CSS Modules syntax other than `:global` remains restricted to `*.module.css`.

## `domutils` audit advisories

In a project that installs this preset, `pnpm audit` reports advisories for `domutils`, some of them high severity. The preset does not run the vulnerable code. `domutils` comes in through `postcss-html` and `htmlparser2`, and `postcss-html` uses only `Parser` and `Tokenizer` from `htmlparser2`, neither of which calls `domutils`.

The advisories are fixed in `domutils` 4.1.0, but `postcss-html` depends on `htmlparser2` 9, which accepts only `domutils` 3. A regular update cannot clear them until `postcss-html` [upgrades `htmlparser2`](https://github.com/ota-meshi/postcss-html/pull/176). To clear them now, add this override to `pnpm-workspace.yaml` and run `pnpm install`:

```yaml
overrides:
  'htmlparser2@9>domutils': ^4.1.0
```

Remove the override when, without it, every `domutils` entry in `pnpm-lock.yaml` is 4.1.0 or later and `pnpm audit --audit-level=high` passes.

## AI agents

The shared setup skill lives in `@sonsu-lee/oxlint-config`. Follow its [AI agents instructions](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md#ai-agents) to configure this package alongside Oxlint.

## Related

- [Root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

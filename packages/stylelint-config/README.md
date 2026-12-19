# @sonsu-lee/stylelint-config

Stylelint preset for CSS, CSS Modules, Tailwind CSS v4, and Astro `<style>` blocks. Use oxfmt (and Prettier for `.astro`) for formatting. For the overall harness philosophy, see the [root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md).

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

All rules run as `error`. When an intentional exception is needed, name the rule and give the reason on the same line (`/* stylelint-disable-next-line <rule> -- <reason> */`).

## Scope & rationale

- **Why `stylelint-config-recommended`**: Extends `stylelint-config-recommended` rather than `stylelint-config-standard`. The goal is catching real CSS defects—unknown properties, invalid units, and shorthand overrides that browsers silently ignore—without enforcing notation preferences or duplicating oxfmt's formatting job.
- **Out of scope**: Does not order properties, enforce formatting, or support SCSS.

## Targets

### CSS

- **Catches**: Typos such as `colr: red` or `padding: 10pixels`, invalid syntax, and shorthand overrides (a later `margin: 0` resetting an earlier `margin-top: 8px` in the same block).

### Tailwind CSS v4

- **Allows**: Tailwind v4 directives (`@theme`, `@apply`, `@utility`, `@custom-variant`, `@variant`), nested selectors and media queries inside `@utility` and `@custom-variant`, `@import` modifiers (`prefix(tw) source(none)`), declarations using `--spacing()`, `--alpha()`, or `theme()`, and `theme()` in media queries. Misspelled at-rules such as `@tailwnd` and top-level `&` remain reported.
- **Limits**: Stylelint treats declarations directly inside Tailwind at-rules (`@variant`, `@utility`) as descriptors and skips property/value checks there (`colr: red` is not reported directly inside `@utility`, though declarations inside a nested `&:hover` block are checked as normal CSS). `color: --value(--color-*)` is still reported by `custom-property-no-missing-var-function` when the same file declares `--color-*` in `@theme`.

### CSS Modules

- **Allows**: `:global`, `:local`, `:export`, `:import()`, `composes`, and `@value` in `*.module.css`, plus arbitrary token names inside `:export` and `:import()`.
- **Limits**: If an `:export` or `:import()` token name matches a real CSS property, Stylelint validates its value against that property's syntax. Stylelint does not substitute `@value` tokens when validating declarations (`@value accent: #246` passes, but `color: accent` reports `declaration-property-value-no-unknown`; the rule stays on to catch value typos).

### Astro

- **Allows**: Parses `<style>` blocks in `*.astro` via `stylelint-config-html/astro` and `postcss-html` (installed by the preset). Supports `:global` in Astro components.
- **Limits**: Include `.astro` in the CLI glob (`**/*.{css,astro}`). CSS Modules syntax other than `:global` stays restricted to `*.module.css`.

## AI agents

The setup skill covering this package ships with `@sonsu-lee/oxlint-config`; see its [AI agents section](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md#ai-agents) for the prompt.

## Related

- [Root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

# @sonsu-lee/stylelint-config

Shared Stylelint config for CSS, CSS Modules, Tailwind CSS v4, and Astro components. Use oxfmt, and Prettier for Astro files, for formatting.

## Install

```sh
pnpm add -D stylelint @sonsu-lee/stylelint-config
```

In `stylelint.config.mjs`:

```js
export default { extends: ['@sonsu-lee/stylelint-config'] };
```

Run `pnpm exec stylelint '**/*.{css,astro}'`.

## What it catches

- The browser ignores `colr: red` and `padding: 10pixels`. Stylelint reports the unknown property and unit.
- A later `margin: 0` resets an earlier `margin-top: 8px` in the same block. Stylelint reports the shorthand override.
- A misspelled `@tailwnd` is reported, while Tailwind CSS v4 directives such as `@theme` and `@apply` are allowed.

## Astro

`.astro` files are linted through `stylelint-config-html/astro`, which parses the `<style>` block with `postcss-html`. The preset installs `postcss-html`; include `.astro` in the glob:

```sh
pnpm exec stylelint '**/*.{css,astro}'
```

## Tailwind CSS v4

- Nested selectors and media queries are allowed inside `@utility` and `@custom-variant`. A top-level `&` is still reported.
- Stylelint skips the `@import` prelude check so Tailwind imports can use modifiers such as `prefix(tw) source(none)`. It skips value validation for declarations containing `--spacing()`, `--alpha()`, or `theme()`, and allows `theme()` in media queries.
- Stylelint treats declarations directly inside Tailwind at-rules such as `@variant` and `@utility` as descriptors. It does not check them for unknown properties or invalid values, so `colr: red` and `padding: 10pixels` are not reported there. Declarations under a nested selector are checked as ordinary CSS, so `tab-size: --value(integer)` passes directly inside `@utility` but is reported inside a nested `&:hover` rule.
- `color: --value(--color-*)` is still reported by `custom-property-no-missing-var-function` when the same file declares `--color-*` in `@theme`. The rule has no exception for Tailwind functions.

## CSS Modules

The preset allows `:global`, `:local`, `:export`, `:import()`, `composes`, and `@value` in `*.module.css`. Of these, only `:global` is also allowed in `*.astro` files. Properties in `:export` and `:import()` blocks may be arbitrary token names. If a token name is also a CSS property, Stylelint still validates its value against that property's CSS syntax.

Stylelint does not substitute local or imported `@value` tokens when it validates CSS declarations. For example, `@value accent: #246` is allowed, but `color: accent` is reported by `declaration-property-value-no-unknown`. The rule stays on so it can still catch typos in CSS values.

The preset extends `stylelint-config-recommended`. It does not configure property ordering or support SCSS.

## AI agents

The setup skill, which covers this package too, ships with `@sonsu-lee/oxlint-config`. Its README has the prompt.

## Related

See the [architecture guide](../../ARCHITECTURE.md) for how the packages fit together.

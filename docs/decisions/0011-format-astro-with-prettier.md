# 0011: Format Astro files with Prettier

- Status: accepted
- Date: 2026-12-02

## Context and problem statement

[0004](0004-format-with-oxfmt.md) makes oxfmt the only formatter. oxfmt 0.75.0 does not format `.astro` files: it skips them when a directory has other supported files, and exits with `Expected at least one target file` when `.astro` files are the only target. Astro documents `prettier-plugin-astro` as its official formatter, so without a second formatter `.astro` files stay unformatted.

## Considered options

1. Leave `.astro` files unformatted
2. Format `.astro` with Prettier and every other file with oxfmt
3. Replace oxfmt with Prettier

## Decision outcome

Option 2. `pnpm format` runs oxfmt, then `prettier --write "**/*.astro"`; `pnpm format:check` runs the same checks. `prettier.config.mjs` repeats the oxfmt options that apply to JavaScript so a file does not change style when it moves between the formatters, and registers `prettier-plugin-astro`. `prettier` never runs on another file type.

## Consequences

- Good: `.astro` files are formatted by the formatter Astro documents.
- Good: the exception is one script and one config file, and a project without `.astro` files runs the same formatter as before.
- Bad: the repository has two formatters, so a formatting option that must stay in step is written twice.
- Bad: oxfmt's `sortImports` does not run on Astro frontmatter, and Prettier does not sort imports. Import order inside `.astro` frontmatter is not enforced.
- Bad: Prettier and oxfmt can disagree on details neither exposes as an option. `pnpm format:check` is the arbiter for `.astro`.

## More information

- [ADR 0004](0004-format-with-oxfmt.md)
- [Prettier for Astro](https://docs.astro.build/en/editor-setup/#prettier)

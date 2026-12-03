# @sonsu-lee/eslint-config

The preset enables three type-aware rules from [`@sonsu-lee/eslint-plugin`](../eslint-plugin/README.md) as errors: `sonsu-lee-eslint/no-ignored-rejection`, `sonsu-lee-eslint/no-query-rest-destructuring`, and `sonsu-lee-eslint/no-void-query-fn`. These rules cannot run in Oxlint. Keep `@sonsu-lee/oxlint-config` for the rest of your lint rules.

## Install

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

Install TypeScript 6 rather than 7: the typescript-eslint parser does not support TypeScript 7. The preset uses the parser's project service to read types from the `tsconfig.json` that includes each linted file.

## Use

Create `eslint.config.mjs`:

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

From the directory containing `tsconfig.json`, run `oxlint && eslint src`. Replace `src` with the source paths included in your TypeScript project. Running `eslint` without a path also picks up files like `oxlint.config.ts`, which the project service cannot lint unless a `tsconfig.json` includes them.

The preset enables the typed ESLint rules only for `.ts`, `.tsx`, `.mts`, and `.cts` files. It also parses JSX in JavaScript files and ignores `dist` and `coverage` directories.

Pass project-specific ESLint config objects to `preset()` to apply them last. A severity override for a typed rule without `files` keeps the rule scoped to TypeScript files.

Use `// oxlint-disable-next-line <rule> -- <reason>` for rules that run only in Oxlint. ESLint reports an unknown rule ID if you name an Oxlint-only rule in an `eslint-disable` comment, even though the preset turns off unused-disable reporting.

## Run ESLint from a subdirectory

If you run ESLint from a subdirectory, set `languageOptions.parserOptions.tsconfigRootDir` to the project's absolute path. When `eslint.config.mjs` sits next to `tsconfig.json`, use `import.meta.dirname`:

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset({
  languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } },
});
```

For example, from `src`, run `eslint .`.

## Astro

Oxlint does not parse `.astro` files, so their rules run in ESLint. Install ESLint 10 (the Astro plugin requires it) and the peers:

```sh
pnpm add -D eslint@10 eslint-plugin-astro astro-eslint-parser @typescript-eslint/parser @sonsu-lee/eslint-config
```

Compose the `astro` subpath after `preset()`:

```js
import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [...preset(), ...astro()];
```

- The subpath applies the plugin's `recommended` config, keeps `set:html` and inline scripts as warnings, and turns off the style and deprecated rules.
- Frontmatter always uses `@typescript-eslint/parser`. The plugin picks the parser for a `<script>` block from the project root, so keep `@typescript-eslint/parser` in the project even when `typed` is off.
- Type-aware rules run on the frontmatter by default. The tsconfig must include the `.astro` files; Astro's default `include` covers them. Pass `{ typed: false }` when the project has no tsconfig, or `{ project: './tsconfig.eslint.json' }` to name one. `astro-eslint-parser` does not support `projectService`, so it forwards `project` and temporarily parses the component as a `.tsx` file.
- A severity override for a typed rule needs `files: ['**/*.astro']` and must come after `...astro()`. `preset()` moves typed rules in its own user config onto TypeScript files, so a config without `files` never reaches `.astro`:

```js
export default [
  ...preset(),
  ...astro(),
  { files: ['**/*.astro'], rules: { 'sonsu-lee-eslint/no-ignored-rejection': 'warn' } },
];
```

- `{ a11y: true }` adds the jsx-a11y rules; install `eslint-plugin-jsx-a11y-x` first (the fork that supports ESLint 10). The subpath throws when the peer is missing instead of silently adding no rules.
- `astro check` is Astro's official type checker. It does not replace these type-aware lint rules.

## AI agents

The setup skill, which covers this package too, ships with `@sonsu-lee/oxlint-config`. Its README has the prompt.

## Related

See the [architecture guide](../../ARCHITECTURE.md) for how the packages fit together.

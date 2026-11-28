# @sonsu-lee/eslint-config

Run the `sonsu-lee-eslint` rules that need TypeScript types and cannot run in Oxlint. Keep `@sonsu-lee/oxlint-config` for the rest of your lint rules.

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

The preset enables the typed ESLint rule only for `.ts`, `.tsx`, `.mts`, and `.cts` files. It also parses JSX in JavaScript files and ignores `dist` and `coverage` directories.

Pass project-specific ESLint config objects to `preset()` to apply them last. A severity override for `sonsu-lee-eslint/no-ignored-rejection` without `files` keeps the rule scoped to TypeScript files.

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

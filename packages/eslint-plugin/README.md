# @sonsu-lee/eslint-plugin

Type-aware ESLint rules for TypeScript projects. Use [`@sonsu-lee/eslint-config`](../eslint-config/README.md) to enable these rules together, or configure the plugin directly as shown below.

## Install

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-plugin
pnpm add -D @typescript-eslint/parser
```

## Use

In `eslint.config.mjs`, register the plugin for files included in a `tsconfig.json`:

```js
import plugin from '@sonsu-lee/eslint-plugin';
import parser from '@typescript-eslint/parser';

export default [
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: { parser, parserOptions: { projectService: true } },
    plugins: { 'sonsu-lee-eslint': plugin },
    rules: {
      'sonsu-lee-eslint/no-ignored-rejection': 'error',
      'sonsu-lee-eslint/no-query-rest-destructuring': 'error',
      'sonsu-lee-eslint/no-void-query-fn': 'error',
    },
  },
];
```

## Rules

| Rule | Reports |
| --- | --- |
| [`sonsu-lee-eslint/no-ignored-rejection`](docs/rules/no-ignored-rejection.md) | Empty rejection handlers and discarded `undefined` or `null` fallbacks. |
| [`sonsu-lee-eslint/no-query-rest-destructuring`](docs/rules/no-query-rest-destructuring.md) | Object rest destructuring of a TanStack Query result. |
| [`sonsu-lee-eslint/no-void-query-fn`](docs/rules/no-void-query-fn.md) | TanStack Query functions that resolve with `void` or `undefined`. |

## Related

See the [architecture guide](../../ARCHITECTURE.md) for how the packages fit together.

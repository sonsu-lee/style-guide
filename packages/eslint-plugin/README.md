# @sonsu-lee/eslint-plugin

Type-aware custom ESLint rules for TypeScript projects. Most projects should install [`@sonsu-lee/eslint-config`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-config/README.md), which wires up the parser and enables all three rules together.

## Install

```sh
pnpm add -D eslint typescript@6 @typescript-eslint/parser @sonsu-lee/eslint-plugin
```

Use TypeScript 6 rather than 7 because `@typescript-eslint/parser` does not support TypeScript 7.

## Usage

Register the plugin for TypeScript files included in a `tsconfig.json`:

```js
// eslint.config.mjs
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

| Rule | What it catches | Default in preset |
| --- | --- | --- |
| [`no-ignored-rejection`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/docs/rules/no-ignored-rejection.md) | Empty rejection handlers and discarded `undefined` or `null` fallbacks | `error` (`@sonsu-lee/eslint-config`) |
| [`no-query-rest-destructuring`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/docs/rules/no-query-rest-destructuring.md) | Object rest destructuring on a TanStack Query result | `error` (`@sonsu-lee/eslint-config`) |
| [`no-void-query-fn`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/docs/rules/no-void-query-fn.md) | TanStack Query functions resolving to `void` or `undefined` | `error` (`@sonsu-lee/eslint-config`) |

## Related

- [`@sonsu-lee/eslint-config`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-config/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

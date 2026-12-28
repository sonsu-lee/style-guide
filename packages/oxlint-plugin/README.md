# @sonsu-lee/oxlint-plugin

Custom AST lint rules for Oxlint, also usable in ESLint via `eslintCompatPlugin`. Most projects should install [`@sonsu-lee/oxlint-config`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md), which registers this plugin and configures each rule automatically.

Every rule here relies only on the AST and scope analysis. Rules that need TypeScript type information live in [`@sonsu-lee/eslint-plugin`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/README.md).

## Install

```sh
pnpm add -D oxlint @sonsu-lee/oxlint-plugin
```

## Usage

### Oxlint

```ts
// oxlint.config.mts
import { defineConfig } from 'oxlint';

export default defineConfig({
  jsPlugins: [{ name: 'sonsu-lee', specifier: '@sonsu-lee/oxlint-plugin' }],
  rules: { 'sonsu-lee/no-double-assertion': 'error' },
});
```

Register the plugin with `name: 'sonsu-lee'` (without an explicit name, Oxlint derives `@sonsu-lee`). Under Yarn PnP, resolve the path with `specifier: import.meta.resolve('@sonsu-lee/oxlint-plugin')`.

### ESLint

```sh
pnpm add -D eslint typescript@6 @typescript-eslint/parser @sonsu-lee/oxlint-plugin
```

Use TypeScript 6 rather than 7 because `@typescript-eslint/parser` does not support TypeScript 7. You do not need `projectService` since these rules only inspect the AST.

```js
// eslint.config.mjs
import plugin from '@sonsu-lee/oxlint-plugin';
import parser from '@typescript-eslint/parser';

export default [
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'sonsu-lee': plugin },
    rules: { 'sonsu-lee/prefer-named-conditions': 'warn' },
  },
];
```

## Rules

| Rule | What it catches | Default in preset |
| --- | --- | --- |
| [`no-double-assertion`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-double-assertion.md) | Chained type assertions such as `value as unknown as Foo` | `error` (`base`) |
| [`prefer-named-conditions`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/prefer-named-conditions.md) | Mixed boolean operators, inline callbacks, and dense unnamed predicates | `warn` (`base`) |
| [`require-effect-reason`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-effect-reason.md) | React Effect calls missing a `// effect:` synchronization reason | `error` (`react`) |
| [`no-unchecked-fetch`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-unchecked-fetch.md) | Reading a `fetch` response body without checking `ok` or `status` | `warn` (`server`) |
| [`no-query-data-mutation`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-query-data-mutation.md) | Mutating cached data from a TanStack Query hook or `QueryClient` | `error` (`tanstackQuery`) |
| [`no-query-import-alias`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-query-import-alias.md) | Aliasing, namespace-importing, or re-exporting TanStack Query APIs | `error` (`tanstackQuery`) |
| [`no-router-import-alias`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-router-import-alias.md) | Aliasing, namespace-importing, or re-exporting TanStack Router APIs | `error` (`tanstackRouter`) |
| [`no-action-only-route`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-action-only-route.md) | React Router route modules that export only an action (breaking `GET`) | `error` (`reactRouter`) |
| [`no-misnamed-route-export`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-misnamed-route-export.md) | Route exports whose names look like typos of React Router exports | `warn` (`reactRouter`) |
| [`no-machine-in-render`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-machine-in-render.md) | Creating an XState machine or actor directly during render | `error` (`xstate`) |
| [`no-machine-context-mutation`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-machine-context-mutation.md) | Mutating XState machine context directly inside actions | `error` (`xstate`) |
| [`no-unstable-actor-selector`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-unstable-actor-selector.md) | XState selectors returning fresh objects or arrays without a comparator | `warn` (`xstate`) |
| [`prefer-machine-setup`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/prefer-machine-setup.md) | Bare `createMachine` calls without `setup` | `warn` (`xstate`) |
| [`require-invoke-on-error`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-invoke-on-error.md) | XState invokes with `onDone` but no `onError` transition | `warn` (`xstate`) |
| [`no-panda-class-conflict`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-panda-class-conflict.md) | Joined Panda CSS class names that set the same property | `error` (`panda`) |

## Related

- [`@sonsu-lee/oxlint-config`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

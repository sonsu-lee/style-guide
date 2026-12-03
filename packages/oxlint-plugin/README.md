# @sonsu-lee/oxlint-plugin

Custom lint rules for Oxlint, also usable from ESLint.

The plugin is wrapped with `eslintCompatPlugin`, so the same rules run in Oxlint and ESLint. Rules use only the AST and scope analysis; rules that need TypeScript type information do not belong here.

## Install

Most projects should use [`@sonsu-lee/oxlint-config`](../oxlint-config), which registers this plugin. To use the plugin on its own:

```sh
pnpm add -D oxlint @sonsu-lee/oxlint-plugin
```

## Usage

```ts
// oxlint.config.ts
import { defineConfig } from 'oxlint';

export default defineConfig({
  jsPlugins: [{ name: 'sonsu-lee', specifier: '@sonsu-lee/oxlint-plugin' }],
  rules: { 'sonsu-lee/no-double-assertion': 'error' },
});
```

Register the plugin with `name: "sonsu-lee"`. Without an alias, Oxlint derives the namespace `@sonsu-lee` from the scoped package name.

With Yarn PnP, Oxlint cannot resolve a plugin by package name. Pass the resolved URL instead: `specifier: import.meta.resolve('@sonsu-lee/oxlint-plugin')`.

To use the plugin with ESLint, install it with ESLint and the TypeScript parser:

```sh
pnpm add -D eslint typescript@6 @typescript-eslint/parser @sonsu-lee/oxlint-plugin
```

Install TypeScript 6 rather than 7: the typescript-eslint parser does not support TypeScript 7.

In `eslint.config.mjs`, register the plugin for JavaScript and TypeScript files, including JSX:

```js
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

These rules read only the AST, so `projectService` is not needed.

## Rules

| Rule | Description |
| --- | --- |
| [no-double-assertion](docs/rules/no-double-assertion.md) | Disallow chaining type assertions, such as `value as unknown as Foo` |
| [prefer-named-conditions](docs/rules/prefer-named-conditions.md) | Review mixed operators, inline callbacks, and groups of unnamed predicates |
| [require-effect-reason](docs/rules/require-effect-reason.md) | Require a synchronization reason on React Effect calls |
| [no-machine-context-mutation](docs/rules/no-machine-context-mutation.md) | Report writes to machine context and calls by mutator name, regardless of receiver type |
| [no-machine-in-render](docs/rules/no-machine-in-render.md) | Report machine or actor creation directly during render |
| [no-query-data-mutation](docs/rules/no-query-data-mutation.md) | Report writes to data returned by a TanStack Query hook |
| [no-unchecked-fetch](docs/rules/no-unchecked-fetch.md) | Report reading a fetch response body without checking its status |
| [no-query-import-alias](docs/rules/no-query-import-alias.md) | Disallow aliasing, namespace-importing, or re-exporting TanStack Query APIs |
| [no-router-import-alias](docs/rules/no-router-import-alias.md) | Disallow aliasing, namespace-importing, or re-exporting TanStack Router APIs |
| [no-action-only-route](docs/rules/no-action-only-route.md) | Disallow a route module that exports only an action |
| [no-misnamed-route-export](docs/rules/no-misnamed-route-export.md) | Report a route export that is a near miss for an export React Router reads |
| [no-unstable-actor-selector](docs/rules/no-unstable-actor-selector.md) | Review object or array selectors without a comparator |
| [prefer-machine-setup](docs/rules/prefer-machine-setup.md) | Review bare `createMachine` calls |
| [require-invoke-on-error](docs/rules/require-invoke-on-error.md) | Review invokes with a success transition but no failure transition |

## Contributing

See [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Related

See the [architecture guide](../../ARCHITECTURE.md) for how the packages fit together.

## License

[MIT](LICENSE) © Sonsu Lee

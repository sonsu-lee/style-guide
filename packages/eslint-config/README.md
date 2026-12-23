# @sonsu-lee/eslint-config

An ESLint flat config for the narrow layer Oxlint cannot run on its own: type-aware custom rules (via [`@sonsu-lee/eslint-plugin`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/README.md)) and Astro components. Pair it with [`@sonsu-lee/oxlint-config`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md) for everything else.

## Install

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

Use TypeScript 6 rather than 7 because `@typescript-eslint/parser` does not support TypeScript 7. The preset enables `projectService` to read type information from the `tsconfig.json` that covers each linted file.

## Usage

```js
// eslint.config.mjs
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

Run ESLint from the directory containing `tsconfig.json`, pointing it at the source paths your tsconfig covers:

```sh
pnpm exec oxlint && pnpm exec eslint src
```

`oxlint.config.ts` and `oxlint.config.mts` are ignored by default, but running bare `eslint` still picks up other root TypeScript configs (such as `vite.config.ts` or `vitest.config.ts`), which fail type-aware linting unless they are included in a `tsconfig.json`.

- **Scope**: Typed custom rules run on `.ts`, `.tsx`, `.mts`, and `.cts` files. The preset also parses JSX in JS and JSX files and ignores `dist`, `coverage`, and `oxlint.config.{ts,mts}`.
- **Customizing**: Pass extra flat config objects to `preset(...configs)` to apply them last. If you override the severity of a typed rule without specifying `files`, the override stays scoped to TypeScript files.
- **Subdirectory runs**: Set `languageOptions.parserOptions.tsconfigRootDir` when invoking ESLint from a subdirectory:

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset({
  languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } },
});
```

- **Severities and suppressions**: All bundled typed rules are `error` (fix before merging), while Astro review signals are `warn` and do not fail lint (avoid passing `--max-warnings 0`). When suppressing a rule inline, name it and include the reason on the same line (`// eslint-disable-next-line <rule> -- <reason>`). Keep Oxlint-only rules on `// oxlint-disable-next-line <rule> -- <reason>`, since ESLint reports unknown rule IDs if an Oxlint rule appears in an `eslint-disable` comment.

## Rules

All three rules from `@sonsu-lee/eslint-plugin` are enabled as `error`. Each guards against a runtime failure that syntax-only AST rules cannot detect reliably.

### `sonsu-lee-eslint/no-ignored-rejection`

Catches empty rejection handlers and discarded `undefined` or `null` fallbacks that silently swallow failures, such as a cache warmup failing while the caller still marks the region ready.

```ts
// Reported
await warmCache(region).catch(() => {});

// Allowed
const cached = await readCache(key).catch(() => undefined);
return cached ?? loadFromDatabase(key);
```

**Limits**: Does not trace handlers passed by reference or judge whether a log statement counts as adequate recovery.

### `sonsu-lee-eslint/no-query-rest-destructuring`

Prevents object rest destructuring on query results (`const { data, ...rest } = useQuery(...)`), which subscribes a component to every field on the result and triggers unnecessary re-renders. Using TypeScript types avoids the upstream TanStack Query rule's false positive on copied `useQueries` arrays (#12419).

**Limits**: Requires TypeScript type information; untyped JavaScript files are not checked.

### `sonsu-lee-eslint/no-void-query-fn`

Catches `queryFn` callbacks that resolve to `undefined`, which TanStack Query treats as a failed query. No suppression is approved for this rule.

**Limits**: Requires TypeScript type information from a `tsconfig.json`.

## Astro

Oxlint does not parse `.astro` files (`@sonsu-lee/oxlint-config` ignores `**/*.astro`), so Astro component linting lives in `@sonsu-lee/eslint-config/astro`.

Install ESLint 10 (required by `eslint-plugin-astro`) and the Astro peer packages:

```sh
pnpm add -D eslint@10 eslint-plugin-astro astro-eslint-parser @typescript-eslint/parser @sonsu-lee/eslint-config
```

Compose `astro()` after `preset()`:

```js
import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [...preset(), ...astro()];
```

### `astro(options?)`

| Option | Default | Rationale |
| --- | --- | --- |
| `typed` | `true` | Runs the three typed custom rules on `.astro` frontmatter. Requires a tsconfig covering `.astro` (Astro's default `include` does). Pass `false` if the project has no tsconfig. |
| `project` | `true` | Passed through to `astro-eslint-parser`, which does not support `projectService`. Supply a path such as `'./tsconfig.eslint.json'` to target a specific tsconfig. |
| `a11y` | `false` | Adds `jsx-a11y-recommended` rules. Requires `eslint-plugin-jsx-a11y-x` (ESLint 10 fork) and throws if the peer is missing instead of silently skipping rules. |

- **Rules & severity**: Applies `eslint-plugin-astro`'s `recommended` config, keeps `astro/no-set-html-directive` and `astro/no-unsafe-inline-scripts` as `warn` (since trusted HTML or CSP-allowed scripts depend on context), and turns off stylistic and deprecated Astro rules.
- **Parser & `<script>` blocks**: Frontmatter always uses `@typescript-eslint/parser`, and the plugin resolves the `<script>` parser from the project root, so keep `@typescript-eslint/parser` installed even with `{ typed: false }`. Virtual `*.astro/*.ts` script files stay excluded from `projectService` so typed rules do not fail on them.
- **Overriding typed rules in `.astro`**: Because `preset()` scopes its overrides to TypeScript files, an `.astro` override must declare `files: ['**/*.astro']` and come after `...astro()`:

```js
export default [
  ...preset(),
  ...astro(),
  { files: ['**/*.astro'], rules: { 'sonsu-lee-eslint/no-ignored-rejection': 'warn' } },
];
```

Note that `astro check` does not replace these lint rules.

## AI agents

The shared setup skill lives in `@sonsu-lee/oxlint-config`. Follow its [AI agents instructions](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md#ai-agents) to configure this package alongside Oxlint.

## Related

- [Root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Lint exceptions](https://github.com/sonsu-lee/style-guide/blob/main/docs/reference/lint-exceptions.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

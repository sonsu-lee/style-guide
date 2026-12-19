# @sonsu-lee/eslint-config

ESLint flat config for type-aware custom rules that Oxlint JS plugins cannot run, plus Astro component linting. Bundles [`@sonsu-lee/eslint-plugin`](https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/README.md). Keep [`@sonsu-lee/oxlint-config`](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md) for all other lint rules. For the overall harness philosophy, see the [root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md).

## Install

```sh
pnpm add -D eslint typescript@6 @sonsu-lee/eslint-config
```

Install TypeScript 6 rather than 7: `@typescript-eslint/parser` does not support TypeScript 7. The preset uses `projectService` to read types from the `tsconfig.json` that includes each linted file.

## Usage

```js
// eslint.config.mjs
import { preset } from '@sonsu-lee/eslint-config';

export default preset();
```

Run ESLint from the directory containing `tsconfig.json` against the paths your tsconfig covers:

```sh
pnpm exec oxlint && pnpm exec eslint src
```

Running bare `eslint` also scans root config files such as `oxlint.config.ts`, which fail type-aware linting unless included in a `tsconfig.json`.

- **Scope**: Typed custom rules run on `.ts`, `.tsx`, `.mts`, and `.cts` files. The preset also parses JSX in JS files and ignores `dist` and `coverage`.
- **Customizing**: Pass project-specific flat config objects to `preset(...configs)` to apply them last. A severity override for a typed rule without `files` stays scoped to TypeScript files.
- **Subdirectory runs**: Set `languageOptions.parserOptions.tsconfigRootDir` when invoking ESLint from a subdirectory:

```js
import { preset } from '@sonsu-lee/eslint-config';

export default preset({
  languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } },
});
```

- **Severities and suppressions**: All bundled typed rules are `error` (fix before merging); Astro review signals are `warn` and do not fail lint (do not pass `--max-warnings 0`). Name the rule and give the reason on the same line (`// eslint-disable-next-line <rule> -- <reason>`). Use `// oxlint-disable-next-line <rule> -- <reason>` for Oxlint-only rules—ESLint reports unknown rule IDs if an Oxlint rule appears in an `eslint-disable` comment.

## Rules

All three rules from `@sonsu-lee/eslint-plugin` are enabled as `error` because they prevent runtime failures that syntax-only AST rules cannot distinguish reliably.

### `sonsu-lee-eslint/no-ignored-rejection`

- **Why**: Empty rejection handlers and discarded `undefined`/`null` fallbacks silently swallow failures (for example, cache warmup fails while the caller still marks the region ready).

```ts
// Reported
await warmCache(region).catch(() => {});

// Allowed
const cached = await readCache(key).catch(() => undefined);
return cached ?? loadFromDatabase(key);
```

- **Limits**: Does not trace handlers passed by reference or judge whether a log message counts as adequate recovery.

### `sonsu-lee-eslint/no-query-rest-destructuring`

- **Why**: Object rest destructuring (`const { data, ...rest } = useQuery(...)`) subscribes a component to every field on the query result and triggers unnecessary renders. Implemented with TypeScript types to avoid the upstream TanStack Query rule's false positive on copied `useQueries` arrays (#12419).
- **Limits**: Requires TypeScript type information; JavaScript files without types are not checked.

### `sonsu-lee-eslint/no-void-query-fn`

- **Why**: TanStack Query treats a `queryFn` that resolves to `undefined` as a failed query. No suppression is approved for this rule.
- **Limits**: Requires TypeScript type information from a `tsconfig.json`.

## Astro

Oxlint does not parse `.astro` files (`@sonsu-lee/oxlint-config` ignores `**/*.astro`), so Astro rules run here through `@sonsu-lee/eslint-config/astro`.

Install ESLint 10 (required by `eslint-plugin-astro`) and the Astro peers:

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
| `typed` | `true` | Runs the three typed custom rules on `.astro` frontmatter. Requires a tsconfig covering `.astro` (Astro's default `include` does). Pass `false` when the project has no tsconfig. |
| `project` | `true` | Forwarded to `astro-eslint-parser` because it does not support `projectService`. Pass a path such as `'./tsconfig.eslint.json'` to target a specific tsconfig. |
| `a11y` | `false` | Adds `jsx-a11y-recommended` rules. Requires `eslint-plugin-jsx-a11y-x` (ESLint 10 fork) and throws if the peer is missing instead of silently adding no rules. |

- **Rules & severity**: Applies `eslint-plugin-astro`'s `recommended` config, keeps `astro/no-set-html-directive` and `astro/no-unsafe-inline-scripts` as `warn` (context-dependent for trusted HTML or CSP-allowed scripts), and turns off stylistic and deprecated Astro rules.
- **Parser & `<script>` blocks**: Frontmatter always uses `@typescript-eslint/parser`, and the plugin resolves the `<script>` parser from the project root, so keep `@typescript-eslint/parser` installed even with `{ typed: false }`. Virtual `*.astro/*.ts` script files stay outside `projectService` so typed rules do not fail on them.
- **Overriding typed rules in `.astro`**: `preset()` scopes its overrides to TypeScript files, so an `.astro` override must specify `files: ['**/*.astro']` and come after `...astro()`:

```js
export default [
  ...preset(),
  ...astro(),
  { files: ['**/*.astro'], rules: { 'sonsu-lee-eslint/no-ignored-rejection': 'warn' } },
];
```

- **`astro check`**: Astro's type checker does not replace these lint rules.

## AI agents

The setup skill covering this package ships with `@sonsu-lee/oxlint-config`; see its [AI agents section](https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-config/README.md#ai-agents) for the prompt.

## Related

- [Root README](https://github.com/sonsu-lee/style-guide/blob/main/README.md)
- [Architecture & rule policy](https://github.com/sonsu-lee/style-guide/blob/main/ARCHITECTURE.md)
- [Lint exceptions](https://github.com/sonsu-lee/style-guide/blob/main/docs/reference/lint-exceptions.md)
- [Contributing](https://github.com/sonsu-lee/style-guide/blob/main/CONTRIBUTING.md)

## License

[MIT](https://github.com/sonsu-lee/style-guide/blob/main/LICENSE) © Sonsu Lee

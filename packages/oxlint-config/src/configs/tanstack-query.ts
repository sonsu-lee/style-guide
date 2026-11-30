import type { OxlintConfig } from 'oxlint';

// Built only when selected: the plugin is an optional peer dependency, and resolving it fails in
// projects that do not use TanStack Query.
export function tanstackQuery(): OxlintConfig {
  let specifier: string;
  try {
    // A file:// URL, for the reason given in base.ts.
    specifier = import.meta.resolve('@tanstack/eslint-plugin-query');
  } catch (error) {
    throw new Error('tanstackQuery needs @tanstack/eslint-plugin-query, but it is not installed.', {
      cause: error,
    });
  }
  return {
    plugins: [],
    jsPlugins: [{ name: '@tanstack/query', specifier }],
    rules: {
      // A query key that leaves out a value the query function reads makes different data share
      // one cache entry.
      '@tanstack/query/exhaustive-deps': 'error',
      // A client created during render replaces the cache on every render.
      '@tanstack/query/stable-query-client': 'error',
      // A query result is not referentially stable; put its fields in a hook dependency array.
      '@tanstack/query/no-unstable-deps': 'error',
      // The upstream rule treats a copied useQueries array as one result (#12419). The typed
      // sonsu-lee-eslint/no-query-rest-destructuring covers object rest in TypeScript files when
      // the project runs ESLint with @sonsu-lee/eslint-config.
      '@tanstack/query/no-rest-destructuring': 'off',
      // The Query Options API keeps queryKey and queryFn together.
      '@tanstack/query/prefer-query-options': 'error',
      // Cached data is shared with every reader; an in-place write skips the cache notification.
      'sonsu-lee/no-query-data-mutation': 'error',
      // Property order drives TypeScript inference for the page and mutation callbacks.
      '@tanstack/query/infinite-query-property-order': 'error',
      '@tanstack/query/mutation-property-order': 'error',
      // TanStack Query rules find a hook or client by its imported name. An alias, a namespace,
      // or a re-export hides the call, so the profile keeps the imports under their own names.
      'sonsu-lee/no-query-import-alias': 'error',
    },
  };
}

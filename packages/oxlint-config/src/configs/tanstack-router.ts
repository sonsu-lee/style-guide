import type { OxlintConfig } from 'oxlint';

// Built only when selected: the plugin is an optional peer dependency, and resolving it fails in
// projects that do not use TanStack Router.
export function tanstackRouter(): OxlintConfig {
  let specifier: string;
  try {
    // A file:// URL, for the reason given in base.ts.
    specifier = import.meta.resolve('@tanstack/eslint-plugin-router');
  } catch (error) {
    throw new Error(
      'tanstackRouter needs @tanstack/eslint-plugin-router, but it is not installed.',
      { cause: error },
    );
  }
  return {
    plugins: [],
    jsPlugins: [{ name: '@tanstack/router', specifier }],
    rules: {
      // Inference-sensitive properties must come before the ones that read their types.
      '@tanstack/router/create-route-property-order': 'warn',
      // A path parameter that is not a JavaScript identifier cannot be read from `params`.
      '@tanstack/router/route-param-names': 'error',
      // The Router rules find route creators by imported name; an alias hides the call.
      'sonsu-lee/no-router-import-alias': 'error',
    },
  };
}

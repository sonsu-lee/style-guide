import type { OxlintConfig } from 'oxlint';

// Built only when selected: the plugin is an optional peer dependency, and it fails to load in
// projects without a Panda config.
export function panda(): OxlintConfig {
  let specifier: string;
  try {
    // A file:// URL, for the reason given in base.ts. The plugin for Panda v1 has no Oxlint entry.
    specifier = import.meta.resolve('@pandacss/eslint-plugin/oxlint');
  } catch (error) {
    throw new Error(
      'panda needs @pandacss/eslint-plugin 2.6.0 or later, but it is not installed.',
      { cause: error },
    );
  }
  return {
    plugins: [],
    jsPlugins: [{ name: '@pandacss', specifier }],
    rules: {
      // The theme has no such token.
      '@pandacss/no-invalid-token-paths': 'error',
      // Panda emits a selector without `&` as a CSS property, so its styles never apply.
      '@pandacss/no-invalid-nesting': 'error',
      // Joined atomic classes do not merge, so the stylesheet order picks the winning value.
      'sonsu-lee/no-panda-class-conflict': 'error',
      // Panda generates no CSS for a file outside `include`. A warning here, not upstream's error:
      // it also reports files that only call `token()` or render another library's components, and
      // an inline comment cannot turn it off.
      '@pandacss/file-not-included': 'warn',
      // Panda generates no CSS for a value it cannot read at build time. The rule also reports
      // documented code such as `css(recipe.raw(), styles)`.
      '@pandacss/no-dynamic-styling': 'warn',
      // Compiler diagnostics, such as an unknown condition name. They include the order of two
      // conditions, even when the conditions never match the same element.
      '@pandacss/extraction-diagnostics': 'warn',
      // The plain token name is enough, and `token()` can write a raw value that a theme change
      // does not reach.
      '@pandacss/no-unsafe-token-fn-usage': 'warn',
      // extraction-diagnostics already reports a deprecated utility.
      '@pandacss/no-deprecated': ['warn', { kinds: ['tokens', 'recipes', 'patterns'] }],
      // `debug: true` draws `!important` outlines on the element and its children.
      '@pandacss/no-debug': 'warn',
      // The only rule here that reports a color name that does not exist, such as `red.1000`. It
      // also reports `background` values that are not colors, such as `url(/hero.png)`.
      '@pandacss/prefer-token': ['warn', { categories: ['colors'] }],
      // `!important` reverses the layer order, so it still loses to one in a config recipe. A later
      // object in the same css() call overrides a value without it.
      '@pandacss/no-important': 'warn',
      // The style depends on the markup around the element.
      '@pandacss/no-descendant-selectors': 'warn',
      // The token rules overlap on purpose. A missing or deprecated token can get two reports, such
      // as `{colors.ghost}` from no-invalid-token-paths and prefer-token. Each rule also reports
      // code that the other misses, and no option separates them.
      //
      // Left out, and not listed as 'off' because loading fails when the installed plugin does not
      // have a listed rule:
      // - sort-properties (since 2.8.0): ordering is the formatter's job.
      // - no-shorthand-longhand-mix: Panda orders the declarations itself, whatever the source order.
      // - no-primitive-token, prefer-text-style, no-margin-properties, no-physical-properties, and
      //   consistent-property-style: choices of a design system or a team.
    },
  };
}

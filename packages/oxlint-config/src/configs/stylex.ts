import type { OxlintConfig } from 'oxlint';

// Built only when selected: the plugin is an optional peer dependency, and resolving it fails in
// projects that do not use StyleX.
export function stylex(): OxlintConfig {
  let specifier: string;
  try {
    // A file:// URL, for the reason given in base.ts.
    specifier = import.meta.resolve('@stylexjs/eslint-plugin');
  } catch (error) {
    throw new Error('stylex needs @stylexjs/eslint-plugin, but it is not installed.', {
      cause: error,
    });
  }
  return {
    plugins: [],
    jsPlugins: [{ name: 'stylex', specifier }],
    rules: {
      // StyleX drops a property or value it cannot compile, so the declaration does nothing.
      'stylex/valid-styles': 'error',
      // StyleX has no multi-value shorthand: `padding: '10px 20px'` compiles to nothing.
      'stylex/valid-shorthands': 'error',
      // `className` or `style` next to a `stylex.props()` spread fights the compiled class.
      'stylex/no-conflicting-props': 'error',
      // A key or value outside the set that StyleX supports.
      'stylex/no-nonstandard-styles': 'error',
      // The media query and pseudo-class syntax that StyleX replaced.
      'stylex/no-legacy-contextual-styles': 'error',
      // A style object that nothing references is dead code.
      'stylex/no-unused': 'error',
      // Reports the browser support of `stylex.when.*`, not a defect: the project decides.
      'stylex/no-lookahead-selectors': 'warn',
      // Ordering is the formatter's job, and the compiled output does not depend on it.
      'stylex/sort-keys': 'off',
      // Requires every StyleX value to live in a `*.stylex.js` file, which is a project layout
      // choice, and its options name the imports to track.
      'stylex/enforce-extension': 'off',
    },
  };
}

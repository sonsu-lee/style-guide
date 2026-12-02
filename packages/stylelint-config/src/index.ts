import { createRequire } from 'node:module';

import type { Config } from 'stylelint';

const require = createRequire(import.meta.url);
// Stylelint resolves a bare `customSyntax` from its own location, not this package's, so pass the
// resolved path of the dependency this preset installs.
const postcssHtml = require.resolve('postcss-html');

const tailwindAtRules = [
  'theme',
  'source',
  'utility',
  'variant',
  'custom-variant',
  'apply',
  'reference',
  'config',
  'plugin',
];

const tailwindNestingAtRules = ['utility', 'custom-variant'];

const config: Config = {
  extends: ['stylelint-config-recommended', 'stylelint-config-html/astro'],
  rules: {
    // Keep recommended's @media exception and skip Tailwind's @import modifiers and @apply utilities.
    'at-rule-prelude-no-invalid': [true, { ignoreAtRules: ['media', 'import', 'apply'] }],
    // Tailwind CSS v4 directives.
    'at-rule-no-unknown': [true, { ignoreAtRules: tailwindAtRules }],
    'nesting-selector-no-missing-scoping-root': [true, { ignoreAtRules: tailwindNestingAtRules }],
    'no-invalid-position-declaration': [true, { ignoreAtRules: tailwindNestingAtRules }],
    'declaration-property-value-no-unknown': [
      true,
      { ignoreProperties: { '/.*/': [/(?:^|[^\w-])(?:--spacing|--alpha|theme)\(/u] } },
    ],
    'media-query-no-invalid': [true, { ignoreFunctions: ['theme'] }],
  },
  overrides: [
    {
      // CSS Modules syntax.
      files: ['**/*.module.css'],
      rules: {
        'selector-pseudo-class-no-unknown': [
          true,
          { ignorePseudoClasses: ['global', 'local', 'export', 'import'] },
        ],
        'property-no-unknown': [
          true,
          { ignoreProperties: ['composes'], ignoreSelectors: [':export', /^:import\([\s\S]*\)$/u] },
        ],
        'at-rule-no-unknown': [true, { ignoreAtRules: [...tailwindAtRules, 'value'] }],
      },
    },
    {
      // Astro's documented scoped/global mix; `:global()` is not in Stylelint's pseudo-class list.
      files: ['*.astro', '**/*.astro'],
      customSyntax: postcssHtml,
      rules: {
        'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],
      },
    },
  ],
};

export default config;

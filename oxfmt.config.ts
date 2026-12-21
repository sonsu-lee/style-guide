import { defineConfig } from 'oxfmt';

// Every option that affects files in this repository is set, defaults included,
// so upgrading oxfmt cannot change the output through a changed default.
export default defineConfig({
  // Differs from the oxfmt defaults.
  singleQuote: true,
  // Never hard-wrap Markdown prose; tables wider than printWidth stay compact instead of padded.
  proseWrap: 'never',
  sortImports: {
    groups: [
      'builtin',
      'external',
      ['internal', 'subpath'],
      ['parent', 'sibling', 'index'],
      'style',
      'unknown',
    ],
    newlinesBetween: true,
    order: 'asc',
    ignoreCase: true,
    internalPattern: ['~/', '@/', '#'],
    customGroups: [],
    partitionByNewline: false,
    partitionByComment: false,
    sortSideEffects: false,
  },

  // oxfmt 0.83.0 defaults.
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  endOfLine: 'lf',
  insertFinalNewline: true,
  semi: true,
  quoteProps: 'as-needed',
  jsxSingleQuote: false,
  trailingComma: 'all',
  bracketSpacing: true,
  bracketSameLine: false,
  singleAttributePerLine: false,
  arrowParens: 'always',
  objectWrap: 'preserve',
  experimentalOperatorPosition: 'end',
  embeddedLanguageFormatting: 'auto',
  jsdoc: false,
  sortPackageJson: { sortScripts: false },
  sortTailwindcss: false,
  // Despite its description, this also changes `.astro` output under `compressHTML: 'jsx'`
  // (docs/reference/oxlint-constraints.md).
  htmlWhitespaceSensitivity: 'css',
  // An object also enables Astro code blocks in MDX, which need `@astrojs/compiler-rs`;
  // the repository has no MDX files. `allowShorthand` stays unset: unset keeps the written form.
  astro: { compressHTML: 'jsx', skipFrontmatter: false },
});

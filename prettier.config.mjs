// Astro files only: oxfmt formats every other file. Repeat the oxfmt options that apply to
// JavaScript so a file does not change style when it moves between the two formatters.
export default {
  plugins: ['prettier-plugin-astro'],
  overrides: [{ files: '*.astro', options: { parser: 'astro' } }],
  singleQuote: true,
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  endOfLine: 'lf',
  semi: true,
  quoteProps: 'as-needed',
  trailingComma: 'all',
  bracketSpacing: true,
  arrowParens: 'always',
  objectWrap: 'preserve',
  embeddedLanguageFormatting: 'auto',
};

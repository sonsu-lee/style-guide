import plugin from '@sonsu-lee/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import * as astroParser from 'astro-eslint-parser';
import type { Linter } from 'eslint';
import astroPlugin from 'eslint-plugin-astro';

import { a11yRuleNames } from './a11y.ts';
import { typedRuleNames, typedRules } from './typed-rules.ts';

export interface AstroOptions {
  /** Type-aware rules for frontmatter. Default `true`; needs a tsconfig that includes the component. */
  typed?: boolean;
  /** tsconfig path, or `true` for the nearest one. Default `true`. */
  project?: string | true;
  /** Add the jsx-a11y rules; needs eslint-plugin-jsx-a11y-x. */
  a11y?: boolean;
}

const astroFiles = ['**/*.astro'];

const astroRules: NonNullable<Linter.Config['rules']> = {
  // Trusted content can need raw HTML, so the finding needs review.
  'astro/no-set-html-directive': 'warn',
  'astro/no-unsafe-inline-scripts': 'warn',
  // Not in `recommended`, and each is a style or layout choice.
  'astro/no-set-text-directive': 'off',
  'astro/no-unused-css-selector': 'off',
  'astro/prefer-class-list-directive': 'off',
  'astro/prefer-object-class-list': 'off',
  'astro/prefer-split-class-list': 'off',
  'astro/sort-attributes': 'off',
  'astro/semi': 'off',
  // Deprecated upstream.
  'astro/no-omitted-end-tags': 'off',
  'astro/valid-compile': 'off',
};

function a11yConfigs(): Linter.Config[] {
  const configs = astroPlugin.configs['jsx-a11y-recommended'];
  // Without the peer the plugin exposes base configs but no a11y rule, so the option would
  // silently do nothing.
  if (a11yRuleNames(configs).length === 0) {
    throw new Error('a11y needs eslint-plugin-jsx-a11y-x, but it is not installed.');
  }
  return configs;
}

function parserConfig(typed: boolean, project: string | true): Linter.Config {
  // `astro-eslint-parser` does not support `projectService`; it forwards `project` to the
  // TypeScript parser and temporarily parses the component as a `.tsx` file. The plugin picks the
  // `<script>` parser from the project root, so the project installs a TS parser too.
  const parserOptions: Linter.ParserOptions = {
    parser: tsParser,
    extraFileExtensions: ['.astro'],
    // A consumer may pass a projectService object to `preset()`; it must not reach this parser.
    projectService: false,
  };
  if (typed) parserOptions.project = project;
  return {
    name: 'sonsu-lee/astro/parser',
    files: astroFiles,
    languageOptions: { parser: astroParser, parserOptions },
  };
}

/**
 * ESLint config for Astro components. Oxlint cannot parse `.astro`, so these rules run only in
 * ESLint. Compose the result after `preset()`.
 */
export function astro(options: AstroOptions = {}): Linter.Config[] {
  const { typed = true, project = true, a11y = false } = options;
  const configs: Linter.Config[] = [...astroPlugin.configs.recommended];
  if (a11y) configs.push(...a11yConfigs());
  const own: Linter.Config[] = [
    { name: 'sonsu-lee/astro/rules', files: astroFiles, rules: astroRules },
    parserConfig(typed, project),
    {
      // `<script>` blocks become virtual `*.astro/*.ts` files outside the tsconfig. `preset()`'s
      // typed entry matches them, so turn off its project service and typed rules for them.
      name: 'sonsu-lee/astro/scripts',
      files: ['**/*.astro/*.ts'],
      languageOptions: { parserOptions: { projectService: false } },
      rules: Object.fromEntries(typedRuleNames.map((rule) => [rule, 'off'])),
    },
  ];
  if (typed) {
    own.push({
      name: 'sonsu-lee/astro/typed',
      files: astroFiles,
      plugins: { 'sonsu-lee-eslint': plugin },
      rules: typedRules,
    });
  }
  return [...configs, ...own];
}

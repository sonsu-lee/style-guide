import plugin from '@sonsu-lee/eslint-plugin';
import * as parser from '@typescript-eslint/parser';
import type { Linter } from 'eslint';

const typedFiles = ['**/*.{ts,tsx,mts,cts}'];
const typedRules = new Set([
  'sonsu-lee-eslint/no-ignored-rejection',
  'sonsu-lee-eslint/no-query-rest-destructuring',
  'sonsu-lee-eslint/no-void-query-fn',
]);

export function preset(...userConfigs: Linter.Config[]): Linter.Config[] {
  return [
    { name: 'sonsu-lee/ignores', ignores: ['**/dist/**', '**/coverage/**'] },
    {
      name: 'sonsu-lee/base',
      // Oxlint-only directives must use `oxlint-disable`; ESLint rejects unknown rule IDs.
      linterOptions: { reportUnusedDisableDirectives: 'off' },
      plugins: { 'sonsu-lee-eslint': plugin },
    },
    {
      name: 'sonsu-lee/javascript',
      files: ['**/*.{js,mjs,cjs}'],
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    },
    {
      name: 'sonsu-lee/typed',
      files: typedFiles,
      languageOptions: { parser, parserOptions: { projectService: true } },
      rules: {
        'sonsu-lee-eslint/no-ignored-rejection': 'error',
        'sonsu-lee-eslint/no-query-rest-destructuring': 'error',
        'sonsu-lee-eslint/no-void-query-fn': 'error',
      },
    },
    ...userConfigs.flatMap((config) => {
      if (config.files || !config.rules) return [config];
      const overridden = Object.keys(config.rules).filter((rule) => typedRules.has(rule));
      if (overridden.length === 0) return [config];

      // A severity override should not extend a typed rule to files without type information.
      const rules = { ...config.rules };
      const typedRulesConfig: NonNullable<Linter.Config['rules']> = {};
      for (const rule of overridden) {
        const severity = rules[rule];
        if (severity === undefined) continue;
        typedRulesConfig[rule] = severity;
        delete rules[rule];
      }
      return [
        { ...config, rules },
        { ...config, files: typedFiles, rules: typedRulesConfig },
      ];
    }),
  ];
}

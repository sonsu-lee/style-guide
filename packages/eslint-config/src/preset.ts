import plugin from '@sonsu-lee/eslint-plugin';
import * as parser from '@typescript-eslint/parser';
import type { Linter } from 'eslint';

const typedFiles = ['**/*.{ts,tsx,mts,cts}'];
const noIgnoredRejection = 'sonsu-lee-eslint/no-ignored-rejection';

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
      rules: { [noIgnoredRejection]: 'error' },
    },
    ...userConfigs.flatMap((config) => {
      if (config.files || !config.rules || !(noIgnoredRejection in config.rules)) return [config];

      // A severity override should not extend a typed rule to files without type information.
      const { [noIgnoredRejection]: severity, ...rules } = config.rules;
      return [
        { ...config, rules },
        { ...config, files: typedFiles, rules: { [noIgnoredRejection]: severity } },
      ];
    }),
  ];
}

import plugin from '@sonsu-lee/eslint-plugin';
import * as parser from '@typescript-eslint/parser';
import type { Linter } from 'eslint';

import { typedRuleNames, typedRules } from './typed-rules.ts';

const typedFiles = ['**/*.{ts,tsx,mts,cts}'];
const typedRuleSet = new Set<string>(typedRuleNames);

export function preset(...userConfigs: Linter.Config[]): Linter.Config[] {
  return [
    {
      name: 'sonsu-lee/ignores',
      // Oxlint config files are added alongside this preset and are often outside tsconfig.json
      // (or in plain JS projects with no tsconfig), which would fail `projectService`.
      ignores: ['**/dist/**', '**/coverage/**', '**/oxlint.config.{ts,mts}'],
    },
    {
      name: 'sonsu-lee/base',
      // Oxlint-only directives must use `oxlint-disable`; ESLint rejects unknown rule IDs.
      linterOptions: { reportUnusedDisableDirectives: 'off' },
      plugins: { 'sonsu-lee-eslint': plugin },
    },
    {
      name: 'sonsu-lee/javascript',
      files: ['**/*.{js,jsx,mjs,cjs}'],
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    },
    {
      name: 'sonsu-lee/typed',
      files: typedFiles,
      languageOptions: { parser, parserOptions: { projectService: true } },
      rules: typedRules,
    },
    ...userConfigs.flatMap((config) => {
      if (config.files || !config.rules) return [config];
      const overridden = Object.keys(config.rules).filter((rule) => typedRuleSet.has(rule));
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

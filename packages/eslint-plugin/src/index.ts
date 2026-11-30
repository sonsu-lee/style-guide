import type { TSESLint } from '@typescript-eslint/utils';
import type { ESLint } from 'eslint';

import { version } from '../package.json';
import { noIgnoredRejection } from './rules/no-ignored-rejection.ts';
import { noQueryRestDestructuring } from './rules/no-query-rest-destructuring.ts';
import { noVoidQueryFn } from './rules/no-void-query-fn.ts';

const typedPlugin: TSESLint.FlatConfig.Plugin = {
  meta: { name: '@sonsu-lee/eslint-plugin', version },
  rules: {
    'no-ignored-rejection': noIgnoredRejection,
    'no-query-rest-destructuring': noQueryRestDestructuring,
    'no-void-query-fn': noVoidQueryFn,
  },
};

// ESLint and typescript-eslint declare incompatible RuleContext types. The rule uses only
// sourceCode and report(), which both supported ESLint versions supply.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Bridge the two plugin declarations.
const plugin: ESLint.Plugin = typedPlugin as TSESLint.FlatConfig.Plugin & ESLint.Plugin;

export default plugin;

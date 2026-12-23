import type { OxlintConfig } from 'oxlint';

// base's categories decide which typescript rules run, except these.
export const typescript: OxlintConfig = {
  plugins: ['typescript'],
  rules: {
    // Explicit `any` turns off type checking and bypasses type-aware promise and boolean rules.
    'typescript/no-explicit-any': 'error',
    // Deprecated; `no-wrapper-object-types` and `no-unsafe-function-type` report the same code.
    'typescript/ban-types': 'off',
    // TypeScript's return-type checking and `noImplicitReturns` already validate return paths.
    'typescript/consistent-return': 'off',
  },
};

import type { OxlintConfig } from 'oxlint';

export const typeAware: OxlintConfig = {
  plugins: ['typescript'],
  rules: {
    // `void` discards the promise without handling its rejection.
    'typescript/no-floating-promises': ['error', { ignoreVoid: false }],
    // strict-void-return covers callback positions, but not inherited interface signatures.
    'typescript/no-misused-promises': [
      'error',
      {
        checksVoidReturn: {
          arguments: false,
          attributes: false,
          properties: false,
          returns: false,
          variables: false,
          inheritedMethods: true,
        },
      },
    ],
    // Numbers are disallowed in conditions because `0` is a real value that is easy to treat as
    // missing, and React renders `{count && <List />}` as `0`. Strings stay allowed: `""` is their
    // only falsy value, and an empty string usually means missing. For nullable booleans,
    // `enabled === true` and `enabled ?? fallback` say whether a missing value counts as off.
    'typescript/strict-boolean-expressions': [
      'error',
      { allowNumber: false, allowNullableBoolean: false },
    ],

    // Type-aware safety rules cherry-picked from `pedantic` (prefer-readonly-parameter-types stays
    // off because it rejects plain option objects, library types, and DI constructors).
    // Concise callbacks such as `items.forEach((item) => log(item))` and
    // `onClick={() => setCount(count + 1)}` return a `void` call; braces would add nothing.
    'typescript/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    'typescript/no-deprecated': 'error',
    'typescript/no-mixed-enums': 'error',
    'typescript/no-unsafe-argument': 'error',
    'typescript/no-unsafe-assignment': 'error',
    'typescript/no-unsafe-call': 'error',
    'typescript/no-unsafe-member-access': 'error',
    'typescript/no-unsafe-return': 'error',
    'typescript/only-throw-error': 'error',
    'typescript/prefer-includes': 'error',
    // `no-ternary` already reports ternary expressions, so skip them here. Nullable primitives in
    // `||` are reported by `strict-boolean-expressions` too; that overlap is deliberate because this
    // rule is the only one that reports `||=`, which overwrites a real `0`, `''`, or `false`.
    'typescript/prefer-nullish-coalescing': ['error', { ignoreTernaryTests: true }],
    'typescript/prefer-promise-reject-errors': 'error',
    'typescript/related-getter-setter-pairs': 'error',
    'typescript/require-await': 'error',
    'typescript/restrict-plus-operands': 'error',
    'typescript/return-await': 'error',
    'typescript/strict-void-return': 'error',
    'typescript/switch-exhaustiveness-check': 'error',

    // Type-aware rules outside the enabled categories, chosen one by one.
    // In typescript-eslint `strict-type-checked`: catch callbacks get `unknown`, as `catch` blocks do.
    'typescript/use-unknown-in-catch-callback-variable': 'error',
    // In typescript-eslint `stylistic-type-checked`: use the API that states the intent.
    // `prefer-find` is left out because `unicorn/prefer-array-find` already reports the same code.
    'typescript/prefer-optional-chain': 'error',
    'typescript/prefer-string-starts-ends-with': 'error',

    // Exclusions from `suspicious` (type-aware).
    // TypeScript's return-type checking and `noImplicitReturns` already validate return paths.
    'typescript/consistent-return': 'off',
    // Flags legitimate single-use type parameters in typed parsers/helpers such as
    // `parse<T>(json: string): T`.
    'typescript/no-unnecessary-type-parameters': 'off',

    // Replaced by type-aware rules that already report the same code (`typescript/*` equivalents
    // for core/unicorn rules, `strict-void-return` for `no-promise-executor-return`, and
    // `strict-boolean-expressions` for `unicorn/explicit-length-check`). tsgolint also lints
    // JavaScript files outside the tsconfig, so these stay off everywhere.
    'no-implied-eval': 'off',
    'no-promise-executor-return': 'off',
    'prefer-promise-reject-errors': 'off',
    'no-throw-literal': 'off',
    'require-await': 'off',
    'unicorn/explicit-length-check': 'off',
    'unicorn/prefer-string-starts-ends-with': 'off',
  },
  overrides: [
    {
      // TypeScript rejects `Buffer` without Node types, and with them `typescript/no-deprecated`
      // reports `new Buffer()`. JavaScript files keep `unicorn/no-new-buffer` because files outside
      // the tsconfig are checked without Node types; `allowJs` files inside it report twice.
      files: ['**/*.{ts,tsx,mts,cts}'],
      rules: { 'unicorn/no-new-buffer': 'off' },
    },
  ],
};

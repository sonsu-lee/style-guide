import type { OxlintConfig } from 'oxlint';

// base's categories decide which typescript rules run, plus syntax-only opt-ins from `pedantic`
// and `restriction`. Type-aware rules live in `type-aware.ts`.
export const typescript: OxlintConfig = {
  plugins: ['typescript'],
  rules: {
    // Explicit `any` turns off type checking and hides promises from type-aware rules such as
    // `no-floating-promises`.
    // Rest args stay allowed because `(...args: any[]) => unknown` is required for contravariant
    // generic function constraints and mixin constructors. With type-aware rules on, `as any` and
    // `.catch((error: any) => …)` also report `no-unsafe-type-assertion` and
    // `use-unknown-in-catch-callback-variable`; this rule stays because it is the only check of
    // explicit `any` without type information and in test files. The nestjs profile turns it off.
    'typescript/no-explicit-any': ['error', { ignoreRestArgs: true }],
    // Syntax-only TypeScript safety rules cherry-picked from `pedantic` (`ban-ts-comment` already
    // forbids `@ts-ignore` and recommends `@ts-expect-error`, so `prefer-ts-expect-error` stays off).
    'typescript/ban-ts-comment': 'error',
    'typescript/no-unsafe-function-type': 'error',
  },
};

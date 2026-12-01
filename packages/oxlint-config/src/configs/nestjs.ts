import type { OxlintConfig } from 'oxlint';

// Adjusts rules that report code the NestJS CLI (@nestjs/schematics) generates.
// preset() places this after the typescript and typeAware profiles.
export function nestjs(typeAware: boolean): OxlintConfig {
  const mainRules: NonNullable<OxlintConfig['rules']> = {
    'unicorn/prefer-top-level-await': 'off',
  };
  // A type-aware rule is inert without tsgolint; do not promise a check that is skipped.
  if (typeAware) {
    mainRules['typescript/no-floating-promises'] = ['error', { ignoreVoid: true }];
  }
  return {
    plugins: [],
    rules: {
      // Reports Nest modules such as `@Module({}) export class AppModule {}`.
      'typescript/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
    overrides: [
      {
        // The CommonJS template cannot use top-level await, so main.ts ends with `void bootstrap()`.
        files: ['**/main.ts'],
        rules: mainRules,
      },
    ],
  };
}

import type { OxlintConfig } from 'oxlint';

// Adjusts rules that report code the NestJS CLI (@nestjs/schematics) generates.
// preset() places this after the typescript and typeAware profiles.
export function nestjs(typeAware: boolean): OxlintConfig {
  const config: OxlintConfig = {
    plugins: [],
    rules: {
      // Reports Nest modules such as `@Module({}) export class AppModule {}`.
      'typescript/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // The NestJS CLI generates `any` in pipes, middleware, interceptors, and gateways
      // (`transform(value: any, …)`, `use(req: any, res: any, …)`), and its own template turns the
      // rule off. Type-aware `no-unsafe-*` rules still report unsafe uses of those values.
      'typescript/no-explicit-any': 'off',
    },
  };
  // A type-aware rule is inert without tsgolint; only add the `main.ts` override when type-aware
  // rules run so CommonJS templates ending in `void bootstrap()` are accepted.
  if (typeAware) {
    config.overrides = [
      {
        files: ['**/main.ts'],
        rules: {
          'typescript/no-floating-promises': ['error', { ignoreVoid: true }],
        },
      },
    ];
  }
  return config;
}

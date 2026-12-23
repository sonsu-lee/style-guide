import type { OxlintConfig } from 'oxlint';

// Vitest's default test file names, plus the `*.e2e-spec.*` files that NestJS generates.
const testFiles = [
  '**/*.{test,spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}',
  '**/*.e2e-spec.{js,jsx,ts,tsx,mjs,cjs,mts,cts}',
];

// The plugin is enabled for test files only; base's categories decide which of its rules run there.
export function vitest(typeAware: boolean): OxlintConfig {
  const rules: NonNullable<OxlintConfig['rules']> = {
    // HTTP tests assert through supertest, as NestJS e2e tests do:
    // `request(app.getHttpServer()).get('/').expect(200)`. The other names are Vitest's
    // defaults. Set here because a later override that does not enable the vitest plugin
    // cannot configure its rules.
    'vitest/expect-expect': [
      'error',
      {
        assertFunctionNames: [
          'expect',
          'expectTypeOf',
          'assert',
          'assertType',
          'request.**.expect',
        ],
      },
    ],
  };
  // Type-aware, so guarded: a non-type-aware config should not declare inert type-aware rules.
  if (typeAware) {
    // Tests often stub objects and parse JSON output with assertions.
    rules['typescript/no-unsafe-type-assertion'] = 'off';
    // Asymmetric matchers such as `expect.any(String)` return `any`, and Vitest's documentation
    // places them inside expected objects: `toEqual({ id: expect.any(String) })`.
    rules['typescript/no-unsafe-assignment'] = 'off';
  }
  return {
    plugins: [],
    overrides: [
      {
        files: testFiles,
        plugins: ['vitest'],
        rules,
      },
    ],
  };
}

import type { OxlintConfig } from 'oxlint';

// base's categories decide which node rules run.
export const node: OxlintConfig = {
  plugins: ['node'],
  rules: {
    // A synchronous read in a request path blocks the event loop. Startup code reads files
    // synchronously before accepting requests, so the profile keeps this a review signal.
    'node/no-sync': 'warn',
  },
  overrides: [
    {
      // Test setup reads and writes fixtures synchronously before the test body. It is not a
      // request path, so the blocking-I/O warning does not apply.
      files: ['**/*.{test,spec,e2e-spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
      rules: { 'node/no-sync': 'off' },
    },
  ],
};

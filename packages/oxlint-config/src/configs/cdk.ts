import type { OxlintConfig } from 'oxlint';

// AWS CDK v2 profile. The custom rules come from @sonsu-lee/oxlint-plugin, which base registers.
export const cdk: OxlintConfig = {
  plugins: [],
  rules: {
    // A construct adds itself to the tree when it is created, so `cdk init` and the CDK docs write
    // `new OrdersStack(app, 'Orders')` without using the result.
    'no-new': 'off',
    // CDK code runs before deployment, not in a request path, and a constructor cannot await.
    'node/no-sync': 'off',
    // Fixing a deployed resource can change its logical ID and replace it, so this stays a warning.
    'sonsu-lee/no-parent-construct-scope': 'warn',
    // The template must not depend on the machine that runs `cdk synth`; the CDK docs call this an
    // anti-pattern.
    'sonsu-lee/no-env-in-construct': 'error',
    // Conventions: one layout, one set of names, one ID format, and one import form for
    // every CDK project.
    'sonsu-lee/require-construct-file': 'error',
    'sonsu-lee/require-construct-names': 'error',
    'sonsu-lee/require-pascal-case-construct-id': 'error',
    // The CDK docs recommend this form: `lambda.Function` shows the service, and names do not clash.
    'sonsu-lee/require-cdk-import-style': 'error',
    'sonsu-lee/require-readonly-construct-props': 'error',
  },
  overrides: [
    {
      // Stacks and constructs that only tests use stay next to the tests.
      files: ['**/{test,tests}/**'],
      rules: { 'sonsu-lee/require-construct-file': 'off' },
    },
  ],
};

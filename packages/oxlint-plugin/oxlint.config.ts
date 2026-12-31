import { defineConfig } from 'oxlint';

// Lint this package with its own unpublished rules. Register new rules in `rules`.
export default defineConfig({
  jsPlugins: [{ name: 'sonsu-lee', specifier: './src/index.ts' }],
  rules: {
    'sonsu-lee/no-action-only-route': 'error',
    'sonsu-lee/no-env-in-construct': 'error',
    'sonsu-lee/require-cdk-import-style': 'error',
    'sonsu-lee/require-readonly-construct-props': 'error',
    'sonsu-lee/no-double-assertion': 'error',
    'sonsu-lee/no-misnamed-route-export': 'warn',
    'sonsu-lee/no-router-import-alias': 'error',
    'sonsu-lee/prefer-named-conditions': 'warn',
    'sonsu-lee/require-effect-reason': 'error',
    'sonsu-lee/no-machine-context-mutation': 'error',
    'sonsu-lee/no-query-data-mutation': 'error',
    'sonsu-lee/no-query-import-alias': 'error',
    'sonsu-lee/no-machine-in-render': 'error',
    'sonsu-lee/no-panda-class-conflict': 'error',
    'sonsu-lee/no-parent-construct-scope': 'warn',
    'sonsu-lee/no-unchecked-fetch': 'warn',
    'sonsu-lee/no-unstable-actor-selector': 'warn',
    'sonsu-lee/prefer-machine-setup': 'warn',
    'sonsu-lee/require-construct-file': 'error',
    'sonsu-lee/require-construct-names': 'error',
    'sonsu-lee/require-pascal-case-construct-id': 'error',
    'sonsu-lee/require-invoke-on-error': 'warn',
  },
  ignorePatterns: ['dist'],
});

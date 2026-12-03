import type { OxlintConfig } from 'oxlint';

// A route module's location comes from `routes.ts`, which a lint rule cannot read. The default
// glob matches the framework's file-routes layout at any depth; a project that keeps route
// modules elsewhere adds its own override with the same rules.
const routeModules = ['**/app/routes/**/*.{js,jsx,ts,tsx}'];

export const reactRouter: OxlintConfig = {
  plugins: [],
  rules: {
    // v8 removed the package. v7 already pointed DOM APIs at react-router/dom.
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react-router-dom',
            message:
              'Import from react-router or react-router/dom instead. v8 removed react-router-dom.',
          },
        ],
      },
    ],
  },
  overrides: [
    {
      files: routeModules,
      rules: {
        // An action-only route cannot answer a GET, so a refresh or history navigation fails.
        'sonsu-lee/no-action-only-route': 'error',
        // A typo such as `Loader` is an unknown export React Router silently ignores.
        'sonsu-lee/no-misnamed-route-export': 'warn',
      },
    },
  ],
};

import type { OxlintConfig } from 'oxlint';

// base's categories decide which react and react-hooks rules run, plus high-value opt-ins from
// `pedantic` (notably `react/rules-of-hooks`, which Oxlint classifies under `pedantic`).
// `react/display-name` stays off: a missing display name only affects debugging labels such as
// React DevTools names.
export const react: OxlintConfig = {
  plugins: ['react'],
  rules: {
    // Essential React and React Hooks rules cherry-picked from `pedantic`.
    'react/rules-of-hooks': 'error',
    'react/jsx-no-target-blank': 'error',
    'react/checked-requires-onchange-or-readonly': 'error',
    // `<>{children}</>` turns a `ReactNode` into an element, which a component's return type can
    // require; a fragment around a single element still reports.
    'react/jsx-no-useless-fragment': ['error', { allowExpressions: true }],
    // Overlaps with `react/rules-of-hooks`; upstream react-hooks ships it disabled for that reason.
    'react/hooks': 'off',
    // eslint-plugin-react-hooks ships these as warnings in its recommended config.
    'react/exhaustive-deps': 'warn',
    'react/incompatible-library': 'warn',
    // Disabled upstream: the recommended rules already report missing dependencies and
    // synchronous setState in an Effect.
    'react/exhaustive-effect-dependencies': 'off',
    'react/memo-dependencies': 'off',
    'react/no-deriving-state-in-effects': 'off',
    // Name the external system without disabling exhaustive-deps or the other Effect checks.
    'sonsu-lee/require-effect-reason': 'error',
    // The JSX transform that React 17 introduced does not need React in scope.
    'react/react-in-jsx-scope': 'off',
  },
};

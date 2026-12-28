import type { OxlintConfig } from 'oxlint';

// Only fields inherited through `extends`: rules, plugins, jsPlugins, overrides, categories.
// Every config in `extends` sets `plugins`: Oxlint adds its default plugins for one that omits it.
// These are those defaults without `typescript`, which the typescript profile adds, plus `import`
// for `import/no-cycle`.
// The categories apply to the plugins of every profile. `pedantic` mixes critical bug/type rules
// with stylistic preferences and cross-plugin duplicates, so it stays off and high-value rules
// from `pedantic` are opted in individually per profile. `style` overlaps with oxfmt, `restriction`
// bans language features wholesale, and `nursery` is unstable, so they stay off too; the few useful
// rules outside the enabled categories are opted in below with their reasons.
export const base: OxlintConfig = {
  plugins: ['unicorn', 'oxc', 'import'],
  categories: {
    correctness: 'error',
    suspicious: 'error',
    perf: 'error',
  },
  jsPlugins: [
    {
      // Without an alias, Oxlint derives the namespace `@sonsu-lee` from the scoped package name.
      name: 'sonsu-lee',
      // Oxlint resolves a package name from the project's root config, where a project that
      // installs only this preset may not see the plugin. A file:// URL resolved from this
      // package always points at the plugin installed with it.
      specifier: import.meta.resolve('@sonsu-lee/oxlint-plugin'),
    },
  ],
  rules: {
    'sonsu-lee/no-double-assertion': 'error',
    // Baseline safety and deliberate conventions outside the enabled categories.
    // `var` is function-scoped and hoists silently; use `const` or `let`.
    'no-var': 'error',
    // Keep bindings immutable unless they are reassigned.
    'prefer-const': 'error',
    // Opted in from `restriction`: reassigning a parameter loses the original argument for the
    // rest of the function. Property writes (`props` option) stay allowed. Overlaps
    // `react/immutability` in some components and hooks; neither rule covers the other.
    'no-param-reassign': 'error',
    // Opted in from `restriction`: an empty `catch` hides a failure, and any other empty block is
    // usually unfinished code. A comment marks the block as deliberately empty, so a `catch` with
    // only a comment passes; a `switch` without cases is reported either way.
    'no-empty': 'error',
    // Use explicit branches instead of conditional expressions, including in JSX.
    'no-ternary': 'error',
    // Reports a subset of no-ternary (enabled by `suspicious`).
    'no-unneeded-ternary': 'off',
    // Opted in from `restriction`: a cycle can leave a binding uninitialized while modules load,
    // and whether it fails depends on which file loads first. `import type` cycles do not exist at
    // runtime and stay allowed by the rule's default `ignoreTypes: true`.
    'import/no-cycle': 'error',
    // Name boolean conversions with Boolean(value); numeric and string shorthand stay allowed.
    'no-implicit-coercion': ['error', { boolean: true, number: false, string: false }],
    // A signal to review, not a defect: naming a check is not always clearer.
    'sonsu-lee/prefer-named-conditions': 'warn',

    // Cherry-picked from `pedantic` for defect prevention and clear intent. `accessor-pairs` stays
    // out because write-only setters and test doubles are legitimate.
    eqeqeq: 'error',
    'array-callback-return': 'error',
    'no-array-constructor': 'error',
    'no-case-declarations': 'error',
    'no-constructor-return': 'error',
    'no-fallthrough': 'error',
    'no-loop-func': 'error',
    // `new Symbol()` also reports `no-new-native-nonconstructor`; the overlap is limited to code
    // that throws at runtime.
    'no-new-wrappers': 'error',
    'no-object-constructor': 'error',
    'no-prototype-builtins': 'error',
    // Turned off for TypeScript files in `overrides` below.
    'no-redeclare': 'error',
    // Also reports `x === x`; `oxc/const-comparisons` overlaps only on self comparisons such as
    // `x < x`.
    'no-self-compare': 'error',
    'no-useless-return': 'error',
    radix: 'error',
    // JavaScript and `typeAware: false` fallbacks, turned off in `type-aware.ts` where type-aware
    // rules report the same code.
    'no-promise-executor-return': 'error',
    'no-throw-literal': 'error',
    'prefer-promise-reject-errors': 'error',
    'require-await': 'error',
    // Keeps all non-restriction `oxc` plugin rules enabled (except Express v4 handler check below).
    'oxc/branches-sharing-code': 'error',
    // Selected `unicorn` defect-prevention rules from `pedantic`. Excluded duplicates/conflicts:
    // `new-for-builtins` gives fix advice that conflicts with `no-array-constructor` and
    // `no-object-constructor` and duplicates `no-new-wrappers`; `no-instanceof-array` duplicates
    // `suspicious`'s `no-instanceof-builtins`; `consistent-empty-array-spread` only triggers on
    // ternaries (`no-ternary`); `no-useless-switch-case` conflicts with exhaustive union switches
    // that keep a `default`; `no-useless-undefined` conflicts with `array-callback-return` and
    // `no-useless-return` on callbacks that return `undefined` explicitly; and `no-this-assignment`
    // is a style preference that `typescript/no-this-alias` covers in TypeScript. Without
    // `new-for-builtins`, JavaScript loses its report on `Map()`, `Set()`, and `Date()` called
    // without `new`; TypeScript rejects the first two and types `Date()` as a string.
    'unicorn/no-array-callback-reference': 'error',
    'unicorn/no-negation-in-equality-check': 'error',
    // JavaScript and `typeAware: false` fallbacks: `type-aware.ts` replaces `explicit-length-check`
    // with `strict-boolean-expressions` (`{items.length && <List />}` renders `0`) and
    // `no-new-buffer` with `typescript/no-deprecated`.
    'unicorn/explicit-length-check': 'error',
    'unicorn/no-new-buffer': 'error',
    'unicorn/no-object-as-default-parameter': 'error',
    'unicorn/no-useless-promise-resolve-reject': 'error',
    'unicorn/prefer-array-some': 'error',
    'unicorn/prefer-date-now': 'error',
    'unicorn/prefer-regexp-test': 'error',

    // The `import` plugin is on only for `no-cycle`; these are its `correctness` and `suspicious`
    // rules.
    // TypeScript reports a missing default export, and an ES module that imports one fails to load.
    'import/default': 'off',
    // TypeScript reports missing members, and the rule rejects every computed `namespace[key]`.
    'import/namespace': 'off',
    // Vite serves files in `public/` from absolute paths: `import logo from '/logo.svg'`.
    'import/no-absolute-path': 'off',
    // `unicorn/require-module-specifiers` reports the same empty braces.
    'import/no-empty-named-blocks': 'off',
    // Both reject a library that exports the same API as default and by name, such as
    // `import userEvent from '@testing-library/user-event'`.
    'import/no-named-as-default': 'off',
    'import/no-named-as-default-member': 'off',
    // `import/no-cycle` also reports a module that imports itself.
    'import/no-self-import': 'off',
    // Stylesheets and polyfills are imported for their side effects: `import './styles.css'`.
    'import/no-unassigned-import': 'off',

    // Exclusions from `suspicious` that conflict with conventions or modern runtimes.
    // `no-var` already reports every `var` this rule could report.
    'block-scoped-var': 'off',
    // Conflicts with `no-unused-vars`'s `_` prefix convention and rejects keys like `_id`.
    'no-underscore-dangle': 'off',
    // Targets Express v4's unhandled async rejections; modern servers (Express v5, Hono, NestJS)
    // handle async handlers natively, and this rule runs globally outside Express apps.
    'oxc/no-async-endpoint-handlers': 'off',
    // Keeping a stateless helper scoped inside a component or test is often intentional locality.
    'unicorn/consistent-function-scoping': 'off',
  },
  // TypeScript and declaration files also exist in JavaScript projects (for example with
  // `checkJs`), so these exemptions do not depend on the typescript profile.
  overrides: [
    {
      // TypeScript catches true redeclarations and allows value+type merging
      // (`const User = ...; type User = ...`), which the core rule rejects.
      files: ['**/*.{ts,tsx,mts,cts}'],
      rules: { 'no-redeclare': 'off' },
    },
    {
      // Script-context ambient declarations (`declare var __BUILD_ID__: string`) need `var` to
      // declare properties on `globalThis`, and `export {}` turns a declaration file into a module
      // for `declare global`.
      files: ['**/*.d.{ts,mts,cts}'],
      rules: { 'no-var': 'off', 'unicorn/require-module-specifiers': 'off' },
    },
  ],
};

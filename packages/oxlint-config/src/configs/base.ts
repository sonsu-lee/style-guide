import type { OxlintConfig } from 'oxlint';

// Only fields inherited through `extends`: rules, plugins, jsPlugins, overrides, categories.
// Every config in `extends` sets `plugins`: Oxlint adds its default plugins for one that omits it.
// These are those defaults without `typescript`, which the typescript profile adds.
// The categories apply to the plugins of every profile. `style` and `restriction` hold opposing
// preferences and bans on language features, and `nursery` is unstable, so they stay off.
export const base: OxlintConfig = {
  plugins: ['unicorn', 'oxc'],
  categories: {
    correctness: 'error',
    suspicious: 'error',
    perf: 'error',
    pedantic: 'error',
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
    // A returned `undefined` can be a recovery value. Do not suggest an empty block instead:
    // sonsu-lee-eslint/no-ignored-rejection reports empty rejection handlers.
    'unicorn/no-useless-undefined': ['error', { checkArrowFunctionBody: false }],
    // Outside the categories, chosen individually per the rule policy.
    // `var` is function-scoped and hoists silently; use `const` or `let`.
    'no-var': 'error',
    // Keep bindings immutable unless they are reassigned.
    'prefer-const': 'error',
    // Use explicit branches instead of conditional expressions, including in JSX.
    'no-ternary': 'error',
    // Reports a subset of no-ternary.
    'no-unneeded-ternary': 'off',
    // Name boolean conversions with Boolean(value); numeric and string shorthand stay allowed.
    'no-implicit-coercion': ['error', { boolean: true, number: false, string: false }],
    // A signal to review, not a defect: naming a check is not always clearer.
    'sonsu-lee/prefer-named-conditions': 'warn',
    // Exclusions from `pedantic` and `suspicious` that conflict with conventions, duplicate another
    // rule, target a specific legacy runtime, or enforce arbitrary style/size preferences.
    // Trailing comments beside code or config entries are normal documentation.
    'no-inline-comments': 'off',
    // TODO/FIXME markers are workflow notes, not build-breaking lint errors.
    'no-warning-comments': 'off',
    // Conflicts with `no-unused-vars`'s `_` prefix convention and rejects keys like `_id`.
    'no-underscore-dangle': 'off',
    // Variable ordering is a stylistic preference, not a defect.
    'sort-vars': 'off',
    // Whether an explicit `else` branch helps readability depends on the control flow.
    'no-else-return': 'off',
    // Both rules report the exact same negated `if`/`else` shape, and guard-first negation can be
    // clearer than flipping the branches.
    'no-negated-condition': 'off',
    'unicorn/no-negated-condition': 'off',
    // Requiring `/u` or `/v` on every simple ASCII regex adds noise without preventing real bugs.
    'require-unicode-regexp': 'off',
    // Fixed size/nesting thresholds flag cohesive components, schemas, and tests arbitrarily.
    'max-lines': 'off',
    'max-lines-per-function': 'off',
    'max-classes-per-file': 'off',
    'max-depth': 'off',
    'max-nested-callbacks': 'off',
    // Targets Express v4's unhandled async rejections; modern servers (Express v5, Hono, NestJS)
    // handle async handlers natively, and this rule runs globally outside Express apps.
    'oxc/no-async-endpoint-handlers': 'off',
    // `getElementById` is standard, avoids CSS selector escaping, and `getElementsBy*` live
    // collections are not drop-in equivalents to `querySelectorAll`.
    'unicorn/prefer-query-selector': 'off',
  },
};

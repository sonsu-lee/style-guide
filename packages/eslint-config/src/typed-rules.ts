// The typed rules run for TypeScript files in `preset()` and for Astro frontmatter in `astro()`.
export const typedRuleNames = [
  'sonsu-lee-eslint/no-ignored-rejection',
  'sonsu-lee-eslint/no-query-rest-destructuring',
  'sonsu-lee-eslint/no-void-query-fn',
] as const;

export const typedRules: Record<string, 'error'> = Object.fromEntries(
  typedRuleNames.map((rule) => [rule, 'error']),
);

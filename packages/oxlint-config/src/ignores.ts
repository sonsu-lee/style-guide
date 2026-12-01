// Paths always ignored in addition to .gitignore.
// Oxlint cannot parse Astro components, so ESLint handles them through @sonsu-lee/eslint-config/astro.
export const defaultIgnores: string[] = ['**/dist/**', '**/coverage/**', '**/*.astro'];

import type { OxlintConfig } from 'oxlint';

// Server profile. Nest and Hono documentation declare request handlers `async` even when the
// handler returns a value without awaiting, so the profile turns `require-await` off. A
// sequential await loop is often required by transactions, rate limits, or ordering, so
// `no-await-in-loop` is a warning rather than a defect.
export function server(typeAware: boolean): OxlintConfig {
  const rules: NonNullable<OxlintConfig['rules']> = {
    'require-await': 'off',
    'no-await-in-loop': 'warn',
  };
  // `typescript/require-await` is type-aware. Only set it when tsgolint runs; when the TypeScript
  // plugin is off, the rule name is inert but the config should not promise a check it skips.
  if (typeAware) rules['typescript/require-await'] = 'off';
  return { plugins: [], rules };
}

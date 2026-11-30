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
  return {
    plugins: ['promise'],
    rules: {
      ...rules,
      // The promise plugin's categories make the remaining rules errors except those below.
      // Double resolution is a real bug, but the upstream rule carries a false-positive
      // history, so it starts as a warning and can be promoted after the scenario and consumer
      // projects confirm it.
      'promise/no-multiple-resolved': 'warn',
      // The rule cannot tell whether the chain value is read, so it is context-dependent.
      // ADR 0010: "A context-dependent rule stays a warning"; lint-exceptions.md lists it.
      'promise/always-return': 'warn',
      // A direct process.exit() in a request path can truncate in-flight work. The rule already
      // allows process.on handlers, where a graceful shutdown may exit.
      'unicorn/no-process-exit': 'warn',
      // A fetch response resolves for error statuses; reading its body without `ok` hides the
      // failure. The check can live in a helper, so this stays a review signal.
      'sonsu-lee/no-unchecked-fetch': 'warn',
    },
  };
}

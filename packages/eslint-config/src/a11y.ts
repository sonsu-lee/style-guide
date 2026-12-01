import type { Linter } from 'eslint';

/** Rules the a11y config actually adds. The base configs also carry a `prettier/prettier` rule. */
export function a11yRuleNames(configs: Linter.Config[]): string[] {
  return configs.flatMap((config) =>
    Object.keys(config.rules ?? {}).filter((rule) => rule.startsWith('astro/jsx-a11y/')),
  );
}

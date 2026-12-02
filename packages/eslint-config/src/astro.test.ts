import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { a11yRuleNames } from './a11y.ts';
import { astro } from './astro.ts';
import { preset } from './preset.ts';

function hasTypedConfig(configs: ReturnType<typeof astro>): boolean {
  return configs.some((config) => config.name === 'sonsu-lee/astro/typed');
}

function ruleNames(configs: ReturnType<typeof astro>): string[] {
  return configs.flatMap((config) => Object.keys(config.rules ?? {}));
}

function enabledRuleNames(configs: ReturnType<typeof astro>): string[] {
  return configs.flatMap((config) =>
    Object.entries(config.rules ?? {})
      .filter(([, value]) => value !== 'off')
      .map(([rule]) => rule),
  );
}

function createEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.NODE_PATH;
  return env;
}

describe('astro', () => {
  it('enables type-aware rules for frontmatter by default', () => {
    const configs = astro();
    const parser = configs.find((config) => config.name === 'sonsu-lee/astro/parser');

    expect(parser?.languageOptions?.parserOptions).toMatchObject({
      project: true,
      extraFileExtensions: ['.astro'],
    });
    expect(ruleNames(configs)).toContain('sonsu-lee-eslint/no-ignored-rejection');
    expect(hasTypedConfig(configs)).toBe(true);
  });

  it('keeps the parser and drops the typed rules when typed is false', () => {
    const configs = astro({ typed: false });
    const parser = configs.find((config) => config.name === 'sonsu-lee/astro/parser');

    expect(parser?.languageOptions?.parserOptions).not.toHaveProperty('project');
    expect(parser?.languageOptions?.parserOptions).toMatchObject({
      extraFileExtensions: ['.astro'],
    });
    expect(parser?.languageOptions?.parserOptions).toHaveProperty('parser');
    expect(hasTypedConfig(configs)).toBe(false);
    expect(
      enabledRuleNames(configs).filter((rule) => rule.startsWith('sonsu-lee-eslint/')),
    ).toEqual([]);
  });

  it('parses TypeScript frontmatter without a tsconfig', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: astro({ typed: false }),
    });

    const [result] = await eslint.lintText(
      '---\ninterface Props { title: string }\n---\n<h1>ok</h1>\n',
      { filePath: 'src/page.astro' },
    );

    expect(result?.messages).toEqual([]);
  });

  it('lints script blocks when composed with the preset', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: [
        ...preset(),
        ...astro({ typed: false }),
        { rules: { 'no-debugger': 'error' } },
      ],
    });

    const [result] = await eslint.lintText('---\n---\n<script>debugger;</script>\n', {
      filePath: 'src/page.astro',
    });

    expect(result?.messages).toContainEqual(
      expect.objectContaining({ ruleId: 'no-debugger', severity: 2 }),
    );
  });

  it('throws when a11y is enabled without the peer', () => {
    const source = new URL('./astro.ts', import.meta.url).href;
    const cwd = mkdtempSync(join(tmpdir(), 'eslint-config-a11y-'));

    try {
      const result = spawnSync(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          `const { astro } = await import('${source}'); astro({ typed: false, a11y: true });`,
        ],
        { cwd, encoding: 'utf8', env: createEnv() },
      );

      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('a11y needs eslint-plugin-jsx-a11y-x');
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('reports the recommended rules and keeps security rules as warnings', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: astro({ typed: false }),
    });

    const [result] = await eslint.lintText(
      '---\nconst url = Astro.canonicalURL;\n---\n<div set:html={"<b>"} />\n',
      { filePath: 'src/page.astro' },
    );

    expect(result?.messages).toMatchObject([
      { ruleId: 'astro/no-deprecated-astro-canonicalurl', severity: 2 },
      { ruleId: 'astro/no-set-html-directive', severity: 1 },
    ]);
  });

  it('adds the accessibility rules when asked', () => {
    const rules = ruleNames(astro({ typed: false, a11y: true }));

    expect(rules).toContain('astro/jsx-a11y/alt-text');
  });

  it('counts only the a11y rules when the peer is missing', () => {
    expect(a11yRuleNames([{ rules: { 'prettier/prettier': 'off' } }])).toEqual([]);
    expect(
      a11yRuleNames([
        { rules: { 'prettier/prettier': 'off' } },
        { rules: { 'astro/jsx-a11y/alt-text': 'error' } },
      ]),
    ).toEqual(['astro/jsx-a11y/alt-text']);
  });
});

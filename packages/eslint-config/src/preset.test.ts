import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { preset } from './preset.ts';

const rule = 'sonsu-lee-eslint/no-ignored-rejection';
const voidRule = 'sonsu-lee-eslint/no-void-query-fn';
const restRule = 'sonsu-lee-eslint/no-query-rest-destructuring';

describe('preset', () => {
  it('enables the rejection rule for TypeScript only', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: preset() });

    const typescript: unknown = await eslint.calculateConfigForFile('src/order.ts');
    const javascript: unknown = await eslint.calculateConfigForFile('src/order.js');
    expect(typescript).toMatchObject({ rules: { [rule]: [2], [restRule]: [2], [voidRule]: [2] } });
    expect(typescript).toMatchObject({ linterOptions: { reportUnusedDisableDirectives: 0 } });
    expect(javascript).not.toHaveProperty(['rules', rule]);
    expect(javascript).not.toHaveProperty(['rules', voidRule]);
    expect(javascript).not.toHaveProperty(['rules', restRule]);
  });

  it('lets later user configs override its rules', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: preset({ rules: { [rule]: 'warn', [restRule]: 'off', [voidRule]: 'off' } }),
    });

    const typescript: unknown = await eslint.calculateConfigForFile('src/order.ts');
    expect(typescript).toMatchObject({ rules: { [rule]: [1], [restRule]: [0], [voidRule]: [0] } });
  });

  it('lints JavaScript with an unscoped override of the typed rule', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: preset({ rules: { [rule]: 'warn', eqeqeq: 'warn' } }),
    });

    const [result] = await eslint.lintText('left == right;', { filePath: 'src/order.js' });
    expect(result?.messages).toMatchObject([{ ruleId: 'eqeqeq', severity: 1 }]);
  });

  it('parses JSX in JavaScript and JSX files', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: preset() });

    const [jsResult] = await eslint.lintText('export const Order = () => <div />;', {
      filePath: 'src/order.js',
    });
    const [jsxResult] = await eslint.lintText('export const Order = () => <div />;', {
      filePath: 'src/order.jsx',
    });
    expect(jsResult?.messages).toEqual([]);
    expect(jsxResult?.messages).toEqual([]);
  });

  it('does not report unused disable directives in JavaScript configs', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: preset() });

    const [result] = await eslint.lintText('/* eslint-disable no-debugger */', {
      filePath: 'eslint.config.mjs',
    });
    expect(result?.messages).toEqual([]);
  });

  it('lints the source directory without reading the root tool config', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: preset() });

    const results = await eslint.lintFiles(['src']);
    expect(results.length).toBeGreaterThan(0);
    expect(results.flatMap(({ messages }) => messages)).toEqual([]);
  }, 15_000);

  it('ignores build output, coverage, and oxlint config files at any depth', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: preset() });

    await expect(eslint.isPathIgnored('packages/orders/dist/order.ts')).resolves.toBe(true);
    await expect(eslint.isPathIgnored('packages/orders/coverage/order.ts')).resolves.toBe(true);
    await expect(eslint.isPathIgnored('oxlint.config.ts')).resolves.toBe(true);
    await expect(eslint.isPathIgnored('packages/orders/oxlint.config.mts')).resolves.toBe(true);
    await expect(eslint.isPathIgnored('packages/orders/src/order.ts')).resolves.toBe(false);
  });

  it('lints a plain JS/JSX project cleanly when oxlint.config.ts sits at the root', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'eslint-config-js-'));
    try {
      mkdirSync(join(dir, 'src'), { recursive: true });
      writeFileSync(join(dir, 'oxlint.config.ts'), 'export default {};\n');
      writeFileSync(join(dir, 'src/App.jsx'), 'export const App = () => <main>Hello</main>;\n');

      const eslint = new ESLint({ cwd: dir, overrideConfigFile: true, overrideConfig: preset() });
      const results = await eslint.lintFiles(['.']);
      expect(results.map(({ filePath }) => filePath)).toEqual([join(dir, 'src/App.jsx')]);
      expect(results.flatMap(({ messages }) => messages)).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

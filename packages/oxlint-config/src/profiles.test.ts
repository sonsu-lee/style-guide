import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { OxlintConfig } from 'oxlint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { preset, type Options } from './preset.ts';

const oxlintBin = join(
  dirname(createRequire(import.meta.url).resolve('oxlint/package.json')),
  'bin',
  'oxlint',
);

const testFile = [
  "import { expect, it } from 'vitest';",
  '',
  "it('adds', () => {",
  '  expect(1 + 1).toBe(2);',
  '});',
  "it.only('subtracts', () => {",
  '  expect(2 - 1).toBe(1);',
  '});',
  '',
].join('\n');

// Each file breaks rules that a single profile enables. base.js breaks a base rule,
// helpers.ts has the same code as math.test.ts but is not a test file, and app.module.ts is a
// Nest module that the nestjs profile allows. stub.test.ts has a double assertion: in test files
// the vitest profile turns off typescript/no-unsafe-type-assertion, so no-double-assertion is the
// only rule left there and must stay on.
const fixtures: Record<string, string> = {
  'src/base.js': 'export const list = new Array(3);\n',
  'src/types.ts': "export const label: String = 'label';\n",
  'src/app.module.ts': [
    'declare function Module(metadata: object): ClassDecorator;',
    '',
    '@Module({})',
    'export class AppModule {}',
    '',
  ].join('\n'),
  'src/component.tsx': [
    "import { useState } from 'react';",
    '',
    'export function Counter({ visible }: { visible: boolean }) {',
    '  if (visible) {',
    '    const [count] = useState(0);',
    '    return (',
    '      <a href="https://example.com" target="_blank">',
    '        {count}',
    '      </a>',
    '    );',
    '  }',
    '  return null;',
    '}',
    '',
  ].join('\n'),
  'src/math.test.ts': testFile,
  'src/stub.test.ts': 'export const stub = {} as unknown as Map<string, string>;\n',
  'src/helpers.ts': testFile,
  'src/exports.js': 'exports = {};\n',
  'src/process.js': 'process = {};\n',
  'src/window.js': 'window = {};\n',
  'src/page.jsx': 'export const hero = <img src="/hero.png" alt="" />;\n',
  'src/orders-query.jsx':
    "import { useQuery } from '@tanstack/react-query';\nexport function useOrder(orderId) { return useQuery({ queryKey: ['order'], queryFn: () => fetch(orderId) }); }\n",
  'src/toggle-machine.js':
    "import { createMachine } from 'xstate';\nexport const toggle = createMachine({});\n",
  // Breaks three StyleX rules at once: an unknown property, a multi-value shorthand, and a
  // `className` that fights the `stylex.props()` spread.
  'src/theme.jsx':
    "import * as stylex from '@stylexjs/stylex';\n" +
    "export const styles = stylex.create({ root: { disply: 'flex', padding: '1px 2px' } });\n" +
    'export const Row = () => <div {...stylex.props(styles.root)} className="row" />;\n',
  'type-aware.ts': [
    'export const isApiPath = (path: string) => /^\\/api/.test(path);',
    "export function fail() { throw 'boom'; }",
    'export class Example {',
    '  getSelf() { const self = this; return self; }',
    '}',
    '',
  ].join('\n'),
  'tsconfig.json': '{"files":["type-aware.ts"],"compilerOptions":{"strict":true}}',
  // One assignment each from the browser env and from a user global. Both are readonly, so
  // `no-global-assign` reports them unless a nested config turns the rule off for the file.
  // `nested/app.js` assigns a global only the extended config declares; Oxlint reads `globals`
  // from the root config alone (oxc#24337), so that assignment is not reported.
  'root-fields/keep/app.js': 'window = {};\n__APP__ = 1;\n',
  'root-fields/off/app.js': 'window = {};\n__APP__ = 1;\n',
  'root-fields/nested/app.js': '__NESTED__ = 1;\n',
};

let projectDir: string;

beforeAll(() => {
  projectDir = mkdtempSync(join(tmpdir(), 'oxlint-config-'));
  for (const [path, content] of Object.entries(fixtures)) {
    mkdirSync(dirname(join(projectDir, path)), { recursive: true });
    writeFileSync(join(projectDir, path), content);
  }
});

afterAll(() => {
  rmSync(projectDir, { recursive: true, force: true });
});

// Writes the preset as the fixture project's config and returns what Oxlint prints.
function runOxlint(config: OxlintConfig, args: string[]): { stdout: string; stderr: string } {
  writeFileSync(
    join(projectDir, 'oxlint.config.ts'),
    `export default ${JSON.stringify(config)};\n`,
  );
  return spawnSync(process.execPath, [oxlintBin, ...args], { cwd: projectDir, encoding: 'utf8' });
}

// Returns each diagnostic as "<file> <code>", sorted.
function lint(config: OxlintConfig, path = 'src'): string[] {
  const { stdout, stderr } = runOxlint(config, ['--format', 'json', path]);
  // Oxlint prints a plain-text error instead of a report when the config fails to load, for
  // example when @sonsu-lee/oxlint-plugin has not been built.
  if (!stdout.startsWith('{')) {
    throw new Error(
      `Oxlint printed no report. If @sonsu-lee/oxlint-plugin is not built, run \`pnpm build\`.\n${stdout}${stderr}`,
    );
  }
  const report = JSON.parse(stdout) as { diagnostics: { filename: string; code: string }[] };
  return report.diagnostics.map(({ filename, code }) => `${filename} ${code}`).toSorted();
}

// Each option and the full, sorted list of diagnostics it gives on the fixtures. Type-aware rules
// need a TypeScript project and oxlint-tsgolint, so they are off here.
const cases: { options: Options; expected: string[] }[] = [
  {
    options: { typescript: false },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typeAware: false },
    expected: [
      'src/app.module.ts typescript(no-extraneous-class)',
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/types.ts typescript(no-wrapper-object-types)',
    ],
  },
  {
    options: { typescript: false, react: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/component.tsx react(jsx-no-target-blank)',
      'src/component.tsx react-hooks(rules-of-hooks)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, vitest: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/math.test.ts vitest(no-focused-tests)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, node: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/exports.js node(no-exports-assign)',
      'src/process.js eslint(no-global-assign)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, browser: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/window.js eslint(no-global-assign)',
    ],
  },
  {
    options: { typeAware: false, nestjs: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/exports.js node(no-exports-assign)',
      'src/process.js eslint(no-global-assign)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/types.ts typescript(no-wrapper-object-types)',
    ],
  },
  {
    options: { typescript: false, nextjs: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/component.tsx react-hooks(rules-of-hooks)',
      'src/page.jsx next(no-img-element)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, tanstackQuery: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/component.tsx react(jsx-no-target-blank)',
      'src/component.tsx react-hooks(rules-of-hooks)',
      'src/orders-query.jsx @tanstack/query(exhaustive-deps)',
      'src/orders-query.jsx @tanstack/query(prefer-query-options)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, xstate: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/toggle-machine.js sonsu-lee(prefer-machine-setup)',
    ],
  },
  {
    options: { typescript: false, stylex: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/theme.jsx stylex(no-conflicting-props)',
      'src/theme.jsx stylex(valid-shorthands)',
      'src/theme.jsx stylex(valid-styles)',
    ],
  },
];

describe('preset profiles', () => {
  it.each(cases)('reports what $options enables', ({ options, expected }) => {
    expect(lint(preset(options))).toEqual(expected);
  });

  it('lets an override listing the Vitest plugin turn off no-focused-tests', () => {
    const config = preset(
      { typescript: false, vitest: true },
      {
        overrides: [
          {
            files: ['**/*.test.ts'],
            plugins: ['vitest'],
            rules: { 'vitest/no-focused-tests': 'off' },
          },
        ],
      },
    );

    expect(lint(config)).toEqual([
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ]);
  });

  it('reports only the TypeScript rules for three overlapping rule pairs', () => {
    const diagnostics = lint(preset(), 'type-aware.ts');

    expect(diagnostics).toEqual(
      expect.arrayContaining([
        'type-aware.ts typescript(prefer-string-starts-ends-with)',
        'type-aware.ts typescript(only-throw-error)',
        'type-aware.ts typescript(no-this-alias)',
      ]),
    );
    expect(diagnostics).not.toContain('type-aware.ts unicorn(prefer-string-starts-ends-with)');
    expect(diagnostics).not.toContain('type-aware.ts eslint(no-throw-literal)');
    expect(diagnostics).not.toContain('type-aware.ts unicorn(no-this-assignment)');
  });

  // `settings` has no observable effect because no bundled rule reads it. It rides along here to
  // pin that it does not displace `env` or `globals` when the config also extends another config.
  it('applies env, globals, and settings from the root next to a nested config', () => {
    const config = preset(
      { typescript: false, browser: true },
      {
        globals: { __APP__: 'readonly' },
        settings: { react: { version: '19.3.1' } },
        extends: [
          {
            globals: { __NESTED__: 'readonly' },
            overrides: [{ files: ['root-fields/off/*.js'], rules: { 'no-global-assign': 'off' } }],
          },
        ],
      },
    );

    expect(lint(config, 'root-fields')).toEqual([
      'root-fields/keep/app.js eslint(no-global-assign)',
      'root-fields/keep/app.js eslint(no-global-assign)',
    ]);
  });
});

// Fixture sources for profiles.test.ts.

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
export const fixtures: Record<string, string> = {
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
  'src/tanstack-route.js':
    "import { createFileRoute } from '@tanstack/react-router';\nexport const Route = createFileRoute('/posts/$post-id')({\n  loader: () => null,\n  beforeLoad: () => ({}),\n});\n",
  'src/uses-react-router-dom.js':
    "import { Link } from 'react-router-dom';\nexport const link = Link;\n",
  'app/routes/posts.tsx':
    'export function action() { return null; }\nexport const Loader = () => null;\n',
  'app/routes/ok.tsx':
    'export function loader() { return null; }\nexport function action() { return null; }\n',
  'src/route-allowed.tsx': 'export const Loader = () => null;\n',
  'apps/web/app/routes/posts.tsx':
    'export function action() { return null; }\nexport const Loader = () => null;\n',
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
  'policy/baseline.ts': [
    'var legacy = 1;',
    'let fixed = 2;',
    'export function read(input: any) {',
    '  return legacy + fixed + Number(input);',
    '}',
    '',
  ].join('\n'),
  // Patterns from `pedantic` and `suspicious` that base and react explicitly turn off.
  'policy/allowed.tsx': [
    'export const _token = 1; // trailing comment',
    '// TODO: keep workflow notes allowed',
    'export function classify(flag: boolean) {',
    '  if (!flag) {',
    '    return /ok/.test("ok");',
    '  } else {',
    '    return false;',
    '  }',
    '}',
    "export const Copy = () => <p>Don't escape apostrophes.</p>;",
    "export const mountRoot = () => document.getElementById('root');",
    'const app = { get: (_path: string, _fn: (req: unknown, res: unknown) => Promise<void>) => {} };',
    'app.get("/health", async (_req, _res) => {',
    '  await Promise.resolve();',
    '});',
    '',
  ].join('\n'),
};

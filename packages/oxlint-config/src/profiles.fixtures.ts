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
  'panda.config.mjs': "export default { include: ['src/**/*.jsx'] };\n",
  // Breaks three Panda rules at once: a selector without `&`, a value known only at run time, and
  // joined classes that set the same property.
  'src/panda-card.jsx':
    "import { css, cx } from '../styled-system/css';\n" +
    "const base = css({ color: 'ink', ':hover': { color: 'accent' } });\n" +
    "export const Card = ({ width }) => <div className={cx(base, css({ color: 'accent', width }))} />;\n",
  // Breaks two AWS CDK rules: names imported from a service module, and the environment read in a
  // construct.
  'src/lib/constructs/order-queue.js':
    "import { Queue } from 'aws-cdk-lib/aws-sqs';\nimport { Construct } from 'constructs';\n" +
    'export class OrderQueue extends Construct {\n  constructor(scope, id) {\n    super(scope, id);\n' +
    "    this.queue = new Queue(this, 'Queue', { queueName: process.env.QUEUE });\n  }\n}\n",
  'type-aware.ts': [
    'export const isApiPath = (path: string) => /^\\/api/.test(path);',
    "export function fail() { throw 'boom'; }",
    'export const badPromise = new Promise<void>((_resolve) => { return 42; });',
    'export function ternaryNullish(a: { id: number } | undefined, b: { id: number }) {',
    '  return a ? a : b;',
    '}',
    'export function withRetries(options: { retries?: number }) {',
    '  options.retries ||= 3;',
    '  return options.retries;',
    '}',
    '',
  ].join('\n'),
  'tsconfig.json':
    '{"files":["type-aware.ts","policy/type-aware-allowed.ts","policy/ambient.d.ts","policy/next-action.ts"],"compilerOptions":{"strict":true,"lib":["ES2022","DOM"]}}',
  // One assignment each from the browser env and from a user global. Both are readonly, so
  // `no-global-assign` reports them unless a nested config turns the rule off for the file.
  // `nested/app.js` assigns a global only the extended config declares; Oxlint reads `globals`
  // from the root config alone (oxc#24337), so that assignment is not reported.
  'root-fields/keep/app.js': 'window = {};\n__APP__ = 1;\n',
  'root-fields/off/app.js': 'window = {};\n__APP__ = 1;\n',
  'root-fields/nested/app.js': '__NESTED__ = 1;\n',
  // The Panda config includes only src/.
  'policy/panda-outside.jsx':
    "import { css } from '../styled-system/css';\nexport const card = css({ color: 'ink' });\n",
  'policy/baseline.ts': [
    'var legacy = 1;',
    'let fixed = 2;',
    'export function read(input: any) {',
    '  return legacy + fixed + Number(input);',
    '}',
    '',
  ].join('\n'),
  'policy/param-reassign.ts':
    'export function reset(value: number): number {\n  value = 1;\n  return value;\n}\n',
  'policy/param-property.ts':
    'export function reset(target: { count: number }): void {\n  target.count = 0;\n}\n',
  'policy/empty-catch.js': 'export function load(read) {\n  try {\n    read();\n  } catch {}\n}\n',
  'policy/empty-branch.js': 'export function check(isReady) {\n  if (isReady) {\n  }\n}\n',
  // Blocks that contain a comment, and functions with an empty body.
  'policy/empty-allowed.js': [
    'export function load(read) {',
    '  try {',
    '    read();',
    '  } catch {',
    '    // The cache is optional.',
    '  }',
    '  while (read()) {',
    '    // `read` advances the cursor.',
    '  }',
    '}',
    'export function noop() {}',
    'export const ignore = () => {};',
    '',
  ].join('\n'),
  // `no-param-reassign` alone reports the destructured prop, `react/immutability` alone reports
  // the property write, and both report the parameter that an Effect reads.
  'policy/react-params/label.tsx':
    'export function Label({ text }: { text: string }) {\n  text = text.trim();\n  return <p>{text}</p>;\n}\n',
  'policy/react-params/use-counter.ts': [
    "import { useState } from 'react';",
    'export function useCounter(target: { count: number }): number {',
    '  const [step] = useState(1);',
    '  target.count = 0;',
    '  return target.count + step;',
    '}',
    '',
  ].join('\n'),
  'policy/react-params/use-title.ts': [
    "import { useEffect } from 'react';",
    'export function useTitle(title: string): void {',
    "  title = 'Orders';",
    '  // effect: Keep the document title in sync.',
    '  useEffect(() => {',
    '    document.title = title;',
    '  }, [title]);',
    '}',
    '',
  ].join('\n'),
  // Patterns intentionally allowed (either outside enabled categories or excluded from `suspicious`).
  'policy/allowed.tsx': [
    "import { memo } from 'react';",
    'export const _token = 1; // trailing comment',
    '// TODO: keep workflow notes allowed',
    'export const parsed = +"42";',
    'export const Status = { OK: "ok" } as const;',
    'export type Status = (typeof Status)[keyof typeof Status];',
    'export namespace Helpers {',
    '  export function inner() { return 1; }',
    '}',
    'export function classify(flag: boolean) {',
    '  const format = (v: boolean) => String(v);',
    '  if (!flag) {',
    '    return /ok/.test(format(flag));',
    '  } else {',
    '    return false;',
    '  }',
    '}',
    'export type AnyFn<T extends (...args: any[]) => unknown> = T;',
    'export function maybeLabel(flag: boolean): string | undefined {',
    '  if (flag) return "yes";',
    '  return undefined;',
    '}',
    'export function mapActive(items: { active: boolean; id: string }[]) {',
    '  return items.map((item) => {',
    '    if (!item.active) return undefined;',
    '    return item.id;',
    '  });',
    '}',
    "export const Copy = () => <p>Don't escape apostrophes.</p>;",
    'export const Row = memo(() => <li />);',
    "export const mountRoot = () => document.getElementById('root');",
    'const app = { get: (_path: string, _fn: (req: unknown, res: unknown) => Promise<void>) => {} };',
    'app.get("/health", async (req, res) => {',
    '  await Promise.resolve([req, res]);',
    '});',
    '',
  ].join('\n'),
  // Type-aware patterns that stay allowed (`consistent-return: off`, `no-unnecessary-type-parameters: off`,
  // and union switches that keep a `default` branch alongside explicit cases).
  'policy/type-aware-allowed.ts': [
    'declare function decode<T>(raw: string): T;',
    'export function parse<T>(raw: string): T {',
    '  return decode<T>(raw);',
    '}',
    'export function maybeLabel(flag: boolean): string | undefined {',
    '  if (flag) {',
    '    return "yes";',
    '  }',
    '}',
    'export function logAll(items: string[]) {',
    '  items.forEach((item) => console.log(item));',
    '}',
    'export function labelKind(kind: "a" | "b"): string {',
    '  switch (kind) {',
    '    case "a":',
    '      return "A";',
    '    case "b":',
    '    default:',
    '      return "other";',
    '  }',
    '}',
    '',
  ].join('\n'),
  'policy/ambient.d.ts': 'declare var __BUILD_ID__: string;\n',
  'policy/merge.d.ts':
    'export interface Widget {\n  id: string;\n}\nexport declare const Widget: { create(): Widget };\n',
  'policy/global.d.ts':
    'export {};\ndeclare global {\n  interface Window {\n    appVersion: string;\n  }\n}\n',
  'policy/block-var.js':
    'export function pick(flag) {\n  if (flag) {\n    var picked = 1;\n  }\n  return picked;\n}\n',
  'policy/next-action.ts': 'export async function GET() {\n  return { ok: true };\n}\n',
  'policy/react-optins.tsx': [
    "import { useState } from 'react';",
    'export function Toggle({ on }: { on: boolean }) {',
    '  if (on) {',
    '    const [count] = useState(0);',
    '    return <input type="checkbox" checked={count > 0} />;',
    '  }',
    '  return <a href="https://example.com" target="_blank">docs</a>;',
    '}',
    'export const Single = () => <><span>only</span></>;',
    'export const Wrapper = ({ children }: { children: string }) => <>{children}</>;',
    '',
  ].join('\n'),
  'policy/nest/validation.pipe.ts':
    'export class ValidationPipe {\n  transform(value: any) {\n    return value;\n  }\n}\n',
  'policy/js-fallbacks.js': [
    'export function fail() { throw "boom"; }',
    'export const firstItem = (items) => items.length && items[0];',
    'export function reject() { return Promise.reject("bad"); }',
    'export async function syncAsync() { return 1; }',
    'export const exec = new Promise((_resolve) => { return 42; });',
    'export const buf = new Buffer(5);',
    '',
  ].join('\n'),
  'policy/buffer.ts': 'export const buffer = new Buffer(5);\n',
  'policy/redeclare.js':
    'export function run() {\n  var count = 1;\n  var count = 2;\n  return count;\n}\n',
  'policy/useless-return.ts': 'export function noop() {\n  return;\n}\n',
  'policy/cycle/a.ts': "import { b } from './b.js';\nexport const a = (): unknown => b;\n",
  'policy/cycle/b.ts': "import { a } from './a.js';\nexport const b = (): unknown => a;\n",
  'policy/type-cycle/a.ts': "import type { B } from './b.js';\nexport interface A {\n  b?: B;\n}\n",
  'policy/type-cycle/b.ts': "import type { A } from './a.js';\nexport interface B {\n  a?: A;\n}\n",
  // Import shapes that other rules of the `import` plugin reject. `client.js` exports the same API
  // as default and by name.
  'policy/imports/client.js':
    'export const setup = () => 1;\nexport const client = { setup };\nexport default client;\n',
  'policy/imports/allowed.js': [
    "import './styles.css';",
    "import logo from '/logo.svg';",
    "import client from './client.js';",
    "import * as api from './client.js';",
    'export const started = [logo, client.setup()];',
    'export const pick = (name) => api[name];',
    '',
  ].join('\n'),
  'policy/import-overlap/empty.js': "import {} from './self.js';\n",
  'policy/import-overlap/self.js':
    "import * as self from './self.js';\nexport const read = () => self;\n",
};

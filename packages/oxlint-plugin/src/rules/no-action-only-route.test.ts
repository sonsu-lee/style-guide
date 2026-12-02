import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noActionOnlyRoute } from './no-action-only-route.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('no-action-only-route', noActionOnlyRoute, {
  valid: [
    'export async function loader() { return null; }\nexport async function action() { return null; }',
    'export async function action() { return null; }\nexport default function Page() { return null; }',
    'export async function clientAction() { return null; }\nexport async function clientLoader() { return null; }',
    'export default function Page() { return null; }',
    'export const value = 1;',
    'function loader() { return null; }\nfunction action() { return null; }\nexport { loader, action };',
    'function Page() { return null; }\nexport { Page as default };\nexport function action() { return null; }',
    "export { default } from './page';\nexport { action } from './page';",
    "export * from './route.server';\nexport function action() { return null; }",
    'const handlers = { loader: () => null };\nexport const { loader } = handlers;\nexport const action = () => null;',
  ],
  invalid: [
    {
      code: 'export async function action() { return null; }',
      errors: [{ messageId: 'actionOnly' }],
    },
    {
      code: 'export async function clientAction() { return null; }',
      errors: [{ messageId: 'actionOnly' }],
    },
    {
      code: 'export async function action() { return null; }\nexport const Loader = () => null;',
      errors: [{ messageId: 'actionOnly' }],
    },
    {
      code: 'const handlers = { action: () => null };\nexport const { action } = handlers;',
      errors: [{ messageId: 'actionOnly' }],
    },
  ],
});

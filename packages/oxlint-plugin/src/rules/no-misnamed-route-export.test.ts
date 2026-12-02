import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noMisnamedRouteExport } from './no-misnamed-route-export.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('no-misnamed-route-export', noMisnamedRouteExport, {
  valid: [
    'export default function Page() { return null; }',
    'export async function loader() { return null; }\nexport async function action() { return null; }',
    'export const clientLoader = async () => null;\nexport const clientAction = async () => null;',
    'export function ErrorBoundary() { return null; }\nexport function HydrateFallback() { return null; }',
    'export function meta() { return []; }\nexport function links() { return []; }\nexport function headers() { return new Response(); }',
    'export function shouldRevalidate() { return true; }\nexport const handle = {};',
    'export const middleware = [];\nexport const clientMiddleware = [];',
    'export interface Meta { title: string }\nexport type Route = { id: string };',
    'export const formatPrice = (value: number) => String(value);',
  ],
  invalid: [
    {
      code: 'export const Loader = () => null;',
      errors: [{ messageId: 'misnamed', data: { name: 'Loader', expected: 'loader' } }],
    },
    {
      code: 'export const ErrorBoundry = () => null;',
      errors: [
        { messageId: 'misnamed', data: { name: 'ErrorBoundry', expected: 'ErrorBoundary' } },
      ],
    },
    {
      code: 'export const loadr = () => null;',
      errors: [{ messageId: 'misnamed', data: { name: 'loadr', expected: 'loader' } }],
    },
    {
      code: 'function loader() { return null; }\nexport { loader as Loader };',
      errors: [{ messageId: 'misnamed', data: { name: 'Loader', expected: 'loader' } }],
    },
    {
      code: 'const handlers = { Loader: () => null };\nexport const { Loader } = handlers;',
      errors: [{ messageId: 'misnamed', data: { name: 'Loader', expected: 'loader' } }],
    },
  ],
});

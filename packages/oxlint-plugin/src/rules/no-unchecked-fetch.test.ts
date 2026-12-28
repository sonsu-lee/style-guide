import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noUncheckedFetch } from './no-unchecked-fetch.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('no-unchecked-fetch', noUncheckedFetch, {
  valid: [
    {
      name: 'checks ok before reading the body',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          return response.json();
        }
      `,
    },
    {
      name: 'checks status before reading the body',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if (response.status !== 200) throw new Error('Could not load orders');
          return response.text();
        }
      `,
    },
    {
      name: 'returns the response for the caller to check',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          return response;
        }
      `,
    },
    {
      name: 'ignores a response that does not come from fetch',
      code: `
        declare function request(): Promise<{ json: () => Promise<unknown> }>;
        async function load() {
          const response = await request();
          return response.json();
        }
      `,
    },
    {
      name: 'ignores a local fetch binding',
      code: `
        declare function fetch(): Promise<{ json: () => Promise<unknown> }>;
        async function load() {
          const response = await fetch();
          return response.json();
        }
      `,
    },
    {
      name: 'allows a truthy response check only when no body is read',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if (!response) throw new Error('No response');
          return response;
        }
      `,
    },
    {
      name: 'checks status through an allowlist',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if (![200, 201].includes(response.status)) throw new Error('Could not load orders');
          return response.json();
        }
      `,
    },
    {
      name: 'checks status before reading the body in the same condition',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if (response.ok && (await response.json())) return;
        }
      `,
    },
    {
      name: 'checks the response assigned last',
      code: `
        async function load() {
          let response = await fetch('/api/orders');
          response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          return response.json();
        }
      `,
    },
    {
      name: 'does not track a fetch reassigned inside a nested function',
      code: `
        async function load() {
          let response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          const reload = async () => {
            response = await fetch('/api/orders');
          };
          return response.json();
        }
      `,
    },
    {
      name: 'checks a fetch assigned inside the condition',
      code: `
        async function load() {
          let response;
          if (!(response = await fetch('/api/orders')).ok) throw new Error('Could not load orders');
          return response.json();
        }
      `,
    },
    {
      name: 'does not leak a branch-local fetch into the sibling path',
      code: `
        async function load(retry: boolean) {
          let response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          if (retry) {
            response = await fetch('/api/orders');
          } else {
            return response.json();
          }
          return null;
        }
      `,
    },
    {
      name: 'does not track a body value assigned from a response',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          let blob;
          blob = await response.blob();
          return blob.text();
        }
      `,
    },
    {
      name: 'keeps a checked response when it is reassigned to a clone',
      code: `
        async function load() {
          let response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          response = response.clone();
          return response.json();
        }
      `,
    },
    {
      name: 'does not track an alias of a checked response',
      code: `
        async function load() {
          let response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          let other;
          other = response;
          return other.json();
        }
      `,
    },
    {
      name: 'clears an alias when the original response is checked',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          let other;
          other = response;
          if (!response.ok) throw new Error('Could not load orders');
          return other.json();
        }
      `,
    },
    {
      name: 'clears a chain of aliases when the original is checked',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          let first;
          let second;
          first = response;
          second = first;
          if (!response.ok) throw new Error('Could not load orders');
          return second.json();
        }
      `,
    },
    {
      name: 'ignores a body read directly from a custom request',
      code: `
        async function load() {
          return (await request('/api/orders')).json();
        }
      `,
    },
    {
      name: 'ignores a direct body read from a local fetch binding',
      code: `
        async function load() {
          const fetch = createFetch();
          return (await fetch('/api/orders')).json();
        }
      `,
    },
    {
      name: 'ignores fetch on an object other than globalThis',
      code: `
        async function load() {
          return (await client.fetch('/api/orders')).json();
        }
      `,
    },
    {
      name: 'ignores fetch on a local globalThis binding',
      code: `
        async function load() {
          const globalThis = createClient();
          return (await globalThis.fetch('/api/orders')).json();
        }
      `,
    },
    {
      name: 'checks a globalThis.fetch response before reading the body',
      code: `
        async function load() {
          const response = await globalThis.fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          return response.bytes();
        }
      `,
    },
    {
      name: 'allows reading only the status directly from fetch',
      code: `
        async function load() {
          return (await fetch('/api/orders')).status;
        }
      `,
    },
  ],
  invalid: [
    {
      name: 'reports a body read directly from fetch',
      code: `
        async function load() {
          return (await fetch('/api/orders')).json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a direct body read once when the body is read again',
      code: `
        async function load() {
          return (await (await fetch('/api/orders')).blob()).text();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports bytes without a status check',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          return response.bytes();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a globalThis.fetch response without a status check',
      code: `
        async function load() {
          const response = await globalThis.fetch('/api/orders');
          return response.json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a body read directly from globalThis.fetch',
      code: `
        async function load() {
          return (await globalThis.fetch('/api/orders')).json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports json without a status check',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          return response.json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports text without a status check',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          return response.text();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a truthy response check',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if (response) return response.json();
          throw new Error('No response');
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a body read before the check',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          const body = await response.json();
          if (!response.ok) throw new Error('Could not load orders');
          return body;
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a body read before a later status check in the same condition',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          if ((await response.json()) && response.ok) return;
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a status access inside a deferred condition callback',
      code: `
        async function load(items: unknown[]) {
          const response = await fetch('/api/orders');
          if (items.some(() => response.ok)) return;
          return response.json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports when fetch is a configured global',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          return response.json();
        }
      `,
      languageOptions: { globals: { fetch: 'readonly' } },
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a body read on a response reassigned from fetch',
      code: `
        async function load() {
          let response = await fetch('/api/orders');
          if (!response.ok) throw new Error('Could not load orders');
          response = await fetch('/api/orders');
          return response.json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a string-literal computed body reader',
      code: `
        async function load() {
          const response = await fetch('/api/orders');
          return response['json']();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a body read on the right side of a reassignment',
      code: `
        async function load() {
          let response = await fetch('/api/orders');
          response = await response.json();
          return response;
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'keeps tracking after a conditional non-fetch reassignment',
      code: `
        declare function request(): Promise<{ json: () => Promise<unknown> }>;
        async function load(useCache: boolean) {
          let response = await fetch('/api/orders');
          if (useCache) {
            response = await request();
          }
          return response.json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'keeps tracking when a nested function resets the binding',
      code: `
        async function load() {
          let response = await fetch('/api/orders');
          const reset = () => {
            response = null as unknown as Response;
          };
          return response.json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
    {
      name: 'reports a fetch assigned after the declaration',
      code: `
        async function load() {
          let response;
          response = await fetch('/api/orders');
          return response.json();
        }
      `,
      errors: [{ messageId: 'uncheckedFetch' }],
    },
  ],
});

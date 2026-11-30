import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noQueryDataMutation } from './no-query-data-mutation.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

const query = `
import { useQuery } from '@tanstack/react-query';
declare const id: string;
declare const item: string;
declare function fetchOrder(id: string): Promise<{ items: string[]; total: number }>;
`;

function withQuery(code: string): string {
  return `${query}\n${code}`;
}

ruleTester.run('no-query-data-mutation', noQueryDataMutation, {
  valid: [
    {
      name: 'reads query data',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          return order.data?.items.length;
        }
      `),
    },
    {
      name: 'copies query data before changing it',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          return [...(order.data?.items ?? []), item];
        }
      `),
    },
    {
      name: 'reads through array methods that do not mutate',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          return order.data?.items.map((value) => value.toUpperCase());
        }
      `),
    },
    {
      name: 'ignores an object that is not query data',
      code: `
        const state = { data: { items: [] as string[] } };
        state.data.items.push(item);
      `,
    },
    {
      name: 'ignores a shadowing parameter',
      code: `
        function update(order: { data: { items: string[] } }) {
          order.data.items.push(item);
        }
      `,
    },
    {
      name: 'does not treat a clone as cached data',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          const copy = structuredClone(order.data);
          copy?.items.push(item);
        }
      `),
    },
    {
      name: 'calls setQueryData instead of mutating',
      code: withQuery(`
        function useOrder(client: { setQueryData: (key: unknown, value: unknown) => void }) {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          client.setQueryData(['order', id], order.data);
        }
      `),
    },
  ],
  invalid: [
    {
      name: 'reports a mutating array method on query data',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          order.data?.items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports assignment below query data',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          order.data.items = [];
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports assignment to the data property',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          order.data = undefined;
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports delete below query data',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          delete order.data.items[0];
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports sort on query data',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          order.data.items.sort();
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports mutation of destructured data',
      code: withQuery(`
        function useOrder() {
          const { data } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          data?.items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports mutation of a query data alias',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          const items = order.data.items;
          items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports a direct inline mutation',
      code: withQuery(`
        function useOrder() {
          useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) }).data?.items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports Object.assign into query data',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          Object.assign(order.data, { total: 0 });
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'follows an aliased hook import',
      code: `
        import { useQuery as useOrders } from '@tanstack/react-query';
        declare const id: string;
        declare const item: string;
        declare function fetchOrder(id: string): Promise<{ items: string[] }>;
        function useOrder() {
          const order = useOrders({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          order.data.items.push(item);
        }
      `,
      errors: [{ messageId: 'dataMutation' }],
    },
  ],
});

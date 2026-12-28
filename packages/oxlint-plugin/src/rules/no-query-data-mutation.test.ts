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

function withClient(code: string): string {
  return `
    import { QueryClient, useQueryClient } from '@tanstack/react-query';
    interface Order { items: string[]; total: number }
    declare const item: string;
    ${code}
  `;
}

ruleTester.run('no-query-data-mutation', noQueryDataMutation, {
  valid: [
    {
      name: 'allows an updater that returns a new value',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData<Order>(['order'], (old) => old && { ...old, items: [...old.items, item] });
      `),
    },
    {
      name: 'allows an updater that changes a clone',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData<Order>(['order'], (old) => {
          const next = structuredClone(old);
          next?.items.push(item);
          return next;
        });
        client.setQueryData<Order>(['order'], (old) => {
          old = structuredClone(old);
          old?.items.push(item);
          return old;
        });
      `),
    },
    {
      name: 'allows changing a rest copy of cached data',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData(['order'], ({ items, ...rest }) => {
          rest.total = 0;
          return { ...rest, items };
        });
        client.setQueryData(['items'], ([, ...others]) => { others.push(item); return others; });
      `),
    },
    {
      name: 'allows changing a rest copy through an alias or a callback declared before it',
      code: withQuery(`
        function useOrder() {
          const update = () => { rest.total = 0; };
          const { data } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          const { items, ...rest } = data;
          const copy = rest;
          delete copy.total;
          Object.assign(copy, { total: 0 });
        }
      `),
    },
    {
      name: 'allows an updater that calls a mutator on a new object',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData(['items'], (old) => [...old].sort());
        client.setQueryData(['ids'], (old) => new Set(old).add(item));
        client.setQueryData(['order'], { items: [item], total: 0 });
      `),
    },
    {
      name: 'allows changing an Immer draft',
      code: withClient(`
        import { produce } from 'immer';
        const client = new QueryClient();
        client.setQueryData(['order'], produce((draft) => { draft.items.push(item); }));
        client.setQueryData(['order'], (old) => produce(old, (draft) => { draft.items.push(item); }));
      `),
    },
    {
      name: 'allows copying data read from a client',
      code: withClient(`
        const client = new QueryClient();
        const order = client.getQueryData<Order>(['order']);
        const items = [...(order?.items ?? [])];
        items.push(item);
      `),
    },
    {
      name: 'ignores an unrelated object with the same methods',
      code: withClient(`
        class Store {
          setQueryData(key: string[], updater: (old: Order) => Order) {}
          getQueryData(key: string[]): Order { return { items: [], total: 0 }; }
        }
        const store = new Store();
        store.setQueryData(['order'], (old) => { old.items.push(item); return old; });
        store.getQueryData(['order']).items.push(item);
        function update(client: Store) { client.getQueryData(['order']).total = 0; }
      `),
    },
    {
      name: 'ignores a QueryClient that TanStack Query does not export',
      code: `
        import { QueryClient } from './query-client';
        const client = new QueryClient();
        client.getQueryData(['order']).items.push('a');
        function update(other: QueryClient) { other.getQueryData(['order']).items.push('a'); }
      `,
    },
    {
      name: 'ignores a parameter that shadows a client',
      code: withClient(`
        const client = new QueryClient();
        function update(client: { getQueryData(key: string[]): Order }) {
          client.getQueryData(['order']).items.push(item);
        }
      `),
    },
    {
      name: 'stops at clients initialized from each other',
      code: withClient(`
        const first = second;
        const second = first;
        first.getQueryData(['order']).items.push(item);
      `),
    },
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
    {
      name: 'does not report replacing a local data binding',
      code: withQuery(`
        function useOrder() {
          let { data } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          data = structuredClone(data);
          data.items.push(item);
        }
      `),
    },
    {
      name: 'does not report replacing a query result alias',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          let copy = order;
          copy = structuredClone(order);
          copy.data.items.push(item);
        }
      `),
    },
    {
      name: 'does not report updating a local value',
      code: withQuery(`
        function useOrder() {
          let { data } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          data++;
        }
      `),
    },
    {
      name: 'ignores a dynamic mutator name',
      code: withQuery(`
        function useOrder(method: 'push') {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          order.data.items[method](item);
        }
      `),
    },
  ],
  invalid: [
    {
      name: 'reports an updater that mutates and returns the cached object',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData<Order>(['order'], (old) => {
          old?.items.push(item);
          return old;
        });
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports a mutating updater that returns a shallow copy',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData<Order>(['order'], function (old) {
          old.items.push(item);
          return { ...old };
        });
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports a mutating setQueriesData updater',
      code: withClient(`
        const client = new QueryClient();
        client.setQueriesData<Order>({ queryKey: ['order'] }, (old) => {
          old.total = 0;
          return old;
        });
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports destructured and aliased updater data',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData(['order'], ({ items }) => { items.push(item); return { items }; });
        client.setQueryData(['order'], (old) => {
          const { items } = old;
          items.sort();
          return old;
        });
      `),
      errors: [{ messageId: 'dataMutation' }, { messageId: 'dataMutation' }],
    },
    {
      name: 'reports updater data with a default value and an optional client call',
      code: withClient(`
        function add(client?: QueryClient) {
          client?.setQueryData(['order'], (old = { items: [], total: 0 }) => {
            old.items.push(item);
            return old;
          });
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports cached members below a rest copy',
      code: withQuery(`
        function useOrder() {
          const { data } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          const { total, ...rest } = data;
          rest.items.push(item);
          rest.items[0] = item;
          const { items } = rest;
          items.sort();
        }
      `),
      errors: [
        { messageId: 'dataMutation' },
        { messageId: 'dataMutation' },
        { messageId: 'dataMutation' },
      ],
    },
    {
      name: 'reports elements below an array rest copy',
      code: withClient(`
        const client = new QueryClient();
        client.setQueryData(['orders'], ([first, ...others]) => {
          others[0].total = 0;
          const [second] = others;
          second.items.push(item);
          return [first, ...others];
        });
      `),
      errors: [{ messageId: 'dataMutation' }, { messageId: 'dataMutation' }],
    },
    {
      name: 'reports data below a rest copy of a query result',
      code: withQuery(`
        function useOrder() {
          const { status, ...rest } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          rest.data.items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports mutation of data read from a client',
      code: withClient(`
        const client = new QueryClient();
        const order = client.getQueryData<Order>(['order']);
        order?.items.push(item);
        client.getQueryData<Order>(['order'])!.total = 0;
        Object.assign(client.getQueryData<Order>(['order']), { total: 0 });
      `),
      errors: [
        { messageId: 'dataMutation' },
        { messageId: 'dataMutation' },
        { messageId: 'dataMutation' },
      ],
    },
    {
      name: 'recognizes useQueryClient and its aliases',
      code: withClient(`
        function useAdd() {
          const client = useQueryClient();
          const cache = client;
          return () => cache.getQueryData<Order>(['order'])?.items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'recognizes a parameter annotated with an imported QueryClient type',
      code: `
        import type { QueryClient } from '@tanstack/react-query';
        function add(client: QueryClient, item: string) {
          const order = client.getQueryData<{ items: string[] }>(['order']);
          order?.items.push(item);
        }
      `,
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'recognizes a client declared after the function that uses it',
      code: withClient(`
        function add() {
          const order = client.getQueryData<Order>(['order']);
          order?.items.push(item);
        }
        const client = new QueryClient();
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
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
      name: 'reports mutation of data destructured from a query result binding',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          const { data } = order;
          data.items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports mutation of data through a query result alias',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          const copy = order;
          copy.data.items.push(item);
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
      name: 'reports a mutation before the local binding is replaced',
      code: withQuery(`
        function useOrder() {
          let { data } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          data.items.push(item);
          data = structuredClone(data);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports a computed literal mutator',
      code: withQuery(`
        function useOrder() {
          const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          order.data.items['push'](item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports a destructured member of cached data',
      code: withQuery(`
        function useOrder() {
          const { data } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          const { items } = data;
          items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports a nested destructured member',
      code: withQuery(`
        function useOrder() {
          const { data: { items } } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          items.push(item);
        }
      `),
      errors: [{ messageId: 'dataMutation' }],
    },
    {
      name: 'reports a callback declared before the query',
      code: withQuery(`
        function useOrder() {
          const update = () => query.data.items.push(item);
          const query = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
          update();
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

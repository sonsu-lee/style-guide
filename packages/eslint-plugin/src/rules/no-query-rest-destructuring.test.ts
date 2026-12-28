import * as parser from '@typescript-eslint/parser';
import { RuleTester } from '@typescript-eslint/rule-tester';

import { noQueryRestDestructuring } from './no-query-rest-destructuring.ts';

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
  },
});

const filename = `${import.meta.dirname}/fixtures/file.ts`;
const query = `import { useQuery } from '@tanstack/react-query';
declare const id: string;
declare function fetchOrder(id: string): Promise<{ id: string }>;
`;

function withQuery(code: string): { code: string; filename: string } {
  return { code: `${query}\n${code}`, filename };
}

tester.run('no-query-rest-destructuring', noQueryRestDestructuring, {
  valid: [
    withQuery(`
      const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
      const { data, isPending } = order;
    `),
    withQuery(`
      const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
      const { data } = order;
    `),
    {
      code: `
        const value = { data: 1, extra: 2 };
        const { data, ...rest } = value;
      `,
      filename,
    },
    withQuery(`
      const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
      const [first, ...rest] = [order];
    `),
    {
      code: `
        interface DatabaseQueryResult {
          data: number;
          rows: number;
        }
        const result = {} as DatabaseQueryResult;
        const { data, ...rest } = result;
      `,
      filename,
    },
    {
      code: `
        interface UseQueryResult {
          data: number;
          extra: number;
        }
        const local = {} as UseQueryResult;
        const { data, ...rest } = local;
      `,
      filename,
    },
    {
      code: `
        import type { UseQueryResult } from '@tanstack/react-query';
        interface Container<T> {
          data: T;
          value: T;
        }
        const container = {} as Container<UseQueryResult<string>>;
        const { data, ...rest } = container;
      `,
      filename,
    },
    {
      ...withQuery(`
        import { useMutation } from '@tanstack/react-query';
        const mutation = useMutation({ mutationFn: () => fetchOrder(id) });
        const { data, ...rest } = mutation;
      `),
    },
    {
      ...withQuery(`
        import type { UseSuspenseQueryResult } from '@tanstack/react-query';
        type Wrapped = Omit<{ data: UseSuspenseQueryResult<string>; extra: number }, 'extra'>;
        const wrapped = {} as Wrapped;
        const { data, ...rest } = wrapped;
      `),
    },
  ],
  invalid: [
    {
      ...withQuery(`
        const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
        const { data, ...rest } = order;
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        const { data, ...rest } = useQuery({
          queryKey: ['order', id],
          queryFn: () => fetchOrder(id),
        });
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
        if (order.isSuccess) {
          const { data, ...rest } = order;
        }
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
        if (order.isPlaceholderData) {
          const { data, ...rest } = order;
        }
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        import { useInfiniteQuery } from '@tanstack/react-query';
        const orders = useInfiniteQuery({ queryKey: ['orders'], queryFn: () => fetchOrder(id) });
        if (orders.isPlaceholderData) {
          const { data, ...rest } = orders;
        }
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        declare const flag: boolean;
        const { data, ...rest } = flag
          ? useQuery({ queryFn: () => fetchOrder(id) })
          : useQuery({ queryFn: () => 1 });
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        import { useSuspenseQuery } from '@tanstack/react-query';
        const { data, ...rest } = useSuspenseQuery({
          queryKey: ['order', id],
          queryFn: () => fetchOrder(id),
        });
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        import { useSuspenseQuery } from '@tanstack/react-query';
        const order = useSuspenseQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
        if (order.isSuccess) {
          const { data, ...rest } = order;
        }
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        import { type UseSuspenseQueryResult, useSuspenseQuery } from '@tanstack/react-query';
        type OrderResult = UseSuspenseQueryResult<{ id: string }>;
        function useOrder(): OrderResult {
          return useSuspenseQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
        }
        const { data, ...rest } = useOrder();
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
  ],
});

import { queryOptions, useQuery } from '@tanstack/react-query';

declare function fetchOrder(id: string): Promise<string>;

export function useVoidOrder(id: string) {
  return useQuery(
    queryOptions({
      queryKey: ['order', id],
      // expect: error sonsu-lee-eslint/no-void-query-fn -- The query succeeds without caching an order.
      queryFn: () => undefined,
    }),
  );
}

export function useOrder(id: string) {
  return useQuery(
    queryOptions({
      queryKey: ['order', id],
      queryFn: () => fetchOrder(id),
    }),
  );
}

import { queryOptions, useQuery } from '@tanstack/react-query';

interface Order {
  items: string[];
}

declare function fetchOrder(id: string): Promise<Order>;

export function useCachedOrder(id: string, item: string) {
  const order = useQuery(
    queryOptions({
      queryKey: ['order', id],
      queryFn: () => fetchOrder(id),
    }),
  );
  // expect: error sonsu-lee(no-query-data-mutation) -- The cached order changes without notifying its readers.
  order.data?.items.push(item);
  return order;
}

export function useCopiedOrder(id: string, item: string) {
  const order = useQuery(
    queryOptions({
      queryKey: ['order', id],
      queryFn: () => fetchOrder(id),
    }),
  );
  return [...(order.data?.items ?? []), item];
}

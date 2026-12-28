import { type QueryClient, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';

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

function orderOptions(id: string) {
  return queryOptions({
    queryKey: ['order', id],
    queryFn: () => fetchOrder(id),
  });
}

export function useMutatingUpdater(id: string) {
  const client = useQueryClient();
  return (item: string) => {
    client.setQueryData(orderOptions(id).queryKey, (old) => {
      // expect: error sonsu-lee(no-query-data-mutation) -- Returning the same object notifies no reader.
      old?.items.push(item);
      return old;
    });
  };
}

export function useCopyingUpdater(id: string) {
  const client = useQueryClient();
  return (item: string) => {
    client.setQueryData(
      orderOptions(id).queryKey,
      (old) => old && { ...old, items: [...old.items, item] },
    );
  };
}

export function addToCachedOrder(client: QueryClient, id: string, item: string) {
  const order = client.getQueryData(orderOptions(id).queryKey);
  // expect: error sonsu-lee(no-query-data-mutation) -- The cached order changes without notifying its readers.
  order?.items.push(item);
}

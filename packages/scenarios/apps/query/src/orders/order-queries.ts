import {
  infiniteQueryOptions,
  queryOptions,
  type UseSuspenseQueryResult,
  useInfiniteQuery,
  useQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';

type OrderStatus = 'pending' | 'shipped';

export const orderKeys = {
  detail: (id: string) => ['order', id] as const,
};

async function fetchSummary(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Order request failed: ${response.status}`);
  }
  return response.text();
}

export function fetchOrder(id: string): Promise<string> {
  return fetchSummary(`/api/orders/${encodeURIComponent(id)}`);
}

function fetchOrders(status: OrderStatus): Promise<string> {
  return fetchSummary(`/api/orders?status=${status}`);
}

export function filteredOrderOptions(status: OrderStatus) {
  // expect: error @tanstack/query(exhaustive-deps) -- Pending and shipped orders overwrite the same cache entry.
  return queryOptions({
    queryKey: ['orders'],
    queryFn: () => fetchOrders(status),
  });
}

export function useFilteredOrders(status: OrderStatus) {
  return useSuspenseQuery(
    // expect: error @tanstack/query(exhaustive-deps) -- Changing the filter can keep showing the previous results.
    queryOptions({
      queryKey: ['orders'],
      queryFn: () => fetchOrders(status),
    }),
  );
}

export function orderDetailOptions(id: string) {
  return queryOptions({
    queryKey: orderKeys.detail(id),
    queryFn: () => fetchOrder(id),
  });
}

export function useSuspenseOrderDetail(id: string) {
  // expect: error sonsu-lee-eslint/no-query-rest-destructuring -- The rest object observes every suspense result field.
  const { data, ...rest } = useSuspenseQuery(
    queryOptions({
      queryKey: orderKeys.detail(id),
      queryFn: () => fetchOrder(id),
    }),
  );
  return { data, rest };
}

export function useNarrowedSuspenseOrder(id: string) {
  const order = useSuspenseQuery(
    queryOptions({
      queryKey: orderKeys.detail(id),
      queryFn: () => fetchOrder(id),
    }),
  );
  if (order.isSuccess) {
    // expect: error sonsu-lee-eslint/no-query-rest-destructuring -- A narrowed suspense result still carries every field.
    const { data, ...rest } = order;
    return { data, rest };
  }
  return null;
}

export function usePlaceholderOrder(id: string) {
  const order = useQuery(orderDetailOptions(id));
  if (order.isPlaceholderData) {
    // expect: error sonsu-lee-eslint/no-query-rest-destructuring -- A placeholder result still carries every field.
    const { data, ...rest } = order;
    return { data, rest };
  }
  return null;
}

export function usePlaceholderOrders(status: OrderStatus) {
  const orders = useInfiniteQuery(
    infiniteQueryOptions({
      queryKey: ['orders', status],
      queryFn: () => fetchOrders(status),
      initialPageParam: 1,
      getNextPageParam: () => 2,
    }),
  );
  if (orders.isPlaceholderData) {
    // expect: error sonsu-lee-eslint/no-query-rest-destructuring -- An infinite placeholder result still carries every field.
    const { data, ...rest } = orders;
    return { data, rest };
  }
  return null;
}

type SuspenseOrderResult = UseSuspenseQueryResult<string, Error | null>;

function useOrderResult(id: string): SuspenseOrderResult {
  return useSuspenseQuery(
    queryOptions({
      queryKey: orderKeys.detail(id),
      queryFn: () => fetchOrder(id),
    }),
  );
}

export function useAliasedSuspenseOrder(id: string) {
  // expect: error sonsu-lee-eslint/no-query-rest-destructuring -- An annotated return type hides the TanStack alias.
  const { data, ...rest } = useOrderResult(id);
  return { data, rest };
}

export function brokenInfiniteOptions() {
  // expect: error @tanstack/query(infinite-query-property-order) -- queryFn must come before the page-param getters.
  return infiniteQueryOptions({
    getNextPageParam: () => 2,
    queryFn: () => fetchOrders('pending'),
    queryKey: ['orders'],
    initialPageParam: 1,
  });
}

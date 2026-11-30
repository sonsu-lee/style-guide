import { queryOptions, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { fetchOrder, orderKeys } from './order-queries.ts';

export function SharedOrderDetail({ orderId }: { orderId: string }) {
  const order = useQuery(
    // expect: error @tanstack/query(exhaustive-deps) -- A second order can display the first order's details.
    queryOptions({
      queryKey: ['order'],
      queryFn: () => fetchOrder(orderId),
    }),
  );
  return <p>{order.data}</p>;
}

export function OrderDetail({ orderId }: { orderId: string }) {
  const order = useQuery(
    queryOptions({
      queryKey: ['order', orderId],
      queryFn: () => fetchOrder(orderId),
    }),
  );
  return <p>{order.data}</p>;
}

export function OrderDetailWithKeyFactory({ orderId }: { orderId: string }) {
  const order = useQuery(
    queryOptions({
      queryKey: orderKeys.detail(orderId),
      queryFn: () => fetchOrder(orderId),
    }),
  );
  return <p>{order.data}</p>;
}

export function RestOrderDetail({ orderId }: { orderId: string }) {
  // expect: error sonsu-lee-eslint/no-query-rest-destructuring -- The rest object observes every result field.
  const { data, ...rest } = useQuery(
    queryOptions({
      queryKey: orderKeys.detail(orderId),
      queryFn: () => fetchOrder(orderId),
    }),
  );
  return (
    <p>
      {data}
      {rest.isPending}
    </p>
  );
}

export function UnstableOrderDetail({ orderId }: { orderId: string }) {
  const order = useQuery(
    queryOptions({
      queryKey: orderKeys.detail(orderId),
      queryFn: () => fetchOrder(orderId),
    }),
  );
  // expect: error @tanstack/query(no-unstable-deps) -- A query result is not a stable dependency.
  const value = useMemo(() => order.data, [order]);
  return <p>{value}</p>;
}

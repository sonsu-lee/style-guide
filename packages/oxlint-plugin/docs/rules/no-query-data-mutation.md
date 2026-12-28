# no-query-data-mutation

Report writes to data cached by TanStack Query, whether it comes from a query hook or from a `QueryClient`.

## Rule details

The query cache shares one object with every component that reads the same key. Mutating that object changes what later renders observe without notifying React Query, so the cache and the rendered UI can disagree and a refetch can discard the change.

The rule follows bindings created in the same file:

- `const order = useQuery(...)` marks `order` as a query result.
- `const copy = order` marks `copy` as a query result too.
- `const { data } = order` and `const { data } = useQuery(...)` mark `data` as the cached value. Direct property access, such as `useQuery(...).data` or `order.data.items`, also follows the cached value and its members.
- `const items = order.data.items` marks `items` as cached data.
- `client.getQueryData(...)` is cached data, and so is a binding initialized from it.
- The first parameter of a function written inline as the second argument of `client.setQueryData` or `client.setQueriesData` is cached data.
- An assignment, update, `delete`, mutating method call (`push`, `splice`, `sort`, and similar), or `Object.assign` on that value is reported. String-literal computed methods such as `items['push']` are included.
- Destructuring cached data propagates the cached classification to its members, including nested destructuring. An object or array collected with rest (`...rest`) is a new value, so writing to it is allowed, but its members are still cached data: `rest.total = 0` is allowed and `rest.items.push(item)` is reported.

The rule recognizes these clients when `QueryClient` or `useQueryClient` is imported from a TanStack Query package:

- `new QueryClient()` and `useQueryClient()`
- a `const` initialized with one of them, or with another recognized client
- a variable or parameter annotated as `QueryClient`, such as `(client: QueryClient) => ...`

Any other object with a `getQueryData` or `setQueryData` method is ignored.

Examples of code that this rule reports:

```ts
const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });

order.data.items.push(item);
order.data.items = [];
order.data.items.sort();
delete order.data.items[0];
Object.assign(order.data, { total: 0 });

const queryClient = useQueryClient();

queryClient.getQueryData<Order>(orderKeys.detail(id))?.items.push(item);

queryClient.setQueryData<Order>(orderKeys.detail(id), (old) => {
  old?.items.push(item);
  return old;
});
```

Examples of code that this rule allows:

```ts
const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });

return [...(order.data?.items ?? []), item];

const copy = structuredClone(order.data);
copy.items.push(item);

queryClient.setQueryData(orderKeys.detail(id), nextOrder);

queryClient.setQueryData<Order>(
  orderKeys.detail(id),
  (old) => old && { ...old, items: [...old.items, item] },
);
```

An updater that mutates its parameter is reported even if it returns a new object: `{ ...old }` still shares `old.items` with the cached value.

The rule has no options or autofix. Create a new value and write it through `setQueryData`, or refetch the query.

## What the rule cannot see

- It recognizes hooks imported from the TanStack Query packages. It does not follow a query result passed as a function argument, returned from another function, or stored on an object.
- It has no type information. It does not recognize a client imported from another file, destructured from an object or array (including `useState(() => new QueryClient())`), stored on an object or class (`this.client`), or passed to a callback without a `QueryClient` annotation.
- It does not check an updater passed by name or returned from a call, such as `setQueryData(key, addItem)`. Immer's `produce(...)` is therefore allowed.
- It does not follow cached data from other client methods, such as `getQueriesData`, `getQueryState`, `fetchQuery`, or `ensureQueryData`.
- It does not track a binding assigned after its declaration (`let copy; copy = order;`). Reassigning a tracked local binding stops the rule from following it.
- It does not follow the loop variable of `for...of`. In `for (const line of order.data.items) line.quantity = 0`, the write changes a cached object but is not reported.
- It does not report custom wrappers that return cached data without calling a TanStack Query hook in the same file.
- It reports mutating method names by receiver, like [`no-machine-context-mutation`](no-machine-context-mutation.md); a non-mutating method with the same name is also reported.

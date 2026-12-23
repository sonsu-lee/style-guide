# no-void-query-fn

Report TanStack Query `queryFn` functions that resolve with `void` or `undefined`.

## Rule details

TanStack Query rejects `undefined` as query data and treats the query as failed. A function that logs, saves, or otherwise finishes without returning data causes the query to fail at runtime instead of populating the cache. The rule checks the return type through TypeScript, including the awaited type of a Promise and every callable member of a union, so a conditional query using `skipToken` is still checked when enabled.

Examples of code that this rule reports:

```ts
useQuery({ queryKey: ['order', id], queryFn: async () => {} });
useQuery({ queryKey: ['order', id], queryFn: () => undefined });
useQuery({ queryKey: ['order', id], queryFn: async () => (id ? 'order' : undefined) });

const load = async () => {};
useQuery({ queryKey: ['order', id], queryFn: load });
```

Examples of code that this rule allows:

```ts
useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
useQuery({ queryKey: ['order', id], queryFn: async () => 'order' });
queryOptions({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
```

The rule has no options or autofix. Return the fetched value or throw; a query function that must perform a side effect should still return the data the cache stores.

## What the rule cannot see

- It runs only in files that import from an `@tanstack/*-query` package.
- It checks static object properties named `queryFn`, including quoted and computed string-literal keys. A computed identifier is ignored because its runtime value is unknown.
- It does not inspect arguments or references passed through custom wrappers.
- It does not resolve a function whose return type is `any` or `unknown`.
- It does not report a `queryFn` that returns a thenable resolving to `never`; that function throws and the query fails instead of caching `undefined`.

# no-query-rest-destructuring

Report object rest destructuring of a TanStack Query result.

## Rule details

A query result object carries every state field: `data`, `error`, `isPending`, `isFetching`, `isSuccess`, and others. Rest destructuring copies all of them, so the component subscribes to changes it does not read. It also makes the fields that the component does use harder to find.

The rule uses the TypeScript type of the initializer, so it covers both a direct hook call and a result returned from a custom hook.

Examples of code that this rule reports:

```ts
const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
const { data, ...rest } = order;

const { data, ...rest } = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });

const { data, ...rest } = useSuspenseQuery({
  queryKey: ['order', id],
  queryFn: () => fetchOrder(id),
});
```

Examples of code that this rule allows:

```ts
const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
const { data, isPending } = order;

const value = { data: 1, extra: 2 };
const { data, ...rest } = value;
```

The rule has no options or autofix. Destructure only the fields the component reads.

## What the rule cannot see

- It reports object patterns with a rest element when the initializer has a TanStack Query result type or type alias and a `data` property. A wrapper type, a mutation result, an unrelated `*QueryResult` type, or a query result cast to `unknown` is not reported.
- Narrowing a `useSuspenseQuery` result to a single union member (for example, by checking `isSuccess`) leaves a TypeScript `Omit` type rather than a TanStack Query result type, so the rule does not report it.
- A module-level project type alias used as the return type for a `useSuspenseQuery` result replaces the TanStack Query alias, so the rule does not report rest destructuring of that result. The rule still reports it when the return type is written directly as `UseSuspenseQueryResult<...>` or inferred.
- It does not inspect rest destructuring in a function parameter or an assignment target.
- It does not report array rest destructuring, such as `const [first, ...rest] = queries`.

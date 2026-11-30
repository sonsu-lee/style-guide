# Lint exceptions

Approved suppressions for rules that stay errors, and rules that stay warnings because their finding depends on context. A suppression without an entry here is a review finding.

Use the rule name and a reason on the same line:

```ts
// oxlint-disable-next-line @tanstack/query/no-rest-destructuring -- A copied result array does not read the result fields. See #12419.
```

For an ESLint rule, use the same shape with an `eslint-disable-next-line` comment.

## Error rules

| Rule | Approved shape | Why | Remove when |
| --- | --- | --- | --- |
| `@tanstack/query/no-rest-destructuring` | A copied `useQueries` result array such as `[...queries]`. The rule currently treats the array as a single query result. | The array copy only copies element references and does not read the result fields. The rule changes to a warning until upstream fixes the array case. | [TanStack/query#12419](https://github.com/TanStack/query/issues/12419) is released and the rule is an error. |
| `promise/no-multiple-resolved` | A `try`/`catch` executor shape the rule reports even though `resolve` and `reject` cannot both run. | The rule has a history of path-analysis false positives. The profile starts it as a warning. | The warning is promoted to an error and the reported shape is fixed upstream. |
| `@tanstack/query/no-void-query-fn` | None. A `queryFn` that resolves `undefined` is always a defect. | React Query treats the query as failed. | Never. |

## Warning rules

These rules stay warnings; they do not need a suppression to pass. Record a suppression only when the warning should be explained in place.

| Rule | Context | Why it is a warning |
| --- | --- | --- |
| `node/no-sync` | Bootstrap and configuration code reads a file synchronously before the server accepts requests. | The rule cannot tell startup code from a request path. A synchronous read in a request path is a real defect; a startup read is not. |
| `unicorn/no-process-exit` | A CLI entry point or a startup failure exits the process. | The rule already allows `process.exit()` inside `process.on` handlers. A direct exit can be the intended shutdown path. |
| `@tanstack/query/no-rest-destructuring` | A copied `useQueries` result array. | The rule has an open false positive for array copies (#12419). |
| `@tanstack/query/no-fetch-without-ok` | An API returns an error payload as data and the caller handles it. | The rule recognizes a direct `fetch` call, not a wrapper or a deliberate error-response contract. |
| `promise/always-return` | A fire-and-forget `.then` chain whose result is never read. | The rule cannot tell whether the chain value is used. Prefer an async function when the result is ignored. |

## Profile relaxations

These are not suppressions. The profile turns the rule off because the stack's official documentation or generated code uses the reported shape.

| Rule | Profile | Reason |
| --- | --- | --- |
| `require-await` (core and typescript) | `server` | Nest and Hono documentation declare route handlers `async` even when they return a value without an `await`. |

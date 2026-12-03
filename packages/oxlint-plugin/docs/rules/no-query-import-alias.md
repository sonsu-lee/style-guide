# no-query-import-alias

Disallow aliasing, namespace-importing, or re-exporting TanStack Query APIs.

## Rule details

The TanStack Query ESLint rules identify hooks and clients by the name imported from `@tanstack/react-query`. An alias such as `useQuery as useOrders`, a namespace import such as `* as query`, or a re-export through a local module changes the name the rule sees. The call then escapes the dependency, cache-client, and query-options checks.

Import each API under its own name directly from the package:

```ts
import { queryOptions, useQuery } from '@tanstack/react-query';
```

The rule reports:

```ts
import { useQuery as useOrders } from '@tanstack/react-query';
import * as query from '@tanstack/react-query';
export { useQuery } from '@tanstack/react-query';
export * from '@tanstack/react-query';
```

```ts
import { useQuery } from '@tanstack/react-query';
export { useQuery };
```

```ts
import { useQuery } from '@tanstack/react-query';
export default useQuery;
```

Type-only imports and re-exports are allowed, because they do not create a runtime call:

```ts
import type { QueryClient } from '@tanstack/react-query';
import { type QueryClient, useQuery } from '@tanstack/react-query';
export { type QueryClient } from '@tanstack/react-query';
```

## What the rule cannot see

For a re-export without a `from` clause, the rule reports when the exported name refers to a named value import from the package under its original name, directly or through a type assertion such as `export default useQuery as typeof useQuery`. It does not follow imports or re-exports through other modules.

- A local wrapper or a barrel file in another module, such as `import { useQuery } from './lib/query'`.
- A hook or client passed through a variable, such as `const query = useQuery; query(...)`.
- A re-export whose source is another module that re-exports the package.

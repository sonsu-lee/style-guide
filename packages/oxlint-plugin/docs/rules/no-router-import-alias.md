# no-router-import-alias

Disallow aliasing, namespace-importing, or re-exporting TanStack Router APIs.

## Rule details

The TanStack Router ESLint rules identify route creators by the name imported from a `@tanstack/*-router` package. An alias such as `createFileRoute as route`, a namespace import such as `* as router`, or a re-export through a local module changes the name the rule sees. The call then escapes `create-route-property-order` and `route-param-names`.

Import each API under its own name directly from the package:

```ts
import { createFileRoute } from '@tanstack/react-router';
```

The rule reports:

```ts
import { createFileRoute as route } from '@tanstack/react-router';
import * as router from '@tanstack/react-router';
export { createFileRoute } from '@tanstack/react-router';
export * from '@tanstack/react-router';
```

```ts
import { createFileRoute } from '@tanstack/react-router';
export { createFileRoute };
```

Type-only imports and re-exports are allowed, because they do not create a runtime call:

```ts
import type { Router } from '@tanstack/react-router';
import { type Router, createRoute } from '@tanstack/react-router';
export { type Router } from '@tanstack/react-router';
```

## What the rule cannot see

The rule checks the source of a direct re-export or the import bound to a local export. It does not follow imports or re-exports through other modules.

- A local wrapper or a barrel file in another module, such as `import { createFileRoute } from './lib/routes'`.
- A route creator reached through a variable, such as `const create = createFileRoute; create(...)`.
- A re-export whose source is another module that re-exports the package.

# no-misnamed-route-export

Report a route export that is a near miss for an export React Router reads.

## Rule details

React Router reads a fixed set of route module exports: `default`, `loader`, `clientLoader`, `action`, `clientAction`, `ErrorBoundary`, `HydrateFallback`, `meta`, `links`, `headers`, `shouldRevalidate`, `handle`, `middleware`, and `clientMiddleware`. Every other export is ignored, so a typo such as `Loader` or `ErrorBoundry` silently never runs.

The rule reports only near misses: a name that matches a route export with a different case, or that differs from one by one inserted, removed, or changed character. A helper export such as `formatPrice` is not close to a route export and stays quiet, because exporting a helper is a project layout choice, not a defect.

```ts
// Reported
export const Loader = () => null;
export const ErrorBoundry = () => null;

// Allowed
export function loader() {
  return null;
}

export const formatPrice = (value: number) => String(value);
```

## Options

`allow` lists near-miss names to accept without a report, such as a deliberate helper whose name is close to a route export.

```ts
rules: {
  'sonsu-lee/no-misnamed-route-export': ['warn', { allow: ['loaders'] }],
},
```

## What the rule cannot see

- An unknown export that is not close to a route export. Reporting every unknown export would flag helper exports, so the rule leaves those to review.
- The named `Component` export. It is not close to a route export, so the rule never reports it and `allow` does not change that. React Router v8 documents `default` only, and `no-action-only-route` does not count `Component` as a component.

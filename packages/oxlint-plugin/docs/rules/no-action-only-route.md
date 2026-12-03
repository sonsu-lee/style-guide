# no-action-only-route

Disallow a route module that exports only an action.

## Rule details

React Router reads a route module by its exports. A module with an `action` and no `loader` and no default component is a resource route: it answers the methods its actions define and returns an error for a `GET`. A refresh or a history navigation to the route then fails, and an action failure leaves the user with no page to recover on.

The rule reports a module that exports `action` or `clientAction` and none of `loader`, `clientLoader`, or a default export.

```ts
// Reported: the route cannot answer GET.
export async function action() {
  return null;
}

// Allowed: a loader redirects a GET to a page that renders.
export async function loader() {
  return redirect('/orders');
}

export async function action() {
  return null;
}

// Allowed: the default component answers GET.
export default function Page() {
  return null;
}

export async function action() {
  return null;
}
```

## Scope

React Router resolves route modules from `routes.ts`, which a lint rule cannot read. The `reactRouter` profile applies this rule to `app/routes/**`, the framework's default layout. A project that keeps route modules elsewhere lists them in its own `overrides` entry.

## What the rule cannot see

- A route module outside the files the profile matches.
- A resource route that always redirects before the browser sends a `GET`. The rule reports the export shape, not the response.
- A named `Component` export: React Router v8 documents `default` only, so the rule does not count it as a renderable route.

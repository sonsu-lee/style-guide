import { createFileRoute } from '@tanstack/react-router';

// expect: warning @tanstack/router(create-route-property-order) -- loader reads the context beforeLoad provides.
// expect: error @tanstack/router(route-param-names) -- A hyphenated parameter cannot be read from params.
export const Route = createFileRoute('/posts/$post-id')({
  loader: () => null,
  beforeLoad: () => ({}),
});

// expect: error sonsu-lee(no-action-only-route) -- A route with only an action fails on a refresh.
export function action() {
  return null;
}

// expect: warning sonsu-lee(no-misnamed-route-export) -- React Router reads loader, not Loader.
export const Loader = () => null;

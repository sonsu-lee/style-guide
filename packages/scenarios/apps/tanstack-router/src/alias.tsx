// expect: error sonsu-lee(no-router-import-alias) -- An alias hides the route creator from the Router rules.
import { createFileRoute as route } from '@tanstack/react-router';

export const aliasRoute = route('/ok')({});

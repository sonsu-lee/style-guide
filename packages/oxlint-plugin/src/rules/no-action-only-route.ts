import type { Rule } from '@oxlint/plugins';

import { collectRouteExports } from '../utils/router-exports.ts';

// React Router reads a route module's exports by name. A route that exports only an action
// cannot answer a GET request, so a refresh or a history navigation to it fails.
export const noActionOnlyRoute: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow a route module that exports only an action',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-action-only-route.md',
    },
    messages: {
      actionOnly:
        'Add a loader, clientLoader, or default component. A route with only an action cannot answer a GET request, so a refresh or history navigation fails.',
    },
    schema: [],
  },
  createOnce(context) {
    return {
      Program(program) {
        const { exports, hasDefault, hasStarExport } = collectRouteExports(program);
        const mutates = exports.get('action') ?? exports.get('clientAction');
        if (!mutates) return;
        // A star export can provide the loader or the component.
        if (hasStarExport) return;
        const responds = hasDefault || exports.has('loader') || exports.has('clientLoader');
        if (responds) return;
        context.report({ node: mutates, messageId: 'actionOnly' });
      },
    };
  },
};

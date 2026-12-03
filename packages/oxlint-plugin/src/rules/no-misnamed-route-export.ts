import type { Rule } from '@oxlint/plugins';

import { collectRouteExports } from '../utils/router-exports.ts';

// React Router reads this fixed set of route module exports. `Component` is not part of it and
// is not close enough for this rule to report.
const ROUTE_EXPORTS = [
  'loader',
  'clientLoader',
  'action',
  'clientAction',
  'ErrorBoundary',
  'HydrateFallback',
  'meta',
  'links',
  'headers',
  'shouldRevalidate',
  'handle',
  'middleware',
  'clientMiddleware',
] as const;

const ROUTE_EXPORT_SET = new Set<string>(ROUTE_EXPORTS);

interface Options {
  allow?: string[];
}

// Reports whether `right` is `left` with at most one inserted, removed, or changed character.
function withinOneEdit(left: string, right: string): boolean {
  if (left === right) return false;
  if (Math.abs(left.length - right.length) > 1) return false;
  let index = 0;
  while (index < left.length && index < right.length && left[index] === right[index]) index++;
  if (left.length === right.length) return left.slice(index + 1) === right.slice(index + 1);
  const longer = left.length > right.length ? left : right;
  const shorter = left.length > right.length ? right : left;
  return longer.slice(index + 1) === shorter.slice(index);
}

function expectedExport(name: string): string | undefined {
  const lower = name.toLowerCase();
  const sameName = ROUTE_EXPORTS.find((known) => known.toLowerCase() === lower);
  if (sameName) return sameName;
  if (name.length < 5) return undefined;
  return ROUTE_EXPORTS.find((known) => withinOneEdit(lower, known.toLowerCase()));
}

// An unknown export is silently ignored by React Router, so a near miss never runs. Reporting
// only near misses keeps helper exports, which are a project layout choice, out of the findings.
export const noMisnamedRouteExport: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Report a route export that is a near miss for an export React Router reads',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-misnamed-route-export.md',
    },
    messages: {
      misnamed:
        "'{{name}}' looks like a typo of the route export '{{expected}}'. React Router ignores an unknown export, so this code never runs.",
    },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
  },
  createOnce(context) {
    return {
      Program(program) {
        // Options arrive after `createOnce` runs, so read them in the visitor.
        const allow = new Set((context.options?.[0] as Options | undefined)?.allow ?? []);
        const { exports } = collectRouteExports(program);
        for (const [name, node] of exports) {
          if (ROUTE_EXPORT_SET.has(name) || allow.has(name)) continue;
          const expected = expectedExport(name);
          if (expected) context.report({ node, messageId: 'misnamed', data: { name, expected } });
        }
      },
    };
  },
};

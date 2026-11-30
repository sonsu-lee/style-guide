import type { Context, ESTree, Rule, Scope } from '@oxlint/plugins';

import { unwrapExpression } from '../utils/expression-wrappers.ts';
import { importedName } from '../utils/imported-name.ts';

const querySources = [
  '@tanstack/react-query',
  '@tanstack/solid-query',
  '@tanstack/vue-query',
  '@tanstack/svelte-query',
  '@tanstack/angular-query-experimental',
];

const queryHooks: Readonly<Record<string, true>> = {
  useQuery: true,
  useSuspenseQuery: true,
  useInfiniteQuery: true,
  useSuspenseInfiniteQuery: true,
};

const mutators: Readonly<Record<string, true>> = {
  push: true,
  pop: true,
  shift: true,
  unshift: true,
  splice: true,
  sort: true,
  reverse: true,
  fill: true,
  copyWithin: true,
  set: true,
  add: true,
  delete: true,
  clear: true,
};

type Binding = NonNullable<ReturnType<Scope['set']['get']>>;
type Kind = 'data' | 'result';

function unwrap(node: ESTree.Node): ESTree.Node {
  let current = unwrapExpression(node);
  while (current.type === 'ChainExpression') current = unwrapExpression(current.expression);
  return current;
}

function isDataProperty(member: Extract<ESTree.Node, { type: 'MemberExpression' }>): boolean {
  if (member.computed) {
    return member.property.type === 'Literal' && member.property.value === 'data';
  }
  return member.property.type === 'Identifier' && member.property.name === 'data';
}

function isObjectAssign(callee: ESTree.Node): boolean {
  return (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'Object' &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'assign'
  );
}

function queryHookName(context: Context, callee: ESTree.Expression): string | null {
  for (const source of querySources) {
    const name = importedName(context, callee, source);
    if (name !== null && Object.hasOwn(queryHooks, name)) return name;
  }
  return null;
}

export const noQueryDataMutation: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow mutating data returned by a TanStack Query hook',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-query-data-mutation.md',
    },
    messages: {
      dataMutation:
        'Do not mutate query data. Cached objects are shared; create a new value and update the cache with setQueryData, or refetch.',
    },
    schema: [],
  },
  createOnce(context) {
    const kinds = new Map<Binding, Kind>();

    function variableOf(identifier: Extract<ESTree.Node, { type: 'Identifier' }>): Binding | null {
      let scope: Scope | null = context.sourceCode.getScope(identifier);
      while (scope) {
        const binding = scope.set.get(identifier.name);
        if (binding) return binding;
        scope = scope.upper;
      }
      return null;
    }

    function mark(pattern: ESTree.Node, kind: Kind): void {
      if (pattern.type === 'Identifier') {
        const binding = variableOf(pattern);
        if (binding) kinds.set(binding, kind);
        return;
      }
      if (pattern.type === 'AssignmentPattern') {
        mark(pattern.left, kind);
        return;
      }
      if (pattern.type !== 'ObjectPattern') return;
      // 1. `const { data } = useQuery(...)` binds the cached value directly.
      for (const property of pattern.properties) {
        if (property.type !== 'Property' || property.computed) continue;
        const isData =
          (property.key.type === 'Identifier' && property.key.name === 'data') ||
          (property.key.type === 'Literal' && property.key.value === 'data');
        if (isData) mark(property.value, 'data');
      }
    }

    function isQueryResult(node: ESTree.Node): boolean {
      const expression = unwrap(node);
      if (expression.type === 'Identifier') {
        const binding = variableOf(expression);
        return binding !== null && kinds.get(binding) === 'result';
      }
      return (
        expression.type === 'CallExpression' && queryHookName(context, expression.callee) !== null
      );
    }

    function isQueryData(node: ESTree.Node): boolean {
      const expression = unwrap(node);
      if (expression.type === 'Identifier') {
        const binding = variableOf(expression);
        return binding !== null && kinds.get(binding) === 'data';
      }
      if (expression.type !== 'MemberExpression') return false;
      // 2. `query.data` is the cached value; a chain below it still points at that value.
      if (isDataProperty(expression) && isQueryResult(expression.object)) return true;
      return isQueryData(expression.object);
    }

    function check(node: ESTree.Node, target: ESTree.Node): void {
      if (isQueryData(target)) context.report({ node, messageId: 'dataMutation' });
    }

    return {
      VariableDeclarator(node) {
        if (!node.init) return;
        const value = unwrap(node.init);
        // 3. Remember which bindings hold a query result and which hold its cached data.
        if (value.type === 'CallExpression' && queryHookName(context, value.callee) !== null) {
          mark(node.id, 'result');
        } else if (isQueryData(value)) {
          mark(node.id, 'data');
        }
      },
      AssignmentExpression(node) {
        check(node, node.left);
      },
      UpdateExpression(node) {
        check(node, node.argument);
      },
      UnaryExpression(node) {
        if (node.operator === 'delete') check(node, node.argument);
      },
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type === 'CallExpression') return;
        // 4. A mutating method on cached data changes the shared object in place.
        if (callee.type === 'MemberExpression' && !callee.computed) {
          if (
            callee.property.type === 'Identifier' &&
            Object.hasOwn(mutators, callee.property.name)
          ) {
            check(node, callee.object);
            return;
          }
        }
        // 5. Object.assign writes its own properties into the cached object.
        if (isObjectAssign(callee)) {
          const [target] = node.arguments;
          if (target) check(node, target);
        }
      },
    };
  },
};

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

interface Mutation {
  node: ESTree.Node;
  target: ESTree.Node;
}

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

function mutatorName(member: Extract<ESTree.Node, { type: 'MemberExpression' }>): string | null {
  if (!member.computed) {
    if (member.property.type === 'Identifier') return member.property.name;
    return null;
  }
  if (member.property.type === 'Literal' && typeof member.property.value === 'string') {
    return member.property.value;
  }
  return null;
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
    const mutations: Mutation[] = [];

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
      if (pattern.type === 'RestElement') {
        mark(pattern.argument, kind);
        return;
      }
      if (pattern.type === 'ArrayPattern') {
        for (const element of pattern.elements) {
          if (element) mark(element, kind);
        }
        return;
      }
      if (pattern.type !== 'ObjectPattern') return;
      // 1. Destructuring a query result yields its data; destructuring cached data keeps the
      //    cached classification for every member.
      for (const property of pattern.properties) {
        if (property.type === 'RestElement') {
          mark(property.argument, kind);
          continue;
        }
        if (property.type !== 'Property' || property.computed) continue;
        if (kind === 'data') {
          mark(property.value, 'data');
          continue;
        }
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

    function forget(target: ESTree.Node): void {
      const expression = unwrap(target);
      if (expression.type !== 'Identifier') return;
      const binding = variableOf(expression);
      if (binding) kinds.delete(binding);
    }

    function check(node: ESTree.Node, target: ESTree.Node, memberOnly = false): void {
      // 4. Replacing a local binding does not mutate the cached object it used to reference.
      if (memberOnly && unwrap(target).type !== 'MemberExpression') return;
      // 5. Report a known mutation now; only a forward callback waits for Program:exit.
      if (isQueryData(target)) {
        context.report({ node, messageId: 'dataMutation' });
        return;
      }
      mutations.push({ node, target });
    }

    return {
      Program() {
        kinds.clear();
        mutations.length = 0;
      },
      VariableDeclarator(node) {
        if (!node.init) return;
        const value = unwrap(node.init);
        // 3. Remember which bindings hold a query result and which hold its cached data.
        if (value.type === 'CallExpression' && queryHookName(context, value.callee) !== null) {
          mark(node.id, 'result');
        } else if (isQueryResult(value)) {
          mark(node.id, 'result');
        } else if (isQueryData(value)) {
          mark(node.id, 'data');
        }
      },
      AssignmentExpression(node) {
        forget(node.left);
        check(node, node.left, true);
      },
      UpdateExpression(node) {
        forget(node.argument);
        check(node, node.argument, true);
      },
      UnaryExpression(node) {
        if (node.operator !== 'delete') return;
        forget(node.argument);
        check(node, node.argument, true);
      },
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type === 'CallExpression') return;
        // 5. A mutating method on cached data changes the shared object in place.
        if (callee.type === 'MemberExpression') {
          const name = mutatorName(callee);
          if (name !== null && Object.hasOwn(mutators, name)) {
            check(node, callee.object);
            return;
          }
        }
        // 6. Object.assign writes its own properties into the cached object.
        if (isObjectAssign(callee)) {
          const [target] = node.arguments;
          if (target) check(node, target);
        }
      },
      'Program:exit'() {
        // 7. Resolve candidates after every binding in the file has been collected.
        for (const { node, target } of mutations) {
          if (isQueryData(target)) context.report({ node, messageId: 'dataMutation' });
        }
      },
    };
  },
};

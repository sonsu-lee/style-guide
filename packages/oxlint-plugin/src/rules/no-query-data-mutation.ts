import type { Context, ESTree, Rule, Scope } from '@oxlint/plugins';

import { constInitializer } from '../utils/const-initializer.ts';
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

const updaterMethods: Readonly<Record<string, true>> = {
  setQueryData: true,
  setQueriesData: true,
};

type Binding = NonNullable<ReturnType<Scope['set']['get']>>;
// A `copy` is a new object collected with rest. Its members are still cached data.
type Kind = 'copy' | 'data' | 'result';

interface Mutation {
  node: ESTree.Node;
  target: ESTree.Node;
  memberOnly: boolean;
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

function memberName(member: Extract<ESTree.Node, { type: 'MemberExpression' }>): string | null {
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

function queryImportName(context: Context, node: ESTree.Expression): string | null {
  for (const source of querySources) {
    const name = importedName(context, node, source);
    if (name !== null) return name;
  }
  return null;
}

export const noQueryDataMutation: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow mutating data cached by TanStack Query',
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

    function isAnnotatedClient(binding: Binding): boolean {
      const name = binding.defs[0]?.name;
      if (name?.type !== 'Identifier') return false;
      const annotation = name.typeAnnotation?.typeAnnotation;
      return (
        annotation?.type === 'TSTypeReference' &&
        annotation.typeName.type === 'Identifier' &&
        queryImportName(context, annotation.typeName) === 'QueryClient'
      );
    }

    // Resolves from the declaration, so a client declared below its use is still recognized.
    function isQueryClient(node: ESTree.Node): boolean {
      const visited = new Set<Binding>();
      let current = unwrap(node);
      while (current.type === 'Identifier') {
        const binding = variableOf(current);
        if (!binding || visited.has(binding)) return false;
        visited.add(binding);
        if (isAnnotatedClient(binding)) return true;
        const initializer = constInitializer(context, current);
        if (!initializer) return false;
        current = unwrap(initializer);
      }
      if (current.type === 'NewExpression') {
        return queryImportName(context, current.callee) === 'QueryClient';
      }
      return (
        current.type === 'CallExpression' &&
        queryImportName(context, current.callee) === 'useQueryClient'
      );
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
        mark(pattern.argument, kind === 'result' ? 'result' : 'copy');
        return;
      }
      if (pattern.type === 'ArrayPattern') {
        for (const element of pattern.elements) {
          if (element) mark(element, kind === 'copy' ? 'data' : kind);
        }
        return;
      }
      if (pattern.type !== 'ObjectPattern') return;
      // 1. Destructuring a query result yields its data; destructuring cached data keeps the
      //    cached classification for every member.
      for (const property of pattern.properties) {
        if (property.type === 'RestElement') {
          mark(property, kind);
          continue;
        }
        if (property.type !== 'Property' || property.computed) continue;
        if (kind !== 'result') {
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
      if (expression.type !== 'CallExpression') return false;
      const name = queryImportName(context, expression.callee);
      return name !== null && Object.hasOwn(queryHooks, name);
    }

    function isRestCopy(node: ESTree.Node): boolean {
      const expression = unwrap(node);
      if (expression.type !== 'Identifier') return false;
      const binding = variableOf(expression);
      return binding !== null && kinds.get(binding) === 'copy';
    }

    function isQueryData(node: ESTree.Node): boolean {
      const expression = unwrap(node);
      if (expression.type === 'Identifier') {
        const binding = variableOf(expression);
        return binding !== null && kinds.get(binding) === 'data';
      }
      if (expression.type === 'CallExpression') {
        const callee = unwrap(expression.callee);
        return (
          callee.type === 'MemberExpression' &&
          memberName(callee) === 'getQueryData' &&
          isQueryClient(callee.object)
        );
      }
      if (expression.type !== 'MemberExpression') return false;
      // 2. `query.data` is the cached value; a chain below it still points at that value.
      if (isDataProperty(expression) && isQueryResult(expression.object)) return true;
      if (isRestCopy(expression.object)) return true;
      return isQueryData(expression.object);
    }

    function forget(target: ESTree.Node): void {
      const expression = unwrap(target);
      if (expression.type !== 'Identifier') return;
      const binding = variableOf(expression);
      if (binding) kinds.delete(binding);
    }

    function isDataMutation({ target, memberOnly }: Mutation): boolean {
      if (memberOnly) {
        // 4. Replacing a local binding, or a property of a rest copy, leaves the cached object
        //    unchanged.
        const member = unwrap(target);
        if (member.type !== 'MemberExpression' || isRestCopy(member.object)) return false;
      }
      return isQueryData(target);
    }

    function check(node: ESTree.Node, target: ESTree.Node, memberOnly = false): void {
      const mutation = { node, target, memberOnly };
      // 5. Report a known mutation now; only a forward callback waits for Program:exit.
      if (isDataMutation(mutation)) {
        context.report({ node, messageId: 'dataMutation' });
        return;
      }
      mutations.push(mutation);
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
        if (isQueryResult(value)) {
          mark(node.id, 'result');
        } else if (isQueryData(value)) {
          mark(node.id, 'data');
        } else if (isRestCopy(value)) {
          mark(node.id, 'copy');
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
          const name = memberName(callee);
          if (name !== null && Object.hasOwn(mutators, name)) {
            check(node, callee.object);
            return;
          }
          // An inline updater receives the cached object. Mark it before its body is visited.
          if (name !== null && Object.hasOwn(updaterMethods, name)) {
            const [, updater] = node.arguments;
            if (
              updater?.type !== 'ArrowFunctionExpression' &&
              updater?.type !== 'FunctionExpression'
            )
              return;
            const [old] = updater.params;
            if (!old || old.type === 'RestElement') return;
            if (isQueryClient(callee.object)) mark(old, 'data');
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
        for (const mutation of mutations) {
          if (isDataMutation(mutation)) {
            context.report({ node: mutation.node, messageId: 'dataMutation' });
          }
        }
      },
    };
  },
};

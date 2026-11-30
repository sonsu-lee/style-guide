import type { ESTree, Rule, Scope } from '@oxlint/plugins';

import { unwrapExpression } from '../utils/expression-wrappers.ts';

const bodyReaders: Readonly<Record<string, true>> = {
  json: true,
  text: true,
  arrayBuffer: true,
  blob: true,
  formData: true,
};

type Binding = NonNullable<ReturnType<Scope['set']['get']>>;

function unwrap(node: ESTree.Node): ESTree.Node {
  let current = node;
  for (let next = unwrapExpression(current); next !== current; next = unwrapExpression(current)) {
    current = next;
  }
  if (current.type === 'AwaitExpression') return unwrap(current.argument);
  if (current.type === 'ChainExpression') return unwrap(current.expression);
  return current;
}

export const noUncheckedFetch: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Report reading a fetch response body without checking its status',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-unchecked-fetch.md',
    },
    messages: {
      uncheckedFetch:
        'This fetch response is read without checking ok or status. An error response can still resolve, so check response.ok before consuming the body.',
    },
    schema: [],
  },
  createOnce(context) {
    const unchecked = new Set<Binding>();
    const checked = new Set<Binding>();

    function variableOf(identifier: Extract<ESTree.Node, { type: 'Identifier' }>): Binding | null {
      let scope: Scope | null = context.sourceCode.getScope(identifier);
      while (scope) {
        const binding = scope.set.get(identifier.name);
        if (binding) return binding;
        scope = scope.upper;
      }
      return null;
    }

    function isFetchCall(node: ESTree.Node): boolean {
      const expression = unwrap(node);
      if (expression.type !== 'CallExpression') return false;
      const { callee } = expression;
      if (callee.type !== 'Identifier' || callee.name !== 'fetch') return false;
      return variableOf(callee) === null;
    }

    function markChecked(node: ESTree.Node, seen = new Set<ESTree.Node>()): void {
      const expression = unwrap(node);
      if (seen.has(expression)) return;
      seen.add(expression);
      if (expression.type === 'MemberExpression') {
        // A response check compares or tests a member of the response itself.
        const checkedProperty =
          (!expression.computed &&
            expression.property.type === 'Identifier' &&
            (expression.property.name === 'ok' || expression.property.name === 'status')) ||
          (expression.computed &&
            expression.property.type === 'Literal' &&
            (expression.property.value === 'ok' || expression.property.value === 'status'));
        if (checkedProperty && expression.object.type === 'Identifier') {
          const binding = variableOf(expression.object);
          if (binding && unchecked.has(binding)) {
            unchecked.delete(binding);
            checked.add(binding);
          }
        }
        markChecked(expression.object, seen);
        return;
      }
      switch (expression.type) {
        case 'UnaryExpression':
          markChecked(expression.argument, seen);
          return;
        case 'LogicalExpression':
        case 'BinaryExpression':
          markChecked(expression.left, seen);
          markChecked(expression.right, seen);
          return;
        case 'ConditionalExpression':
          markChecked(expression.test, seen);
          markChecked(expression.consequent, seen);
          markChecked(expression.alternate, seen);
          return;
        case 'ChainExpression':
          markChecked(expression.expression, seen);
          return;
        default:
          return;
      }
    }

    return {
      VariableDeclarator(node) {
        if (!node.init || node.id.type !== 'Identifier' || !isFetchCall(node.init)) return;
        const binding = variableOf(node.id);
        if (binding) unchecked.add(binding);
      },
      IfStatement(node) {
        markChecked(node.test);
      },
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        if (callee.property.type !== 'Identifier') return;
        if (!Object.hasOwn(bodyReaders, callee.property.name)) return;
        const receiver = unwrap(callee.object);
        if (receiver.type !== 'Identifier') return;
        const binding = variableOf(receiver);
        if (binding && unchecked.has(binding)) {
          context.report({ node, messageId: 'uncheckedFetch' });
        }
      },
    };
  },
};

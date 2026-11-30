import type { ESTree, Rule, Scope } from '@oxlint/plugins';

import { unwrapExpression } from '../utils/expression-wrappers.ts';

const functionBoundaries: Readonly<Record<string, true>> = {
  ArrowFunctionExpression: true,
  FunctionExpression: true,
  FunctionDeclaration: true,
};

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
    const testStack: ESTree.Node[] = [];

    /** True when the value cannot be a fetch response, so tracking can stop. */
    function isDefinitelyNotResponse(node: ESTree.Node): boolean {
      const expression = unwrapExpression(node);
      switch (expression.type) {
        case 'Literal':
        case 'ObjectExpression':
        case 'ArrayExpression':
        case 'TemplateLiteral':
        case 'FunctionExpression':
        case 'ArrowFunctionExpression':
        case 'ClassExpression':
        case 'NewExpression':
        case 'UnaryExpression':
        case 'BinaryExpression':
        case 'UpdateExpression':
          return true;
        default:
          return false;
      }
    }

    /** True when the value can evaluate to a fetch response. */
    function mayProduceFetchResponse(node: ESTree.Node): boolean {
      if (isFetchCall(node)) return true;
      const expression = unwrapExpression(node);
      if (expression.type === 'ConditionalExpression')
        return (
          mayProduceFetchResponse(expression.consequent) ||
          mayProduceFetchResponse(expression.alternate)
        );
      if (expression.type === 'LogicalExpression')
        return (
          mayProduceFetchResponse(expression.left) || mayProduceFetchResponse(expression.right)
        );
      return false;
    }

    /** True when the value is an identifier that is still an unchecked response. */
    function isUncheckedAlias(node: ESTree.Node): boolean {
      const expression = unwrapExpression(node);
      if (expression.type !== 'Identifier') return false;
      const binding = scopeOf(expression)?.set.get(expression.name);
      return binding !== undefined && unchecked.has(binding);
    }

    /** The scope that declares the identifier, or null when it is unresolved. */
    function scopeOf(identifier: Extract<ESTree.Node, { type: 'Identifier' }>): Scope | null {
      let scope: Scope | null = context.sourceCode.getScope(identifier);
      while (scope && !scope.set.has(identifier.name)) scope = scope.upper;
      return scope;
    }

    function variableOf(identifier: Extract<ESTree.Node, { type: 'Identifier' }>): Binding | null {
      return scopeOf(identifier)?.set.get(identifier.name) ?? null;
    }

    /** True for an unconditional assignment beside the declaration that introduced the binding. */
    function isDirectReassignment(
      node: Extract<ESTree.Node, { type: 'AssignmentExpression' }>,
      binding: Binding,
    ): boolean {
      const definition = binding.defs[0];
      if (definition?.type !== 'Variable' || definition.node.type !== 'VariableDeclarator')
        return false;
      const declaration = definition.node.parent;
      if (declaration?.type !== 'VariableDeclaration') return false;
      const container = declaration.parent;
      if (container?.type !== 'BlockStatement' && container?.type !== 'Program') return false;
      return node.parent?.type === 'ExpressionStatement' && node.parent.parent === container;
    }

    function hasLocalDefinition(identifier: Extract<ESTree.Node, { type: 'Identifier' }>): boolean {
      const binding = variableOf(identifier);
      if (binding === null) return false;
      // A configured global such as fetch has no local definition; a declaration shadows it.
      return binding.defs.some((definition) => definition.type !== 'ImplicitGlobalVariable');
    }

    function isFetchCall(node: ESTree.Node): boolean {
      const expression = unwrap(node);
      if (expression.type !== 'CallExpression') return false;
      const { callee } = expression;
      if (callee.type !== 'Identifier' || callee.name !== 'fetch') return false;
      return !hasLocalDefinition(callee);
    }

    function isInsideTest(node: ESTree.Node): boolean {
      const test = testStack.at(-1);
      if (!test) return false;
      let current: ESTree.Node | null = node;
      while (current) {
        // A deferred callback does not evaluate its body while the condition runs.
        if (Object.hasOwn(functionBoundaries, current.type)) return false;
        if (current === test) return true;
        current = current.parent;
      }
      return false;
    }

    /** The static property name, including a string-literal computed key. */
    function staticPropertyName(
      member: Extract<ESTree.Node, { type: 'MemberExpression' }>,
    ): string | null {
      if (!member.computed) {
        return member.property.type === 'Identifier' ? member.property.name : null;
      }
      return member.property.type === 'Literal' && typeof member.property.value === 'string'
        ? member.property.value
        : null;
    }

    function isCheckedProperty(
      member: Extract<ESTree.Node, { type: 'MemberExpression' }>,
    ): boolean {
      const name = staticPropertyName(member);
      return name === 'ok' || name === 'status';
    }

    function markStatusCheck(member: Extract<ESTree.Node, { type: 'MemberExpression' }>): void {
      // 1. Only a status access evaluated as part of the condition counts as a check.
      if (!isInsideTest(member) || !isCheckedProperty(member)) return;
      const receiver = unwrap(member.object);
      if (receiver.type !== 'Identifier') return;
      const binding = variableOf(receiver);
      if (binding && unchecked.has(binding)) unchecked.delete(binding);
    }

    return {
      Program() {
        unchecked.clear();
        testStack.length = 0;
      },
      VariableDeclarator(node) {
        if (!node.init || node.id.type !== 'Identifier' || !isFetchCall(node.init)) return;
        const binding = variableOf(node.id);
        if (binding) unchecked.add(binding);
      },
      'AssignmentExpression:exit'(node) {
        // Only a direct reassignment beside the declaration changes tracking: a nested or
        // branch-local assignment must not leak into the sibling path.
        if (node.operator !== '=' || node.left.type !== 'Identifier') return;
        const binding = scopeOf(node.left)?.set.get(node.left.name);
        if (!binding || !isDirectReassignment(node, binding)) return;
        // Only a fetch result, its conditional, or an unchecked alias adds tracking. Any other
        // value keeps the binding's current state, and a definite non-response drops it.
        if (mayProduceFetchResponse(node.right) || isUncheckedAlias(node.right)) {
          unchecked.add(binding);
        } else if (isDefinitelyNotResponse(node.right)) {
          unchecked.delete(binding);
        }
      },
      IfStatement(node) {
        testStack.push(node.test);
      },
      'IfStatement:exit'() {
        testStack.pop();
      },
      MemberExpression(node) {
        markStatusCheck(node);
      },
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type !== 'MemberExpression') return;
        const name = staticPropertyName(callee);
        if (name === null || !Object.hasOwn(bodyReaders, name)) return;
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

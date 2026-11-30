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

    function variableOf(identifier: Extract<ESTree.Node, { type: 'Identifier' }>): Binding | null {
      let scope: Scope | null = context.sourceCode.getScope(identifier);
      while (scope) {
        const binding = scope.set.get(identifier.name);
        if (binding) return binding;
        scope = scope.upper;
      }
      return null;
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
      AssignmentExpression(node) {
        // Reassigning from fetch starts a new unchecked response; any other value drops tracking.
        if (node.operator !== '=' || node.left.type !== 'Identifier') return;
        const binding = variableOf(node.left);
        if (!binding) return;
        if (isFetchCall(node.right)) unchecked.add(binding);
        else unchecked.delete(binding);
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

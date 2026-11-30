import type { ESTree, Rule, Scope } from '@oxlint/plugins';

import { outerExpression, unwrapExpression } from '../utils/expression-wrappers.ts';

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

    /** True when the assignment itself is checked by `ok` or `status` in the current test. */
    function isCheckedAssignment(
      node: Extract<ESTree.Node, { type: 'AssignmentExpression' }>,
    ): boolean {
      const outer = outerExpression(node);
      const member = outer.parent;
      return (
        member?.type === 'MemberExpression' &&
        member.object === outer &&
        isInsideTest(member) &&
        isCheckedProperty(member)
      );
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
        // Reassigning from fetch starts a new unchecked response. A nested function can run
        // later, so only an assignment in the binding's own variable scope changes tracking.
        if (node.operator !== '=' || node.left.type !== 'Identifier') return;
        const scope = scopeOf(node.left);
        const binding = scope?.set.get(node.left.name);
        if (!scope || !binding) return;
        if (context.sourceCode.getScope(node).variableScope !== scope.variableScope) return;
        if (isFetchCall(node.right)) {
          // A fetch assigned inside the checked condition is already checked.
          if (isCheckedAssignment(node)) return;
          unchecked.add(binding);
        } else if (isDirectReassignment(node, binding)) {
          // An unconditional reassignment beside the declaration drops the fetch response.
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

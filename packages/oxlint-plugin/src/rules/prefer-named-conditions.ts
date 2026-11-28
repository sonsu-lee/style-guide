import type { ESTree, Rule } from '@oxlint/plugins';

import { outerExpression, unwrapExpression } from '../utils/expression-wrappers.ts';

type Condition = ESTree.LogicalExpression & { operator: '&&' | '||' };
type LeafKind = 'jsx' | 'named' | 'unnamed' | 'inlineCallback';

const preserveOrder =
  ' Keep short-circuit order: extract to a function when the right side must not run early.';

export const preferNamedConditions: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Suggest naming checks in complex inline conditions',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/prefer-named-conditions.md',
    },
    messages: {
      unnamedConditions: `This condition combines {{count}} unnamed checks. Name the checks that carry a business meaning.${preserveOrder}`,
      mixedOperators: `This condition mixes && and || around unnamed checks. Name the grouped check.${preserveOrder}`,
      inlineCallback: `This condition combines an inline callback with another check. Name each check.${preserveOrder}`,
    },
    schema: [],
  },
  createOnce(context) {
    return {
      LogicalExpression(node) {
        // 1. Start only at the root of an inline condition, never at each nested operator.
        if (!isCondition(node)) return;
        const root = outerExpression(node, 'condition');
        if (root.parent && isCondition(root.parent)) return;
        if (isNamedCondition(root)) return;

        const inJsxChild =
          root.parent?.type === 'JSXExpressionContainer' &&
          root.parent.parent.type !== 'JSXAttribute';

        let leafCount = 0;
        let unnamedCount = 0;
        let operator: Condition['operator'] | undefined;
        let hasMixedOperators = false;
        let hasInlineCallback = false;
        const pending: ESTree.Node[] = [node];

        // 2. Visit leaves left to right and stop at the highest-priority diagnostic.
        for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
          const current = unwrapExpression(next, 'condition');
          if (isCondition(current)) {
            if (inJsxChild && current.operator === '&&' && rendersJsx(current.right)) {
              pending.push(current.left);
            } else {
              operator ??= current.operator;
              if (current.operator !== operator) hasMixedOperators = true;
              pending.push(current.right, current.left);
            }
            continue;
          }
          const kind = leafKind(current);
          if (kind === 'jsx') continue;
          leafCount++;
          if (kind === 'inlineCallback') hasInlineCallback = true;
          if (kind !== 'named') {
            unnamedCount++;
            if (unnamedCount === 3) {
              context.report({
                node,
                messageId: 'unnamedConditions',
                data: { count: unnamedCount },
              });
              return;
            }
          }
        }

        // 3. A mixed condition takes priority over a check combined with an inline callback.
        if (hasMixedOperators && unnamedCount > 0) {
          context.report({ node, messageId: 'mixedOperators' });
        } else if (hasInlineCallback && leafCount >= 2) {
          context.report({ node, messageId: 'inlineCallback' });
        }
      },
    };
  },
};

function isCondition(node: ESTree.Node): node is Condition {
  return node.type === 'LogicalExpression' && node.operator !== '??';
}

function isNamedCondition(node: ESTree.Node): boolean {
  let current = node;
  let parent = current.parent;
  while (parent?.type === 'UnaryExpression' && parent.operator === '!') {
    current = outerExpression(parent, 'condition');
    parent = current.parent;
  }
  if (parent?.type === 'VariableDeclarator') return parent.init === current;
  if (parent?.type === 'ArrowFunctionExpression') {
    return parent.body === current && isNamedFunction(parent);
  }
  if (parent?.type === 'ReturnStatement') {
    const block = parent.parent;
    return (
      block.type === 'BlockStatement' && block.body.length === 1 && isNamedFunction(block.parent)
    );
  }
  return false;
}

function isNamedFunction(node: ESTree.Node): boolean {
  if (node.type === 'FunctionDeclaration') return node.id !== null;
  if (node.type !== 'ArrowFunctionExpression' && node.type !== 'FunctionExpression') return false;

  const { parent } = node;
  switch (parent.type) {
    case 'VariableDeclarator':
      return parent.init === node;
    case 'Property':
    case 'PropertyDefinition':
    case 'MethodDefinition':
      return parent.value === node && !parent.computed;
    default:
      return false;
  }
}

function rendersJsx(node: ESTree.Node): boolean {
  const current = withoutChain(node);
  if (current.type === 'JSXElement' || current.type === 'JSXFragment') return true;
  if (current.type !== 'CallExpression') return false;
  const { arguments: args, callee } = current;
  if (callee.type !== 'MemberExpression' || callee.computed) return false;
  const { property } = callee;
  if (property.type !== 'Identifier' || property.name !== 'map') return false;

  const callback = args[0] && unwrapExpression(args[0]);
  if (callback?.type !== 'ArrowFunctionExpression' && callback?.type !== 'FunctionExpression')
    return false;
  let body = callback.body;
  if (body?.type === 'BlockStatement') {
    const statement = body.body[0];
    if (body.body.length !== 1 || statement?.type !== 'ReturnStatement') return false;
    body = statement.argument;
  }
  if (!body) return false;
  const result = unwrapExpression(body);
  return result.type === 'JSXElement' || result.type === 'JSXFragment';
}

function leafKind(node: ESTree.Node): LeafKind {
  let current = withoutChain(node);
  while (current.type === 'UnaryExpression' && current.operator === '!') {
    current = withoutChain(current.argument);
  }
  switch (current.type) {
    case 'JSXElement':
    case 'JSXFragment':
      return 'jsx';
    case 'Identifier':
    case 'Literal':
      return 'named';
    case 'CallExpression':
      for (const argument of current.arguments) {
        const value = unwrapExpression(argument);
        if (value.type === 'ArrowFunctionExpression' || value.type === 'FunctionExpression')
          return 'inlineCallback';
      }
      return 'named';
    case 'MemberExpression':
      while (current.type === 'MemberExpression') {
        if (current.computed) return 'unnamed';
        current = withoutChain(current.object);
      }
      return 'named';
    default:
      return 'unnamed';
  }
}

function withoutChain(node: ESTree.Node): ESTree.Node {
  const current = unwrapExpression(node, 'condition');
  if (current.type === 'ChainExpression') return unwrapExpression(current.expression, 'condition');
  return current;
}

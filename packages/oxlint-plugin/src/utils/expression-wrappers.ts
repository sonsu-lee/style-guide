import type { ESTree } from '@oxlint/plugins';

function wrappedExpression(node: ESTree.Node, mode?: 'condition'): ESTree.Expression | undefined {
  switch (node.type) {
    case 'ParenthesizedExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
    case 'TSTypeAssertion':
      return node.expression;
    case 'AwaitExpression':
      // Await preserves the check's shape, but can replace its value.
      return mode === 'condition' ? node.argument : undefined;
    default:
      return undefined;
  }
}

export function unwrapExpression(node: ESTree.Node, mode?: 'condition'): ESTree.Node {
  let current = node;
  for (
    let inner = wrappedExpression(current, mode);
    inner;
    inner = wrappedExpression(current, mode)
  ) {
    current = inner;
  }
  return current;
}

export function outerExpression(node: ESTree.Node, mode?: 'condition'): ESTree.Node {
  let current = node;
  while (current.parent && wrappedExpression(current.parent, mode) === current) {
    current = current.parent;
  }
  return current;
}

import type { Context, ESTree, Scope } from '@oxlint/plugins';

import { importedName } from './imported-name.ts';

/** Finds the XState `setup` call behind an expression or a same-file `const`. */
export function findSetupCall(
  context: Context,
  node: ESTree.Expression,
): ESTree.CallExpression | null {
  return resolveSetup(context, node, new Set());
}

function resolvesSetupBinding(
  context: Context,
  identifier: ESTree.IdentifierReference,
  seen: Set<ESTree.Node>,
): ESTree.CallExpression | null {
  let scope: Scope | null = context.sourceCode.getScope(identifier);
  while (scope && !scope.set.has(identifier.name)) scope = scope.upper;
  const definition = scope?.set.get(identifier.name)?.defs[0];
  if (definition?.type !== 'Variable' || definition.node.type !== 'VariableDeclarator') return null;
  if (definition.node.id.type !== 'Identifier') return null;
  if (definition.parent?.type !== 'VariableDeclaration' || definition.parent.kind !== 'const')
    return null;

  // `extend()` chains resolve through other setup results, so stop on a cycle.
  const { init } = definition.node;
  if (init?.type !== 'CallExpression' || seen.has(definition.node)) return null;
  seen.add(definition.node);
  return resolveSetup(context, init, seen);
}

function resolveSetup(
  context: Context,
  node: ESTree.Expression,
  seen: Set<ESTree.Node>,
): ESTree.CallExpression | null {
  if (node.type === 'Identifier') return resolvesSetupBinding(context, node, seen);
  if (node.type !== 'CallExpression') return null;
  const { callee } = node;
  if (importedName(context, callee, 'xstate') === 'setup') return node;
  if (callee.type !== 'MemberExpression' || callee.computed) return null;
  if (callee.property.type !== 'Identifier' || callee.property.name !== 'extend') return null;
  return resolveSetup(context, callee.object, seen);
}

import type { Context, ESTree } from '@oxlint/plugins';

import { constInitializer } from './const-initializer.ts';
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
  const init = constInitializer(context, identifier);
  // `extend()` chains resolve through other setup results, so stop on a cycle.
  if (init?.type !== 'CallExpression' || seen.has(init)) return null;
  seen.add(init);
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

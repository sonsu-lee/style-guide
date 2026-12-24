import type { Context, ESTree, Scope } from '@oxlint/plugins';

/** Returns the initializer of the same-file `const` that an identifier refers to. */
export function constInitializer(
  context: Context,
  identifier: Extract<ESTree.Node, { type: 'Identifier' }>,
): ESTree.Expression | null {
  let scope: Scope | null = context.sourceCode.getScope(identifier);
  while (scope && !scope.set.has(identifier.name)) scope = scope.upper;
  const definition = scope?.set.get(identifier.name)?.defs[0];
  if (definition?.type !== 'Variable' || definition.node.type !== 'VariableDeclarator') return null;
  if (definition.node.id.type !== 'Identifier') return null;
  if (definition.parent?.type !== 'VariableDeclaration' || definition.parent.kind !== 'const')
    return null;
  return definition.node.init;
}

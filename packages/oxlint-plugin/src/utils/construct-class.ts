import type { Context, Definition, ESTree, Scope } from '@oxlint/plugins';

import { importedName } from './imported-name.ts';

export type ConstructKind = 'Construct' | 'Stack' | 'Stage';

/** Resolves an unaliased or namespace import from `aws-cdk-lib` or `aws-cdk-lib/core`. */
export function cdkCoreName(context: Context, node: ESTree.Expression): string | null {
  return (
    importedName(context, node, 'aws-cdk-lib') ?? importedName(context, node, 'aws-cdk-lib/core')
  );
}

/** Returns what a class directly extends, or null when it is not an AWS CDK construct. */
export function constructKind(context: Context, node: ESTree.Class): ConstructKind | null {
  if (!node.superClass) return null;
  if (importedName(context, node.superClass, 'constructs') === 'Construct') return 'Construct';
  const name = cdkCoreName(context, node.superClass);
  if (name === 'Stack' || name === 'NestedStack') return 'Stack';
  if (name === 'Stage') return 'Stage';
  return null;
}

/** Reports whether the closest class around a node is an AWS CDK construct. */
export function isInsideConstruct(context: Context, node: ESTree.Node): boolean {
  let current: ESTree.Node | null = node.parent;
  while (current) {
    if (current.type === 'ClassDeclaration' || current.type === 'ClassExpression') {
      return constructKind(context, current) !== null;
    }
    current = current.parent;
  }
  return false;
}

/** Returns the definitions of the closest binding with this name, or none for a global. */
export function definitionsOf(context: Context, node: ESTree.Node, name: string): Definition[] {
  let scope: Scope | null = context.sourceCode.getScope(node);
  while (scope) {
    const variable = scope.set.get(name);
    if (variable) return variable.defs;
    scope = scope.upper;
  }
  return [];
}

/** Returns the constructor parameters without `private readonly` and default values. */
export function constructorParameters(node: ESTree.Class): ESTree.BindingPattern[] {
  // An overload signature has no body.
  const constructor = node.body.body.find(
    (member) =>
      member.type === 'MethodDefinition' && member.kind === 'constructor' && member.value.body,
  );
  if (constructor?.type !== 'MethodDefinition') return [];
  const parameters: ESTree.BindingPattern[] = [];
  for (const item of constructor.value.params) {
    if (item.type === 'RestElement') break;
    const declared = item.type === 'TSParameterProperty' ? item.parameter : item;
    parameters.push(declared.type === 'AssignmentPattern' ? declared.left : declared);
  }
  return parameters;
}

/** Returns the name of a type reference: `StackProps` for `cdk.StackProps`. */
export function typeName(annotation: ESTree.TSTypeAnnotation | null | undefined): string | null {
  const type = annotation?.typeAnnotation;
  if (type?.type !== 'TSTypeReference') return null;
  if (type.typeName.type === 'Identifier') return type.typeName.name;
  if (type.typeName.type === 'TSQualifiedName') return type.typeName.right.name;
  return null;
}

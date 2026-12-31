import type { ESTree, Rule } from '@oxlint/plugins';

import { constructKind, constructorParameters, definitionsOf } from '../utils/construct-class.ts';

function membersOf(node: ESTree.Node): ESTree.TSSignature[] {
  if (node.type === 'TSInterfaceDeclaration') return node.body.body;
  const isAlias = node.type === 'TSTypeAliasDeclaration';
  if (isAlias && node.typeAnnotation.type === 'TSTypeLiteral') return node.typeAnnotation.members;
  return [];
}

export const requireReadonlyConstructProps: Rule = {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Require `readonly` on the props of AWS CDK stacks and constructs',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-readonly-construct-props.md',
    },
    messages: { mutable: 'Add `readonly`. A construct must not change the props it receives.' },
    schema: [],
  },
  createOnce(context) {
    const checkedTypes = new Set<ESTree.Node>();
    return {
      Program() {
        checkedTypes.clear();
      },
      ClassDeclaration(node) {
        if (!constructKind(context, node)) return;
        const type = constructorParameters(node)[2]?.typeAnnotation?.typeAnnotation;
        // `queue.OrderQueueProps` belongs to another module, even if this file has the same name.
        if (type?.type !== 'TSTypeReference' || type.typeName.type !== 'Identifier') return;
        // Two constructs can share a props type.
        const declarations = definitionsOf(context, type.typeName, type.typeName.name)
          .map((definition) => definition.node)
          .filter((declaration) => !checkedTypes.has(declaration));
        for (const declaration of declarations) checkedTypes.add(declaration);
        for (const member of declarations.flatMap(membersOf)) {
          if (member.type !== 'TSPropertySignature' || member.readonly) continue;
          context.report({
            node: member,
            messageId: 'mutable',
            fix: (fixer) => fixer.insertTextBefore(member, 'readonly '),
          });
        }
      },
    };
  },
};

import type { ESTree, Rule } from '@oxlint/plugins';

import { constructKind, constructorParameters } from '../utils/construct-class.ts';

function membersOf(statement: ESTree.Node, name: string): ESTree.TSSignature[] {
  const node =
    statement.type === 'ExportNamedDeclaration' && statement.declaration
      ? statement.declaration
      : statement;
  if (node.type === 'TSInterfaceDeclaration' && node.id.name === name) return node.body.body;
  const isAlias = node.type === 'TSTypeAliasDeclaration' && node.id.name === name;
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
    const checkedTypes = new Set<string>();
    return {
      Program() {
        checkedTypes.clear();
      },
      ClassDeclaration(node) {
        if (!constructKind(context, node)) return;
        const type = constructorParameters(node)[2]?.typeAnnotation?.typeAnnotation;
        // `queue.OrderQueueProps` belongs to another module, even if this file has the same name.
        if (type?.type !== 'TSTypeReference' || type.typeName.type !== 'Identifier') return;
        const { name } = type.typeName;
        // Two constructs can share a props type.
        if (checkedTypes.has(name)) return;
        checkedTypes.add(name);
        const members = context.sourceCode.ast.body.flatMap((item) => membersOf(item, name));
        for (const member of members) {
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

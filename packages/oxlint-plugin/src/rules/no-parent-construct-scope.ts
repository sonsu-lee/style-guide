import type { ESTree, Rule } from '@oxlint/plugins';

import { importedName } from '../utils/imported-name.ts';

function isSuperCall(statement: ESTree.Node): boolean {
  if (statement.type !== 'ExpressionStatement') return false;
  const { expression } = statement;
  return expression.type === 'CallExpression' && expression.callee.type === 'Super';
}

export const noParentConstructScope: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: "Disallow creating AWS CDK constructs in the parent's scope",
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-parent-construct-scope.md',
    },
    messages: {
      parentScope:
        'Pass `this` instead of `{{name}}`, which creates the construct next to this one instead of inside it. If the resource is already deployed, check `cdk diff` first: the change may replace it.',
    },
    schema: [],
  },
  createOnce(context) {
    return {
      MethodDefinition(node) {
        if (node.kind !== 'constructor') return;

        // 1. A stack can create a sibling stack on purpose, and the CDK already throws when a
        //    resource is created outside a stack.
        const owner = node.parent.parent;
        if (owner?.type !== 'ClassDeclaration' && owner?.type !== 'ClassExpression') return;
        const { superClass } = owner;
        const base = superClass?.type === 'MemberExpression' ? superClass.property : superClass;
        if (base?.type !== 'Identifier' || /(?:Stack|Stage)$/u.test(base.name)) return;

        // 2. The first parameter is the parent when its type is `Construct`.
        const [scope] = node.value.params;
        if (scope?.type !== 'Identifier') return;
        const type = scope.typeAnnotation?.typeAnnotation;
        if (type?.type !== 'TSTypeReference' || type.typeName.type !== 'Identifier') return;
        if (importedName(context, type.typeName, 'constructs') !== 'Construct') return;

        // 3. `this` does not exist until `super()` returns, so the scope is the only choice there.
        const superEnd = node.value.body?.body.find(isSuperCall)?.range[1] ?? 0;

        // 4. Constructs take `(scope, id)`, so a call with one argument is something else.
        const variable = context.sourceCode
          .getDeclaredVariables(node.value)
          .find(({ name }) => name === scope.name);
        for (const { identifier } of variable?.references ?? []) {
          if (identifier.range[0] < superEnd) continue;
          const { parent } = identifier;
          const isFirstArgument =
            parent?.type === 'NewExpression' && parent.arguments[0] === identifier;
          if (isFirstArgument && parent.arguments.length > 1) {
            context.report({
              node: identifier,
              messageId: 'parentScope',
              data: { name: scope.name },
            });
          }
        }
      },
    };
  },
};

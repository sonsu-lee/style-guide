import type { Context, ESTree, Rule } from '@oxlint/plugins';

import { cdkCoreName, isInsideConstruct } from '../utils/construct-class.ts';
import { importedName } from '../utils/imported-name.ts';

// Recognizes `const app = new App()` and a `scope: Construct` parameter.
function isConstructVariable(
  context: Context,
  node: Extract<ESTree.Expression, { type: 'Identifier' }>,
): boolean {
  let scope = context.sourceCode.getScope(node);
  while (!scope.set.has(node.name) && scope.upper) scope = scope.upper;
  const def = scope.set.get(node.name)?.defs[0];
  if (def?.type === 'Variable' && def.node.type === 'VariableDeclarator') {
    const { init } = def.node;
    if (init?.type !== 'NewExpression') return false;
    return /^(?:App|Stack|Stage)$/u.test(cdkCoreName(context, init.callee) ?? '');
  }
  if (def?.type !== 'Parameter' || def.name.type !== 'Identifier') return false;
  const type = def.name.typeAnnotation?.typeAnnotation;
  if (type?.type !== 'TSTypeReference' || type.typeName.type !== 'Identifier') return false;
  return importedName(context, type.typeName, 'constructs') === 'Construct';
}

export const requirePascalCaseConstructId: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require PascalCase AWS CDK construct IDs',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-pascal-case-construct-id.md',
    },
    messages: {
      constructId:
        "Write the construct ID '{{id}}' in PascalCase. If the resource is already deployed, check `cdk diff` first: the change may replace it.",
    },
    schema: [],
  },
  createOnce(context) {
    return {
      NewExpression(node) {
        const [scope, id] = node.arguments;
        if (id?.type !== 'Literal' || typeof id.value !== 'string') return;
        if (/^[A-Z][A-Za-z0-9]*$/u.test(id.value)) return;
        const isConstruct =
          scope?.type === 'ThisExpression'
            ? isInsideConstruct(context, node)
            : scope?.type === 'Identifier' && isConstructVariable(context, scope);
        if (isConstruct) {
          context.report({ node: id, messageId: 'constructId', data: { id: id.value } });
        }
      },
    };
  },
};

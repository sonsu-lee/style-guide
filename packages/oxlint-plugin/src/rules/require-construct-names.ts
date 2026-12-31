import type { Rule } from '@oxlint/plugins';

import { constructKind, constructorParameters, typeName } from '../utils/construct-class.ts';

const parameterNames = ['scope', 'id', 'props'] as const;
const cdkPropsTypes = new Set(['StackProps', 'NestedStackProps', 'StageProps']);

export const requireConstructNames: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require the usual names for AWS CDK classes, constructor parameters, and props',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-construct-names.md',
    },
    messages: {
      className: 'End the name of `{{name}}` with `{{kind}}`.',
      parameterName: 'Name this parameter `{{expected}}`. A construct takes `(scope, id, props)`.',
      propsType: 'Name the props type `{{expected}}`.',
    },
    schema: [],
  },
  createOnce(context) {
    return {
      ClassDeclaration(node) {
        const kind = constructKind(context, node);
        if (!kind || !node.id) return;
        const { name } = node.id;
        if (kind !== 'Construct' && !name.endsWith(kind)) {
          context.report({ node: node.id, messageId: 'className', data: { name, kind } });
        }

        // 1. A destructured parameter has no name to check, but its type does.
        const parameters = constructorParameters(node);
        for (const [index, expected] of parameterNames.entries()) {
          const parameter = parameters[index];
          if (parameter?.type === 'Identifier' && parameter.name !== expected) {
            context.report({ node: parameter, messageId: 'parameterName', data: { expected } });
          }
        }

        // 2. JavaScript has no props type, and TypeScript itself reports a missing one. A union,
        //    such as `OrderQueueProps | undefined`, has no single name.
        const props = parameters[2];
        if (!props?.typeAnnotation) return;
        if (props.typeAnnotation.typeAnnotation.type === 'TSUnionType') return;
        const type = typeName(props.typeAnnotation);
        const isCdkProps = kind !== 'Construct' && cdkPropsTypes.has(type ?? '');
        if (type !== `${name}Props` && !isCdkProps) {
          context.report({
            node: props,
            messageId: 'propsType',
            data: { expected: `${name}Props` },
          });
        }
      },
    };
  },
};

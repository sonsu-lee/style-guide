import type { Rule } from '@oxlint/plugins';

import { definitionsOf, isInsideConstruct } from '../utils/construct-class.ts';

export const noEnvInConstruct: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow reading `process.env` inside AWS CDK stacks and constructs',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-env-in-construct.md',
    },
    messages: {
      environment:
        'Read `process.env` in the app file and pass the value through props, so the same code gives the same template on every machine.',
    },
    schema: [],
  },
  createOnce(context) {
    return {
      MemberExpression(node) {
        const { object, property } = node;
        if (object.type !== 'Identifier' || object.name !== 'process') return;
        if (node.computed || property.type !== 'Identifier' || property.name !== 'env') return;
        if (!isInsideConstruct(context, node)) return;
        // A local `process`, such as a callback parameter, is not the Node.js one.
        const [definition] = definitionsOf(context, node, 'process');
        if (definition && definition.type !== 'ImportBinding') return;
        context.report({ node, messageId: 'environment' });
      },
    };
  },
};

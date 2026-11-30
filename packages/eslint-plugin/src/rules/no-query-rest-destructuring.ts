import { AST_NODE_TYPES, ESLintUtils, type TSESLint } from '@typescript-eslint/utils';

type MessageIds = 'restDestructuring';

const queryResultNames = /(?:QueryResult|QueryObserverResult)/u;

const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/docs/rules/${name}.md`,
);

export const noQueryRestDestructuring: TSESLint.RuleModule<MessageIds> = createRule({
  name: 'no-query-rest-destructuring',
  meta: {
    type: 'problem',
    docs: { description: 'Report rest destructuring a TanStack Query result.' },
    schema: [],
    messages: {
      restDestructuring:
        'Rest destructuring a query result reads every field. Destructure only the fields this component uses.',
    },
  },
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    return {
      VariableDeclarator(node) {
        // 1. Object rest destructuring is the shape that observes every result field.
        if (node.id.type !== AST_NODE_TYPES.ObjectPattern) return;
        if (!node.id.properties.some((property) => property.type === AST_NODE_TYPES.RestElement)) {
          return;
        }
        if (!node.init) return;

        // 2. Read the initializer type; a query result has a data field and a result type name.
        const type = services.getTypeAtLocation(node.init);
        if (type.getProperty('data') === undefined) return;
        if (!queryResultNames.test(checker.typeToString(type))) return;

        context.report({ node, messageId: 'restDestructuring' });
      },
    };
  },
});

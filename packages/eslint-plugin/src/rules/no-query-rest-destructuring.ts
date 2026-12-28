import { AST_NODE_TYPES, ESLintUtils, type TSESLint } from '@typescript-eslint/utils';

type MessageIds = 'restDestructuring';

const tanstackPackage = /@tanstack[+/](?:query-core|react-query)(?:[@/]|$)/u;
const queryResultName =
  /^(?:Defined)?(?:Use(?:Suspense)?(?:Infinite)?QueryResult|(?:Infinite)?QueryObserver(?:Success|Loading|LoadingError|RefetchError|Error|Pending|Placeholder)?Result)$/u;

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

    function isTanStackSymbol(
      symbol: ReturnType<typeof checker.getTypeAtLocation>['symbol'] | undefined,
    ): boolean {
      if (symbol === undefined) return false;
      const declarations = symbol.declarations ?? [];
      return declarations.some((declaration) =>
        tanstackPackage.test(declaration.getSourceFile().fileName),
      );
    }

    function isQueryResultSymbol(
      symbol: ReturnType<typeof checker.getTypeAtLocation>['symbol'] | undefined,
    ): boolean {
      // Mutation results come from the same package but do not track query fields.
      return symbol !== undefined && isTanStackSymbol(symbol) && queryResultName.test(symbol.name);
    }

    function isQueryResultType(type: ReturnType<typeof checker.getTypeAtLocation>): boolean {
      // 1. A suspense result can have a query result alias only on the union itself.
      if (isQueryResultSymbol(type.aliasSymbol) || isQueryResultSymbol(type.symbol)) return true;
      // 2. A narrowed result may retain only its constituent types.
      if (type.isUnion()) return type.types.some((member) => isQueryResultType(member));
      // 3. DistributiveOmit narrows a suspense result to Omit<T, K>, which hides the result alias.
      if (type.aliasSymbol?.getName() === 'Omit' && type.aliasTypeArguments?.[0] !== undefined)
        return isQueryResultType(type.aliasTypeArguments[0]);
      return false;
    }

    return {
      VariableDeclarator(node) {
        // 1. Object rest destructuring is the shape that observes every result field.
        if (node.id.type !== AST_NODE_TYPES.ObjectPattern) return;
        if (!node.id.properties.some((property) => property.type === AST_NODE_TYPES.RestElement)) {
          return;
        }
        if (!node.init) return;

        // 2. Read the initializer type; a query result has a data field and a TanStack declaration.
        const type = services.getTypeAtLocation(node.init);
        if (type.getProperty('data') === undefined) return;
        if (!isQueryResultType(type)) return;

        context.report({ node, messageId: 'restDestructuring' });
      },
    };
  },
});

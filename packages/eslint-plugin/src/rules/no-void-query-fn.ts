import {
  AST_NODE_TYPES,
  ESLintUtils,
  type ParserServicesWithTypeInformation,
  type TSESLint,
} from '@typescript-eslint/utils';

type MessageIds = 'voidReturn';
type Program = ParserServicesWithTypeInformation['program'];
type Checker = ReturnType<Program['getTypeChecker']>;
type Type = ReturnType<Checker['getTypeAtLocation']>;

function isIllegalReturn(checker: Checker, type: Type): boolean {
  const awaited = checker.getAwaitedType(type);
  if (!awaited) return false;
  // A query function that sometimes resolves a value still hands `undefined` to the cache.
  if (awaited.isUnion()) return awaited.types.some((member) => isIllegalReturn(checker, member));
  const name = checker.typeToString(awaited);
  return name === 'void' || name === 'undefined';
}

const createRule = ESLintUtils.RuleCreator(
  (name) =>
    `https://github.com/sonsu-lee/style-guide/blob/main/packages/eslint-plugin/docs/rules/${name}.md`,
);

export const noVoidQueryFn: TSESLint.RuleModule<MessageIds> = createRule({
  name: 'no-void-query-fn',
  meta: {
    type: 'problem',
    docs: { description: 'Report query functions that resolve without a value.' },
    schema: [],
    messages: {
      voidReturn:
        'This query function resolves without a value, so the cache stores `undefined`. Return the fetched data or throw.',
    },
  },
  create(context) {
    let tanstackQuery = false;
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    return {
      ImportDeclaration(node) {
        // 1. The rule applies only to files that import TanStack Query.
        if (
          node.specifiers.length > 0 &&
          node.source.value.startsWith('@tanstack/') &&
          node.source.value.endsWith('-query')
        ) {
          tanstackQuery = true;
        }
      },
      Property(node) {
        if (!tanstackQuery || node.parent.type !== AST_NODE_TYPES.ObjectExpression) return;
        if (node.key.type !== AST_NODE_TYPES.Identifier || node.key.name !== 'queryFn') return;
        if (node.value.type === AST_NODE_TYPES.AssignmentPattern) return;

        // 2. Read the function's return type only after the property matches.
        const type = services.getTypeAtLocation(node.value);
        const signature = type.getCallSignatures().at(0);
        if (signature === undefined) return;
        if (!isIllegalReturn(checker, signature.getReturnType())) return;

        context.report({ node: node.value, messageId: 'voidReturn' });
      },
    };
  },
});

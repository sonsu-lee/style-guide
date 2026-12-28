import {
  AST_NODE_TYPES,
  ESLintUtils,
  type ParserServicesWithTypeInformation,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';

type MessageIds = 'voidReturn';
type Program = ParserServicesWithTypeInformation['program'];
type Checker = ReturnType<Program['getTypeChecker']>;
type Type = ReturnType<Checker['getTypeAtLocation']>;

function isQueryFnProperty(node: TSESTree.Property): boolean {
  if (node.key.type === AST_NODE_TYPES.Identifier) {
    return !node.computed && node.key.name === 'queryFn';
  }
  return node.key.type === AST_NODE_TYPES.Literal && node.key.value === 'queryFn';
}

function returnTypes(type: Type): Type[] {
  // skipToken is a non-callable union member; check the callable members beside it.
  if (type.isUnion()) return type.types.flatMap((member) => returnTypes(member));
  const signature = type.getCallSignatures().at(0);
  if (signature === undefined) return [];
  return [signature.getReturnType()];
}

function isIllegalReturn(checker: Checker, type: Type): boolean {
  const awaited = checker.getAwaitedType(type);
  if (!awaited) return false;
  // A query function that only sometimes resolves `undefined` still fails the query when it does.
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
        'This query function resolves without a value, so TanStack Query treats the query as failed. Return the fetched data or throw.',
    },
  },
  create(context) {
    let tanstackQuery = false;
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    return {
      Program(node) {
        // 1. The rule applies only to files that import TanStack Query. Imports can follow other
        //    statements, so collect them before visiting the module body.
        tanstackQuery = node.body.some(
          (statement) =>
            statement.type === AST_NODE_TYPES.ImportDeclaration &&
            statement.specifiers.length > 0 &&
            statement.source.value.startsWith('@tanstack/') &&
            statement.source.value.endsWith('-query'),
        );
      },
      Property(node) {
        if (!tanstackQuery || node.parent.type !== AST_NODE_TYPES.ObjectExpression) return;
        // 2. Match static keys only; a computed identifier does not name a runtime property.
        if (!isQueryFnProperty(node)) return;
        if (node.value.type === AST_NODE_TYPES.AssignmentPattern) return;

        // 3. Read every callable union member; skipToken is not callable.
        const types = returnTypes(services.getTypeAtLocation(node.value));
        if (!types.some((type) => isIllegalReturn(checker, type))) return;

        context.report({ node: node.value, messageId: 'voidReturn' });
      },
    };
  },
});

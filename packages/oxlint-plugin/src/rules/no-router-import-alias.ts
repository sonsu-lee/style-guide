import type { ESTree, Rule } from '@oxlint/plugins';

import { importSpecifierName } from '../utils/imported-name.ts';

const ROUTER_PACKAGE = /^@tanstack\/[a-z0-9-]+-router$/;

// A re-export or an alias hides the call from rules that identify the route creators by their
// imported name. Keep every Router API under its own name and import it from the package.
export const noRouterImportAlias: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow aliasing, namespace-importing, or re-exporting TanStack Router APIs',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-router-import-alias.md',
    },
    messages: {
      alias:
        'Import {{name}} under its own name. An alias hides the call from the Router lint rules.',
      namespace:
        'Import TanStack Router APIs directly. A namespace hides the calls from the Router lint rules.',
      reexport: 'Do not re-export TanStack Router APIs. Import them where they are used.',
    },
    schema: [],
  },
  createOnce(context) {
    function sourceName(source: ESTree.StringLiteral | null): string | null {
      return source?.value ?? null;
    }

    function isRouterPackage(source: string | null): source is string {
      if (source === null) return false;
      return ROUTER_PACKAGE.test(source);
    }

    function isLocalRouterReexport(specifier: ESTree.ExportSpecifier): boolean {
      const { local } = specifier;
      if (specifier.exportKind === 'type' || local.type !== 'Identifier') return false;
      const def = context.sourceCode.getScope(local).set.get(local.name)?.defs[0];
      if (def?.type !== 'ImportBinding' || def.node.type !== 'ImportSpecifier') return false;
      const declaration = def.parent;
      if (declaration?.type !== 'ImportDeclaration') return false;
      const isTypeOnly = declaration.importKind === 'type' || def.node.importKind === 'type';
      return (
        !isTypeOnly &&
        isRouterPackage(declaration.source.value) &&
        importSpecifierName(def.node) === local.name
      );
    }

    return {
      ImportDeclaration(node) {
        if (node.importKind === 'type' || !isRouterPackage(sourceName(node.source))) return;
        for (const specifier of node.specifiers) {
          if (specifier.type === 'ImportNamespaceSpecifier') {
            context.report({ node: specifier, messageId: 'namespace' });
            continue;
          }
          if (specifier.type !== 'ImportSpecifier') continue;
          if (specifier.importKind === 'type') continue;
          const name = importSpecifierName(specifier);
          if (name === specifier.local.name) continue;
          context.report({
            node: specifier,
            messageId: 'alias',
            data: { name },
          });
        }
      },
      ExportAllDeclaration(node) {
        if (node.exportKind === 'type') return;
        const source = sourceName(node.source);
        if (isRouterPackage(source)) context.report({ node, messageId: 'reexport' });
      },
      ExportNamedDeclaration(node) {
        if (node.exportKind === 'type' || node.declaration) return;
        if (node.source === null) {
          if (node.specifiers.some(isLocalRouterReexport))
            context.report({ node, messageId: 'reexport' });
          return;
        }
        const source = sourceName(node.source);
        if (!isRouterPackage(source)) return;
        // An inline `type` specifier is type-only even though the declaration is a value.
        const hasValue = node.specifiers.some(
          (specifier) => specifier.type !== 'ExportSpecifier' || specifier.exportKind !== 'type',
        );
        if (hasValue) context.report({ node, messageId: 'reexport' });
      },
    };
  },
};

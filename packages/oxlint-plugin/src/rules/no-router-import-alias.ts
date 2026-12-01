import type { ESTree, Rule } from '@oxlint/plugins';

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

    function nameOf(node: ESTree.ModuleExportName): string {
      // Oxlint's ESTree reports the imported name as an Identifier, while the declared type lists
      // IdentifierName, IdentifierReference, and StringLiteral.
      if ('name' in node) return node.name;
      return node.value;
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
          if (nameOf(specifier.imported) === specifier.local.name) continue;
          context.report({
            node: specifier,
            messageId: 'alias',
            data: { name: nameOf(specifier.imported) },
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

import type { ESTree, Rule } from '@oxlint/plugins';

const TANSTACK_QUERY = '@tanstack/react-query';

// A re-export or an alias hides the call from rules that identify a hook or a client by its
// imported name. The Query profile relies on those names, so keep every API under its own name
// and import it from the package.
export const noQueryImportAlias: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow aliasing or re-exporting TanStack Query APIs',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/no-query-import-alias.md',
    },
    messages: {
      alias:
        'Import {{name}} under its own name. An alias hides the call from the Query lint rules.',
      namespace:
        'Import TanStack Query APIs directly. A namespace hides the calls from the Query lint rules.',
      reexport:
        'Do not re-export TanStack Query APIs. Import them from @tanstack/react-query where they are used.',
    },
    schema: [],
  },
  createOnce(context) {
    function sourceName(source: ESTree.StringLiteral | null): string | null {
      return source?.value ?? null;
    }

    function isQueryPackage(source: string | null): source is string {
      if (source === null) return false;
      return source === TANSTACK_QUERY || source.startsWith(`${TANSTACK_QUERY}/`);
    }

    function nameOf(node: ESTree.ModuleExportName): string {
      // Oxlint's ESTree reports the imported name as an Identifier, while the declared type lists
      // IdentifierName, IdentifierReference, and StringLiteral. `name` is present on the
      // identifier forms and `value` on the literal form.
      if ('name' in node) return node.name;
      return node.value;
    }

    return {
      ImportDeclaration(node) {
        if (node.importKind === 'type' || !isQueryPackage(sourceName(node.source))) return;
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
        if (node.exportKind === 'type' || !isQueryPackage(sourceName(node.source))) return;
        context.report({ node, messageId: 'reexport' });
      },
      ExportNamedDeclaration(node) {
        if (node.exportKind === 'type' || !isQueryPackage(sourceName(node.source))) return;
        // An inline `type` specifier is type-only even though the declaration is a value.
        const hasValue = node.specifiers.some(
          (specifier) => specifier.type !== 'ExportSpecifier' || specifier.exportKind !== 'type',
        );
        if (!hasValue) return;
        context.report({ node, messageId: 'reexport' });
      },
    };
  },
};

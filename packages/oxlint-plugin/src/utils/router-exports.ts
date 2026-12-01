import type { ESTree } from '@oxlint/plugins';

export interface RouteExports {
  /** Exported value name to the node a diagnostic should point at. */
  exports: Map<string, ESTree.Node>;
  /** Whether the module has a default export, including a re-exported `default`. */
  hasDefault: boolean;
  /** `export * from` can supply any route export, including a loader. */
  hasStarExport: boolean;
}

function exportedName(node: ESTree.ModuleExportName): string {
  if ('name' in node) return node.name;
  return node.value;
}

/** Collects the value exports a React Router route module reads, with their declaration nodes. */
export function collectRouteExports(program: ESTree.Program): RouteExports {
  const exports = new Map<string, ESTree.Node>();
  let hasDefault = false;
  let hasStarExport = false;
  for (const statement of program.body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      hasDefault = true;
      continue;
    }
    if (statement.type === 'ExportAllDeclaration') {
      if (statement.exportKind === 'type' || statement.exported) continue;
      hasStarExport = true;
      continue;
    }
    if (statement.type !== 'ExportNamedDeclaration' || statement.exportKind === 'type') continue;
    const declaration = statement.declaration;
    if (declaration) {
      if (declaration.type === 'FunctionDeclaration' && declaration.id) {
        exports.set(declaration.id.name, declaration);
      } else if (declaration.type === 'VariableDeclaration') {
        for (const declarator of declaration.declarations) {
          if (declarator.id.type === 'Identifier') exports.set(declarator.id.name, declarator);
        }
      }
      continue;
    }
    for (const specifier of statement.specifiers) {
      if (specifier.type !== 'ExportSpecifier' || specifier.exportKind === 'type') continue;
      const name = exportedName(specifier.exported);
      // `export { Page as default }` and `export { default } from './page'` both provide the
      // default component.
      if (name === 'default') {
        hasDefault = true;
        continue;
      }
      exports.set(name, specifier);
    }
  }
  return { exports, hasDefault, hasStarExport };
}

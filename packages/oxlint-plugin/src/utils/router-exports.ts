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

// A destructured export publishes its bound identifiers, so collect the names inside the pattern.
function addBindingNames(
  pattern: ESTree.BindingPattern | ESTree.BindingRestElement,
  node: ESTree.Node,
  exports: Map<string, ESTree.Node>,
): void {
  switch (pattern.type) {
    case 'Identifier':
      exports.set(pattern.name, node);
      return;
    case 'ObjectPattern':
      for (const property of pattern.properties) {
        addBindingNames(
          property.type === 'Property' ? property.value : property.argument,
          node,
          exports,
        );
      }
      return;
    case 'ArrayPattern':
      for (const element of pattern.elements) {
        if (element) addBindingNames(element, node, exports);
      }
      return;
    case 'AssignmentPattern':
      addBindingNames(pattern.left, node, exports);
      return;
    case 'RestElement':
      addBindingNames(pattern.argument, node, exports);
  }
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
          addBindingNames(declarator.id, declarator, exports);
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

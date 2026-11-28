import type { ESTree, Rule } from '@oxlint/plugins';

import { outerExpression, unwrapExpression } from '../utils/expression-wrappers.ts';
import { importedName } from '../utils/imported-name.ts';
import { findSetupCall } from '../utils/machine-setup.ts';

type Property = Extract<ESTree.Node, { type: 'Property' }>;

function propertyName(property: Property): string | null {
  if (property.computed) return null;
  if (property.key.type === 'Identifier') return property.key.name;
  if (property.key.type === 'Literal' && typeof property.key.value === 'string') {
    return property.key.value;
  }
  return null;
}

function machineCall(invoke: Property): ESTree.CallExpression | null {
  let config: ESTree.Node | null = invoke.parent;
  while (config?.type === 'ObjectExpression') {
    const expression = outerExpression(config);
    const parent = expression.parent;
    if (parent?.type === 'CallExpression' && parent.arguments[0] === expression) return parent;

    // Each nested state must be the value of a property in its parent's `states` map.
    if (parent?.type !== 'Property' || parent.value !== expression) return null;
    const stateMap: ESTree.Node | null = parent.parent;
    if (stateMap?.type !== 'ObjectExpression') return null;
    const mapExpression = outerExpression(stateMap);
    const states = mapExpression.parent;
    if (states?.type !== 'Property') return null;
    if (states.value !== mapExpression || propertyName(states) !== 'states') return null;
    config = states.parent;
  }
  return null;
}

export const requireInvokeOnError: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require a failure transition when an XState invoke handles success',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-invoke-on-error.md',
    },
    messages: {
      missingOnError:
        'Add an onError transition so the machine can leave this state if the invoked actor fails.',
    },
    schema: [],
  },
  createOnce(context) {
    let importsXState = false;

    function isMachineFactory(callee: ESTree.CallExpression['callee']): boolean {
      if (importedName(context, callee, 'xstate') === 'createMachine') return true;
      if (callee.type !== 'MemberExpression' || callee.computed) return false;
      if (callee.property.type !== 'Identifier' || callee.property.name !== 'createMachine')
        return false;
      return findSetupCall(context, callee.object) !== null;
    }

    function check(entry: ESTree.Node, invoke: Property): void {
      const node = unwrapExpression(entry);
      if (node.type !== 'ObjectExpression') return;

      // 1. Check the invoke entry before looking for its containing machine.
      let hasSrc = false;
      let hasOnDone = false;
      for (const property of node.properties) {
        if (property.type !== 'Property') return;
        const name = propertyName(property);
        if (name === 'onError') return;
        if (name === 'onDone') hasOnDone = true;
        if (name === 'src') hasSrc = true;
      }
      if (!hasSrc || !hasOnDone) return;

      // 2. Prove that this entry belongs to the root config or a nested state.
      const call = machineCall(invoke);
      if (call && isMachineFactory(call.callee))
        context.report({ node, messageId: 'missingOnError' });
    }

    function hasXStateImport(node: ESTree.Program): boolean {
      return node.body.some(
        (statement) =>
          statement.type === 'ImportDeclaration' && statement.source.value === 'xstate',
      );
    }

    return {
      // Skip property dispatch altogether when the host supports the per-file hook.
      before() {
        return hasXStateImport(context.sourceCode.ast);
      },
      Program(node) {
        importsXState = hasXStateImport(node);
      },
      Property(node) {
        if (!importsXState || propertyName(node) !== 'invoke') return;
        const value = unwrapExpression(node.value);
        if (value.type !== 'ArrayExpression') {
          check(value, node);
          return;
        }
        for (const element of value.elements) {
          if (element) check(element, node);
        }
      },
    };
  },
};

import type { Rule } from '@oxlint/plugins';

import { importSpecifierName } from '../utils/imported-name.ts';

// `aws-cdk-lib` exports each submodule under a snake_case name, except these single words.
const submoduleName = /^(?:[a-z0-9]+(?:_[a-z0-9]+)+|assertions|interfaces|pipelines|triggers)$/u;
const serviceModule = /^(?:aws-cdk-lib|@aws-cdk)\/aws-[^/]+$/u;

export const requireCdkImportStyle: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require namespace imports for AWS CDK service modules and names for the core',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-cdk-import-style.md',
    },
    messages: {
      core: "Import the names you use from '{{source}}', such as `import { Stack }`, instead of the whole module.",
      service: "Import the service module as a namespace: `import * as alias from '{{source}}'`.",
      submodule: "Import `{{name}}` from its own module, '{{source}}'.",
    },
    schema: [],
  },
  createOnce(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        const isCore = source === 'aws-cdk-lib' || source === 'aws-cdk-lib/core';
        if (!isCore && !serviceModule.test(source)) return;
        for (const specifier of node.specifiers) {
          if (!isCore) {
            if (specifier.type === 'ImportNamespaceSpecifier') continue;
            // One namespace import replaces every name, so one report is enough.
            context.report({ node, messageId: 'service', data: { source } });
            return;
          }
          const name =
            specifier.type === 'ImportSpecifier' ? importSpecifierName(specifier) : 'default';
          if (name === 'default') {
            context.report({ node: specifier, messageId: 'core', data: { source } });
            continue;
          }
          if (submoduleName.test(name)) {
            context.report({
              node: specifier,
              messageId: 'submodule',
              data: { name, source: `aws-cdk-lib/${name.replaceAll('_', '-')}` },
            });
          }
        }
      },
    };
  },
};

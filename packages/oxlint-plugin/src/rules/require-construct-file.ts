import type { ESTree, Rule } from '@oxlint/plugins';

import { constructKind } from '../utils/construct-class.ts';

const folders = { Construct: 'lib/constructs', Stack: 'lib/stacks', Stage: 'lib/stages' } as const;

export const requireConstructFile: Rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Require each exported AWS CDK class to have its own file in the folder of its kind',
      url: 'https://github.com/sonsu-lee/style-guide/blob/main/packages/oxlint-plugin/docs/rules/require-construct-file.md',
    },
    messages: {
      folder: 'Move `{{name}}` to `{{folder}}/`.',
      fileName:
        'Name the file after `{{name}}` in kebab-case, with one exported construct per file.',
    },
    schema: [],
  },
  createOnce(context) {
    function check(node: ESTree.Class): void {
      const isExported =
        node.parent?.type === 'ExportNamedDeclaration' ||
        node.parent?.type === 'ExportDefaultDeclaration';
      if (!isExported || !node.id) return;
      const kind = constructKind(context, node);
      if (!kind) return;

      const { name } = node.id;
      const folder = folders[kind];
      const path = context.filename.replaceAll('\\', '/');
      if (!path.includes(`/${folder}/`)) {
        context.report({ node: node.id, messageId: 'folder', data: { name, folder } });
      }
      // Hyphens are ignored in the comparison, so `GitHubSync` can be `github-sync` or `git-hub-sync`.
      const stem = path.slice(path.lastIndexOf('/') + 1).replace(/\.[cm]?[jt]sx?$/u, '');
      const isKebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(stem);
      if (!isKebabCase || stem.replaceAll('-', '') !== name.toLowerCase()) {
        context.report({ node: node.id, messageId: 'fileName', data: { name } });
      }
    }
    return { ClassDeclaration: check };
  },
};

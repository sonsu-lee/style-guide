import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { requireConstructFile } from './require-construct-file.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

const stack = `
import { Stack } from 'aws-cdk-lib';
export class OrdersStack extends Stack {}
`;
const construct = `
import { Construct } from 'constructs';
export class GitHubSync extends Construct {}
`;

ruleTester.run('require-construct-file', requireConstructFile, {
  valid: [
    { name: 'a stack in lib/stacks', filename: '/infra/lib/stacks/orders-stack.ts', code: stack },
    {
      name: 'a construct in a subfolder, with an acronym as one word',
      filename: '/infra/lib/constructs/sync/github-sync.ts',
      code: construct,
    },
    {
      name: 'a stage from the core module that cdk init imports',
      filename: '/infra/lib/stages/prod-stage.ts',
      code: "import * as cdk from 'aws-cdk-lib/core';\nexport class ProdStage extends cdk.Stage {}",
    },
    {
      name: 'a TSX file',
      filename: '/infra/lib/stages/prod-stage.tsx',
      code: "import * as cdk from 'aws-cdk-lib/core';\nexport class ProdStage extends cdk.Stage {}",
    },
    {
      name: 'a JavaScript file',
      filename: '/infra/lib/stacks/orders-stack.js',
      code: stack,
    },
    {
      name: 'a class that is not exported',
      filename: '/infra/lib/stacks/orders-stack.ts',
      code: "import { Construct } from 'constructs';\nclass Helper extends Construct {}",
    },
    {
      name: 'a class that is not a construct',
      filename: '/api/src/stack.ts',
      code: "import { Stack } from './stack.ts';\nexport class Undo extends Stack {}",
    },
  ],
  invalid: [
    {
      name: 'a stack directly in lib, where cdk init puts it',
      filename: '/infra/lib/orders-stack.ts',
      code: stack,
      errors: [{ messageId: 'folder', data: { name: 'OrdersStack', folder: 'lib/stacks' } }],
    },
    {
      name: 'a construct among the stacks',
      filename: '/infra/lib/stacks/github-sync.ts',
      code: construct,
      errors: [{ messageId: 'folder' }],
    },
    {
      name: 'a file name in camelCase',
      filename: '/infra/lib/stacks/ordersStack.ts',
      code: stack,
      errors: [{ messageId: 'fileName' }],
    },
    {
      name: 'a second exported stack in one file',
      filename: '/infra/lib/stacks/orders-stack.ts',
      code: `${stack}export class UsersStack extends Stack {}`,
      errors: [{ messageId: 'fileName', data: { name: 'UsersStack' } }],
    },
    {
      name: 'a Windows path',
      filename: 'C:\\infra\\lib\\stacks\\orders.ts',
      code: stack,
      errors: [{ messageId: 'fileName' }],
    },
  ],
});

import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { requirePascalCaseConstructId } from './require-pascal-case-construct-id.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

const imports = `
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
`;

function inConstruct(statement: string): string {
  return `${imports}
class Orders extends Construct {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    ${statement}
  }
}`;
}

ruleTester.run('require-pascal-case-construct-id', requirePascalCaseConstructId, {
  valid: [
    { name: 'a PascalCase ID', code: inConstruct("new Queue(this, 'DeadLetterQueue');") },
    { name: 'an ID built from a value', code: inConstruct('new Queue(this, `${name}-queue`);') },
    { name: 'a string that is not an ID', code: inConstruct("new Origin(bucket, 'my-path');") },
    {
      name: 'a class that is not a construct',
      code: "class Orders { load() { return new Request(this, 'my-id'); } }",
    },
    {
      name: 'a property of a new stack',
      code: `${imports}
const { region } = new cdk.Stack(new cdk.App(), 'Orders');
new Endpoint(region, 'my-service');`,
    },
  ],
  invalid: [
    {
      name: 'a kebab-case ID',
      code: inConstruct("new Queue(this, 'dead-letter-queue');"),
      errors: [{ messageId: 'constructId', data: { id: 'dead-letter-queue' } }],
    },
    {
      name: 'a camelCase ID in a callback',
      code: inConstruct("names.forEach(() => new Queue(this, 'deadLetter'));"),
      errors: [{ messageId: 'constructId' }],
    },
    {
      name: 'a stack ID in the app file',
      code: `${imports}const app = new cdk.App();\nnew OrdersStack(app, 'orders-stack');`,
      errors: [{ messageId: 'constructId' }],
    },
    {
      name: 'an ID in a helper function',
      code: `${imports}function add(scope: Construct) { return new Queue(scope, 'queue'); }`,
      errors: [{ messageId: 'constructId' }],
    },
  ],
});

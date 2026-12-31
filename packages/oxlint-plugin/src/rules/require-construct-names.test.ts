import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { requireConstructNames } from './require-construct-names.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

const imports = `
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
`;

ruleTester.run('require-construct-names', requireConstructNames, {
  valid: [
    {
      name: 'the stack that cdk init generates',
      code: `${imports}
export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) { super(scope, id, props); }
}`,
    },
    {
      name: 'props that can be undefined',
      code: `${imports}
class OrderQueue extends Construct {
  constructor(scope: Construct, id: string, props: OrderQueueProps | undefined) { super(scope, id); }
}`,
    },
    {
      name: 'props named after the construct, with a default value',
      code: `${imports}
class OrderQueue extends Construct {
  constructor(scope: Construct, id: string, props: OrderQueueProps = {}) { super(scope, id); }
}`,
    },
    {
      name: 'props without a type, as in JavaScript',
      code: `${imports}
class OrdersStack extends cdk.Stack {
  constructor(scope, id, props) { super(scope, id, props); }
}`,
    },
    {
      name: 'destructured props and a parameter property',
      code: `${imports}
class A extends Construct {
  constructor(scope: Construct, id: string, { fifo }: AProps) { super(scope, id); }
}
class B extends Construct {
  constructor(scope: Construct, id: string, private readonly props: BProps) { super(scope, id); }
}`,
    },
    {
      name: 'no props or no constructor',
      code: `${imports}
class A extends Construct { constructor(scope: Construct, id: string) { super(scope, id); } }
class DataStack extends cdk.NestedStack {}`,
    },
    {
      name: 'a class that is not a construct',
      code: 'class Orders extends Base { constructor(a, b, c) { super(); } }',
    },
  ],
  invalid: [
    {
      name: 'a stack without the suffix',
      code: `${imports}class Orders extends cdk.Stack {}`,
      errors: [{ messageId: 'className', data: { name: 'Orders', kind: 'Stack' } }],
    },
    {
      name: 'other parameter names',
      code: `${imports}
class A extends Construct {
  constructor(parent: Construct, name: string, options: AProps) { super(parent, name); }
}`,
      errors: [
        { messageId: 'parameterName', data: { expected: 'scope' } },
        { messageId: 'parameterName', data: { expected: 'id' } },
        { messageId: 'parameterName', data: { expected: 'props' } },
      ],
    },
    {
      name: 'a props type with another name, or an inline one',
      code: `${imports}
class A extends Construct {
  constructor(scope: Construct, id: string, props: Options) { super(scope, id); }
}
class B extends Construct {
  constructor(scope: Construct, id: string, props: { fifo: boolean }) { super(scope, id); }
}`,
      errors: [
        { messageId: 'propsType', data: { expected: 'AProps' } },
        { messageId: 'propsType', data: { expected: 'BProps' } },
      ],
    },
    {
      name: 'stack props on a construct',
      code: `${imports}
class A extends Construct {
  constructor(scope: Construct, id: string, props: cdk.StackProps) { super(scope, id); }
}`,
      errors: [{ messageId: 'propsType' }],
    },
  ],
});

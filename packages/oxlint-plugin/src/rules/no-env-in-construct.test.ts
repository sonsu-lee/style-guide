import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noEnvInConstruct } from './no-env-in-construct.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

const imports = `
import { App, Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';
`;

ruleTester.run('no-env-in-construct', noEnvInConstruct, {
  valid: [
    {
      name: 'a callback parameter named process',
      code: `${imports}
class Workers extends Construct {
  add(processes) { return processes.map((process) => process.env); }
}`,
    },
    {
      name: 'the app file reads the environment',
      code: `${imports}
new OrdersStack(new App(), 'Orders', { env: { account: process.env.CDK_DEFAULT_ACCOUNT } });`,
    },
    {
      name: 'a class that is not a construct',
      code: 'class Config extends Base { stage = process.env.STAGE; }',
    },
    {
      name: 'a Lambda environment set from props',
      code: `${imports}
class Api extends Construct {
  constructor(scope, id, props) {
    super(scope, id);
    new Handler(this, 'Handler', { environment: { STAGE: props.stage } });
  }
}`,
    },
  ],
  invalid: [
    {
      name: 'an imported process',
      code: `import process from 'node:process';${imports}
class Api extends Construct { stage = process.env.STAGE; }`,
      errors: [{ messageId: 'environment' }],
    },
    {
      name: 'a constructor and a field',
      code: `${imports}
class OrdersStack extends Stack {
  stage = process.env.STAGE;
  constructor(scope, id) {
    super(scope, id);
    if (process.env['DEBUG']) this.addLogs();
  }
}`,
      errors: [{ messageId: 'environment' }, { messageId: 'environment' }],
    },
    {
      name: 'a callback in a method',
      code: `${imports}
class Api extends Construct {
  add(names) { return names.map((name) => name + process.env.STAGE); }
}`,
      errors: [{ messageId: 'environment' }],
    },
  ],
});

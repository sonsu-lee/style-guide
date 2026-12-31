# no-env-in-construct

Do not read `process.env` inside an AWS CDK stack, stage, or construct.

## Rule details

A stack that reads an environment variable gives another template on another machine, and its props do not show that input. The [CDK best practices](https://docs.aws.amazon.com/cdk/v2/guide/best-practices.html) limit these reads to the top level of the app.

Examples of code that this rule reports:

```ts
import { Stack } from 'aws-cdk-lib';

export class OrdersStack extends Stack {
  readonly stage = process.env.STAGE;
}
```

Examples of code that this rule allows:

```ts
// bin/orders.ts
import { App } from 'aws-cdk-lib';

const app = new App();
new OrdersStack(app, 'Orders', { env: { account: process.env.CDK_DEFAULT_ACCOUNT } });
```

## What the rule cannot see

- It checks only classes that directly extend a class imported from `aws-cdk-lib`, `aws-cdk-lib/core`, or `constructs`.
- It does not follow a variable or a function outside the class that reads `process.env`.
- It checks only `process.env`. It does not check `process['env']`, `globalThis.process`, `const { env } = process`, or `env` imported from `node:process`.

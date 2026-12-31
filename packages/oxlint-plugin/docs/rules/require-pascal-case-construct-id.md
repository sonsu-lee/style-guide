# require-pascal-case-construct-id

Write AWS CDK construct IDs in PascalCase.

## Rule details

The CDK builds logical IDs from construct IDs and removes characters that are not letters or digits. One format keeps the IDs in the code close to the names in CloudFormation.

Examples of code that this rule reports:

```ts
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { Construct } from 'constructs';

export class Orders extends Construct {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    new sqs.Queue(this, 'dead-letter-queue');
  }
}
```

Examples of code that this rule allows:

```ts
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { Construct } from 'constructs';

export class Orders extends Construct {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    new sqs.Queue(this, 'DeadLetterQueue');
  }
}
```

## Deployed resources

Changing the ID of a deployed resource can change its logical ID, and CloudFormation then replaces the resource. Changing a stack's ID can also change the stack's name and create a second stack. Run `cdk diff` first. If the diff shows a replacement, keep the ID and suppress the error with that reason.

For a Step Functions state, write a PascalCase ID and put the text to display in `stateName`.

## What the rule cannot see

- It checks only string literals, not IDs built from variables or templates.
- It reports any `new` call with a construct as the first argument and a string as the second, even if the class is not a construct.
- It checks `new` calls that pass `this` in a class that directly extends `Construct`, `Stack`, `NestedStack`, or `Stage`, a parameter typed as `Construct` (imported by name), or a variable that holds a new `App`, `Stack`, or `Stage`.

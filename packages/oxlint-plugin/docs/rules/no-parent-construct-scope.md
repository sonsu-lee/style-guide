# no-parent-construct-scope

Do not create an AWS CDK construct in the scope that the current construct received from its parent.

## Rule details

A construct's constructor receives its parent as `scope`. Passing `scope` on to a new construct instead of `this` puts the new one next to the current construct, not inside it. The app can still deploy, but the path of the new construct no longer contains the current construct's ID. If a second instance under the same parent creates a construct with the same ID, synthesis fails with `There is already a Construct with name ...`. Tags and aspects applied to the current construct also skip the new one.

The rule checks the constructor of a class that extends another class when the first parameter has the type `Construct` imported from `constructs`.

Examples of code that this rule reports:

```ts
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { Construct } from 'constructs';

export class OrderQueue extends Construct {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    new sqs.Queue(scope, 'Queue');
  }
}
```

Examples of code that this rule allows:

```ts
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { Construct } from 'constructs';

export class OrderQueue extends Construct {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    new sqs.Queue(this, 'Queue');
  }
}

// A helper function creates the construct for its caller.
export function createQueue(scope: Construct, id: string) {
  return new sqs.Queue(scope, id);
}
```

## Deployed resources

Moving a deployed resource from `scope` to `this` changes its path and usually its logical ID. When the logical ID changes, CloudFormation creates a new resource and removes the old one from the stack. The ID can stay the same, because the CDK leaves path parts named `Default` out of it. Run `cdk diff` before you deploy the fix. For a resource that holds data, such as a table or a bucket, if the diff shows a replacement, keep the code and suppress the warning with that reason.

## What the rule cannot see

- It skips a class whose superclass name ends in `Stack` or `Stage`. A stack can create a sibling stack on purpose, and the CDK throws when a resource is created outside a stack.
- It skips a class whose superclass is an expression, such as `withLogging(Construct)`.
- It allows the scope before `super()` returns, because `this` does not exist yet.
- It does not check a first parameter with another type, such as `App` or `constructs.Construct`, or one declared as a parameter property, such as `private readonly scope: Construct`.
- It does not follow a scope that is copied to another variable, passed to a function, or written with a type assertion, such as `scope as Construct`.
- It reports any `new` call whose first of two or more arguments is the scope, even if the class is not a construct.

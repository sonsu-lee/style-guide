# require-construct-names

Use the same names for AWS CDK classes, constructor parameters, and props types.

## Rule details

- A class that extends `Stack` or `NestedStack` ends in `Stack`, and one that extends `Stage` ends in `Stage`.
- The constructor parameters are `scope`, `id`, and `props`, in that order. You can leave out `props`.
- The props type is the class name followed by `Props`. A stack or stage can also use `StackProps`, `NestedStackProps`, or `StageProps` directly.

Examples of code that this rule reports:

```ts
import { Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class Orders extends Stack {
  constructor(parent: Construct, name: string, options: Options) {
    super(parent, name, options);
  }
}
```

Examples of code that this rule allows:

```ts
import { Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';

export class OrdersStack extends Stack {
  constructor(scope: Construct, id: string, props: OrdersStackProps) {
    super(scope, id, props);
  }
}
```

## What the rule cannot see

It checks only named class declarations that directly extend a class imported from `aws-cdk-lib`, `aws-cdk-lib/core`, or `constructs`. It does not check parameters after the third one, or the type of a `props` parameter without a type annotation or with a union type.

# require-readonly-construct-props

Mark each property in the props of an AWS CDK stack, stage, or construct as `readonly`.

## Rule details

Several constructs can receive the same props object, so a construct must not change it. The [design guidelines of the CDK](https://github.com/aws/aws-cdk/blob/main/docs/DESIGN_GUIDELINES.md) also require `readonly` props.

Examples of code that this rule reports:

```ts
import { Construct } from 'constructs';

interface OrderQueueProps {
  fifo: boolean;
}

export class OrderQueue extends Construct {
  constructor(scope: Construct, id: string, props: OrderQueueProps) {
    super(scope, id);
  }
}
```

Examples of code that this rule allows:

```ts
import { Construct } from 'constructs';

interface OrderQueueProps {
  readonly fifo: boolean;
}

export class OrderQueue extends Construct {
  constructor(scope: Construct, id: string, props: OrderQueueProps) {
    super(scope, id);
  }
}
```

`oxlint --fix` adds `readonly`. TypeScript then reports code that changes the props.

## What the rule cannot see

- It checks the interface or object type that the third constructor parameter names, in the same file. It does not check a type from another file, a type that the interface extends, or an intersection.
- It checks properties, not index signatures.
- It checks only class declarations that directly extend a class imported from `aws-cdk-lib`, `aws-cdk-lib/core`, or `constructs`.

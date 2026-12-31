# require-construct-file

Put each exported AWS CDK class in its own file, in the folder of its kind.

## Rule details

| Class extends          | Folder            |
| ---------------------- | ----------------- |
| `Stack`, `NestedStack` | `lib/stacks/`     |
| `Stage`                | `lib/stages/`     |
| `Construct`            | `lib/constructs/` |

The file has the name of the class in kebab-case. Subfolders are allowed, such as `lib/constructs/storage/order-table.ts`. The rule compares names without hyphens, so `GitHubSync` can be in `github-sync.ts` or `git-hub-sync.ts`.

Examples of code that this rule reports:

```ts
// lib/orders.ts
import { Stack } from 'aws-cdk-lib';

export class OrdersStack extends Stack {}
```

Examples of code that this rule allows:

```ts
// lib/stacks/orders-stack.ts
import { Stack } from 'aws-cdk-lib';

export class OrdersStack extends Stack {}
```

Moving a class to another file does not change the logical IDs of its resources. It does change paths built from `__dirname` or `import.meta.dirname`, such as the folder in `lambda.Code.fromAsset(...)`. Update those paths and run `cdk diff`.

## What the rule cannot see

- It checks only classes that directly extend a class imported from `aws-cdk-lib`, `aws-cdk-lib/core`, or `constructs`. It skips a class that extends your own base class, such as `BaseStack`, or an AWS construct, such as `Bucket`.
- It checks only named class declarations exported where they are declared. It does not check a separate `export { OrdersStack }`, `export const OrdersStack = class ...`, or a default export without a name.

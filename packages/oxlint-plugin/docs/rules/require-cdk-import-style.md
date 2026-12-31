# require-cdk-import-style

Import AWS CDK core classes by name and each service module as a namespace.

## Rule details

The [CDK documentation](https://docs.aws.amazon.com/cdk/v2/guide/work-with-cdk-typescript.html) recommends individual classes from `aws-cdk-lib` and short namespace aliases for services. `lambda.Function` and `events.Rule` show the service, and equal names from two services do not clash. For services, this rule keeps the form with the module's own path.

Examples of code that this rule reports:

```ts
import * as cdk from 'aws-cdk-lib';
import { aws_lambda as lambda } from 'aws-cdk-lib';
import { Queue } from 'aws-cdk-lib/aws-sqs';
```

Examples of code that this rule allows:

```ts
import { Duration, Stack } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import * as sqs from 'aws-cdk-lib/aws-sqs';
```

A service module is `aws-cdk-lib/aws-*` or `@aws-cdk/aws-*`. Other modules, such as `aws-cdk-lib/assertions` and `aws-cdk-lib/pipelines`, can use either form, but not through the root of `aws-cdk-lib`.

## What the rule cannot see

It does not check the alias name, `require()`, `import()`, `import sqs = require(...)`, or re-exports.

import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { requireCdkImportStyle } from './require-cdk-import-style.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('require-cdk-import-style', requireCdkImportStyle, {
  valid: [
    { name: 'a service namespace', code: "import * as sqs from 'aws-cdk-lib/aws-sqs';" },
    {
      name: 'a type-only namespace of an alpha service module',
      code: "import type * as glue from '@aws-cdk/aws-glue-alpha';",
    },
    {
      name: 'core names',
      code: "import { Duration, Stack, type StackProps, validateString } from 'aws-cdk-lib';",
    },
    {
      name: 'names from a module that is not a service',
      code: "import { Template } from 'aws-cdk-lib/assertions';",
    },
    { name: 'the AWS SDK', code: "import { SQSClient } from '@aws-sdk/client-sqs';" },
  ],
  invalid: [
    {
      name: 'names from a service module, once per import',
      code: "import { Queue, type IQueue } from 'aws-cdk-lib/aws-sqs';",
      errors: [{ messageId: 'service', data: { source: 'aws-cdk-lib/aws-sqs' } }],
    },
    {
      name: 'names from an alpha service module',
      code: "import { Job } from '@aws-cdk/aws-glue-alpha';",
      errors: [{ messageId: 'service' }],
    },
    {
      name: 'the core namespace that cdk init generates',
      code: "import * as cdk from 'aws-cdk-lib/core';",
      errors: [{ messageId: 'core', data: { source: 'aws-cdk-lib/core' } }],
    },
    {
      name: 'the core default import under both spellings',
      code: "import cdk from 'aws-cdk-lib';\nimport { default as core } from 'aws-cdk-lib';",
      errors: [{ messageId: 'core' }, { messageId: 'core' }],
    },
    {
      name: 'submodules exported from the root, next to a core name',
      code: "import { aws_sqs as sqs, pipelines, Stack } from 'aws-cdk-lib';",
      errors: [
        { messageId: 'submodule', data: { name: 'aws_sqs', source: 'aws-cdk-lib/aws-sqs' } },
        { messageId: 'submodule', data: { name: 'pipelines', source: 'aws-cdk-lib/pipelines' } },
      ],
    },
  ],
});

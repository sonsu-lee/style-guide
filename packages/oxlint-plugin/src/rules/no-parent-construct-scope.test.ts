import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noParentConstructScope } from './no-parent-construct-scope.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

function construct(body: string, superClass = 'Construct'): string {
  return `
import { Construct } from 'constructs';

class OrderQueue extends ${superClass} {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    ${body}
  }
}
  `;
}

ruleTester.run('no-parent-construct-scope', noParentConstructScope, {
  valid: [
    { name: 'creates the construct inside this one', code: construct("new Queue(this, 'Queue');") },
    {
      name: 'reads the parent without creating a construct in it',
      code: construct('const { region } = Stack.of(scope); new Tagger(scope);'),
    },
    {
      name: 'creates a dependency before super() returns',
      code: `
import { Construct } from 'constructs';

class OrderQueue extends Base {
  constructor(scope: Construct, id: string) {
    const key = new Key(scope, 'Key');
    super(scope, id, { key, queue: new Queue(scope, 'Queue') });
  }
}
  `,
    },
    {
      name: 'uses a callback parameter that shadows the scope',
      code: construct("stages.forEach((scope) => new Queue(scope, 'Queue'));"),
    },
    {
      name: 'creates a sibling stack from a stack',
      code: construct("new CertificateStack(scope, 'Certificate');", 'cdk.Stack'),
    },
    {
      name: 'creates a construct in the scope a helper function receives',
      code: `
import { Construct } from 'constructs';

export function createQueue(scope: Construct, id: string) {
  return new Queue(scope, id);
}
      `,
    },
    {
      name: 'ignores a Construct type from another package',
      code: `
import { Construct } from './grammar.ts';

class Clause extends Construct {
  constructor(scope: Construct, id: string) {
    super(scope, id);
    new Token(scope, 'Token');
  }
}
      `,
    },
  ],
  invalid: [
    {
      name: 'creates a construct next to this one',
      code: construct("new Queue(scope, 'Queue');"),
      errors: [{ messageId: 'parentScope', data: { name: 'scope' } }],
    },
    {
      name: 'creates constructs in a callback',
      code: construct('names.forEach((name) => new Queue(scope, name));'),
      errors: [{ messageId: 'parentScope' }],
    },
    {
      name: 'resolves a type-only import and another parameter name',
      code: `
import type { Construct } from 'constructs';

class OrderQueue extends cdk.Resource {
  constructor(parent: Construct, id: string) {
    super(parent, id);
    this.queue = new sqs.Queue(parent, 'Queue', { fifo: true });
  }
}
      `,
      errors: [{ messageId: 'parentScope', data: { name: 'parent' } }],
    },
  ],
});

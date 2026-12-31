import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { requireReadonlyConstructProps } from './require-readonly-construct-props.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

function withProps(declaration: string, type = 'OrderQueueProps'): string {
  return `
import { Construct } from 'constructs';
${declaration}
class OrderQueue extends Construct {
  constructor(scope: Construct, id: string, props: ${type}) { super(scope, id); }
}`;
}

ruleTester.run('require-readonly-construct-props', requireReadonlyConstructProps, {
  valid: [
    {
      name: 'readonly props and a method',
      code: withProps(
        'export interface OrderQueueProps { readonly fifo?: boolean; name(): string }',
      ),
    },
    {
      name: 'another type in the file',
      code: withProps('interface Draft { fifo: boolean }\ninterface OrderQueueProps {}'),
    },
    {
      name: 'a type parameter with the name of a local type',
      code: `
import { Construct } from 'constructs';
interface Props { draft: boolean }
class OrderQueue<Props> extends Construct {
  constructor(scope: Construct, id: string, props: Props) { super(scope, id); }
}`,
    },
    {
      name: 'a props type from another file',
      code: withProps("import type { OrderQueueProps } from './order-queue-props.ts';"),
    },
    {
      name: 'a namespaced props type with the name of a local type',
      code: withProps(
        "import type * as queue from './queue.ts';\ninterface OrderQueueProps { fifo: boolean }",
        'queue.OrderQueueProps',
      ),
    },
    {
      name: 'the props of a class that is not a construct',
      code: 'interface P { a: string }\nclass View extends Base { constructor(a, b, props: P) { super(); } }',
    },
  ],
  invalid: [
    {
      name: 'the props of the constructor with a body, after an overload without props',
      code: `
import { Construct } from 'constructs';
export default interface Props { fifo: boolean }
class OrderQueue extends Construct {
  constructor(scope: Construct, id: string);
  constructor(scope: Construct, id: string, props?: Props) { super(scope, id); }
}`,
      output: `
import { Construct } from 'constructs';
export default interface Props { readonly fifo: boolean }
class OrderQueue extends Construct {
  constructor(scope: Construct, id: string);
  constructor(scope: Construct, id: string, props?: Props) { super(scope, id); }
}`,
      errors: [{ messageId: 'mutable' }],
    },
    {
      name: 'an exported interface declared after an extended type',
      code: withProps(
        'export interface OrderQueueProps extends Base { readonly a: string; fifo?: boolean }',
      ),
      output: withProps(
        'export interface OrderQueueProps extends Base { readonly a: string; readonly fifo?: boolean }',
      ),
      errors: [{ messageId: 'mutable' }],
    },
    {
      name: 'a type alias',
      code: withProps('type OrderQueueProps = { fifo: boolean };'),
      output: withProps('type OrderQueueProps = { readonly fifo: boolean };'),
      errors: [{ messageId: 'mutable' }],
    },
    {
      name: 'a type that two constructs share, once',
      code: `${withProps('interface Shared { fifo: boolean }', 'Shared')}
class Other extends Construct {
  constructor(scope: Construct, id: string, props: Shared) { super(scope, id); }
}`,
      output: `${withProps('interface Shared { readonly fifo: boolean }', 'Shared')}
class Other extends Construct {
  constructor(scope: Construct, id: string, props: Shared) { super(scope, id); }
}`,
      errors: [{ messageId: 'mutable' }],
    },
  ],
});

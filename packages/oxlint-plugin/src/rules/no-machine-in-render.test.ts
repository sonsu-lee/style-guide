import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noMachineInRender } from './no-machine-in-render.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('no-machine-in-render', noMachineInRender, {
  valid: [
    {
      name: 'passes changing values as input to a module-level machine',
      code: `
import { setup } from 'xstate';

const checkoutMachine = setup({}).createMachine({});

function CheckoutPanel({ input }) {
  const [snapshot] = useMachine(checkoutMachine, { input });
  return snapshot.value;
}
      `,
    },
    {
      name: 'creates an actor in a lazy state initializer',
      code: `
import { createActor } from 'xstate';

function CheckoutPanel() {
  const [actor] = useState(() => createActor(checkoutMachine));
  return actor.getSnapshot().value;
}
      `,
    },
    {
      name: 'ignores a homonym when a file does not import XState',
      code: `
import { createActor } from './fixtures';

function CheckoutPanel() {
  return createActor(checkoutMachine);
}
      `,
    },
    {
      name: 'ignores a parameter that shadows an XState import',
      code: `
import { createActor } from 'xstate';

function CheckoutPanel({ createActor }) {
  return createActor(checkoutMachine);
}
      `,
    },
    {
      name: 'allows unrelated factories and XState helpers that do not create machines or actors',
      code: `
import { createActor, assign as updateCart } from 'xstate';

function CheckoutPanel({ workflow }) {
  return workflow.createActor(updateCart({}), createOrder());
}
      `,
    },
    {
      name: 'allows a factory object that does not come from setup',
      code: `
import { setup } from 'xstate';

const workflow = createWorkflow();

function CheckoutPanel() {
  return workflow.createMachine({ initial: 'idle' });
}
      `,
    },
    {
      name: 'stops at setups that extend each other',
      code: `
import { setup } from 'xstate';

const baseSetup = appSetup.extend({ guards: {} });
const appSetup = baseSetup.extend({ guards: {} });

function CheckoutPanel() {
  return appSetup.createMachine({ initial: 'idle' });
}
      `,
    },
    {
      name: 'ignores an unrelated wrapper that shadows a React import',
      code: `
import { memo } from 'react';
import { createActor } from 'xstate';

function register(memo) {
  const Panel = memo(function Panel() {
    return createActor(machine);
  });
}
      `,
    },
  ],
  invalid: [
    {
      name: 'recognizes components wrapped in React memo or forwardRef',
      code: `
import { forwardRef, memo } from 'react';
import { createActor, createMachine } from 'xstate';

const Panel = memo(function Panel() {
  const machine = createMachine({});
  return null;
});

export const Input = forwardRef(function Input(props, ref) {
  const actor = createActor(machine);
  return null;
});

export const List = memo(() => {
  const actor = createActor(machine);
  return null;
});
      `,
      errors: [
        { messageId: 'machineInRender', line: 6 },
        { messageId: 'machineInRender', line: 11 },
        { messageId: 'machineInRender', line: 16 },
      ],
    },
    {
      name: 'recognizes a named component passed to React.memo without an assigned name',
      code: `
import * as React from 'react';
import { createActor } from 'xstate';

export default React.memo(function Panel() {
  return createActor(machine);
});
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'recognizes a quoted factory import during render',
      code: "import { 'createActor' as makeActor } from 'xstate'; function Checkout() { return makeActor(machine); }",
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'creates a machine as an argument to useMachine',
      code: `
import { createMachine } from 'xstate';

function CheckoutPanel() {
  const [snapshot] = useMachine(createMachine({ initial: 'idle', states: { idle: {} } }));
  return snapshot.value;
}
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'creates an actor before the component returns',
      code: `
import { createActor } from 'xstate';

function CheckoutPanel() {
  const actor = createActor(checkoutMachine);
  return actor.getSnapshot().value;
}
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'resolves an aliased namespace factory in a hook',
      code: `
import * as XState from 'xstate';

const useCheckout = () => XState.setup({});
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'resolves a named import alias in an assigned function',
      code: `
import { createActor as makeActor } from 'xstate';

const CheckoutPanel = function () {
  return makeActor(checkoutMachine).getSnapshot().value;
};
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'resolves a factory member of the default import',
      code: `
import XState from 'xstate';

const useCheckout = () => XState.createMachine({});
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'creates a machine through a module-level setup result during render',
      code: `
import { setup } from 'xstate';

const machineSetup = setup({ actions: {} });

function CheckoutPanel() {
  const machine = machineSetup.createMachine({ initial: 'idle' });
  return machine;
}
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'creates a machine from an inline setup result in a hook',
      code: `
import { setup } from 'xstate';

const useCheckout = () => setup({}).createMachine({ initial: 'idle' });
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'creates a machine through an extended setup result during render',
      code: `
import { setup } from 'xstate';

const baseSetup = setup({});
const appSetup = baseSetup.extend({ guards: {} });

function CheckoutPanel() {
  return appSetup.createMachine({ initial: 'idle' });
}
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'creates a machine through an inline extended setup during render',
      code: `
import { setup } from 'xstate';

const appSetup = setup({}).extend({ guards: {} });

function CheckoutPanel() {
  return appSetup.createMachine({ initial: 'idle' });
}
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'creates a machine through an extend call on a setup constant during render',
      code: `
import { setup } from 'xstate';

const baseSetup = setup({});

function CheckoutPanel() {
  return baseSetup.extend({ guards: {} }).createMachine({ initial: 'idle' });
}
      `,
      errors: [{ messageId: 'machineInRender' }],
    },
    {
      name: 'reports the setup call once when the entire chain is inline',
      code: `
import { setup } from 'xstate';

const useCheckout = () => setup({}).extend({ guards: {} }).createMachine({ initial: 'idle' });
      `,
      errors: [{ messageId: 'machineInRender', line: 4, column: 26 }],
    },
  ],
});

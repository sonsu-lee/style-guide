# no-machine-in-render

Do not create machines or actors in a React component or hook body.

## Rule details

A render can run more than once. Creating a machine or actor on every render gives each run a new identity. Define the machine once at module scope and pass changing data as input. A lazy state initializer is outside the direct component body.

For `memo` and `forwardRef` imported from React, the rule uses the name of the inline function or the variable that receives the wrapper's result. It detects `baseSetup.extend(...).createMachine(...)` when `baseSetup` comes from XState `setup()` in the same file.

Examples of code that this rule reports:

```ts
import { createMachine } from 'xstate';

function CheckoutPanel() {
  const [snapshot] = useMachine(createMachine({ initial: 'idle', states: { idle: {} } }));
  return snapshot.value;
}
```

Examples of code that this rule allows:

```ts
import { setup } from 'xstate';

const checkoutMachine = setup({}).createMachine({});

function CheckoutPanel({ input }) {
  const [snapshot] = useMachine(checkoutMachine, { input });
  return snapshot.value;
}
```

## What the rule cannot see

The rule uses names to recognize components and hooks. It does not follow functions passed by reference or callbacks passed to other wrappers. It cannot resolve re-exported XState imports, a `createMachine` destructured from a setup result, a setup result imported from another file, or calls hidden in helpers.

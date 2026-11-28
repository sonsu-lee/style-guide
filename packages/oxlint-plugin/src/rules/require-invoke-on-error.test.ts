import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { requireInvokeOnError } from './require-invoke-on-error.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('require-invoke-on-error', requireInvokeOnError, {
  valid: [
    {
      name: 'skips an invoke whose spread can supply the failure transition',
      code: `
import { setup } from 'xstate';

const failable = { onError: 'failed' };

setup({}).createMachine({
  invoke: { ...failable, src: 'reserveStock', onDone: 'reserved' },
});
      `,
    },
    {
      name: 'can leave the submitting state when submission fails',
      code: `
import { setup } from 'xstate';

setup({}).createMachine({
  invoke: { src: 'submitOrder', onDone: 'submitted', onError: 'failed' },
});
      `,
    },
    {
      name: 'only handles failure for a callback actor that does not finish on its own',
      code: `
import { fromCallback, setup } from 'xstate';

const subscribeToOrders = fromCallback(() => orders.subscribe());
setup({ actors: { subscribeToOrders } }).createMachine({
  invoke: { src: 'subscribeToOrders', onError: 'failed' },
});
      `,
    },
    {
      name: 'does not report metadata objects returned by an action',
      code: `
import { setup } from 'xstate';

setup({}).createMachine({
  entry: () => ({ invoke: { src: 'reserveStock', onDone: 'reserved' } }),
});
      `,
    },
    {
      name: 'ignores the same configuration shape when a file does not import XState',
      code: `
import { setup } from './fixtures';

setup({}).createMachine({
  invoke: { src: 'reserveStock', onDone: 'reserved' },
});
      `,
    },
    {
      name: 'ignores invoke-shaped data in context, metadata, and actor input',
      code: `
import { setup } from 'xstate';

setup({}).createMachine({
  context: {
    states: { reserved: { invoke: { src: 'auditStock', onDone: 'archived' } } },
  },
  states: {
    reserving: {
      meta: { invoke: { src: 'showProgress', onDone: 'hideProgress' } },
      invoke: {
        src: 'reserveStock',
        input: { invoke: { src: 'auditStock', onDone: 'archived' } },
        onDone: 'reserved',
        onError: 'failed',
      },
    },
  },
});
      `,
    },
    {
      name: 'ignores a different machine builder and a shadowed XState setup',
      code: `
import { setup as configure } from 'xstate';
import { workflow } from './workflows';

workflow.createMachine({
  invoke: { src: 'reserveStock', onDone: 'reserved' },
});

function checkout(configure) {
  return configure().createMachine({
    invoke: { src: 'reserveStock', onDone: 'reserved' },
  });
}
      `,
    },
  ],
  invalid: [
    {
      name: 'checks a machine config wrapped in satisfies',
      code: `
import { createMachine } from 'xstate';

createMachine({ invoke: { src: 'a', onDone: 'b' } } satisfies object);
      `,
      errors: [{ messageId: 'missingOnError' }],
    },
    {
      name: 'checks other invoke entries when one entry contains a spread',
      code: `
import { createMachine } from 'xstate';

createMachine({
  invoke: [
    { ...failable, src: 'reserveStock', onDone: 'reserved' },
    { src: 'shipOrder', onDone: 'shipped' },
  ],
});
      `,
      errors: [{ messageId: 'missingOnError', line: 7 }],
    },
    {
      name: 'has a success transition but no failure transition',
      code: `
import { setup } from 'xstate';

setup({}).createMachine({
  invoke: { src: 'reserveStock', onDone: 'reserved' },
});
      `,
      errors: [{ messageId: 'missingOnError' }],
    },
    {
      name: 'checks each entry of an invoke array and matches quoted keys',
      code: `
import { createMachine as buildMachine } from 'xstate';

buildMachine({
  invoke: [
    { src: 'subscribeToOrders', onError: 'failed' },
    { 'src': 'reserveStock', 'onDone': 'reserved' },
  ],
});
      `,
      errors: [{ messageId: 'missingOnError' }],
    },
    {
      name: 'checks a deeply nested state of a machine from a named setup object',
      code: `
import * as XState from 'xstate';

const checkoutSetup = XState.setup({});
checkoutSetup.createMachine({
  states: {
    checkout: {
      'states': {
        reserving: { 'invoke': { src: 'reserveStock', onDone: 'reserved' } },
      },
    },
  },
});
      `,
      errors: [{ messageId: 'missingOnError' }],
    },
    {
      name: 'checks a machine from an extended setup held in a const',
      code: `
import { setup } from 'xstate';

const baseSetup = setup({});
const checkoutSetup = baseSetup.extend({ guards: {} });
checkoutSetup.createMachine({
  invoke: { src: 'reserveStock', onDone: 'reserved' },
});
      `,
      errors: [{ messageId: 'missingOnError' }],
    },
    {
      name: 'checks a machine from an inline extended setup',
      code: `
import { setup } from 'xstate';

setup({}).extend({ guards: {} }).createMachine({
  invoke: { src: 'reserveStock', onDone: 'reserved' },
});
      `,
      errors: [{ messageId: 'missingOnError' }],
    },
  ],
});

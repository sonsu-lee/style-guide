import { eslintCompatPlugin, type Plugin } from '@oxlint/plugins';

import { noActionOnlyRoute } from './rules/no-action-only-route.ts';
import { noDoubleAssertion } from './rules/no-double-assertion.ts';
import { noMachineContextMutation } from './rules/no-machine-context-mutation.ts';
import { noMachineInRender } from './rules/no-machine-in-render.ts';
import { noMisnamedRouteExport } from './rules/no-misnamed-route-export.ts';
import { noPandaClassConflict } from './rules/no-panda-class-conflict.ts';
import { noQueryDataMutation } from './rules/no-query-data-mutation.ts';
import { noQueryImportAlias } from './rules/no-query-import-alias.ts';
import { noRouterImportAlias } from './rules/no-router-import-alias.ts';
import { noUncheckedFetch } from './rules/no-unchecked-fetch.ts';
import { noUnstableActorSelector } from './rules/no-unstable-actor-selector.ts';
import { preferMachineSetup } from './rules/prefer-machine-setup.ts';
import { preferNamedConditions } from './rules/prefer-named-conditions.ts';
import { requireEffectReason } from './rules/require-effect-reason.ts';
import { requireInvokeOnError } from './rules/require-invoke-on-error.ts';

// Put each rule in src/rules/<rule-id>.ts and register it here.
const plugin: Plugin = eslintCompatPlugin({
  meta: { name: '@sonsu-lee/oxlint-plugin' },
  rules: {
    'no-action-only-route': noActionOnlyRoute,
    'no-double-assertion': noDoubleAssertion,
    'no-machine-context-mutation': noMachineContextMutation,
    'no-misnamed-route-export': noMisnamedRouteExport,
    'no-panda-class-conflict': noPandaClassConflict,
    'no-query-data-mutation': noQueryDataMutation,
    'no-query-import-alias': noQueryImportAlias,
    'no-router-import-alias': noRouterImportAlias,
    'no-machine-in-render': noMachineInRender,
    'no-unchecked-fetch': noUncheckedFetch,
    'no-unstable-actor-selector': noUnstableActorSelector,
    'prefer-machine-setup': preferMachineSetup,
    'require-invoke-on-error': requireInvokeOnError,
    'prefer-named-conditions': preferNamedConditions,
    'require-effect-reason': requireEffectReason,
  },
});

export default plugin;

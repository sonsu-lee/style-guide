import { eslintCompatPlugin, type Plugin } from '@oxlint/plugins';

import { noActionOnlyRoute } from './rules/no-action-only-route.ts';
import { noDoubleAssertion } from './rules/no-double-assertion.ts';
import { noEnvInConstruct } from './rules/no-env-in-construct.ts';
import { noMachineContextMutation } from './rules/no-machine-context-mutation.ts';
import { noMachineInRender } from './rules/no-machine-in-render.ts';
import { noMisnamedRouteExport } from './rules/no-misnamed-route-export.ts';
import { noPandaClassConflict } from './rules/no-panda-class-conflict.ts';
import { noParentConstructScope } from './rules/no-parent-construct-scope.ts';
import { noQueryDataMutation } from './rules/no-query-data-mutation.ts';
import { noQueryImportAlias } from './rules/no-query-import-alias.ts';
import { noRouterImportAlias } from './rules/no-router-import-alias.ts';
import { noUncheckedFetch } from './rules/no-unchecked-fetch.ts';
import { noUnstableActorSelector } from './rules/no-unstable-actor-selector.ts';
import { preferMachineSetup } from './rules/prefer-machine-setup.ts';
import { preferNamedConditions } from './rules/prefer-named-conditions.ts';
import { requireCdkImportStyle } from './rules/require-cdk-import-style.ts';
import { requireConstructFile } from './rules/require-construct-file.ts';
import { requireConstructNames } from './rules/require-construct-names.ts';
import { requireEffectReason } from './rules/require-effect-reason.ts';
import { requireInvokeOnError } from './rules/require-invoke-on-error.ts';
import { requirePascalCaseConstructId } from './rules/require-pascal-case-construct-id.ts';
import { requireReadonlyConstructProps } from './rules/require-readonly-construct-props.ts';

// Put each rule in src/rules/<rule-id>.ts and register it here.
const plugin: Plugin = eslintCompatPlugin({
  meta: { name: '@sonsu-lee/oxlint-plugin' },
  rules: {
    'no-action-only-route': noActionOnlyRoute,
    'no-double-assertion': noDoubleAssertion,
    'no-env-in-construct': noEnvInConstruct,
    'no-machine-context-mutation': noMachineContextMutation,
    'no-misnamed-route-export': noMisnamedRouteExport,
    'no-panda-class-conflict': noPandaClassConflict,
    'no-parent-construct-scope': noParentConstructScope,
    'no-query-data-mutation': noQueryDataMutation,
    'no-query-import-alias': noQueryImportAlias,
    'no-router-import-alias': noRouterImportAlias,
    'no-machine-in-render': noMachineInRender,
    'no-unchecked-fetch': noUncheckedFetch,
    'no-unstable-actor-selector': noUnstableActorSelector,
    'prefer-machine-setup': preferMachineSetup,
    'require-cdk-import-style': requireCdkImportStyle,
    'require-construct-file': requireConstructFile,
    'require-construct-names': requireConstructNames,
    'require-pascal-case-construct-id': requirePascalCaseConstructId,
    'require-readonly-construct-props': requireReadonlyConstructProps,
    'require-invoke-on-error': requireInvokeOnError,
    'prefer-named-conditions': preferNamedConditions,
    'require-effect-reason': requireEffectReason,
  },
});

export default plugin;

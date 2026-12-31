import type { OxlintConfig } from 'oxlint';

import { base } from './configs/base.ts';
import { cdk } from './configs/cdk.ts';
import { nestjs } from './configs/nestjs.ts';
import { nextjs } from './configs/nextjs.ts';
import { node } from './configs/node.ts';
import { panda } from './configs/panda.ts';
import { reactRouter } from './configs/react-router.ts';
import { react } from './configs/react.ts';
import { server } from './configs/server.ts';
import { stylex } from './configs/stylex.ts';
import { tanstackQuery } from './configs/tanstack-query.ts';
import { tanstackRouter } from './configs/tanstack-router.ts';
import { typeAware } from './configs/type-aware.ts';
import { typescript } from './configs/typescript.ts';
import { vitest } from './configs/vitest.ts';
import { xstate } from './configs/xstate.ts';
import { defaultIgnores } from './ignores.ts';

export interface Options {
  /** Paths to ignore in addition to the defaults. */
  ignores?: string[];
  /** TypeScript rules. Default `true`. */
  typescript?: boolean;
  /**
   * Rules that need type information; needs `oxlint-tsgolint` and `typescript`. Only the root config
   * can enable this, so the preset sets it. Defaults to the value of `typescript`.
   */
  typeAware?: boolean;
  /** Node.js globals and rules. Turned on by nestjs and cdk. */
  node?: boolean;
  /** Long-running server rules for async handlers and sequential awaits. */
  server?: boolean;
  /** Browser globals. */
  browser?: boolean;
  /** React and React Hooks rules. Turned on by nextjs and tanstackQuery. */
  react?: boolean;
  /** Next.js core-web-vitals severities. Turns on react. */
  nextjs?: boolean;
  /** TanStack Query rules for React; needs @tanstack/eslint-plugin-query. Turns on react. */
  tanstackQuery?: boolean;
  /** TanStack Router rules; needs @tanstack/eslint-plugin-router. */
  tanstackRouter?: boolean;
  /** React Router rules for route modules under app/routes. */
  reactRouter?: boolean;
  /** XState v5 machine rules. */
  xstate?: boolean;
  /** StyleX rules; needs @stylexjs/eslint-plugin. */
  stylex?: boolean;
  /** Panda CSS v2 rules; needs @pandacss/eslint-plugin and a panda.config file. */
  panda?: boolean;
  /** AWS CDK v2 rules for construct code: scopes, layout, names, and imports. Turns on `node`. */
  cdk?: boolean;
  /** Vitest rules for test files. */
  vitest?: boolean;
  /** Adjusts the TypeScript rules for NestJS. Needs `typescript` and turns on `node` and `server`. */
  nestjs?: boolean;
}

// Resolves which profiles are on. TypeScript with type-aware rules is the default; `typescript:
// false` turns both off. typeAware and nestjs need typescript, and nestjs and cdk turn on node, so
// an explicit `false` for one of those is a mistake.
function selectProfiles(
  options: Options,
  typeAwareOverride?: boolean,
): Required<Omit<Options, 'ignores'>> {
  const isTypeScript = options.typescript ?? true;
  const needsReact = (options.nextjs ?? false) || (options.tanstackQuery ?? false);
  const selected = {
    typescript: isTypeScript,
    typeAware: typeAwareOverride ?? options.typeAware ?? isTypeScript,
    node: options.node ?? ((options.nestjs ?? false) || (options.cdk ?? false)),
    server: options.server ?? options.nestjs ?? false,
    browser: options.browser ?? false,
    react: options.react ?? needsReact,
    nextjs: options.nextjs ?? false,
    tanstackQuery: options.tanstackQuery ?? false,
    tanstackRouter: options.tanstackRouter ?? false,
    reactRouter: options.reactRouter ?? false,
    xstate: options.xstate ?? false,
    stylex: options.stylex ?? false,
    panda: options.panda ?? false,
    cdk: options.cdk ?? false,
    vitest: options.vitest ?? false,
    nestjs: options.nestjs ?? false,
  };
  if (!selected.react && needsReact) {
    throw new Error('nextjs and tanstackQuery need the react profile, but react is false.');
  }
  if (!selected.typescript && (selected.typeAware || selected.nestjs)) {
    throw new Error('typeAware and nestjs need the typescript profile, but typescript is false.');
  }
  if (!selected.node && (selected.nestjs || selected.cdk)) {
    throw new Error('nestjs and cdk need the node profile, but node is false.');
  }
  if (!selected.server && selected.nestjs) {
    throw new Error('nestjs needs the server profile, but server is false.');
  }
  return selected;
}

/**
 * Returns a complete root config.
 * Oxlint's `extends` does not inherit ignorePatterns, env, globals, or settings,
 * so they are set here instead of in configs/. Do not put the result inside another config's `extends`.
 */
export function preset(options: Options = {}, userConfig: OxlintConfig = {}): OxlintConfig {
  // 1. Resolve the profiles. A user `options.typeAware` decides whether tsgolint runs, so the
  //    typeAware profile follows it too.
  const selected = selectProfiles(options, userConfig.options?.typeAware);

  // 2. Combine the inherited configs. Later configs win, so a framework profile comes after the
  //    language and runtime profiles it adjusts, and user extends go last so they take precedence.
  const profiles: [boolean, () => OxlintConfig][] = [
    [selected.typescript, () => typescript],
    [selected.typeAware, () => typeAware],
    [selected.node, () => node],
    [selected.server, () => server(selected.typeAware)],
    [selected.react, () => react],
    [selected.nextjs, () => nextjs(selected.typeAware)],
    [selected.tanstackQuery, tanstackQuery],
    [selected.tanstackRouter, tanstackRouter],
    [selected.reactRouter, () => reactRouter],
    [selected.xstate, () => xstate],
    [selected.stylex, stylex],
    [selected.panda, panda],
    [selected.cdk, () => cdk],
    [selected.vitest, () => vitest(selected.typeAware)],
    [selected.nestjs, () => nestjs(selected.typeAware)],
  ];
  const extendsConfigs: OxlintConfig[] = [
    base,
    ...profiles.filter(([isSelected]) => isSelected).map(([, build]) => build()),
    ...(userConfig.extends ?? []),
  ];

  // 3. Layer user values over the defaults for fields that are not inherited. User values win.
  const env: NonNullable<OxlintConfig['env']> = {};
  if (selected.node) env.node = true;
  if (selected.browser) env.browser = true;
  return {
    ...userConfig,
    // An empty root list removes Oxlint's default plugins; each config in `extends` adds its own.
    plugins: userConfig.plugins ?? [],
    extends: extendsConfigs,
    env: { ...env, ...userConfig.env },
    ignorePatterns: [
      ...defaultIgnores,
      ...(options.ignores ?? []),
      ...(userConfig.ignorePatterns ?? []),
    ],
    options: { ...userConfig.options, typeAware: selected.typeAware },
  };
}

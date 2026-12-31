import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { OxlintConfig } from 'oxlint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { preset, type Options } from './preset.ts';
import { fixtures } from './profiles.fixtures.ts';

const oxlintBin = join(
  dirname(createRequire(import.meta.url).resolve('oxlint/package.json')),
  'bin',
  'oxlint',
);

let projectDir: string;

beforeAll(() => {
  projectDir = mkdtempSync(join(tmpdir(), 'oxlint-config-'));
  for (const [path, content] of Object.entries(fixtures)) {
    mkdirSync(dirname(join(projectDir, path)), { recursive: true });
    writeFileSync(join(projectDir, path), content);
  }
});

afterAll(() => {
  rmSync(projectDir, { recursive: true, force: true });
});

// Writes the preset as the fixture project's config and returns what Oxlint prints.
function runOxlint(config: OxlintConfig, args: string[]): { stdout: string; stderr: string } {
  writeFileSync(
    join(projectDir, 'oxlint.config.ts'),
    `export default ${JSON.stringify(config)};\n`,
  );
  return spawnSync(process.execPath, [oxlintBin, ...args], { cwd: projectDir, encoding: 'utf8' });
}

// Returns each diagnostic as "<file> <code>", sorted.
function lint(config: OxlintConfig, path = 'src'): string[] {
  const { stdout, stderr } = runOxlint(config, ['--format', 'json', path]);
  // Oxlint prints a plain-text error instead of a report when the config fails to load, for
  // example when @sonsu-lee/oxlint-plugin has not been built.
  if (!stdout.startsWith('{')) {
    throw new Error(
      `Oxlint printed no report. If @sonsu-lee/oxlint-plugin is not built, run \`pnpm build\`.\n${stdout}${stderr}`,
    );
  }
  const report = JSON.parse(stdout) as { diagnostics: { filename: string; code: string }[] };
  return report.diagnostics.map(({ filename, code }) => `${filename} ${code}`).toSorted();
}

// Each option and the full, sorted list of diagnostics it gives on the fixtures. Type-aware rules
// need a TypeScript project and oxlint-tsgolint, so they are off here.
const cases: { options: Options; expected: string[] }[] = [
  {
    options: { typescript: false },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typeAware: false },
    expected: [
      'src/app.module.ts typescript(no-extraneous-class)',
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/types.ts typescript(no-wrapper-object-types)',
    ],
  },
  {
    options: { typescript: false, react: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/component.tsx react(jsx-no-target-blank)',
      'src/component.tsx react-hooks(rules-of-hooks)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, vitest: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/math.test.ts vitest(no-focused-tests)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, node: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/exports.js node(no-exports-assign)',
      'src/process.js eslint(no-global-assign)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, browser: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/window.js eslint(no-global-assign)',
    ],
  },
  {
    options: { typeAware: false, nestjs: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/exports.js node(no-exports-assign)',
      'src/process.js eslint(no-global-assign)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/types.ts typescript(no-wrapper-object-types)',
    ],
  },
  {
    options: { typescript: false, nextjs: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/component.tsx react-hooks(rules-of-hooks)',
      'src/page.jsx next(no-img-element)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, tanstackQuery: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/component.tsx react(jsx-no-target-blank)',
      'src/component.tsx react-hooks(rules-of-hooks)',
      'src/orders-query.jsx @tanstack/query(exhaustive-deps)',
      'src/orders-query.jsx @tanstack/query(prefer-query-options)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, tanstackRouter: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/tanstack-route.js @tanstack/router(create-route-property-order)',
      'src/tanstack-route.js @tanstack/router(route-param-names)',
    ],
  },
  {
    options: { typescript: false, reactRouter: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/uses-react-router-dom.js eslint(no-restricted-imports)',
    ],
  },
  {
    options: { typescript: false, xstate: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/toggle-machine.js sonsu-lee(prefer-machine-setup)',
    ],
  },
  {
    options: { typescript: false, stylex: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
      'src/theme.jsx stylex(no-conflicting-props)',
      'src/theme.jsx stylex(valid-shorthands)',
      'src/theme.jsx stylex(valid-styles)',
    ],
  },
  {
    options: { typescript: false, panda: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/panda-card.jsx @pandacss(no-dynamic-styling)',
      'src/panda-card.jsx @pandacss(no-invalid-nesting)',
      'src/panda-card.jsx sonsu-lee(no-panda-class-conflict)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
  {
    options: { typescript: false, cdk: true },
    expected: [
      'src/base.js unicorn(no-new-array)',
      'src/exports.js node(no-exports-assign)',
      'src/lib/constructs/order-queue.js sonsu-lee(no-env-in-construct)',
      'src/lib/constructs/order-queue.js sonsu-lee(require-cdk-import-style)',
      'src/process.js eslint(no-global-assign)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ],
  },
];

describe('React Router route modules', () => {
  it('reports route-module defects under app/routes', () => {
    expect(lint(preset({ typescript: false, reactRouter: true }), 'app')).toEqual([
      'app/routes/posts.tsx sonsu-lee(no-action-only-route)',
      'app/routes/posts.tsx sonsu-lee(no-misnamed-route-export)',
    ]);
  });

  it('matches app/routes below the config directory', () => {
    expect(
      lint(preset({ typescript: false, reactRouter: true }), 'apps/web/app/routes/posts.tsx'),
    ).toEqual([
      'apps/web/app/routes/posts.tsx sonsu-lee(no-action-only-route)',
      'apps/web/app/routes/posts.tsx sonsu-lee(no-misnamed-route-export)',
    ]);
  });

  it('accepts names listed in the rule options', () => {
    const rule = 'sonsu-lee/no-misnamed-route-export';
    const reports = preset({ typescript: false }, { rules: { [rule]: 'warn' } });
    const allows = preset(
      { typescript: false },
      { rules: { [rule]: ['warn', { allow: ['Loader'] }] } },
    );

    expect(lint(reports, 'src/route-allowed.tsx')).toEqual([
      'src/route-allowed.tsx sonsu-lee(no-misnamed-route-export)',
    ]);
    expect(lint(allows, 'src/route-allowed.tsx')).toEqual([]);
  });
});

describe('preset profiles', () => {
  it.each(cases)('reports what $options enables', ({ options, expected }) => {
    expect(lint(preset(options))).toEqual(expected);
  });

  it('lets an override listing the Vitest plugin turn off no-focused-tests', () => {
    const config = preset(
      { typescript: false, vitest: true },
      {
        overrides: [
          {
            files: ['**/*.test.ts'],
            plugins: ['vitest'],
            rules: { 'vitest/no-focused-tests': 'off' },
          },
        ],
      },
    );

    expect(lint(config)).toEqual([
      'src/base.js unicorn(no-new-array)',
      'src/stub.test.ts sonsu-lee(no-double-assertion)',
    ]);
  });

  it('reports one diagnostic per overlapping rule pair and keeps ||= coverage', () => {
    const diagnostics = lint(preset(), 'type-aware.ts');

    expect(diagnostics).toEqual([
      'type-aware.ts eslint(no-ternary)',
      'type-aware.ts typescript(only-throw-error)',
      'type-aware.ts typescript(prefer-nullish-coalescing)',
      'type-aware.ts typescript(prefer-string-starts-ends-with)',
      'type-aware.ts typescript(strict-void-return)',
    ]);
  });

  // `settings` has no observable effect because no bundled rule reads it. It rides along here to
  // pin that it does not displace `env` or `globals` when the config also extends another config.
  it('applies env, globals, and settings from the root next to a nested config', () => {
    const config = preset(
      { typescript: false, browser: true },
      {
        globals: { __APP__: 'readonly' },
        settings: { react: { version: '19.3.1' } },
        extends: [
          {
            globals: { __NESTED__: 'readonly' },
            overrides: [{ files: ['root-fields/off/*.js'], rules: { 'no-global-assign': 'off' } }],
          },
        ],
      },
    );

    expect(lint(config, 'root-fields')).toEqual([
      'root-fields/keep/app.js eslint(no-global-assign)',
      'root-fields/keep/app.js eslint(no-global-assign)',
    ]);
  });

  it('enforces opt-in baseline safety rules and skips excluded pedantic/suspicious rules', () => {
    expect(lint(preset({ typeAware: false }), 'policy/baseline.ts')).toEqual([
      'policy/baseline.ts eslint(no-var)',
      'policy/baseline.ts eslint(prefer-const)',
      'policy/baseline.ts typescript(no-explicit-any)',
    ]);
    expect(lint(preset({ typeAware: false }), 'policy/useless-return.ts')).toEqual([
      'policy/useless-return.ts eslint(no-useless-return)',
    ]);
    expect(lint(preset({ typescript: false }), 'policy/block-var.js')).toEqual([
      'policy/block-var.js eslint(no-var)',
    ]);
    expect(lint(preset({ typeAware: false, react: true }), 'policy/allowed.tsx')).toEqual([]);
    expect(lint(preset(), 'policy/type-aware-allowed.ts')).toEqual([]);
  });

  it.each([{ typescript: false }, { typeAware: false }])(
    'reports runtime import cycles but not type-only cycles with %o',
    (options) => {
      expect(lint(preset(options), 'policy/cycle')).toEqual([
        'policy/cycle/a.ts import(no-cycle)',
        'policy/cycle/b.ts import(no-cycle)',
      ]);
      expect(lint(preset(options), 'policy/type-cycle')).toEqual([]);
    },
  );

  it('keeps the other import rules from reporting standard or already reported imports', () => {
    expect(lint(preset({ typescript: false }), 'policy/imports')).toEqual([]);
    expect(lint(preset({ typescript: false }), 'policy/import-overlap')).toEqual([
      'policy/import-overlap/empty.js unicorn(require-module-specifiers)',
      'policy/import-overlap/self.js import(no-cycle)',
    ]);
  });

  it('reports a reassigned parameter but not a write to its property', () => {
    expect(lint(preset({ typeAware: false }), 'policy/param-reassign.ts')).toEqual([
      'policy/param-reassign.ts eslint(no-param-reassign)',
    ]);
    expect(lint(preset({ typeAware: false }), 'policy/param-property.ts')).toEqual([]);
  });

  it.each([{ typescript: false }, { typeAware: false }])(
    'reports empty blocks but not commented blocks or empty functions with %o',
    (options) => {
      expect(lint(preset(options), 'policy/empty-catch.js')).toEqual([
        'policy/empty-catch.js eslint(no-empty)',
      ]);
      expect(lint(preset(options), 'policy/empty-branch.js')).toEqual([
        'policy/empty-branch.js eslint(no-empty)',
      ]);
      expect(lint(preset(options), 'policy/empty-allowed.js')).toEqual([]);
    },
  );

  it('needs both no-param-reassign and react/immutability to cover React parameters', () => {
    expect(lint(preset({ react: true, typeAware: false }), 'policy/react-params')).toEqual([
      'policy/react-params/label.tsx eslint(no-param-reassign)',
      'policy/react-params/use-counter.ts react(immutability)',
      'policy/react-params/use-title.ts eslint(no-param-reassign)',
      'policy/react-params/use-title.ts react(immutability)',
    ]);
  });

  it('exempts TypeScript and declaration files only where the compiler covers the rule', () => {
    // The TypeScript-only `no-redeclare` exemption keeps the rule for JavaScript files.
    for (const options of [{ typescript: false }, { typeAware: false }]) {
      expect(lint(preset(options), 'policy/redeclare.js')).toContain(
        'policy/redeclare.js eslint(no-redeclare)',
      );
    }
    // Declaration-file exemptions hold with and without the typescript profile.
    for (const options of [{}, { typescript: false }]) {
      for (const file of ['policy/ambient.d.ts', 'policy/merge.d.ts', 'policy/global.d.ts']) {
        expect(lint(preset(options), file)).toEqual([]);
      }
    }
  });

  it('keeps JavaScript fallbacks wherever type-aware rules do not replace them', () => {
    expect(lint(preset({ typescript: false }), 'policy/js-fallbacks.js')).toEqual([
      'policy/js-fallbacks.js eslint(no-promise-executor-return)',
      'policy/js-fallbacks.js eslint(no-throw-literal)',
      'policy/js-fallbacks.js eslint(prefer-promise-reject-errors)',
      'policy/js-fallbacks.js eslint(require-await)',
      'policy/js-fallbacks.js unicorn(explicit-length-check)',
      'policy/js-fallbacks.js unicorn(no-new-buffer)',
    ]);
    // Type-aware linting replaces `unicorn/no-new-buffer` in TypeScript files only.
    expect(lint(preset(), 'policy/js-fallbacks.js')).toContain(
      'policy/js-fallbacks.js unicorn(no-new-buffer)',
    );
    expect(lint(preset({ typeAware: false }), 'policy/buffer.ts')).toEqual([
      'policy/buffer.ts unicorn(no-new-buffer)',
    ]);
    expect(lint(preset(), 'policy/buffer.ts')).not.toContain(
      'policy/buffer.ts unicorn(no-new-buffer)',
    );
  });

  it('lets Next.js Route Handlers stay async without await', () => {
    expect(lint(preset({ nextjs: true }), 'policy/next-action.ts')).toEqual([]);
    expect(lint(preset({ nextjs: true, typeAware: false }), 'policy/next-action.ts')).toEqual([]);
  });

  it('enables the React rules picked from pedantic and allows expression fragments', () => {
    expect(lint(preset({ react: true, typeAware: false }), 'policy/react-optins.tsx')).toEqual([
      'policy/react-optins.tsx react(checked-requires-onchange-or-readonly)',
      'policy/react-optins.tsx react(jsx-no-target-blank)',
      'policy/react-optins.tsx react(jsx-no-useless-fragment)',
      'policy/react-optins.tsx react-hooks(rules-of-hooks)',
    ]);
  });

  // The rule reports on the first line, where a scenario marker cannot point.
  it('warns about a Panda file outside the config include', () => {
    const config = preset({ typescript: false, panda: true });
    const { stdout } = runOxlint(config, ['--format', 'json', 'policy/panda-outside.jsx']);
    const { diagnostics } = JSON.parse(stdout) as {
      diagnostics: { severity: string; code: string }[];
    };

    expect(diagnostics.map(({ severity, code }) => `${severity} ${code}`)).toEqual([
      'warning @pandacss(file-not-included)',
    ]);
  });

  it('allows the explicit any that NestJS CLI generators emit', () => {
    expect(lint(preset({ typeAware: false }), 'policy/nest')).toEqual([
      'policy/nest/validation.pipe.ts typescript(no-explicit-any)',
    ]);
    expect(lint(preset({ nestjs: true, typeAware: false }), 'policy/nest')).toEqual([]);
  });

  it('declares no type-aware rule when type-aware linting is off', () => {
    const { stdout } = spawnSync(process.execPath, [oxlintBin, '--rules', '--format=json'], {
      encoding: 'utf8',
    });
    const typeAwareRules = new Set(
      (JSON.parse(stdout) as { scope: string; value: string; type_aware: boolean }[])
        .filter((rule) => rule.type_aware)
        .map((rule) => `${rule.scope}/${rule.value}`),
    );
    // Every rule key a config declares, including those in its extended configs and overrides.
    const declaredTypeAware = (config: OxlintConfig): string[] =>
      [config, ...(config.extends ?? [])]
        .flatMap((entry) =>
          (entry.overrides ?? []).map((override) => override.rules ?? {}).concat(entry.rules ?? {}),
        )
        .flatMap((rules) => Object.keys(rules))
        .filter((rule) => typeAwareRules.has(rule));
    const profiles = { react: true, nextjs: true, server: true, vitest: true };

    expect(declaredTypeAware(preset({ ...profiles, nestjs: true }))).toContain(
      'typescript/no-floating-promises',
    );
    expect(declaredTypeAware(preset({ ...profiles, nestjs: true, typeAware: false }))).toEqual([]);
    expect(declaredTypeAware(preset({ ...profiles, typescript: false }))).toEqual([]);
  });
});

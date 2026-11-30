import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterAll, beforeAll, expect, it } from 'vitest';

import { preset } from './preset.ts';

const oxlintBin = join(
  dirname(createRequire(import.meta.url).resolve('oxlint/package.json')),
  'bin',
  'oxlint',
);

let projectDir: string;

beforeAll(() => {
  projectDir = mkdtempSync(join(tmpdir(), 'oxlint-server-'));
  mkdirSync(join(projectDir, 'server'), { recursive: true });
  writeFileSync(
    join(projectDir, 'server/async-handler.ts'),
    ['export async function handle(): Promise<string> {', "  return 'ok';", '}', ''].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'server/sequential-await.ts'),
    [
      'export async function saveAll(rows: string[]): Promise<void> {',
      '  for (const row of rows) {',
      '    await Promise.resolve(row);',
      '  }',
      '}',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'server/double-resolve.ts'),
    [
      'export function doubleResolve(): Promise<number> {',
      '  return new Promise((resolve) => {',
      '    resolve(1);',
      '    resolve(2);',
      '  });',
      '}',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'server/callback-in-promise.ts'),
    [
      'export function callbackInPromise(callback: (value: number) => void): Promise<number> {',
      '  return Promise.resolve(1).then((value) => {',
      '    callback(value);',
      '    return value;',
      '  });',
      '}',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'server/promise-in-callback.ts'),
    [
      'declare function readFile(',
      '  path: string,',
      '  callback: (error: Error | null, data?: string) => void,',
      '): void;',
      '',
      'export function promiseInCallback(path: string): void {',
      '  readFile(path, (error, data) => {',
      '    if (error) return;',
      '    void Promise.resolve(data);',
      '  });',
      '}',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'server/always-return.ts'),
    [
      'export function fireAndForget(): Promise<void> {',
      '  return Promise.resolve(1).then((value) => {',
      '    console.log(value);',
      '  });',
      '}',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'server/try-catch.ts'),
    [
      'export function readWithFallback(read: () => Promise<string>): Promise<string> {',
      '  return new Promise((resolve, reject) => {',
      '    void (async () => {',
      '      try {',
      '        const value = await read();',
      '        resolve(value);',
      '      } catch (error) {',
      '        reject(error);',
      '      }',
      '    })();',
      '  });',
      '}',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'server/process-exit.ts'),
    ['export function stop(): void {', '  process.exit(1);', '}', ''].join('\n'),
  );
  mkdirSync(join(projectDir, 'node'), { recursive: true });
  writeFileSync(
    join(projectDir, 'node/sync-read.ts'),
    [
      "import { existsSync } from 'node:fs';",
      '',
      "export const hasConfig = existsSync('/etc/app/config.json');",
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(projectDir, 'node/sync-read.test.ts'),
    [
      "import { readFileSync } from 'node:fs';",
      '',
      "export const config = readFileSync('/etc/app/config.json', 'utf8');",
      '',
    ].join('\n'),
  );
});

afterAll(() => {
  rmSync(projectDir, { recursive: true, force: true });
});

function lintWith(config: ReturnType<typeof preset>, path: string): string[] {
  writeFileSync(
    join(projectDir, 'oxlint.config.ts'),
    `export default ${JSON.stringify(config)};\n`,
  );
  const { stdout, stderr } = spawnSync(process.execPath, [oxlintBin, '--format', 'json', path], {
    cwd: projectDir,
    encoding: 'utf8',
  });
  // Oxlint prints a plain-text error instead of a report when the config fails to load, for
  // example when @sonsu-lee/oxlint-plugin has not been built.
  if (!stdout.startsWith('{')) {
    throw new Error(`Oxlint printed no report. Run \`pnpm build\` first.\n${stdout}${stderr}`);
  }
  const report = JSON.parse(stdout) as {
    diagnostics: { filename: string; code: string; severity: 'error' | 'warning' }[];
  };
  return report.diagnostics
    .map(({ filename, code, severity }) => `${filename} ${code} ${severity}`)
    .toSorted();
}

function lintServer(): string[] {
  return lintWith(preset({ typeAware: false, server: true }), 'server');
}

function lintNode(): string[] {
  return lintWith(preset({ typeAware: false, node: true }), 'node');
}

it('relaxes require-await and warns on sequential loops in the server profile', () => {
  expect(lintServer()).toEqual([
    'server/always-return.ts promise(always-return) warning',
    'server/callback-in-promise.ts promise(no-callback-in-promise) error',
    'server/double-resolve.ts promise(no-multiple-resolved) warning',
    'server/process-exit.ts unicorn(no-process-exit) warning',
    'server/promise-in-callback.ts promise(no-promise-in-callback) error',
    'server/sequential-await.ts eslint(no-await-in-loop) warning',
  ]);
});

it('warns on synchronous I/O in the node profile', () => {
  expect(lintNode()).toEqual(['node/sync-read.ts node(no-sync) warning']);
});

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
    join(projectDir, 'oxlint.config.ts'),
    `export default ${JSON.stringify(preset({ typeAware: false, server: true }))};\n`,
  );
});

afterAll(() => {
  rmSync(projectDir, { recursive: true, force: true });
});

function lintServer(): string[] {
  const { stdout, stderr } = spawnSync(
    process.execPath,
    [oxlintBin, '--format', 'json', 'server'],
    {
      cwd: projectDir,
      encoding: 'utf8',
    },
  );
  // Oxlint prints a plain-text error instead of a report when the config fails to load, for
  // example when @sonsu-lee/oxlint-plugin has not been built.
  if (!stdout.startsWith('{')) {
    throw new Error(`Oxlint printed no report. Run \`pnpm build\` first.\n${stdout}${stderr}`);
  }
  const report = JSON.parse(stdout) as { diagnostics: { filename: string; code: string }[] };
  return report.diagnostics.map(({ filename, code }) => `${filename} ${code}`).toSorted();
}

it('relaxes require-await and warns on sequential loops in the server profile', () => {
  expect(lintServer()).toEqual(['server/sequential-await.ts eslint(no-await-in-loop)']);
});

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

const rootRequire = createRequire(new URL('../../../package.json', import.meta.url));
const ts7PackageJsonPath = rootRequire.resolve('typescript/package.json');
const ts7Package = JSON.parse(readFileSync(ts7PackageJsonPath, 'utf8')) as {
  version: string;
  bin: { tsc: string };
};
const ts7Bin = join(dirname(ts7PackageJsonPath), ts7Package.bin.tsc);
const appsDir = join(import.meta.dirname, '../apps');

function runTs7(args: string[]): { status: number | null; output: string } {
  const { stdout, stderr, status, error } = spawnSync(process.execPath, [ts7Bin, ...args], {
    encoding: 'utf8',
  });
  if (error) throw error;
  return { status, output: `${stdout}${stderr}`.trim() };
}

describe('TypeScript 7 compatibility', () => {
  it('resolves TypeScript 7 from the workspace root catalog', () => {
    expect(ts7Package.version).toMatch(/^7\./u);
  });

  const tsApps = readdirSync(appsDir, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(appsDir, entry.name, 'tsconfig.json')),
    )
    .map((entry) => entry.name)
    .toSorted();

  for (const app of tsApps) {
    it(`typechecks ${app} with TypeScript 7`, () => {
      const result = runTs7(['-p', join(appsDir, app)]);
      expect(result.output).toBe('');
      expect(result.status).toBe(0);
    });
  }

  it('emits NestJS design:paramtypes decorator metadata with TypeScript 7', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'scenarios-nest-ts7-'));
    try {
      const result = runTs7(['-p', join(appsDir, 'nest'), '--noEmit', 'false', '--outDir', outDir]);
      expect(result.output).toBe('');
      expect(result.status).toBe(0);

      const emitted = readFileSync(join(outDir, 'baseline/orders.controller.js'), 'utf8');
      expect(emitted).toContain("import { OrdersService } from './orders.service'");
      expect(emitted).toContain('__metadata("design:paramtypes", [OrdersService])');
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});

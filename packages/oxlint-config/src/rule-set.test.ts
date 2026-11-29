import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { expect, test } from 'vitest';

import { preset } from './preset.ts';

const require = createRequire(import.meta.url);
const oxlintBin = join(dirname(require.resolve('oxlint/package.json')), 'bin', 'oxlint');
const oxlintVersion = (require('oxlint/package.json') as { version: string }).version;

const snapshotPath = new URL('./rule-set.snapshot.json', import.meta.url);

// `UPDATE_RULE_SET=1` records the current set instead of comparing it. Recording is a deliberate
// commit: the review is the diff of the snapshot, and it is the only thing an Oxlint upgrade that
// adds, removes, or moves a built-in rule has to show.
const updating = process.env.UPDATE_RULE_SET === '1';

type RuleSet = { oxlint: string; rules: Record<string, string> };

function severityOf(value: unknown): string {
  if (Array.isArray(value) && value.length > 0) return String(value[0]);
  return String(value);
}

// Reads the effective rule set of the default preset. `--print-config` reports every built-in rule
// with the severity the preset gives it, so no linting or fixture project is needed.
function enabledRules(): Record<string, string> {
  const dir = mkdtempSync(join(tmpdir(), 'oxlint-rule-set-'));
  try {
    writeFileSync(join(dir, 'oxlint.config.ts'), `export default ${JSON.stringify(preset())};\n`);
    writeFileSync(join(dir, 'a.ts'), 'export const a = 1;\n');
    const { stdout, stderr } = spawnSync(process.execPath, [oxlintBin, '--print-config', 'a.ts'], {
      cwd: dir,
      encoding: 'utf8',
    });
    if (!stdout.startsWith('{')) {
      throw new Error(`Oxlint printed no config. Run \`pnpm build\` first.\n${stdout}${stderr}`);
    }
    // `--print-config` prints the effective config of our own preset; only `rules` is read here.
    const printed = JSON.parse(stdout) as { rules?: Record<string, unknown> };
    return Object.fromEntries(
      Object.entries(printed.rules ?? {})
        .map(([rule, value]) => [rule, severityOf(value)] as const)
        .filter(([, severity]) => severity !== 'allow')
        .toSorted(([left], [right]) => left.localeCompare(right)),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function recorded(): RuleSet {
  return JSON.parse(readFileSync(snapshotPath, 'utf8')) as RuleSet;
}

function drift(
  actual: Record<string, string>,
  expected: Record<string, string>,
): { added: string[]; removed: string[]; changed: string[] } {
  const added = Object.keys(actual).filter((rule) => !(rule in expected));
  const removed = Object.keys(expected).filter((rule) => !(rule in actual));
  const changed = Object.keys(actual).filter(
    (rule) => rule in expected && expected[rule] !== actual[rule],
  );
  return { added, removed, changed };
}

test.runIf(updating)('records the rule set of the default preset', () => {
  const rules = enabledRules();
  const snapshot: RuleSet = { oxlint: oxlintVersion, rules };
  writeFileSync(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`);
  // An empty set would mean the print changed shape, not that the preset disables everything.
  expect(Object.keys(rules).length).toBeGreaterThan(0);
});

// The set belongs to one Oxlint version, so the version matrix excludes this file. Bumping the
// catalog version fails the check below until the new set is recorded and reviewed.
test.skipIf(updating)('enables the rule set recorded for this Oxlint version', () => {
  const snapshot = recorded();
  expect(snapshot.oxlint).toBe(oxlintVersion);
  expect(drift(enabledRules(), snapshot.rules)).toEqual({ added: [], removed: [], changed: [] });
});

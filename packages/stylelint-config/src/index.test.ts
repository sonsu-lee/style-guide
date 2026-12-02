import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import stylelint from 'stylelint';
import { expect, test } from 'vitest';

import config from './index.ts';

const fixtures = new URL('../fixtures/', import.meta.url);
const files = (await readdir(fixtures)).filter(
  (file) => file.endsWith('.css') || file.endsWith('.astro'),
);

function expectedDiagnostics(source: string): string[] {
  return source.split('\n').flatMap((line, index) => {
    const marker = /^\s*\/\* expect: error ([\w-]+) \*\/\s*$/u.exec(line);
    if (!marker) {
      if (/(?:\/[*/]|^\s*\*)\s*expect(?:\s*:|\s+error\b)/u.test(line)) {
        throw new Error(`Malformed expect marker on line ${index + 1}: ${line.trim()}`);
      }
      return [];
    }
    return [`${index + 2} error ${marker[1]}`];
  });
}

test.each(files)('matches all expected CSS diagnostics in %s', async (file) => {
  const fixture = new URL(file, fixtures);
  const source = await readFile(fixture, 'utf8');
  const expected = expectedDiagnostics(source);

  const { results } = await stylelint.lint({ files: [fileURLToPath(fixture)], config });
  const actual = results.flatMap(({ warnings }) =>
    warnings.map(({ line, rule, severity }) => `${line} ${severity} ${rule}`),
  );

  expect(actual.toSorted()).toEqual(expected.toSorted());
});

test.each([
  ['an inline marker', 'a {} /* expect: error block-no-empty */'],
  ['a missing colon', '/* expect error block-no-empty */'],
  ['a wrong severity', '/* expect: warn block-no-empty */'],
  ['a missing comment terminator', '/* expect: error block-no-empty'],
  ['trailing content', '/* expect: error block-no-empty */ a {}'],
])('rejects %s in a diagnostic fixture', (_name, marker) => {
  expect(() => expectedDiagnostics(`/* Fixture */\n${marker}\na {}\n`)).toThrow(
    'Malformed expect marker on line 2',
  );
});

test.each([
  {
    name: 'a nested selector in @utility',
    code: '@utility scrollbar-hidden { &::-webkit-scrollbar { display: none; } }',
  },
  {
    name: 'a media query with declarations in @utility',
    code: '@utility stack { @media (width >= 40rem) { display: flex; } }',
  },
  {
    name: 'a nested selector in @custom-variant',
    code: "@custom-variant theme-midnight { &:where([data-theme='midnight'] *) { @slot; } }",
  },
  {
    name: 'a top-level nesting selector',
    code: '&:hover { color: red; }',
    rules: ['nesting-selector-no-missing-scoping-root'],
  },
  {
    name: 'one Tailwind import modifier',
    code: "@import 'tailwindcss' prefix(tw);",
  },
  {
    name: 'two Tailwind import modifiers',
    code: "@import 'tailwindcss' prefix(tw) source(none);",
  },
  {
    name: '--spacing() in a declaration',
    code: '.card { margin: --spacing(4); }',
  },
  {
    name: 'theme() in a declaration',
    code: '.card { padding: theme(spacing.12); }',
  },
  {
    name: '--alpha() with a declared custom property',
    code: '@theme { --color-brand: #246; } .card { color: --alpha(var(--color-brand) / 50%); }',
  },
  {
    name: '--alpha() with an undeclared custom property',
    code: '.card { color: --alpha(var(--x) / 50%); }',
  },
  {
    name: 'theme() in a media query',
    code: '@media (width >= theme(--breakpoint-xl)) { .card { display: grid; } }',
  },
  {
    name: '--value() with a declared wildcard',
    code: '@theme { --color-*: initial; } @utility badge-* { color: --value(--color-*); }',
    rules: ['custom-property-no-missing-var-function'],
  },
  {
    name: '--value() under a nested selector',
    code: '@utility tab-* { &:hover { tab-size: --value(integer); } }',
    rules: ['declaration-property-value-no-unknown'],
  },
  {
    name: 'invalid declarations directly inside @variant',
    code: '.card { @variant dark { colr: red; padding: 10pixels; } }',
  },
  {
    name: 'invalid declarations directly inside @utility',
    code: '@utility badge { colr: red; padding: 10pixels; }',
  },
  {
    name: 'invalid declarations in a plain CSS rule',
    code: '.card { colr: red; padding: 10pixels; }',
    rules: ['declaration-property-value-no-unknown', 'property-no-unknown'],
  },
  {
    name: ':export in a CSS module',
    code: ':export { primary: #246; }',
    codeFilename: 'tokens.module.css',
  },
  {
    name: ':import in a CSS module',
    code: ":import('./colors.module.css') { primary: brand; }",
    codeFilename: 'tokens.module.css',
  },
  {
    name: 'an invalid property in a CSS module class',
    code: '.card { colr: red; }',
    codeFilename: 'tokens.module.css',
    rules: ['property-no-unknown'],
  },
  {
    name: ':export in plain CSS',
    code: ':export { primary: #246; }',
    codeFilename: 'tokens.css',
    rules: ['property-no-unknown', 'selector-pseudo-class-no-unknown'],
  },
])('checks diagnostics for $name', async ({ code, codeFilename, rules = [] }) => {
  const { results } = await stylelint.lint({ code, codeFilename, config });
  const actual = results.flatMap(({ warnings }) => warnings.map(({ rule }) => rule));

  expect(actual.toSorted()).toEqual(rules);
});

test('reports a malformed media query once', async () => {
  const { results } = await stylelint.lint({
    code: '@media screen and { .checkout-summary { display: grid; } }',
    config,
  });
  const rules = results.flatMap(({ warnings }) => warnings.map(({ rule }) => rule));

  expect(rules).toEqual(['media-query-no-invalid']);
});

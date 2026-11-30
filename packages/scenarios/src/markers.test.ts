import { expect, it } from 'vitest';

import { formatFinding, parseMarkers } from './markers.ts';
it.each([
  [['// expect: error a -- missing', 'save();'], ['cart.ts:2 error a']],
  [
    ['// expect: error a', '// expect: warning b', 'save();'],
    ['cart.ts:3 error a', 'cart.ts:3 warning b'],
  ],
  [['// expect: warning b', '// pending order', '', 'save();'], ['cart.ts:4 warning b']],
  [['{/* expect: error a -- stale key */}', '<Order />'], ['cart.ts:2 error a']],
  [['// expect: error a', '/* explanation', 'plain text', '*/', 'save();'], ['cart.ts:5 error a']],
  [
    ['// expect: error a', '{/* explanation', 'plain text', '*/}', '<Order />'],
    ['cart.ts:5 error a'],
  ],
] as const)('resolves markers in %j', (lines, expected) => {
  const findings = parseMarkers('cart.ts', lines.join('\n'));
  expect(findings.map((finding) => formatFinding(finding))).toEqual(expected);
});

it.each([
  '// expect: warn sonsu-lee(x)',
  'bar(); // expect: error a(b)',
  '/* expect: error a(b) */',
  '// expect error c(d)',
])('rejects a malformed marker in %s', (marker) => {
  expect(() => parseMarkers('cart.ts', `foo();\n${marker}\nqux();`)).toThrow(
    /cart\.ts:2.*\/\/ expect: <error\|warning> <code>.*\{\/\* expect: <error\|warning> <code> \*\/\}/u,
  );
});

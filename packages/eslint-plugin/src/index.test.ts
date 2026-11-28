import { expect, test } from 'vitest';

import { version } from '../package.json';
import plugin from './index.ts';

test('exposes the package version for ESLint caching', () => {
  expect(plugin.meta?.version).toBe(version);
});

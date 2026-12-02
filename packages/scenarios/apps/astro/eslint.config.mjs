import { preset } from '@sonsu-lee/eslint-config';
import { astro } from '@sonsu-lee/eslint-config/astro';

export default [
  ...preset(),
  ...astro(),
  {
    files: ['**/*.astro/*.ts'],
    rules: { 'no-debugger': 'error' },
  },
];

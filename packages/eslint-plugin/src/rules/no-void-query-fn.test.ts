import * as parser from '@typescript-eslint/parser';
import { RuleTester } from '@typescript-eslint/rule-tester';

import { noVoidQueryFn } from './no-void-query-fn.ts';

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
  },
});

const filename = `${import.meta.dirname}/fixtures/file.ts`;
const query = `import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
declare const id: string;
declare const enabled: boolean;
declare function fetchOrder(id: string): Promise<string>;
`;

function withQuery(code: string): { code: string; filename: string } {
  return { code: `${query}\n${code}`, filename };
}

tester.run('no-void-query-fn', noVoidQueryFn, {
  valid: [
    withQuery("useQuery({ queryFn: async () => 'order' });"),
    withQuery('useQuery({ queryFn: () => fetchOrder(id) });'),
    withQuery('queryOptions({ queryFn: () => 42 });'),
    withQuery('useQuery({ queryKey: [id], queryFn: () => fetchOrder(id) });'),
    withQuery("useQuery({ queryFn: enabled ? async () => 'order' : skipToken });"),
    withQuery("useQuery({ 'queryFn': async () => 'order' });"),
    withQuery(`
      const callbackName = 'onSuccess';
      useQuery({ [callbackName]: async () => {} });
    `),
    {
      code: "import { useQuery } from 'other-query';\nuseQuery({ queryFn: async () => {} });",
      filename,
    },
  ],
  invalid: [
    {
      ...withQuery('useQuery({ queryFn: async () => {} });'),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      ...withQuery('useQuery({ queryFn: () => undefined });'),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      ...withQuery('useQuery({ queryFn: () => {} });'),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      ...withQuery(`
        const load = async () => {};
        useQuery({ queryFn: load });
      `),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      ...withQuery('useQuery({ queryFn: async () => (id ? "order" : undefined) });'),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      ...withQuery('useQuery({ queryFn: enabled ? async () => {} : skipToken });'),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      ...withQuery("useQuery({ 'queryFn': async () => {} });"),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      ...withQuery("useQuery({ ['queryFn']: async () => {} });"),
      errors: [{ messageId: 'voidReturn' }],
    },
    {
      code: `const before = { queryFn: async () => {} };
import { useQuery } from '@tanstack/react-query';
useQuery;
void before;`,
      filename,
      errors: [{ messageId: 'voidReturn' }],
    },
  ],
});

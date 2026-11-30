import * as parser from '@typescript-eslint/parser';
import { RuleTester } from '@typescript-eslint/rule-tester';

import { noQueryRestDestructuring } from './no-query-rest-destructuring.ts';

const tester = new RuleTester({
  languageOptions: {
    parser,
    parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
  },
});

const filename = `${import.meta.dirname}/fixtures/file.ts`;
const query = `import { useQuery } from '@tanstack/react-query';
declare const id: string;
declare function fetchOrder(id: string): Promise<{ id: string }>;
`;

function withQuery(code: string): { code: string; filename: string } {
  return { code: `${query}\n${code}`, filename };
}

tester.run('no-query-rest-destructuring', noQueryRestDestructuring, {
  valid: [
    withQuery(`
      const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
      const { data, isPending } = order;
    `),
    withQuery(`
      const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
      const { data } = order;
    `),
    {
      code: `
        const value = { data: 1, extra: 2 };
        const { data, ...rest } = value;
      `,
      filename,
    },
    withQuery(`
      const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
      const [first, ...rest] = [order];
    `),
  ],
  invalid: [
    {
      ...withQuery(`
        const order = useQuery({ queryKey: ['order', id], queryFn: () => fetchOrder(id) });
        const { data, ...rest } = order;
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
    {
      ...withQuery(`
        const { data, ...rest } = useQuery({
          queryKey: ['order', id],
          queryFn: () => fetchOrder(id),
        });
      `),
      errors: [{ messageId: 'restDestructuring' }],
    },
  ],
});

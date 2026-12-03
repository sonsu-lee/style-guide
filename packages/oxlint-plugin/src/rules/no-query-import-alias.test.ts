import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noQueryImportAlias } from './no-query-import-alias.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('no-query-import-alias', noQueryImportAlias, {
  valid: [
    "import { useQuery, queryOptions } from '@tanstack/react-query';",
    "import type { QueryClient } from '@tanstack/react-query';",
    "import { type QueryClient, useQuery } from '@tanstack/react-query';",
    "import { useQuery } from 'other-package';",
    "export { useQuery } from './query';",
    "export type { QueryClient } from '@tanstack/react-query';",
    "export { type QueryClient } from '@tanstack/react-query';",
    "import { QueryClient } from '@tanstack/react-query'; export { type QueryClient };",
    "import type { QueryClient } from '@tanstack/react-query'; export { QueryClient };",
    "import { type QueryClient } from '@tanstack/react-query'; export { QueryClient };",
    "import { useQuery } from './query'; export { useQuery };",
    'function localHelper() {} export { localHelper };',
  ],
  invalid: [
    {
      code: "import { useQuery as useOrders } from '@tanstack/react-query';",
      errors: [{ messageId: 'alias' }],
    },
    {
      code: "import { useQuery } from '@tanstack/react-query'; export { useQuery };",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { useQuery } from '@tanstack/react-query'; export default useQuery;",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { useQuery } from '@tanstack/react-query'; export default useQuery as typeof useQuery;",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { useQuery } from '@tanstack/react-query'; export default useQuery satisfies typeof useQuery;",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { useQuery } from '@tanstack/react-query'; function h() {} export { h, useQuery };",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { useQuery } from '@tanstack/react-query'; export { useQuery as useOrders };",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { useQuery as query } from '@tanstack/react-query'; export { query };",
      errors: [{ messageId: 'alias' }],
    },
    {
      code: "import * as query from '@tanstack/react-query';",
      errors: [{ messageId: 'namespace' }],
    },
    {
      code: "export { useQuery as useOrders } from '@tanstack/react-query';",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "export { useQuery } from '@tanstack/react-query';",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "export { type QueryClient, useQuery } from '@tanstack/react-query';",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "export * from '@tanstack/react-query';",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "export * as query from '@tanstack/react-query';",
      errors: [{ messageId: 'reexport' }],
    },
  ],
});

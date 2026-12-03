import { RuleTester } from 'oxlint/plugins-dev';
import { describe, it } from 'vitest';

import { noRouterImportAlias } from './no-router-import-alias.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

ruleTester.run('no-router-import-alias', noRouterImportAlias, {
  valid: [
    "import { createFileRoute } from '@tanstack/react-router';",
    "import type { Router } from '@tanstack/react-router';",
    "import { type Router, createRoute } from '@tanstack/react-router';",
    "import { useQuery } from '@tanstack/react-query';",
    "import { createFileRoute } from 'other-package';",
    "export { createFileRoute } from './router';",
    "export type { Router } from '@tanstack/react-router';",
    "export { type Router } from '@tanstack/react-router';",
    "import { Router } from '@tanstack/react-router'; export { type Router };",
    "import type { Router } from '@tanstack/react-router'; export { Router };",
    "import { type Router } from '@tanstack/react-router'; export { Router };",
    "import { createFileRoute } from './router'; export { createFileRoute };",
    'function localHelper() {} export { localHelper };',
  ],
  invalid: [
    {
      code: "import { createFileRoute as route } from '@tanstack/react-router';",
      errors: [{ messageId: 'alias' }],
    },
    {
      code: "import { createFileRoute } from '@tanstack/react-router'; export { createFileRoute };",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { createFileRoute } from '@tanstack/react-router'; export default createFileRoute;",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { createFileRoute } from '@tanstack/react-router'; export default createFileRoute as typeof createFileRoute;",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { createFileRoute } from '@tanstack/react-router'; function h() {} export { h, createFileRoute };",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { createFileRoute } from '@tanstack/react-router'; export { createFileRoute as route };",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "import { createFileRoute as route } from '@tanstack/react-router'; export { route };",
      errors: [{ messageId: 'alias' }],
    },
    {
      code: "import * as router from '@tanstack/react-router';",
      errors: [{ messageId: 'namespace' }],
    },
    {
      code: "export { createFileRoute as route } from '@tanstack/react-router';",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "export { createFileRoute } from '@tanstack/react-router';",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "export * from '@tanstack/react-router';",
      errors: [{ messageId: 'reexport' }],
    },
    {
      code: "export { type Router, createRoute } from '@tanstack/react-router';",
      errors: [{ messageId: 'reexport' }],
    },
  ],
});

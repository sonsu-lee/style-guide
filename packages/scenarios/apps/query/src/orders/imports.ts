// expect: error sonsu-lee(no-query-import-alias) -- An alias hides the hook from the Query rules.
import { useQuery as useOrders } from '@tanstack/react-query';
// expect: error sonsu-lee(no-query-import-alias) -- A namespace hides the API from the Query rules.
import * as query from '@tanstack/react-query';

// expect: error sonsu-lee(no-query-import-alias) -- A re-export hides the API from the Query rules.
export { useQuery as useOrdersQuery } from '@tanstack/react-query';
// expect: error sonsu-lee(no-query-import-alias) -- A star re-export hides the API from the Query rules.
export * from '@tanstack/react-query';

export { useOrders, query };

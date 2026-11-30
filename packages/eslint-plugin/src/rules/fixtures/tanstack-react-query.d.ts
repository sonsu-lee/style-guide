declare module '@tanstack/react-query' {
  export function queryOptions(options: { queryFn: () => unknown }): unknown;
  export function useQuery(options: { queryFn: () => unknown }): unknown;
}

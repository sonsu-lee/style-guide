declare module '@tanstack/react-query' {
  export interface QueryResult<T = unknown> {
    data: T;
    isPending: boolean;
    error: Error | null;
  }
  export function queryOptions(options: { queryFn: () => unknown }): unknown;
  export function useQuery<T>(options: { queryFn: () => T }): QueryResult<Awaited<T>>;
}

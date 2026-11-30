declare module '@tanstack/react-query' {
  export const skipToken: unique symbol;
  export interface QueryObserverLoadingResult {
    data: undefined;
    isPending: true;
    isSuccess: false;
  }
  export interface QueryObserverSuccessResult<T = unknown> {
    data: T;
    isPending: false;
    isSuccess: true;
  }
  export type UseQueryResult<T = unknown> =
    | QueryObserverLoadingResult
    | QueryObserverSuccessResult<T>;
  export interface MutationObserverSuccessResult<T = unknown> {
    data: T;
    isSuccess: true;
  }
  export function queryOptions(options: { queryFn: () => unknown }): unknown;
  export function useQuery<T>(
    options: { queryFn: (() => T) | typeof skipToken },
  ): UseQueryResult<Awaited<T>>;
  export function useMutation<T>(options: {
    mutationFn: () => T;
  }): MutationObserverSuccessResult<Awaited<T>>;
}

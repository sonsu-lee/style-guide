declare module '@tanstack/react-query' {
  export const skipToken: unique symbol;
  type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;

  export interface QueryObserverLoadingResult {
    data: undefined;
    isPending: true;
    isSuccess: false;
    isPlaceholderData: false;
  }
  export interface QueryObserverSuccessResult<T = unknown> {
    data: T;
    isPending: false;
    isSuccess: true;
    isPlaceholderData: false;
  }
  export interface QueryObserverPlaceholderResult<T = unknown> {
    data: T;
    isPending: false;
    isSuccess: true;
    isPlaceholderData: true;
  }
  export interface QueryObserverRefetchErrorResult<T = unknown> {
    data: T;
    isPending: false;
    isSuccess: false;
    isPlaceholderData: false;
  }
  export type DefinedQueryObserverResult<T = unknown> =
    | QueryObserverRefetchErrorResult<T>
    | QueryObserverSuccessResult<T>;
  export type UseSuspenseQueryResult<T = unknown> = DistributiveOmit<
    DefinedQueryObserverResult<T>,
    'isPlaceholderData'
  >;
  export type UseQueryResult<T = unknown> =
    | QueryObserverLoadingResult
    | QueryObserverPlaceholderResult<T>
    | QueryObserverSuccessResult<T>;
  export interface InfiniteQueryObserverSuccessResult<T = unknown> {
    data: T;
    isSuccess: true;
    isPlaceholderData: false;
  }
  export interface InfiniteQueryObserverPlaceholderResult<T = unknown> {
    data: T;
    isSuccess: true;
    isPlaceholderData: true;
  }
  export type UseInfiniteQueryResult<T = unknown> =
    | InfiniteQueryObserverPlaceholderResult<T>
    | InfiniteQueryObserverSuccessResult<T>;
  export interface MutationObserverSuccessResult<T = unknown> {
    data: T;
    isSuccess: true;
  }
  export function queryOptions(options: { queryFn: () => unknown }): unknown;
  export function useQuery<T>(options: {
    queryFn: (() => T) | typeof skipToken;
  }): UseQueryResult<Awaited<T>>;
  export function useInfiniteQuery<T>(options: {
    queryKey: readonly unknown[];
    queryFn: () => T;
  }): UseInfiniteQueryResult<Awaited<T>>;
  export function useSuspenseQuery<T>(options: {
    queryKey: readonly unknown[];
    queryFn: () => T;
  }): UseSuspenseQueryResult<Awaited<T>>;
  export function useMutation<T>(options: {
    mutationFn: () => T;
  }): MutationObserverSuccessResult<Awaited<T>>;
}

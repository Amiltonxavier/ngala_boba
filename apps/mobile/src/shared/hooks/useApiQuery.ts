import { useQuery, type QueryKey, type UseQueryOptions } from "@tanstack/react-query";

export function useApiQuery<TData>(key: QueryKey, queryFn: () => Promise<TData>, options?: Omit<UseQueryOptions<TData>, "queryKey" | "queryFn">) {
  return useQuery({ queryKey: key, queryFn, ...options });
}

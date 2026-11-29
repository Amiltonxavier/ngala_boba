import { useInfiniteQuery, type InfiniteData, type QueryKey } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Paginated } from "@ngala/contracts";
import { PAGE_SIZE, mergePages } from "../utils/pagination";

export interface PageRequest {
  limit: number;
  cursor?: string;
}

export interface PaginatedQueryOptions {
  enabled?: boolean;
  limit?: number;
  staleTime?: number;
}

/**
 * Progressive loading for keyset-paginated API lists. `items` is the flattened
 * list across pages; `loadMore` is a no-op while a page is loading or when the
 * last page had `nextCursor: null`.
 */
export function usePaginatedQuery<T>(
  key: QueryKey,
  fetchPage: (request: PageRequest) => Promise<Paginated<T>>,
  options: PaginatedQueryOptions = {},
) {
  const limit = options.limit ?? PAGE_SIZE;
  const query = useInfiniteQuery<
    Paginated<T>,
    Error,
    InfiniteData<Paginated<T>>,
    QueryKey,
    string | undefined
  >({
    queryKey: [...key, { limit }],
    queryFn: ({ pageParam }) => fetchPage({ limit, cursor: pageParam }),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
    enabled: options.enabled,
    staleTime: options.staleTime,
  });

  const pages = query.data?.pages;
  const merged = useMemo(() => mergePages(pages ?? []), [pages]);

  return {
    ...query,
    items: merged.items,
    total: merged.total,
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

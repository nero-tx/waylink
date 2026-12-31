import { useEffect, useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { Pagination } from "@/lib/all-types";

type Page<T> = { data: T[]; pagination: Pagination };
type Response<T> = Page<T> | { data: Page<T> };

// Works whether or not `fetcher` already unwraps the outer `data`
const unwrap = <T>(res: Response<T>): Page<T> =>
  Array.isArray(res.data) ? (res as Page<T>) : res.data;

const emptyMore = <T>(key: string) => ({
  key,
  pending: null as number | null, // page being requested
  items: [] as T[],
  pagination: null as Pagination | null,
});

export function usePagedList<T>(buildUrl: (page: number) => string) {
  const key = buildUrl(1);
  const first = useFetch<Response<T>>(key);

  // Drop extra pages as soon as the search or filters change
  const [more, setMore] = useState(() => emptyMore<T>(key));
  if (more.key !== key) setMore(emptyMore<T>(key));

  const moreUrl =
    more.key === key && more.pending !== null ? buildUrl(more.pending) : null;
  const next = useFetch<Response<T>>(moreUrl);

  // Append each new "load more" response once
  useEffect(() => {
    if (!next.data) return;
    const page = unwrap(next.data);
    setMore((m) => ({
      ...m,
      pending: null,
      items: [...m.items, ...page.data],
      pagination: page.pagination,
    }));
  }, [next.data]);

  const firstPage = first.data ? unwrap(first.data) : undefined;
  const items = [...(firstPage?.data ?? []), ...more.items];
  const pagination = more.pagination ?? firstPage?.pagination ?? null;
  const moreFailed =
    moreUrl !== null && next.error !== null && !next.isFetching;

  const loadMore = () => {
    if (first.isFetching || !pagination?.hasNextPage) return;
    if (moreFailed) return next.refetch();
    setMore((m) => ({ ...m, pending: pagination.page + 1 }));
  };

  const status = first.error
    ? ("error" as const)
    : first.isLoading
      ? ("loading" as const)
      : items.length === 0
        ? ("empty" as const)
        : ("data" as const);

  return {
    status,
    items,
    pagination,
    isRefreshing: first.isFetching && !first.isLoading,
    loadingMore: moreUrl !== null && !moreFailed,
    moreFailed,
    loadMore,
    retry: first.refetch,
  };
}

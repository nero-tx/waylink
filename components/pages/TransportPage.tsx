"use client";

import { useEffect, useState } from "react";
import { MapPin, MapPinOff, Search, SlidersHorizontal, X } from "lucide-react";
import {
  CategoryFilter,
  TransportCard,
  TypeFilterStrip,
} from "@/components/Transport";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useDebounce } from "@/hooks/useDebounce";
import transportUrlBuilder from "@/lib/url-builder";
import { Pagination, Transport, TransportType } from "@/lib/all-types";
import { TransportCardSkeleton } from "../Skeletons";
import { EmptyState, ErrorState, LoadMore } from "../StatesLayout";
import {
  SORT_OPTIONS,
  TRANS_DEFAULT_FILTERS,
  TransFilters,
  TransportFilters,
  TransSortKey,
} from "../ProductsElements";
import { useFetch } from "@/hooks/useFetch";
import TransportHero from "../heros/TransportHero";
import Dropdown from "../Dropdown";

type Page<T> = { data: T[]; pagination: Pagination };
type Response<T> = Page<T> | { data: Page<T> };

const unwrap = <T,>(res: Response<T>): Page<T> =>
  Array.isArray(res.data) ? (res as Page<T>) : res.data;

const emptyMore = <T,>(key: string) => ({
  key,
  pending: null as number | null,
  items: [] as T[],
  pagination: null as Pagination | null,
});

const GRID = "grid gap-5 sm:grid-cols-2 xl:grid-cols-3";

const skeletons = (count: number) =>
  Array.from({ length: count }, (_, i) => (
    <TransportCardSkeleton key={`s-${i}`} />
  ));

export default function TransportPageClient() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TransportType | "all">("all");
  const [sort, setSort] = useState<TransSortKey>("recommended");
  const [filters, setFilters] = useState<TransFilters>(TRANS_DEFAULT_FILTERS);

  const debouncedSearch = useDebounce(search);
  const minPrice = useDebounce(filters.minPrice);
  const maxPrice = useDebounce(filters.maxPrice);

  const {
    status,
    items,
    pagination,
    isRefreshing,
    loadingMore,
    moreFailed,
    loadMore,
    retry,
  } = usePagedList<Transport>((page) =>
    transportUrlBuilder({
      page,
      limit: 20,
      search: debouncedSearch,
      sort,
      type,
      minPrice,
      maxPrice,
      verified: filters.onlyVerified,
      directRoute: filters.onlyDirect,
      transportClass: filters.class ?? undefined,
    }),
  );

  const activeCount = [
    filters.class !== null,
    filters.onlyDirect,
    filters.onlyVerified,
    filters.minPrice !== undefined,
    filters.maxPrice !== undefined,
  ].filter(Boolean).length;

  const clearFilters = () => setFilters(TRANS_DEFAULT_FILTERS);
  const resetAll = () => {
    clearFilters();
    setSearch("");
    setType("all");
    setSort("recommended");
  };

  const panel = (
    <TransportFilters
      filters={filters}
      onChange={setFilters}
      onReset={clearFilters}
      activeCount={activeCount}
    />
  );

  return (
    <div className="min-h-screen bg-waylink-fade font-sans">
      <TransportHero />

      <div className="sticky top-18 z-40 border-b bg-background md:top-20">
        <div className="mian-container space-y-3 px-4 py-3">
          <div className="flex flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <Search
                aria-hidden
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label="Search routes"
                placeholder="Search routes or cities"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="px-9"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-muted-foreground hover:text-orange-3"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    className="shrink-0 lg:hidden"
                    aria-label="Filters"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    {activeCount > 0 && (
                      <span className="text-blue-10">{activeCount}</span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-80 overflow-y-auto p-5 pt-12"
                  aria-describedby={undefined}
                  showCloseButton={false}
                >
                  <SheetTitle className="sr-only">Filters</SheetTitle>
                  {panel}
                </SheetContent>
              </Sheet>

              <TypeFilterStrip
                active={type}
                onChange={setType}
                className="md:hidden"
              />

              <Dropdown
                label=""
                value={sort}
                options={SORT_OPTIONS}
                onChange={(value) => setSort(value as TransSortKey)}
                variant="blue"
              />
            </div>
          </div>

          <div className="hidden justify-center md:flex">
            <CategoryFilter active={type} onChange={setType} />
          </div>
        </div>
      </div>

      <div className="mian-container flex items-start gap-8 px-4 py-6">
        <aside className="sticky top-52 hidden w-60 shrink-0 lg:block">
          {panel}
        </aside>

        <main className="min-w-0 flex-1">
          <p
            aria-live="polite"
            className="mb-4 h-5 text-sm text-muted-foreground"
          >
            {isRefreshing
              ? "Updating results…"
              : status === "data" &&
                `Showing ${items.length} of ${pagination?.total} routes`}
          </p>

          {status === "loading" && <div className={GRID}>{skeletons(6)}</div>}

          {status === "error" && (
            <ErrorState
              icon={<MapPinOff className="h-6 w-6 text-red-500" />}
              title="Routes unavailable"
              message="Transport routes could not be loaded. Please try again."
              buttonLabel="Reload routes"
              onRetry={retry}
            />
          )}

          {status === "empty" && (
            <EmptyState
              icon={<MapPin className="h-7 w-7 text-orange-3" />}
              title="No routes found"
              message="Try adjusting your search or filters."
              action={
                <Button variant="outline" size="sm" onClick={resetAll}>
                  Reset search
                </Button>
              }
            />
          )}

          {status === "data" && pagination && (
            <>
              <div
                aria-busy={isRefreshing}
                className={`${GRID} transition-opacity ${isRefreshing ? "opacity-60" : ""}`}
              >
                {items.map((product) => (
                  <TransportCard key={product.id} product={product} />
                ))}
                {loadingMore && skeletons(3)}
              </div>
              {moreFailed && (
                <p
                  role="alert"
                  className="mt-4 text-center text-sm text-red-500"
                >
                  Couldn’t load more. Try the button again.
                </p>
              )}
              <LoadMore
                loading={loadingMore}
                onClick={loadMore}
                pagination={pagination}
                label="transports"
                color="orange"
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function usePagedList<T>(buildUrl: (page: number) => string) {
  const key = buildUrl(1);
  const first = useFetch<Response<T>>(key);

  const [more, setMore] = useState(() => emptyMore<T>(key));
  if (more.key !== key) setMore(emptyMore<T>(key));

  const moreUrl =
    more.key === key && more.pending !== null ? buildUrl(more.pending) : null;
  const next = useFetch<Response<T>>(moreUrl);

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

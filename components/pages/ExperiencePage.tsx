"use client";

import { useState } from "react";
import { AlertCircle, Compass, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useDebounce } from "@/hooks/useDebounce";
import { ProductCard } from "../Product";
import { EmptyState, ErrorState, LoadMore } from "../StatesLayout";
import {
  DEFAULT_FILTERS,
  Filters,
  ExpFiltersPanel,
  SortKey,
  ExpToolbar,
  TypeKey,
} from "../ProductsElements";
import { ExperienceCardSkeleton } from "../Skeletons";
import { experienceUrlBuilder } from "@/lib/url-builder";
import { ProductCardProps } from "@/lib/all-types";
import { ExperienceHero } from "../heros/ExpHero";
import { usePagedList } from "@/hooks/usePagedList";

type Query = Omit<Parameters<typeof experienceUrlBuilder>[0], "page">;

const GRID = "grid gap-5 sm:grid-cols-2 xl:grid-cols-3";

const skeletons = (count: number) =>
  Array.from({ length: count }, (_, i) => (
    <ExperienceCardSkeleton key={`s-${i}`} />
  ));

export default function ExperiencePageClient() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TypeKey>("all");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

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
  } = useExperiences({
    search: debouncedSearch,
    limit: 20,
    sort,
    expType: type,
    minPrice,
    maxPrice,
    verified: filters.onlyVerified,
    difficulty: filters.difficulty ?? undefined,
  });

  const activeCount = [
    filters.difficulty !== null,
    filters.onlyVerified,
    filters.minPrice !== undefined,
    filters.maxPrice !== undefined,
  ].filter(Boolean).length;

  const clearFilters = () => setFilters(DEFAULT_FILTERS);
  const resetAll = () => {
    clearFilters();
    setSearch("");
    setType("all");
    setSort("recommended");
  };

  const panel = (
    <ExpFiltersPanel
      filters={filters}
      onChange={setFilters}
      onReset={clearFilters}
      activeCount={activeCount}
    />
  );

  return (
    <div className="min-h-screen font-sans bg-waylink-fade">
      <ExperienceHero />

      <ExpToolbar
        search={search}
        onSearch={setSearch}
        type={type}
        onType={setType}
        sort={sort}
        onSort={setSort}
        filterButton={
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                className="shrink-0 lg:hidden"
                aria-label="Filters"
              >
                <SlidersHorizontal className="h-4 w-4" />
                {activeCount > 0 && (
                  <span className="text-orange-3">{activeCount}</span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-80 overflow-y-auto p-5 pt-17"
              aria-describedby={undefined}
              showCloseButton={false}
            >
              <SheetTitle className="sr-only">Filters</SheetTitle>
              {panel}
            </SheetContent>
          </Sheet>
        }
      />

      <div className="mian-container flex items-start gap-8 px-4 py-6">
        <aside className="sticky top-40 hidden w-60 shrink-0 lg:block">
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
                `Showing ${items.length} of ${pagination?.total} experiences`}
          </p>

          {status === "loading" && <div className={GRID}>{skeletons(6)}</div>}

          {status === "error" && (
            <ErrorState
              icon={<AlertCircle className="h-6 w-6 text-red-500" />}
              title="Experiences failed to load"
              message="Check your connection and try again."
              buttonLabel="Try again"
              onRetry={retry}
            />
          )}

          {status === "empty" && (
            <EmptyState
              icon={<Compass className="h-7 w-7 text-orange-3" />}
              title="No experiences found"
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
                  <ProductCard key={product.id} product={product} />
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
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

const useExperiences = (query: Query) =>
  usePagedList<ProductCardProps>((page) =>
    experienceUrlBuilder({ ...query, page }),
  );

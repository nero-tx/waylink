"use client";

import {
  StatusTabs,
  SupportFilters,
  SupportTicketsError,
  SupportTicketsSkeleton,
  TicketsPagination,
  TicketsPaginationSkeleton,
} from "@/app/account/_components/SupportElements";
import {
  buildSupportTicketsUrl,
  DEFAULT_FILTERS,
  SupportFiltersState,
  SupportTicketsResponse,
} from "@/app/account/support/support-filters";
import { Button } from "@/components/ui/button";
import { useDelayedVisibility } from "@/hooks/useDelayedVisibility";
import { useFetch } from "@/hooks/useFetch";
import { useUrl } from "@/hooks/useUrl";
import { Pagination } from "@/lib/all-types";
import { cn } from "@/lib/utils";
import { useSupportStore } from "@/stores/support.store";
import { CircleDot, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const EMPTY_PAGINATION: Pagination = {
  limit: 30,
  offset: 0,
  hasNextPage: false,
  hasPrevPage: false,
  page: 1,
  total: 0,
  totalPages: 0,
};

const TickestView = () => {
  const cardRef = useRef<HTMLDivElement>(null);
  const { tickets, setTicket, counts, setCounts } = useSupportStore();

  const { urlParams, setUrlParams, resetUrl, hasActiveParams, isPending } =
    useUrl<SupportFiltersState>(DEFAULT_FILTERS);

  const filterKey = useMemo(() => JSON.stringify(urlParams), [urlParams]);
  const [pageState, setPageState] = useState({ key: filterKey, page: 0 });
  if (pageState.key !== filterKey) {
    setPageState({ key: filterKey, page: 0 });
  }
  const page = pageState.key === filterKey ? pageState.page : 0;

  const apiUrl = useMemo(
    () =>
      buildSupportTicketsUrl(
        urlParams,
        { offset: page, limit: 30 },
        { admin: true },
      ),
    [urlParams, page],
  );

  const { data, error, isLoading, isFetching, refetch } =
    useFetch<SupportTicketsResponse>(apiUrl);

  useEffect(() => {
    if (!data?.data) return;

    setTicket(data.data.tickets);
    setCounts(data.data.counts);
  }, [data?.data.tickets, setTicket]);

  const pagination = data?.data.pagination ?? EMPTY_PAGINATION;
  const isRefreshing = !isLoading && (isFetching || isPending);
  const isBusy = isLoading || isRefreshing;

  const goToPage = useCallback(
    (p: number) => {
      setPageState({ key: filterKey, page: p });
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [filterKey],
  );

  useEffect(() => {
    if (isFetching || !data) return;
    const lastPage = Math.max(1, pagination.totalPages);
    if (page > lastPage) setPageState({ key: filterKey, page: lastPage });
  }, [data, isFetching, page, pagination.totalPages, filterKey]);

  const handleStatusChange = useCallback(
    (status: SupportFiltersState["status"]) => setUrlParams({ status }),
    [setUrlParams],
  );

  const handleReset = useCallback(() => resetUrl(), [resetUrl]);
  const showLoader = useDelayedVisibility(isBusy);
  const listKey = `${pagination.page}:${tickets[0]?.id ?? "empty"}`;

  const body = error ? (
    <SupportTicketsError error={error} onRetry={refetch} />
  ) : isLoading ? (
    <>
      <SupportTicketsSkeleton />
      <TicketsPaginationSkeleton />
    </>
  ) : tickets.length === 0 ? (
    <SupportTicketsEmpty filtered={hasActiveParams} onReset={handleReset} />
  ) : (
    <ul
      aria-busy={isRefreshing}
      className={cn(
        "divide-y transition-opacity duration-150",
        isRefreshing && "pointer-events-none opacity-60",
      )}
      key={listKey}
    >
      {tickets.map((ticket) => (
        <li
          key={ticket.id}
          className="flex items-center justify-between gap-3 border border-border/60 px-3 py-2.5 transition-colors hover:bg-muted/40"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {ticket.subject}
            </p>
            <span className="text-xs text-muted-foreground">
              #{ticket.ticketNumber}
            </span>
          </div>

          <span className="shrink-0 rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium capitalize text-blue-500">
            {ticket.status.replaceAll("_", " ")}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-4">
      <SupportFilters
        filters={urlParams}
        onChange={setUrlParams}
        actions={
          <Button
            onClick={refetch}
            className="cursor-pointer gap-2 bg-blue-700 text-white transition-all duration-200 hover:bg-blue-800 hover:shadow-md hover:shadow-blue-700/20 dark:bg-blue-600"
            disabled={isBusy}
          >
            <RefreshCw className="size-4 transition-transform duration-200" />
            <span className="hidden sm:inline">Refetch Data</span>
          </Button>
        }
      />

      <div
        ref={cardRef}
        className="scroll-mt-4 overflow-hidden rounded-md border text-card-foreground relative"
      >
        <TopLoader active={showLoader} />
        <p role="status" className="sr-only">
          {isRefreshing ? "Loading tickets" : ""}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
          <StatusTabs
            value={urlParams.status}
            onChange={handleStatusChange}
            counts={counts}
            isLoading={isLoading}
            variant="blue"
          />
        </div>

        {body}

        {pagination.total > 0 && (
          <div className="border-t bg-muted/20 px-4 py-3">
            <TicketsPagination
              pagination={pagination}
              onPageChange={goToPage}
              disabled={isBusy}
            />
          </div>
        )}
      </div>
    </div>
  );
};

function TopLoader({ active }: { active: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-blue-700/10 transition-opacity duration-200",
        active ? "opacity-100" : "opacity-0",
      )}
    >
      <div className="loader-bar h-full w-1/4 rounded-full bg-blue-600 animate-[loader-slide_1.1s_ease-in-out_infinite]" />
    </div>
  );
}

function SupportTicketsEmpty({
  filtered,
  onReset,
}: {
  filtered: boolean;
  onReset: () => void;
}) {
  return (
    <div className="px-4 py-20 text-center">
      <CircleDot className="mx-auto mb-3 size-8 text-blue-500/70" />

      {filtered ? (
        <>
          <h3 className="mb-1 text-base font-semibold text-blue-500">
            No matching support tickets
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Try adjusting your status, category or priority filters.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={onReset}
            className="border-blue-500/30 text-blue-500 hover:bg-blue-500/5 hover:text-blue-400"
          >
            Reset filters
          </Button>
        </>
      ) : (
        <>
          <h3 className="mb-1 text-base font-semibold text-blue-500">
            No support tickets available
          </h3>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            There are no support tickets to manage right now. New tickets will
            appear here when customers need assistance.
          </p>
        </>
      )}
    </div>
  );
}

export default TickestView;

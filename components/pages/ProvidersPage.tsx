"use client";

import { ElementType, useState } from "react";
import {
  Briefcase,
  Building2,
  Compass,
  Plane,
  RefreshCcw,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagedList } from "@/hooks/usePagedList";
import { providerUrl } from "@/lib/url-builder";
import { BusinessType, ServiceType, SpotlightProvider } from "@/lib/all-types";
import { cn } from "@/lib/utils";
import ProviderHero from "../heros/ProviderHero";
import { ProviderCard } from "../ProviderCard";
import SkeletonGrid from "../Skeletons";
import { EmptyState, ErrorState, LoadMore } from "../StatesLayout";

type ServiceFilter = "all" | ServiceType;
type BusinessFilter = "all" | BusinessType;
type Option<T> = { value: T; label: string; icon?: ElementType };

const SERVICES: Option<ServiceFilter>[] = [
  { value: "all", label: "All services" },
  { value: "experience", label: "Experiences", icon: Compass },
  { value: "transport", label: "Transport", icon: Plane },
];

const BUSINESSES: Option<BusinessFilter>[] = [
  { value: "all", label: "All types" },
  { value: "individual", label: "Individual", icon: User },
  { value: "company", label: "Company", icon: Building2 },
  { value: "agency", label: "Agency", icon: Briefcase },
];

function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    // Chips scroll sideways on small screens, so no collapse button is needed
    <div
      role="group"
      aria-label={label}
      className="flex min-w-0 gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]"
    >
      {options.map(({ value: v, label: text, icon: Icon }) => (
        <Button
          key={v}
          size="sm"
          variant="outline"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "shrink-0 rounded-full",
            value === v && "border-blue-10 bg-blue-10/10 text-blue-10",
          )}
        >
          {Icon && <Icon aria-hidden className="h-3.5 w-3.5" />}
          {text}
        </Button>
      ))}
    </div>
  );
}

export default function ProvidersPageClient() {
  const [search, setSearch] = useState("");
  const [service, setService] = useState<ServiceFilter>("all");
  const [business, setBusiness] = useState<BusinessFilter>("all");
  const debouncedSearch = useDebounce(search);

  const {
    status,
    items,
    pagination,
    isRefreshing,
    loadingMore,
    moreFailed,
    loadMore,
    retry,
  } = usePagedList<SpotlightProvider>((page) =>
    providerUrl({
      page,
      limit: 12,
      search: debouncedSearch,
      service,
      business,
      status: "approved",
    }),
  );

  const resetAll = () => {
    setSearch("");
    setService("all");
    setBusiness("all");
  };

  return (
    <div className="min-h-screen bg-waylink-fade font-sans">
      <ProviderHero />

      <div className="sticky top-18 z-40 border-b backdrop-blur-md md:top-20">
        <div className="mian-container space-y-3 px-4 py-3">
          <div className="relative">
            <Search
              aria-hidden
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label="Search providers"
              placeholder="Search providers or destinations"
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
          <div className="flex flex-col gap-2 lg:flex-row lg:justify-between">
            <ChipGroup
              label="Service"
              options={SERVICES}
              value={service}
              onChange={setService}
            />
            <ChipGroup
              label="Provider type"
              options={BUSINESSES}
              value={business}
              onChange={setBusiness}
            />
          </div>
        </div>
      </div>

      <main className="mian-container px-4 py-6">
        <p
          aria-live="polite"
          className="mb-4 h-5 text-sm text-muted-foreground"
        >
          {isRefreshing
            ? "Updating results…"
            : status === "data" &&
              `Showing ${items.length} of ${pagination?.total} providers`}
        </p>

        {status === "loading" && <SkeletonGrid type="provider" />}

        {status === "error" && (
          <ErrorState
            icon={<RefreshCcw className="h-6 w-6 text-red-500" />}
            title="Failed to load providers"
            message="Check your connection and try again."
            buttonLabel="Retry"
            onRetry={retry}
          />
        )}

        {status === "empty" && (
          <EmptyState
            icon={<Users className="h-7 w-7 text-orange-3" />}
            title="No providers found"
            message="Try a different name or filter."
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
              className={cn(
                "grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3",
                isRefreshing && "opacity-60",
              )}
            >
              {items.map((provider) => (
                <ProviderCard key={provider.id} provider={provider} />
              ))}
            </div>
            {moreFailed && (
              <p role="alert" className="mt-4 text-center text-sm text-red-500">
                Couldn’t load more. Try the button again.
              </p>
            )}
            <LoadMore
              loading={loadingMore}
              onClick={loadMore}
              pagination={pagination}
              color="orange"
            />
          </>
        )}
      </main>
    </div>
  );
}

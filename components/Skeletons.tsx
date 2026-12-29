"use client";

import { Skeleton } from "@/components/ui/skeleton";

type SkeletonGridProps = {
  count?: number;
  type: "transport" | "experince" | "provider" | "topRated";
};

export function TransportCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border">
      <Skeleton className="h-1 w-2/3 rounded-none" />

      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-2.5 w-24" />
            </div>
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="ml-auto size-4 rounded-full" />
          </div>
        </div>

        <Skeleton className="h-4 w-4/5" />

        <div className="flex items-center gap-2">
          <Skeleton className="size-2 rounded-full" />
          <Skeleton className="h-2.5 w-14" />
          <Skeleton className="h-px flex-1" />
          <Skeleton className="size-3 rounded-full" />
          <Skeleton className="h-2.5 w-14" />
        </div>

        <div className="flex gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
        <div className="space-y-2">
          <Skeleton className="h-2.5 w-full" />
          <Skeleton className="h-2.5 w-3/4" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-xl border p-3"
            >
              <Skeleton className="size-4 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-2 w-10" />
                <Skeleton className="h-2.5 w-14" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t pt-4">
          <div className="space-y-2">
            <Skeleton className="h-2 w-16" />
            <Skeleton className="h-7 w-24" />
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function ExperienceCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border">
      <Skeleton className="h-56 w-full rounded-none" />

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="size-5 shrink-0 rounded-full" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
        </div>

        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t pt-4">
          <div className="space-y-2">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="h-6 w-20" />
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function ProviderCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border">
      <Skeleton className="h-32 w-full rounded-none" />

      <div className="relative flex flex-col gap-4 px-5 pb-5 pt-7">
        <Skeleton className="absolute -top-6 left-5 size-12 rounded-2xl border-2 border-background" />

        <div className="mt-2 flex items-start justify-between gap-2">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-2.5 w-full" />
          <Skeleton className="h-2.5 w-4/5" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 rounded-xl" />
          ))}
        </div>

        <Skeleton className="h-9 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function TopRatedCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border">
      <Skeleton className="h-48 w-full rounded-none" />

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>

        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-3/4" />
        </div>

        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>

        <div className="border-t pt-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="size-7 rounded-full" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="space-y-1 text-right">
              <Skeleton className="ml-auto h-2.5 w-8" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        </div>

        <Skeleton className="h-8 w-full rounded-lg" />
      </div>
    </div>
  );
}

const skeletonComponents = {
  transport: TransportCardSkeleton,
  experince: ExperienceCardSkeleton,
  provider: ProviderCardSkeleton,
  topRated: TopRatedCardSkeleton,
} satisfies Record<SkeletonGridProps["type"], React.ComponentType>;

export default function SkeletonGrid({ type, count = 6 }: SkeletonGridProps) {
  const CardSkeleton = skeletonComponents[type];

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 [&_.animate-pulse]:bg-neutral-200 dark:[&_.animate-pulse]:bg-accent">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={`${type}-${i}`} />
      ))}
    </div>
  );
}

"use client";

import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, MotionConfig } from "framer-motion";
import { Star, MapPin, Users, BadgeCheck, ArrowRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { displayMedia, normalizeLocation } from "@/lib/helpers";
import { ProductCardProps } from "@/lib/all-types";

const EASE = [0.22, 1, 0.36, 1] as const;
const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

export function ProductGrid({ products }: { products: ProductCardProps[] }) {
  if (products.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed py-16 text-center text-sm text-muted-foreground">
        No results found. Try changing your search or filters.
      </p>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={GRID}>
        {products.map((product, i) => (
          <motion.div
            key={product.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay: (i % 3) * 0.07, ease: EASE }}
            className="h-full"
          >
            <ProductCard product={product} priority={i < 3} />
          </motion.div>
        ))}
      </div>
    </MotionConfig>
  );
}

export const ProductCard = memo(function ProductCard({
  product,
  detailsUrl,
  priority = false,
}: {
  product: ProductCardProps;
  detailsUrl?: string;
  priority?: boolean;
}) {
  const { cover } = displayMedia(product.media);
  const { to } = normalizeLocation(product.locations || []);

  const href =
    detailsUrl ||
    (product.type === "experience"
      ? `/experiences/${product.id}`
      : `/transport/${product.id}`);

  const location = to?.city && to?.country ? `${to.city}, ${to.country}` : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border box">
      <div className="relative h-52 w-full shrink-0 overflow-hidden bg-muted">
        {cover ? (
          <Image
            src={cover}
            alt={product.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            className="object-cover transition-[filter] duration-300 group-hover:brightness-110"
          />
        ) : (
          <div className="h-full w-full bg-linear-to-br from-[#FF6B35]/15 to-[#FF6B35]/5" />
        )}

        <div className="absolute inset-0 bg-linear-to-t from-black/30 via-black/5 to-transparent" />

        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs tabular-nums text-white">
          <Star
            aria-hidden
            className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400"
          />
          {product.reviews > 0 ? (
            <>
              <span className="font-semibold">
                {Number(product.avgRate).toFixed(1)}
              </span>
              <span className="text-white/70">({product.reviews})</span>
            </>
          ) : (
            <span className="font-semibold">New</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4">
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <h3
              title={product.title}
              className="truncate font-[Georgia,serif] text-base font-bold leading-snug"
            >
              {product.title}
            </h3>
            {product.provider?.isVerified && (
              <BadgeCheck
                role="img"
                aria-label="Verified provider"
                className="h-4.5 w-4.5 shrink-0 text-blue-10"
              />
            )}
          </div>

          <p className="line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
            {product.shortDescription}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 text-xs text-green-1">
            <div className="flex min-w-0 items-center gap-1">
              <MapPin
                aria-hidden
                className="h-3.5 w-3.5 shrink-0 text-orange-3"
              />
              <span className="truncate">{location ?? "Location not set"}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1 tabular-nums">
              <Users aria-hidden className="h-3.5 w-3.5 text-orange-3" />
              <span>
                {product.bookings > 0
                  ? `${product.bookings}+ booked`
                  : "No bookings yet"}
              </span>
            </div>
          </div>

          <Separator />

          <div className="flex items-end justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-xs text-muted-foreground">
                Starting from
              </span>
              <span className="text-xl font-bold tracking-tight tabular-nums">
                <span className="mr-1 text-sm font-semibold text-orange-3">
                  {product.currency}
                </span>
                {Number(product.basePrice).toLocaleString("en-US")}
              </span>
            </div>

            <Link
              href={href}
              className="flex shrink-0 items-center gap-1.5 rounded-md border border-[#FF6B35]/30 bg-[#FF6B35]/5 px-4 py-2 text-xs font-semibold text-orange-3 outline-none transition-colors duration-200"
            >
              Details
              <span className="sr-only"> for {product.title}</span>
              <ArrowRight
                aria-hidden
                className="h-3.5 w-3.5 opacity-50 transition-opacity duration-200 group-hover:opacity-100"
              />
            </Link>
          </div>
        </div>
      </div>

      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-[#FF6B35]/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-has-[a:focus-visible]:opacity-100 group-has-[a:focus-visible]:ring-2"
      />
    </article>
  );
});

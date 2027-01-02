"use client";

import useProduct from "@/hooks/useProduct";
import { MediaGallery } from "./MediaGallery";
import {
  Compass,
  Star,
  AlertCircle,
  Plus,
  CheckCircle2,
  AlertTriangle,
  BusFront,
  RotateCw,
} from "lucide-react";
import ItinerarySection, { ExperienceSections, TransportSections } from "./ProductInfo";
import { ReviewsList } from "./Reviews";
import { VariantList } from "./Variants";
import { MainInfo } from "./MainInfo";
import { ReactNode, useEffect, useState, useTransition } from "react";
import { Loader, MessageSquareText, ShieldCheck, Sparkles } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { useReview } from "@/hooks/useReview";
import { ServiceType } from "@/lib/all-types";
import { usePathname } from "next/navigation";
import Link from "next/link";

type ReviewFormValues = z.infer<typeof reviewSchema>;

const THEME = {
  experience: {
    icon: Compass,
    about: "About this experience",
    tab: "Dates",
    unit: "date",
    cta: "Choose a date",
    text: "text-orange-700 dark:text-orange-400",
    solid:
      "bg-orange-500 text-slate-950 hover:bg-orange-400 focus-visible:outline-orange-500",
    soft: "bg-orange-50 dark:bg-orange-500/10",
    line: "border-orange-500",
  },
  transport: {
    icon: BusFront,
    about: "About this trip",
    tab: "Departures",
    unit: "departure",
    cta: "Choose a departure",
    text: "text-blue-700 dark:text-blue-400",
    solid:
      "bg-blue-600 text-white hover:bg-blue-500 focus-visible:outline-blue-600",
    soft: "bg-blue-50 dark:bg-blue-500/10",
    line: "border-blue-600",
  },
} as const;

function About({ type, children }: { type: ServiceType; children: ReactNode }) {
  const t = THEME[type];
  return (
    <section className={cn("border-l-4 pl-5", t.line)}>
      <h2 className="mb-2 text-xl font-bold tracking-tight">{t.about}</h2>
      <p className="max-w-[70ch] leading-7 text-slate-600 dark:text-slate-300">
        {children}
      </p>
    </section>
  );
}

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

const reviewSchema = z.object({
  rating: z.number().min(1, "Please select a rating").max(5),
  comment: z
    .string()
    .trim()
    .min(10, "Your review must be at least 10 characters long.")
    .max(500, "Your review must be less than 500 characters."),
});

function fmtPrice(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    Number(amount),
  );
}

function DetailsLoader() {
  return (
    <div className="w-full overflow-x-hidden pt-28 pb-20">
      <div
        role="status"
        className="mian-container flex h-dvh flex-col items-center justify-center gap-4"
      >
        <div
          aria-hidden="true"
          className="size-14 rounded-full border-4 border-slate-200 border-t-orange-500 border-b-blue-600 motion-safe:animate-spin dark:border-slate-800 dark:border-t-orange-400 dark:border-b-blue-500"
        />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading listing…
        </p>
      </div>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className={PAGE}>
      <div className="mian-container flex flex-col items-center gap-4 py-24 text-center">
        <AlertCircle className="size-10 text-red-500" />
        <p className="text-lg font-bold">This listing didn’t load</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Check your connection, then try again.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <RotateCw className="size-4" />
          Try again
        </button>
      </div>
    </div>
  );
}

function Trust({ type, provider }: { type: ServiceType; provider: string }) {
  const t = THEME[type];
  return (
    <div className={cn("flex items-start gap-3 rounded-md p-4", t.soft)}>
      <ShieldCheck className={cn("size-5 shrink-0", t.text)} />
      <p className="text-sm leading-6">
        Offered by <span className="font-semibold">{provider}</span>. Bookings
        are protected and managed securely through the platform.
      </p>
    </div>
  );
}

function PriceBlock({
  type,
  price,
  count,
}: {
  type: ServiceType;
  price: string;
  count: number;
}) {
  const t = THEME[type];

  if (count === 0) {
    return (
      <p className={cn("text-sm font-medium", t.text)}>
        No {t.unit}s are open for booking right now.
      </p>
    );
  }

  return (
    <div>
      <p className="text-sm text-muted-foreground">From</p>
      <p className="text-3xl font-black tracking-tight tabular-nums">{price}</p>
      <p className={cn("text-sm font-medium", t.text)}>
        {count} {t.unit}
        {count !== 1 && "s"} available
      </p>
    </div>
  );
}

const PAGE = "w-full overflow-x-clip pt-28 pb-20";

type TabId = "variants" | "reviews";

function ProductContent({
  product,
  experienceDetails,
  reviews,
  transportDetails,
  variants,
}: Omit<ReturnType<typeof useProduct>, "state" | "refetch">) {
  const [tab, setTab] = useState<TabId>("variants");
  if (!product) return null;
  const currentPath = usePathname();
  const reviewPath = `${currentPath}?tab=review`;

  const type = product.type;
  const t = THEME[type];
  const Icon = t.icon;
  const tabs: { id: TabId; label: string }[] = [
    { id: "variants", label: t.tab },
    { id: "reviews", label: "Reviews" },
  ];

  const booking = (
    <div className="scroll-mt-28">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <div role="tablist" className="flex items-center gap-8">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls="product-panel"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              className={cn(
                "-mb-px border-b-4 pb-3 text-lg font-bold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4",
                tab === id
                  ? cn(t.line, t.text)
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "reviews" && (
          <Link
            href={reviewPath}
            className={cn(
              "mb-3 inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition-all duration-200",
              t.line,
              t.text,
              t.soft,
              "hover:brightness-95 dark:hover:brightness-125",
            )}
          >
            <Plus className="size-4" />
            Write a review
          </Link>
        )}
      </div>

      <div
        id="product-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="pt-5"
      >
        {tab === "variants" ? (
          <VariantList variants={variants} providerId={product.provider.id} />
        ) : (
          <ReviewsList reviews={reviews} provider={product.provider} />
        )}
      </div>
    </div>
  );

  const price = (
    <PriceBlock
      type={type}
      price={fmtPrice(product.basePrice, product.currency)}
      count={variants.length}
    />
  );

if (type === "experience") {
  return (
    <div className={PAGE}>
      <div className="mian-container space-y-8">
        <MediaGallery media={product.media} />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr]">
          <div className="min-w-0 space-y-10 lg:col-start-1">
            <MainInfo product={product} exeperinceDetails={experienceDetails} />
            <About type={type}>{product.description}</About>
            <div className="rounded-md border p-6 shadow-sm">{price}</div>
            {experienceDetails && (
              <ExperienceSections exp={experienceDetails} />
            )}
          </div>

          {experienceDetails && (
            <aside className="min-w-0 lg:sticky lg:top-28 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:rounded-lg lg:border lg:px-5 lg:pb-5">
              <ItinerarySection itineraries={experienceDetails.itineraries} />
            </aside>
          )}

          <div className="min-w-0 space-y-10 lg:col-start-1">
            {booking}
            <Trust type={type} provider={product.provider.name} />
          </div>
        </div>
      </div>
    </div>
  );
}

  return (
    <div className={PAGE}>
      <div className="mian-container space-y-10">
        <div className="grid rounded-md md:grid-cols-[1fr_18rem] border">
          <div className="min-w-0 p-6">
            <Icon className={cn("mb-4 size-8", t.text)} />
            <MainInfo product={product} exeperinceDetails={experienceDetails} />
          </div>
          <div className="relative border-t-2 border-dashed p-6 md:border-t-0 md:border-l-2">
            {price}
          </div>
        </div>
        {booking}
        {transportDetails && <TransportSections tr={transportDetails} />}
        <About type={type}>{product.description}</About>
        <MediaGallery media={product.media} />
        <Trust type={type} provider={product.provider.name} />
      </div>
    </div>
  );
}

export function ProductDetails({ productId }: { productId: string }) {
  const {
    product,
    experienceDetails,
    reviews,
    transportDetails,
    variants,
    state,
    refetch,
  } = useProduct(productId);

  if (state === "loading" || state === "idle") return <DetailsLoader />;
  if (state === "error") return <ErrorState onRetry={refetch} />;

  return (
    <ProductContent
      product={product}
      experienceDetails={experienceDetails}
      reviews={reviews}
      transportDetails={transportDetails}
      variants={variants}
    />
  );
}

function StarRating({
  value,
  hovered,
  onChange,
  onHover,
  onLeave,
}: {
  value: number;
  hovered: number;
  onChange: (rating: number) => void;
  onHover: (rating: number) => void;
  onLeave: () => void;
}) {
  const activeValue = hovered || value;

  return (
    <div className="space-y-3">
      <div className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = activeValue >= star;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              onMouseEnter={() => onHover(star)}
              onMouseLeave={onLeave}
              aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
              className="rounded-xl p-1 transition-transform duration-200 hover:scale-110 active:scale-95"
            >
              <Star
                className={cn(
                  "size-7 transition-all duration-200",
                  active
                    ? "fill-yellow-400 text-yellow-400"
                    : "fill-transparent text-muted-foreground/30",
                )}
              />
            </button>
          );
        })}
      </div>

      <p className="text-center text-sm font-medium text-muted-foreground transition-all">
        {activeValue ? RATING_LABELS[activeValue] : "Select a rating"}
      </p>
    </div>
  );
}

export function ReviewProduct({ productId }: { productId: string }) {
  const [hoveredRating, setHoveredRating] = useState(0);
  const [submitState, setSubmitState] = useState<"idle" | "success" | "error">(
    "idle",
  );
  const [submittedRating, setSubmittedRating] = useState(0);
  const [pending, startTransition] = useTransition();
  const { create, error: reviewError } = useReview();

  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
    mode: "onChange",
  });

  const { comment: commentValue, rating: ratingValue } = form.watch();

  useEffect(() => {
    if (reviewError) setSubmitState("error");
  }, [reviewError]);

  function onSubmit(values: ReviewFormValues) {
    startTransition(async () => {
      try {
        await create(productId, values.comment, values.rating);
        setSubmittedRating(values.rating);
        form.reset({ rating: 0, comment: "" });
        setHoveredRating(0);
        setSubmitState("success");
      } catch {
        setSubmitState("error");
      }
    });
  }

  if (submitState === "success") {
    return (
      <div className="h-screen bg-background pt-24 pb-16 flex items-center justify-center">
        <main className="max-w-4xl px-4 md:px-6 mx-auto shrink-0 flex-1">
          <div className="rounded-3xl border bg-card shadow-sm flex flex-col items-center text-center px-6 py-16 gap-5">
            <div className="flex items-center justify-center size-16 rounded-full bg-emerald-50 dark:bg-emerald-950">
              <CheckCircle2 className="size-8 text-emerald-500" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <h2 className="text-xl font-semibold">Review submitted</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Thanks for your feedback — it helps other travellers make better
                decisions.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={cn(
                    "size-5",
                    s <= submittedRating
                      ? "fill-yellow-400 text-yellow-400"
                      : "fill-transparent text-muted-foreground/20",
                  )}
                />
              ))}
              <span className="ml-1 font-medium text-foreground">
                {RATING_LABELS[submittedRating]}
              </span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-16">
      <main className="max-w-4xl px-4 md:px-6 mx-auto">
        {submitState === "error" && (
          <div className="flex items-start gap-2.5 mb-5 px-3 py-2.5 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800">
            <AlertTriangle className="size-5 text-red-500 dark:text-red-400 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-red-800 dark:text-red-300 mb-0.5">
                Submission failed
              </p>
              <p className="text-xs text-red-700 dark:text-red-400 leading-relaxed">
                {reviewError ?? "Something went wrong. Please try again."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubmitState("idle")}
              className="text-red-400 hover:text-red-600 dark:hover:text-red-300 shrink-0 text-xs"
            >
              ✕
            </button>
          </div>
        )}

        <section className="mb-8 rounded-3xl border bg-linear-to-b from-muted/40 to-background p-4 sm:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                <Sparkles className="size-3 text-primary" />
                Verified purchase feedback
              </div>
              <h1 className="text-3xl font-bold tracking-tight">
                Share your experience
              </h1>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Your review helps other shoppers make better decisions and helps
                sellers improve their products.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border bg-card p-4">
                <div className="mb-2 flex items-center whitespace-nowrap gap-2 text-sm font-medium">
                  <MessageSquareText className="size-4 shrink-0 text-primary" />
                  Helpful reviews
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Be honest, specific, and useful.
                </p>
              </div>
              <div className="rounded-2xl border bg-card p-4">
                <div className="mb-2 flex items-center whitespace-nowrap gap-2 text-sm font-medium">
                  <ShieldCheck className="size-4 shrink-0 text-emerald-500" />
                  Trusted feedback
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Reviews are tied to the purchase context.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-8">
          <section className="rounded-3xl border bg-card shadow-sm">
            <div className="border-b p-4 sm:p-6">
              <h2 className="text-lg font-semibold">Write a review</h2>
              <p className="text-sm text-muted-foreground">
                Rate the product and tell others what stood out.
              </p>
            </div>

            <div className="p-4 sm:p-6">
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="rating"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          Your rating
                        </FormLabel>
                        <FormControl>
                          <StarRating
                            value={field.value}
                            hovered={hoveredRating}
                            onChange={field.onChange}
                            onHover={setHoveredRating}
                            onLeave={() => setHoveredRating(0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Separator />

                  <FormField
                    control={form.control}
                    name="comment"
                    render={({ field }) => (
                      <FormItem>
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <FormLabel className="text-sm font-medium">
                            Your review
                          </FormLabel>
                          <span className="text-xs text-muted-foreground">
                            {commentValue.length}/500
                          </span>
                        </div>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="What did you like? What could be better? Mention quality, delivery, packaging, or overall value."
                            className="min-h-20 resize-none rounded-xl bg-background"
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Tip: the most helpful reviews mention quality, fit,
                          delivery, or customer support.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-xs text-muted-foreground">
                      {ratingValue > 0 ? (
                        <span>
                          You selected{" "}
                          <span className="font-medium text-foreground">
                            {ratingValue} star{ratingValue > 1 ? "s" : ""}
                          </span>
                          .
                        </span>
                      ) : (
                        <span>Select a star rating to continue.</span>
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={pending}
                      className="cursor-pointer px-6"
                    >
                      {pending ? (
                        <>
                          <Loader className="size-4 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4" />
                          Submit
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

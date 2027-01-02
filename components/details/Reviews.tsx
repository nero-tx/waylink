import { ProductReview, Provider } from "@/lib/all-types";
import { cn, timeAgo } from "@/lib/utils";
import { BadgeCheck, MessageSquareOff, Star } from "lucide-react";
import { initials } from "@/lib/helpers";

type StarDisplayProps = {
  rating: number;
  palette?: {
    star: string;
    starEmpty: string;
  };
  max?: number;
  className?: string;
};

type Shortprovider = Pick<Provider, "id" | "name" | "logo" | "isVerified">;

const defaultPalette = {
  star: "fill-amber-400 text-amber-400",
  starEmpty: "text-muted-foreground/30",
};

export function StarDisplay({
  rating,
  palette = defaultPalette,
  max = 5,
  className,
}: StarDisplayProps) {
  const roundedRating = Math.round(rating);

  return (
    <span className={cn("flex items-center gap-0.5", className)}>
      {Array.from({ length: max }, (_, i) => {
        const starNumber = i + 1;
        const filled = starNumber <= roundedRating;

        return (
          <Star
            key={starNumber}
            className={cn(
              "size-3.5 shrink-0",
              filled ? palette.star : palette.starEmpty,
            )}
          />
        );
      })}
    </span>
  );
}

function Avatar({ text, url }: { text: string; url?: string | null }) {
  if (url) {
    return (
      <img
        src={url}
        alt={text}
        className="w-10 h-10 rounded-full object-cover"
      />
    );
  }
  return (
    <div className="flex size-10 items-center justify-center rounded-full bg-blue-100 text-sm font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
      {initials(text)}
    </div>
  );
}

function ReviewCard({
  review,
  provider,
}: {
  review: ProductReview;
  provider: Shortprovider;
}) {
  const hasReply = Boolean(review.providerResponse);

  return (
    <article className="px-4 py-4">
      <div className="flex gap-3">
        <div className="flex w-10 shrink-0 flex-col items-center">
          <Avatar url={review.user.image} text={review.user.name} />
          {hasReply && (
            <span aria-hidden="true" className="relative mt-2 w-full flex-1">
              <span className="absolute top-0 -bottom-5 left-4.75 w-9.25 rounded-bl-2xl border-b-2 border-l-2 border-muted" />
            </span>
          )}
        </div>

        <div className={cn("min-w-0 flex-1", hasReply && "pb-4")}>
          <div className="flex items-center gap-1 text-[15px]">
            <span className="truncate font-bold">{review.user.name}</span>
            {review.isVerified && (
              <BadgeCheck
                role="img"
                aria-label="Verified"
                className="size-4 shrink-0 fill-blue-500 text-white dark:text-slate-950"
              />
            )}
            <span className="shrink-0 text-slate-500">
              · {timeAgo(review.createdAt)}
            </span>
          </div>

          <StarDisplay rating={review.rating} className="mt-0.5" />

          {review.comment && (
            <p className="mt-2 text-[15px] leading-6 whitespace-pre-line wrap-break-word">
              {review.comment}
            </p>
          )}
        </div>
      </div>

      {hasReply && (
        <div className="flex gap-3 pl-14 pt-1">
          <div className="flex w-10 shrink-0 justify-center">
            <Avatar url={provider.logo} text={provider.name} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              <div className="flex items-center gap-1 text-[15px]">
                <span className="font-bold">{provider.name}</span>
                {provider.isVerified && (
                  <BadgeCheck
                    role="img"
                    aria-label="Verified"
                    className="size-4 shrink-0 fill-blue-500 text-white dark:text-slate-950"
                  />
                )}
                {review.respondedAt && (
                  <span className="text-slate-500">
                    {" "}
                    · {timeAgo(review.respondedAt)}
                  </span>
                )}
              </div>
            </p>
            <p className="mt-1 text-sm leading-6 whitespace-pre-line wrap-break-word">
              {review.providerResponse}
            </p>
          </div>
        </div>
      )}
    </article>
  );
}

export function ReviewsList({
  reviews,
  provider,
}: {
  reviews: ProductReview[];
  provider: Shortprovider;
}) {
  if (!reviews.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/50 px-4 py-6 text-center">
        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-muted">
          <MessageSquareOff className="size-5 text-muted-foreground" />
        </div>

        <p className="text-sm font-medium">No reviews yet</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Be the first to share your experience.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-2">
      <div className="divide-y overflow-hidden divide-border/50">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} provider={provider} />
        ))}
      </div>
    </div>
  );
}

import { StarRating } from "@/components/product/star-rating";
import { formatDate } from "@/lib/utils";
import type { Review } from "@/types";

/** Renders a list of customer reviews with star ratings. */
export function ReviewsList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return (
      <p className="py-6 text-base text-muted-foreground">
        No reviews yet. Be the first to share your thoughts.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {reviews.map((review) => (
        <li key={review.$id} className="py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StarRating value={review.rating} size="md" />
            <span className="text-sm text-muted-foreground">{formatDate(review.$createdAt)}</span>
          </div>
          {review.title && <p className="mt-2 text-lg font-semibold">{review.title}</p>}
          <p className="mt-1 text-base leading-relaxed text-foreground">{review.body}</p>
          <p className="mt-2 text-sm font-medium text-muted-foreground">- {review.userName}</p>
        </li>
      ))}
    </ul>
  );
}

"use client";

import { useState } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { formatDate } from "@/lib/utils";
import { StarRating } from "@/components/product/star-rating";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import type { Review } from "@/types";

export interface AdminReviewRow extends Review {
  productName: string;
  productSlug: string;
}

export function ReviewsTable({
  initialReviews,
  live,
}: {
  initialReviews: AdminReviewRow[];
  live: boolean;
}) {
  const [reviews, setReviews] = useState<AdminReviewRow[]>(initialReviews);
  const [target, setTarget] = useState<AdminReviewRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!target) return;
    if (!live) {
      toast.error("Moderation is not available in demo mode.");
      setTarget(null);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/reviews/${target.$id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Could not delete review");
        return;
      }
      setReviews((prev) => prev.filter((r) => r.$id !== target.$id));
      toast.success("Review deleted");
      setTarget(null);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  if (reviews.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-base text-muted-foreground">
          No reviews yet.
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <ul className="space-y-4">
        {reviews.map((review) => (
          <li key={review.$id}>
            <Card>
              <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StarRating value={review.rating} size="sm" />
                    <span className="text-sm text-muted-foreground">
                      {formatDate(review.$createdAt)}
                    </span>
                  </div>
                  <p className="text-base font-medium text-foreground">
                    {review.productName}
                  </p>
                  {review.title && (
                    <p className="text-base font-semibold">{review.title}</p>
                  )}
                  <p className="whitespace-pre-line text-base text-muted-foreground">
                    {review.body}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    by {review.userName}
                  </p>
                </div>

                <Button
                  variant="destructive"
                  size="lg"
                  className="shrink-0"
                  onClick={() => setTarget(review)}
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                  Delete
                </Button>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <Dialog open={target !== null} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this review?</DialogTitle>
            <DialogDescription>
              This permanently removes the review
              {target ? ` for "${target.productName}"` : ""} and updates the
              product&apos;s rating. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" size="lg" disabled={deleting}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              size="lg"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
              Delete review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { account } from "@/lib/appwrite/client";
import { useAuthModal } from "@/features/auth/auth-modal-context";
import { reviewSchema, type ReviewInput } from "@/lib/validations";

interface ReviewFormProps {
  productId: string;
  /** Called after a review is successfully submitted. */
  onSubmitted?: () => void | Promise<void>;
}

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function ReviewForm({ productId, onSubmitted }: ReviewFormProps) {
  const { openLogin } = useAuthModal();
  const [hover, setHover] = React.useState(0);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReviewInput>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, title: "", body: "" },
  });

  // Register rating as a controlled field driven by the star buttons.
  React.useEffect(() => {
    register("rating");
  }, [register]);

  const rating = watch("rating");

  const onSubmit = handleSubmit(async (values) => {
    let jwt: string;
    try {
      ({ jwt } = await account.createJWT());
    } catch {
      openLogin();
      toast.error("Please log in to write a review.");
      return;
    }

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${jwt}`,
        },
        body: JSON.stringify({
          productId,
          rating: values.rating,
          title: values.title,
          body: values.body,
        }),
      });

      if (res.ok) {
        toast.success("Thank you! Your review has been posted.");
        reset({ rating: 0, title: "", body: "" });
        setHover(0);
        await onSubmitted?.();
        return;
      }

      if (res.status === 401) {
        openLogin();
        toast.error("Please log in to write a review.");
        return;
      }
      if (res.status === 403) {
        toast.error("Only verified buyers can review this product.");
        return;
      }
      toast.error("Could not post your review. Please try again.");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="review-rating">Your rating</Label>
        <div
          id="review-rating"
          className="flex items-center gap-2"
          role="radiogroup"
          aria-label="Rating out of 5 stars"
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= (hover || rating);
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`${star} star${star > 1 ? "s" : ""}`}
                onMouseEnter={() => setHover(star)}
                onMouseLeave={() => setHover(0)}
                onFocus={() => setHover(star)}
                onBlur={() => setHover(0)}
                onClick={() =>
                  setValue("rating", star, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                className="tap-target rounded-md p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star
                  className={cn(
                    "size-8",
                    active ? "fill-gold text-gold" : "fill-muted text-muted",
                  )}
                />
              </button>
            );
          })}
          {(hover || rating) > 0 && (
            <span className="ml-1 text-base text-muted-foreground">
              {RATING_LABELS[hover || rating]}
            </span>
          )}
        </div>
        {errors.rating && (
          <p className="text-base text-destructive">{errors.rating.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="review-title">Title (optional)</Label>
        <Input
          id="review-title"
          placeholder="Sum up your experience"
          maxLength={120}
          {...register("title")}
        />
        {errors.title && (
          <p className="text-base text-destructive">{errors.title.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="review-body">Your review</Label>
        <Textarea
          id="review-body"
          placeholder="What did you like about the fit, fabric and quality?"
          rows={4}
          maxLength={1000}
          {...register("body")}
        />
        {errors.body && (
          <p className="text-base text-destructive">{errors.body.message}</p>
        )}
      </div>

      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />} Post review
      </Button>
    </form>
  );
}

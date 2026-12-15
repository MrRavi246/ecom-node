"use client";

import { useEffect, useState, type FormEvent } from "react";

type Props = {
  productId: number;
  averageRating?: number;
  totalReviews: number;
  reviews: {
    id: number;
    userName: string;
    rating: number;
    title: string | null;
    comment: string;
    createdAt: string | null;
  }[];
};

export function ReviewSubmission({ productId, averageRating = 4.9, reviews, totalReviews }: Props) {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [visibleReviews, setVisibleReviews] = useState(reviews);
  const [page, setPage] = useState(2);
  const [hasMore, setHasMore] = useState(reviews.length > 0 && reviews.length < totalReviews);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch("/api/storefront/session", {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load session state");
        return (await response.json()) as { loggedIn: boolean };
      })
      .then((status) => {
        if (active) setLoggedIn(status.loggedIn);
      })
      .catch(() => {
        if (active) setLoggedIn(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      productId,
      rating: Number(formData.get("rating")),
      title: String(formData.get("title") ?? ""),
      comment: String(formData.get("comment") ?? ""),
    };

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status === 401) {
        setMessage("Please sign in before submitting a review.");
        return;
      }
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setMessage(result.error ?? "Your review could not be submitted.");
        return;
      }
      form.reset();
      setMessage("Thank you. Your review has been submitted.");
    } catch {
      setMessage("Could not submit your review. Please try again.");
    }
  }

  async function loadMoreReviews() {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/reviews?productId=${productId}&page=${page}`,
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error("Unable to load more reviews");
      const result = (await response.json()) as {
        reviews: Props["reviews"];
        hasMore: boolean;
      };
      setVisibleReviews((current) => [...current, ...result.reviews]);
      setHasMore(result.hasMore);
      setPage((current) => current + 1);
    } catch {
      setMessage("Could not load additional reviews.");
    } finally {
      setLoading(false);
    }
  }

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: visibleReviews.filter((r) => Math.round(r.rating) === star).length,
  }));
  const countDenominator = Math.max(visibleReviews.length, 1);

  return (
    <>
      <div className="reviews-summary-card">
        <div className="summary-score-box">
          <div className="big-score">
            {(averageRating || 4.9).toFixed(2)} <span className="out-of">out of 5</span>
          </div>
          <div className="summary-stars" aria-hidden="true">
            ★★★★★
          </div>
          <p className="count-note">Based on {totalReviews} reviews</p>
        </div>
        <div className="summary-bars-box" aria-label="Rating breakdown">
          {ratingCounts.map(({ star, count }) => {
            const pct = visibleReviews.length > 0 ? Math.round((count / countDenominator) * 100) : 0;
            return (
              <div className="rating-bar-row" key={star}>
                <span className="bar-label">{star} ★</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="bar-count">{count}</span>
              </div>
            );
          })}
        </div>
        <div className="summary-cta-box">
          {loggedIn ? (
            <a className="btn-write-review" href="#write-review-form">
              Write a review
            </a>
          ) : (
            <a className="btn-write-review" href="/login">
              Sign in to review
            </a>
          )}
        </div>
      </div>

      {loggedIn && (
        <form
          className="review-submission-form"
          id="write-review-form"
          onSubmit={submitReview}
        >
          <h3>Write a Customer Review</h3>
          <label>
            Your rating
            <select name="rating" required defaultValue="5">
              <option value="5">★★★★★ - Excellent</option>
              <option value="4">★★★★☆ - Very Good</option>
              <option value="3">★★★☆☆ - Average</option>
              <option value="2">★★☆☆☆ - Poor</option>
              <option value="1">★☆☆☆☆ - Terrible</option>
            </select>
          </label>
          <label>
            Review headline
            <input name="title" maxLength={255} placeholder="A short summary" />
          </label>
          <label>
            Detailed review
            <textarea
              name="comment"
              rows={4}
              minLength={5}
              maxLength={4000}
              required
              placeholder="Share your experience with this product"
            />
          </label>
          <button type="submit" className="btn-card-buy">
            Submit Review
          </button>
        </form>
      )}

      {message && (
        <p className="storefront-form-message" role="status">
          {message}
        </p>
      )}

      <div className="product-review-list">
        {visibleReviews.map((review) => (
          <article className="product-review-card" key={review.id}>
            <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
              {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
            </div>
            {review.title && <h3>{review.title}</h3>}
            <p>{review.comment}</p>
            <p className="review-byline">
              {review.userName}
              {review.createdAt
                ? ` · ${new Date(review.createdAt).toLocaleDateString("en-IN")}`
                : ""}
            </p>
          </article>
        ))}
        {!visibleReviews.length && (
          <p className="storefront-empty-state">No reviews yet. Be the first to share yours.</p>
        )}
      </div>
      {visibleReviews.length > 0 && hasMore && (
        <button
          type="button"
          className="btn-review-more"
          onClick={loadMoreReviews}
          disabled={loading}
        >
          {loading ? "Loading..." : "Load more reviews"}
        </button>
      )}
    </>
  );
}


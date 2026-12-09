"use client";

import { useEffect, useState, type FormEvent } from "react";

type Props = {
  productId: number;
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

export function ReviewSubmission({ productId, reviews, totalReviews }: Props) {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");
  const [visibleReviews, setVisibleReviews] = useState(reviews);
  const [page, setPage] = useState(2);
  const [hasMore, setHasMore] = useState(reviews.length < totalReviews);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/storefront/session", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load session state");
        return (await response.json()) as { loggedIn: boolean };
      })
      .then((status) => setLoggedIn(status.loggedIn))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setLoggedIn(false);
        }
      });
    return () => controller.abort();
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

  return (
    <>
      <div className="reviews-summary-card">
        <div className="summary-score-box">
          <div className="big-score">{totalReviews}</div>
          <p className="count-note">Customer reviews</p>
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
      {hasMore && (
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


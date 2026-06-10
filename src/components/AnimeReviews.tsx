import Image from "next/image";
import type { AnimeReview } from "@/lib/tmdb";

interface AnimeReviewsProps {
  reviews: AnimeReview[];
}

export default function AnimeReviews({ reviews }: AnimeReviewsProps) {
  if (reviews.length === 0) return null;

  return (
    <section className="bg-white/60 dark:bg-navy/50 backdrop-blur rounded-2xl p-6 card-glow">
      <h2 className="font-bold text-navy dark:text-gray-100 mb-5 flex items-center gap-2">
        <span className="w-1 h-6 bg-gold rounded-full" />
        Avis TMDB ({reviews.length})
      </h2>
      <div className="space-y-5">
        {reviews.map((review) => (
          <article
            key={review.id}
            className="border border-sky/20 dark:border-sky/15 rounded-xl p-4 bg-white/80 dark:bg-navy/40"
          >
            <div className="flex items-start gap-3 mb-3">
              {review.avatar ? (
                <Image
                  src={review.avatar}
                  alt={review.author}
                  width={40}
                  height={40}
                  className="rounded-full shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-sky/20 flex items-center justify-center text-navy/50 text-sm font-bold shrink-0">
                  {review.author.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-navy dark:text-gray-100">{review.author}</span>
                  {review.rating != null && review.rating > 0 && (
                    <span className="text-xs font-bold text-gold bg-gold/15 px-2 py-0.5 rounded-lg">
                      ★ {review.rating}/10
                    </span>
                  )}
                </div>
                <time
                  dateTime={review.createdAt}
                  className="text-xs text-navy/40"
                >
                  {new Date(review.createdAt).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </time>
              </div>
            </div>
            <div
              className="text-navy/70 dark:text-gray-300 text-sm leading-relaxed [&>p]:mb-2 [&>p:last-child]:mb-0"
              dangerouslySetInnerHTML={{ __html: review.content }}
            />
            <a
              href={review.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-3 text-xs text-sky hover:text-navy dark:hover:text-gray-100 transition-colors"
            >
              Voir sur TMDB →
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import ProfileAvatar from "@/components/ProfileAvatar";
import type { EminaReviewData } from "@/lib/emina-reviews";

interface EminaReviewsSectionProps {
  animeId: number;
  initialData: EminaReviewData;
}

export default function EminaReviewsSection({
  animeId,
  initialData,
}: EminaReviewsSectionProps) {
  const [data, setData] = useState(initialData);
  const [rating, setRating] = useState(initialData.userReview?.rating ?? 0);
  const [comment, setComment] = useState(initialData.userReview?.comment ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1 || rating > 10) {
      setError("Veuillez sélectionner une note entre 1 et 10.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/anime/${animeId}/emina-reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error || "Erreur lors de l'enregistrement.");
        return;
      }
      setData(result);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Supprimer votre note et commentaire ?")) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/anime/${animeId}/emina-reviews`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error || "Erreur lors de la suppression.");
        return;
      }
      setData(result);
      setRating(0);
      setComment("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="bg-white/60 dark:bg-navy/50 backdrop-blur rounded-2xl p-6 card-glow">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <h2 className="font-bold text-navy dark:text-gray-100 flex items-center gap-2">
          <span className="w-1 h-6 bg-sky rounded-full" />
          Notes Emina
          {data.count > 0 && (
            <span className="text-sm font-normal text-navy/40 dark:text-gray-500">
              ({data.count} avis)
            </span>
          )}
        </h2>
        {data.averageRating != null && (
          <div className="flex items-center gap-2 bg-sky/15 px-4 py-2 rounded-xl">
            <span className="text-2xl font-black text-navy dark:text-gray-100">
              ★ {data.averageRating}
            </span>
            <span className="text-xs text-navy/50 dark:text-gray-400">/10 · moyenne Emina</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mb-6 p-4 rounded-xl border border-sky/20 dark:border-sky/15 bg-white/80 dark:bg-navy/40 space-y-4">
        <p className="text-sm font-semibold text-navy dark:text-gray-100">
          {data.userReview ? "Modifier votre avis" : "Donner votre avis"}
        </p>

        <div>
          <label className="text-xs font-medium text-navy/50 dark:text-gray-400 mb-2 block">
            Votre note
          </label>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${
                  value <= rating
                    ? "bg-gold text-navy scale-105"
                    : "bg-sky/10 text-navy/40 dark:text-gray-500 hover:bg-sky/20 dark:hover:bg-sky/15"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="emina-comment" className="text-xs font-medium text-navy/50 dark:text-gray-400 mb-2 block">
            Commentaire (optionnel)
          </label>
          <textarea
            id="emina-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Partagez votre avis avec la communauté Emina..."
            rows={3}
            maxLength={2000}
            className="w-full px-4 py-3 rounded-xl border border-sky/30 dark:border-sky/20 bg-white dark:bg-navy/50 text-navy dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 resize-none"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary px-5 py-2 rounded-xl text-sm disabled:opacity-50"
          >
            {loading ? "Enregistrement…" : data.userReview ? "Mettre à jour" : "Publier"}
          </button>
          {data.userReview && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              className="px-5 py-2 rounded-xl text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
            >
              Supprimer
            </button>
          )}
        </div>
      </form>

      {data.reviews.length === 0 ? (
        <p className="text-center text-navy/40 dark:text-gray-500 text-sm py-4">
          Aucun avis Emina pour le moment. Soyez le premier !
        </p>
      ) : (
        <div className="space-y-4">
          {data.reviews.map((review) => (
            <article
              key={review.id}
              className="border border-sky/20 dark:border-sky/15 rounded-xl p-4 bg-white/80 dark:bg-navy/40"
            >
              <div className="flex items-start gap-3 mb-2">
                <ProfileAvatar
                  src={review.user.image}
                  name={review.user.name}
                  size={40}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-navy dark:text-gray-100">{review.user.name}</span>
                    <span className="text-xs font-bold text-sky bg-sky/15 px-2 py-0.5 rounded-lg">
                      ★ {review.rating}/10
                    </span>
                  </div>
                  <time
                    dateTime={review.createdAt}
                    className="text-xs text-navy/40 dark:text-gray-500"
                  >
                    {new Date(review.createdAt).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>
                </div>
              </div>
              {review.comment && (
                <p className="text-navy/70 dark:text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                  {review.comment}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

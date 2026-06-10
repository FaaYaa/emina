"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnimeEpisode, AnimeSeasonSummary } from "@/lib/tmdb";
import { computeListCategoryFromProgress } from "@/lib/list-category-from-progress";
import { episodeKey, type WatchedEpisodeRef } from "@/lib/watch-progress-types";
import { useListCategory } from "@/components/ListCategoryProvider";

const LIST_LABELS: Record<string, string> = {
  watching: "En cours",
  completed: "Terminé",
};

const EPISODES_PER_PAGE = 24;
const COMPACT_EPISODE_THRESHOLD = 16;
const SEASONS_SCROLL_THRESHOLD = 5;
const COLLAPSE_ALL_THRESHOLD = 50;

interface EpisodeProgressSectionProps {
  animeId: number;
  seasons: AnimeSeasonSummary[];
  initialWatched: WatchedEpisodeRef[];
}

function getInitialEpisodePage(
  episodes: AnimeEpisode[],
  watchedSet: Set<string>,
  seasonNumber: number
) {
  const firstUnwatchedIndex = episodes.findIndex(
    (episode) => !watchedSet.has(episodeKey(seasonNumber, episode.episodeNumber))
  );
  if (firstUnwatchedIndex === -1) return 0;
  return Math.floor(firstUnwatchedIndex / EPISODES_PER_PAGE);
}

function seasonLabel(season: AnimeSeasonSummary) {
  return season.seasonNumber === 0 ? season.name : `Saison ${season.seasonNumber}`;
}

export default function EpisodeProgressSection({
  animeId,
  seasons,
  initialWatched,
}: EpisodeProgressSectionProps) {
  const { listCategory, setListCategory } = useListCategory();
  const totalEpisodes = seasons.reduce((sum, season) => sum + season.episodeCount, 0);

  const [watched, setWatched] = useState(initialWatched);
  const [expandedSeason, setExpandedSeason] = useState<number | null>(() => {
    if (totalEpisodes > COLLAPSE_ALL_THRESHOLD || seasons.length > 4) return null;
    return seasons.find((season) => season.seasonNumber > 0)?.seasonNumber ?? seasons[0]?.seasonNumber ?? null;
  });
  const [episodesBySeason, setEpisodesBySeason] = useState<Record<number, AnimeEpisode[]>>({});
  const [episodePageBySeason, setEpisodePageBySeason] = useState<Record<number, number>>({});
  const [loadingSeason, setLoadingSeason] = useState<number | null>(null);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);
  const [pendingScrollSeason, setPendingScrollSeason] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const seasonsContainerRef = useRef<HTMLDivElement>(null);
  const seasonRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const watchedSet = useMemo(
    () => new Set(watched.map((item) => episodeKey(item.season, item.episode))),
    [watched]
  );

  const watchedCount = watched.length;
  const progressListCategory =
    listCategory === "watching" || listCategory === "completed" ? listCategory : null;
  const manySeasons = seasons.length > SEASONS_SCROLL_THRESHOLD;
  const showSeasonJump = seasons.length >= 3;

  const scrollToSeason = useCallback((seasonNumber: number) => {
    const seasonEl = seasonRefs.current[seasonNumber];
    const container = seasonsContainerRef.current;

    if (seasonEl && container) {
      const containerTop = container.getBoundingClientRect().top;
      const seasonTop = seasonEl.getBoundingClientRect().top;
      container.scrollTo({
        top: seasonTop - containerTop + container.scrollTop - 8,
        behavior: "smooth",
      });
      return;
    }

    seasonEl?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const loadSeasonEpisodes = useCallback(
    async (seasonNumber: number) => {
      if (episodesBySeason[seasonNumber]) return episodesBySeason[seasonNumber];

      setLoadingSeason(seasonNumber);
      try {
        const res = await fetch(`/api/anime/${animeId}/seasons/${seasonNumber}`);
        const data = await res.json();
        if (res.ok) {
          setEpisodesBySeason((current) => ({
            ...current,
            [seasonNumber]: data.episodes,
          }));
          return data.episodes as AnimeEpisode[];
        }
      } finally {
        setLoadingSeason(null);
      }
      return [];
    },
    [animeId, episodesBySeason]
  );

  useEffect(() => {
    if (expandedSeason === null) return;
    const episodes = episodesBySeason[expandedSeason];
    if (!episodes?.length || episodePageBySeason[expandedSeason] !== undefined) return;

    setEpisodePageBySeason((current) => ({
      ...current,
      [expandedSeason]: getInitialEpisodePage(episodes, watchedSet, expandedSeason),
    }));
  }, [expandedSeason, episodesBySeason, episodePageBySeason, watchedSet]);

  useEffect(() => {
    if (pendingScrollSeason === null) return;
    if (expandedSeason !== pendingScrollSeason) return;
    if (loadingSeason === pendingScrollSeason) return;

    scrollToSeason(pendingScrollSeason);
    setPendingScrollSeason(null);
  }, [pendingScrollSeason, expandedSeason, loadingSeason, episodesBySeason, scrollToSeason]);

  function applyWatchUpdate(data: { watched: WatchedEpisodeRef[]; listCategory?: string | null }) {
    setWatched(data.watched);

    if (data.listCategory === "watching" || data.listCategory === "completed") {
      setListCategory(data.listCategory);
      return;
    }

    if (data.listCategory === null) {
      setListCategory(null);
      return;
    }

    setListCategory(computeListCategoryFromProgress(data.watched, seasons));
  }

  function previewWatchUpdate(nextWatched: WatchedEpisodeRef[]) {
    setWatched(nextWatched);
    setListCategory(computeListCategoryFromProgress(nextWatched, seasons));
  }

  async function toggleEpisode(season: number, episode: number, nextWatched: boolean) {
    const key = episodeKey(season, episode);
    setUpdatingKey(key);

    const previousWatched = watched;
    const optimisticWatched = nextWatched
      ? [...watched.filter((item) => episodeKey(item.season, item.episode) !== key), { season, episode }]
      : watched.filter((item) => episodeKey(item.season, item.episode) !== key);
    previewWatchUpdate(optimisticWatched);

    try {
      const res = await fetch(`/api/anime/${animeId}/watch-progress`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ season, episode, watched: nextWatched }),
      });
      const data = await res.json();
      if (res.ok) {
        applyWatchUpdate(data);
      } else {
        previewWatchUpdate(previousWatched);
      }
    } finally {
      setUpdatingKey(null);
    }
  }

  async function toggleSeason(season: AnimeSeasonSummary, markWatched: boolean) {
    setUpdatingKey(`season-${season.seasonNumber}`);

    const previousWatched = watched;
    const loadedEpisodes = episodesBySeason[season.seasonNumber] ?? [];
    const episodeNumbers =
      loadedEpisodes.length > 0
        ? loadedEpisodes.map((episode) => episode.episodeNumber)
        : Array.from({ length: season.episodeCount }, (_, index) => index + 1);

    const optimisticWatched = markWatched
      ? [
          ...watched.filter((item) => item.season !== season.seasonNumber),
          ...episodeNumbers.map((episode) => ({ season: season.seasonNumber, episode })),
        ]
      : watched.filter((item) => item.season !== season.seasonNumber);
    previewWatchUpdate(optimisticWatched);

    try {
      const res = await fetch(`/api/anime/${animeId}/watch-progress`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "season",
          season: season.seasonNumber,
          watched: markWatched,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        applyWatchUpdate(data);
        if (expandedSeason === season.seasonNumber) {
          await loadSeasonEpisodes(season.seasonNumber);
        }
      } else {
        previewWatchUpdate(previousWatched);
      }
    } finally {
      setUpdatingKey(null);
    }
  }

  async function goToSeason(seasonNumber: number) {
    setExpandedSeason(seasonNumber);
    setPendingScrollSeason(seasonNumber);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    await loadSeasonEpisodes(seasonNumber);
  }

  async function handleExpand(seasonNumber: number) {
    const next = expandedSeason === seasonNumber ? null : seasonNumber;
    setExpandedSeason(next);
    if (next !== null) {
      await loadSeasonEpisodes(seasonNumber);
    }
  }

  function setEpisodePage(seasonNumber: number, page: number) {
    setEpisodePageBySeason((current) => ({ ...current, [seasonNumber]: page }));
  }

  if (seasons.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="bg-white/60 dark:bg-navy/50 backdrop-blur rounded-2xl p-6 card-glow"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="font-bold text-navy dark:text-gray-100 flex items-center gap-2">
            <span className="w-1 h-6 bg-sky rounded-full" />
            Progression
          </h2>
          <p className="text-sm text-navy/50 dark:text-gray-400 mt-1">
            {watchedCount} sur {totalEpisodes} épisode{totalEpisodes > 1 ? "s" : ""} vu
            {watchedCount > 1 ? "s" : ""}
            {progressListCategory && (
              <span className="ml-2 inline-flex px-2 py-0.5 rounded-lg bg-sky/15 text-navy dark:text-gray-200 text-xs font-semibold">
                · {LIST_LABELS[progressListCategory]}
              </span>
            )}
          </p>
        </div>
        {totalEpisodes > 0 && (
          <div className="w-full sm:w-48 h-2 rounded-full bg-sky/15 overflow-hidden">
            <div
              className="h-full bg-gold rounded-full transition-all duration-300"
              style={{ width: `${Math.round((watchedCount / totalEpisodes) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {showSeasonJump && (
        <div className="mb-4">
          <label className="text-xs font-medium text-navy/50 dark:text-gray-400 mb-1 block">
            Aller à une saison
          </label>
          <select
            value={expandedSeason ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "") {
                setExpandedSeason(null);
                setPendingScrollSeason(null);
                return;
              }
              goToSeason(Number(value));
            }}
            className="w-full px-3 py-2 rounded-lg border border-sky/30 dark:border-sky/20 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 bg-white dark:bg-navy/50 dark:text-gray-100"
          >
            <option value="">Choisir une saison...</option>
            {seasons.map((season) => (
              <option key={season.seasonNumber} value={season.seasonNumber}>
                {seasonLabel(season)} ({season.episodeCount} ép.)
              </option>
            ))}
          </select>
        </div>
      )}

      <div
        ref={seasonsContainerRef}
        className={`space-y-3 ${manySeasons ? "max-h-80 overflow-y-auto scrollbar-thin pr-1" : ""}`}
      >
        {seasons.map((season) => {
          const seasonWatched = watched.filter((item) => item.season === season.seasonNumber).length;
          const isExpanded = expandedSeason === season.seasonNumber;
          const episodes = episodesBySeason[season.seasonNumber] ?? [];
          const allSeasonWatched =
            season.episodeCount > 0 && seasonWatched >= season.episodeCount;
          const useCompactEpisodes = season.episodeCount > COMPACT_EPISODE_THRESHOLD;
          const currentPage = episodePageBySeason[season.seasonNumber] ?? 0;
          const totalPages = Math.max(1, Math.ceil(episodes.length / EPISODES_PER_PAGE));
          const safePage = Math.min(currentPage, totalPages - 1);
          const pageEpisodes = episodes.slice(
            safePage * EPISODES_PER_PAGE,
            (safePage + 1) * EPISODES_PER_PAGE
          );
          const showPagination = episodes.length > EPISODES_PER_PAGE;

          return (
            <div
              key={season.seasonNumber}
              ref={(element) => {
                seasonRefs.current[season.seasonNumber] = element;
              }}
              className={`rounded-xl border overflow-hidden bg-white/70 dark:bg-navy/40 transition-shadow ${
                isExpanded
                  ? "border-gold/40 ring-2 ring-gold/20"
                  : "border-sky/15 dark:border-sky/20"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4">
                <button
                  type="button"
                  onClick={() => handleExpand(season.seasonNumber)}
                  className="flex-1 flex items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-navy dark:text-gray-100">
                      {seasonLabel(season)}
                    </p>
                    {season.seasonNumber !== 0 &&
                      season.name !== `Season ${season.seasonNumber}` && (
                        <p className="text-xs text-navy/50 dark:text-gray-400 mt-0.5 truncate">
                          {season.name}
                        </p>
                      )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:block w-16 h-1.5 rounded-full bg-sky/15 overflow-hidden">
                      <div
                        className="h-full bg-gold rounded-full transition-all"
                        style={{
                          width: `${season.episodeCount > 0 ? Math.round((seasonWatched / season.episodeCount) * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-xs font-medium text-navy/50 dark:text-gray-400">
                      {seasonWatched}/{season.episodeCount}
                    </span>
                    <span className="text-navy/40 dark:text-gray-500">{isExpanded ? "▾" : "▸"}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleSeason(season, !allSeasonWatched)}
                  disabled={updatingKey === `season-${season.seasonNumber}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky/10 dark:bg-sky/15 text-navy dark:text-gray-200 hover:bg-sky/20 transition-colors disabled:opacity-50 shrink-0"
                >
                  {updatingKey === `season-${season.seasonNumber}`
                    ? "..."
                    : allSeasonWatched
                      ? "Tout décocher"
                      : "Tout cocher"}
                </button>
              </div>

              {isExpanded && (
                <div className="border-t border-sky/10 dark:border-sky/15 p-4">
                  {loadingSeason === season.seasonNumber ? (
                    <p className="text-sm text-navy/40 dark:text-gray-500">
                      Chargement des épisodes...
                    </p>
                  ) : episodes.length === 0 ? (
                    <p className="text-sm text-navy/40 dark:text-gray-500">
                      Aucun épisode disponible.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {showPagination && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-navy/50 dark:text-gray-400">
                            Épisodes {safePage * EPISODES_PER_PAGE + 1}–
                            {Math.min((safePage + 1) * EPISODES_PER_PAGE, episodes.length)} sur{" "}
                            {episodes.length}
                          </p>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEpisodePage(season.seasonNumber, safePage - 1)}
                              disabled={safePage === 0}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky/10 dark:bg-sky/15 text-navy dark:text-gray-200 disabled:opacity-40"
                            >
                              ←
                            </button>
                            <span className="text-xs font-medium text-navy/60 dark:text-gray-400 px-1">
                              {safePage + 1}/{totalPages}
                            </span>
                            <button
                              type="button"
                              onClick={() => setEpisodePage(season.seasonNumber, safePage + 1)}
                              disabled={safePage >= totalPages - 1}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky/10 dark:bg-sky/15 text-navy dark:text-gray-200 disabled:opacity-40"
                            >
                              →
                            </button>
                          </div>
                        </div>
                      )}

                      {useCompactEpisodes ? (
                        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5 max-h-64 overflow-y-auto scrollbar-thin pr-1">
                          {pageEpisodes.map((episode) => {
                            const key = episodeKey(season.seasonNumber, episode.episodeNumber);
                            const isWatched = watchedSet.has(key);

                            return (
                              <label
                                key={key}
                                title={
                                  episode.name
                                    ? `Ép. ${episode.episodeNumber} — ${episode.name}`
                                    : `Épisode ${episode.episodeNumber}`
                                }
                                className={`flex items-center justify-center min-h-9 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                                  isWatched
                                    ? "border-gold/50 bg-gold/15 text-navy dark:text-gray-100"
                                    : "border-sky/10 dark:border-sky/15 text-navy/70 dark:text-gray-300 hover:border-sky/30"
                                } ${updatingKey === key ? "opacity-50" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isWatched}
                                  disabled={updatingKey === key}
                                  onChange={(event) =>
                                    toggleEpisode(
                                      season.seasonNumber,
                                      episode.episodeNumber,
                                      event.target.checked
                                    )
                                  }
                                  className="sr-only"
                                />
                                {episode.episodeNumber}
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto scrollbar-thin pr-1">
                          {pageEpisodes.map((episode) => {
                            const key = episodeKey(season.seasonNumber, episode.episodeNumber);
                            const isWatched = watchedSet.has(key);

                            return (
                              <label
                                key={key}
                                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                                  isWatched
                                    ? "border-gold/40 bg-gold/10 dark:bg-gold/10"
                                    : "border-sky/10 dark:border-sky/15 hover:border-sky/30"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isWatched}
                                  disabled={updatingKey === key}
                                  onChange={(event) =>
                                    toggleEpisode(
                                      season.seasonNumber,
                                      episode.episodeNumber,
                                      event.target.checked
                                    )
                                  }
                                  className="mt-1 w-4 h-4 accent-gold rounded shrink-0"
                                />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-navy dark:text-gray-100">
                                    Ép. {episode.episodeNumber}
                                    {episode.name ? ` — ${episode.name}` : ""}
                                  </p>
                                  {episode.runtime ? (
                                    <p className="text-xs text-navy/45 dark:text-gray-500 mt-0.5">
                                      {episode.runtime} min
                                    </p>
                                  ) : null}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

import type { AnimeSeasonSummary } from "./tmdb";
import { episodeKey, type WatchedEpisodeRef } from "./watch-progress-types";

export type ProgressListCategory = "watching" | "completed" | null;

export function computeListCategoryFromProgress(
  watched: WatchedEpisodeRef[],
  seasons: AnimeSeasonSummary[]
): ProgressListCategory {
  if (watched.length === 0) return null;

  const trackableSeasons = seasons.filter((season) => season.episodeCount > 0);
  if (trackableSeasons.length === 0) return "watching";

  const allComplete = trackableSeasons.every((season) => {
    const seasonWatched = watched.filter((item) => item.season === season.seasonNumber).length;
    return seasonWatched >= season.episodeCount;
  });

  return allComplete ? "completed" : "watching";
}

export function isFullyWatchedFromEpisodeMap(
  watched: WatchedEpisodeRef[],
  seasonEpisodes: Map<number, number[]>,
  seasons: AnimeSeasonSummary[]
): boolean {
  if (watched.length === 0 || seasonEpisodes.size === 0) return false;

  const watchedSet = new Set(watched.map((item) => episodeKey(item.season, item.episode)));
  const seasonByNumber = new Map(seasons.map((season) => [season.seasonNumber, season]));

  for (const [seasonNumber, episodeNumbers] of seasonEpisodes) {
    if (episodeNumbers.length === 0) {
      const season = seasonByNumber.get(seasonNumber);
      if (!season || season.episodeCount === 0) continue;

      const seasonWatched = watched.filter((item) => item.season === seasonNumber).length;
      if (seasonWatched < season.episodeCount) return false;
      continue;
    }

    for (const episodeNumber of episodeNumbers) {
      if (!watchedSet.has(episodeKey(seasonNumber, episodeNumber))) {
        return false;
      }
    }
  }

  return true;
}

import {
  computeListCategoryFromProgress,
  isFullyWatchedFromEpisodeMap,
} from "./list-category-from-progress";
import { getAnimeById, getAnimeSeasonEpisodes, getAnimeSeasons } from "./tmdb";
import { getWatchedEpisodes } from "./watch-progress";
import { setUniqueListStatus, type ListStatusCategory } from "./list-status";

async function getSeasonEpisodeMap(animeId: number, seasons: Awaited<ReturnType<typeof getAnimeSeasons>>) {
  const trackableSeasons = seasons.filter((season) => season.episodeCount > 0);
  const entries = await Promise.all(
    trackableSeasons.map(async (season) => {
      const episodes = await getAnimeSeasonEpisodes(animeId, season.seasonNumber);
      return [season.seasonNumber, episodes.map((episode) => episode.episodeNumber)] as const;
    })
  );

  return new Map(entries);
}

export async function syncListCategoryFromProgress(
  userId: string,
  animeId: number
): Promise<ListStatusCategory | null> {
  const [watched, seasons, anime] = await Promise.all([
    getWatchedEpisodes(userId, animeId),
    getAnimeSeasons(animeId),
    getAnimeById(animeId),
  ]);

  if (!anime) return null;

  const { title: animeTitle, image: animeImage } = anime;

  if (watched.length === 0) {
    return setUniqueListStatus(userId, animeId, null, animeTitle, animeImage);
  }

  const seasonEpisodeMap = await getSeasonEpisodeMap(animeId, seasons);
  const fullyWatched =
    isFullyWatchedFromEpisodeMap(watched, seasonEpisodeMap, seasons) ||
    computeListCategoryFromProgress(watched, seasons) === "completed";

  if (fullyWatched) {
    return setUniqueListStatus(userId, animeId, "completed", animeTitle, animeImage);
  }

  return setUniqueListStatus(userId, animeId, "watching", animeTitle, animeImage);
}

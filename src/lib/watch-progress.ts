import { prisma } from "./prisma";
import type { WatchedEpisodeRef } from "./watch-progress-types";

export type { WatchedEpisodeRef } from "./watch-progress-types";

export async function getWatchedEpisodes(
  userId: string,
  animeId: number
): Promise<WatchedEpisodeRef[]> {
  const rows = await prisma.watchedEpisode.findMany({
    where: { userId, animeId },
    select: { season: true, episode: true },
    orderBy: [{ season: "asc" }, { episode: "asc" }],
  });

  return rows;
}

export async function setEpisodeWatched(
  userId: string,
  animeId: number,
  season: number,
  episode: number,
  watched: boolean
): Promise<WatchedEpisodeRef[]> {
  if (watched) {
    await prisma.watchedEpisode.upsert({
      where: {
        userId_animeId_season_episode: { userId, animeId, season, episode },
      },
      create: { userId, animeId, season, episode },
      update: {},
    });
  } else {
    await prisma.watchedEpisode.deleteMany({
      where: { userId, animeId, season, episode },
    });
  }

  return getWatchedEpisodes(userId, animeId);
}

export async function setSeasonWatched(
  userId: string,
  animeId: number,
  season: number,
  episodeNumbers: number[],
  watched: boolean
): Promise<WatchedEpisodeRef[]> {
  if (watched) {
    await prisma.$transaction(
      episodeNumbers.map((episode) =>
        prisma.watchedEpisode.upsert({
          where: {
            userId_animeId_season_episode: { userId, animeId, season, episode },
          },
          create: { userId, animeId, season, episode },
          update: {},
        })
      )
    );
  } else {
    await prisma.watchedEpisode.deleteMany({
      where: { userId, animeId, season, episode: { in: episodeNumbers } },
    });
  }

  return getWatchedEpisodes(userId, animeId);
}

import { getAnimeStatsMetadataBatch, type AnimeStatsMetadata } from "./tmdb";

export interface StatBlock {
  animeCount: number;
  averageRating: number | null;
  totalMinutes: number;
}

export interface GenreStat extends StatBlock {
  genre: string;
}

export interface UserStats {
  overall: StatBlock;
  byGenre: GenreStat[];
}

interface ListItemRef {
  animeId: number;
  category: string;
}

const STATS_CATEGORY = "completed";

interface ReviewRef {
  animeId: number;
  rating: number;
}

export function formatDuration(totalMinutes: number): string {
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `${String(days).padStart(2, "0")} j ${String(hours).padStart(2, "0")} Hrs.`;
}

export function formatAverage(average: number | null): string {
  if (average === null) return "N/A";
  return Number.isInteger(average) ? String(average) : average.toFixed(1);
}

function getAnimeDurationMinutes(metadata: AnimeStatsMetadata | undefined): number {
  if (!metadata || metadata.episodes <= 0) return 0;
  return metadata.episodes * metadata.runtimeMinutes;
}

function buildStatBlock(
  animeIds: number[],
  ratingsByAnime: Map<number, number>,
  metadataByAnime: Map<number, AnimeStatsMetadata>
): StatBlock {
  const ratings = animeIds
    .map((id) => ratingsByAnime.get(id))
    .filter((rating): rating is number => rating !== undefined);

  const averageRating =
    ratings.length > 0
      ? Math.round((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length) * 10) /
        10
      : null;

  const totalMinutes = animeIds.reduce(
    (sum, id) => sum + getAnimeDurationMinutes(metadataByAnime.get(id)),
    0
  );

  return {
    animeCount: animeIds.length,
    averageRating,
    totalMinutes,
  };
}

export async function computeUserStats(
  listItems: ListItemRef[],
  reviews: ReviewRef[]
): Promise<UserStats> {
  const animeIds = [
    ...new Set(
      listItems.filter((item) => item.category === STATS_CATEGORY).map((item) => item.animeId)
    ),
  ];

  if (animeIds.length === 0) {
    return {
      overall: { animeCount: 0, averageRating: null, totalMinutes: 0 },
      byGenre: [],
    };
  }

  const metadataByAnime = await getAnimeStatsMetadataBatch(animeIds);
  const ratingsByAnime = new Map(
    reviews.filter((review) => animeIds.includes(review.animeId)).map((review) => [review.animeId, review.rating])
  );

  const overall = buildStatBlock(animeIds, ratingsByAnime, metadataByAnime);

  const genreToAnimeIds = new Map<string, Set<number>>();

  for (const animeId of animeIds) {
    const metadata = metadataByAnime.get(animeId);
    const genres = metadata?.genres.length ? metadata.genres : ["Sans genre"];

    for (const genre of genres) {
      if (!genreToAnimeIds.has(genre)) genreToAnimeIds.set(genre, new Set());
      genreToAnimeIds.get(genre)!.add(animeId);
    }
  }

  const byGenre = [...genreToAnimeIds.entries()]
    .map(([genre, ids]) => ({
      genre,
      ...buildStatBlock([...ids], ratingsByAnime, metadataByAnime),
    }))
    .sort((a, b) => b.animeCount - a.animeCount || a.genre.localeCompare(b.genre, "fr"));

  return { overall, byGenre };
}

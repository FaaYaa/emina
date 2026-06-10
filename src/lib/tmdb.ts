import { isAnimeShow } from "./is-anime-show";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_LANG = "fr-FR";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const ANIMATION_GENRE_ID = 16;
const ANIME_KEYWORD_ID = 210024;

const STATUS_FR: Record<string, string> = {
  "Returning Series": "En diffusion",
  Ended: "Terminé",
  Canceled: "Annulé",
  "In Production": "En production",
  Planned: "Prévu",
  Pilot: "Pilote",
};

export interface Anime {
  id: number;
  title: string;
  originalTitle: string | null;
  image: string;
  imageLarge: string;
  synopsis: string | null;
  score: number | null;
  episodes: number | null;
  seasons: number | null;
  status: string;
  genres: { name: string }[];
}

export interface AnimeReview {
  id: string;
  author: string;
  avatar: string | null;
  rating: number | null;
  content: string;
  createdAt: string;
  url: string;
}

export interface AnimeSeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
}

export interface AnimeEpisode {
  episodeNumber: number;
  name: string;
  overview: string | null;
  runtime: number | null;
}

interface TmdbTvShow {
  id: number;
  name: string;
  original_name: string;
  overview: string;
  poster_path: string | null;
  vote_average: number;
  number_of_episodes: number;
  number_of_seasons: number;
  status: string;
  origin_country: string[];
  original_language?: string;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
}

export interface AnimeStatsMetadata {
  id: number;
  episodes: number;
  runtimeMinutes: number;
  genres: string[];
}

interface TmdbTvStats {
  id: number;
  number_of_episodes: number;
  episode_run_time: number[];
  genres: { id: number; name: string }[];
}

interface TmdbDiscoverResponse {
  page: number;
  total_pages: number;
  total_results: number;
  results: TmdbTvShow[];
}

interface TmdbReview {
  id: string;
  author: string;
  author_details: {
    name: string;
    username: string;
    avatar_path: string | null;
    rating: number | null;
  };
  content: string;
  created_at: string;
  url: string;
}

interface TmdbReviewsResponse {
  results: TmdbReview[];
}

interface TmdbSeasonSummary {
  season_number: number;
  name: string;
  episode_count: number;
}

interface TmdbTvWithSeasons {
  seasons: TmdbSeasonSummary[];
}

interface TmdbEpisode {
  episode_number: number;
  name: string;
  overview: string;
  runtime: number | null;
}

interface TmdbSeasonDetails {
  episodes: TmdbEpisode[];
}

function getApiKey(): string {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    throw new Error("TMDB_API_KEY n'est pas défini dans les variables d'environnement");
  }
  return key;
}

function avatarUrl(path: string | null): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/w45${path}`;
}

function mapTmdbReview(review: TmdbReview): AnimeReview {
  const author = review.author_details.name || review.author;
  return {
    id: review.id,
    author,
    avatar: avatarUrl(review.author_details.avatar_path),
    rating: review.author_details.rating,
    content: review.content,
    createdAt: review.created_at,
    url: review.url,
  };
}
function posterUrl(path: string | null, size: "w342" | "w500" = "w342"): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

function mapTmdbToAnime(show: TmdbTvShow): Anime {
  const image = posterUrl(show.poster_path, "w342");
  const imageLarge = posterUrl(show.poster_path, "w500");
  return {
    id: show.id,
    title: show.name,
    originalTitle: show.original_name !== show.name ? show.original_name : null,
    image: image ?? "",
    imageLarge: imageLarge ?? "",
    synopsis: show.overview || null,
    score: show.vote_average > 0 ? Math.round(show.vote_average * 10) / 10 : null,
    episodes: show.number_of_episodes > 0 ? show.number_of_episodes : null,
    seasons: show.number_of_seasons > 0 ? show.number_of_seasons : null,
    status: STATUS_FR[show.status] ?? show.status,
    genres: (show.genres ?? []).map((g) => ({ name: g.name })),
  };
}

function isAnime(show: TmdbTvShow): boolean {
  return isAnimeShow(show);
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", getApiKey());
  url.searchParams.set("language", TMDB_LANG);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) return null;
  return res.json();
}

export async function searchAnime(query: string): Promise<Anime[]> {
  const { searchAnime: hybridSearch } = await import("./anime-search");
  return hybridSearch(query);
}

export async function getAnimeById(id: number): Promise<Anime | null> {
  const show = await tmdbFetch<TmdbTvShow>(`/tv/${id}`);
  if (!show || !isAnime(show)) return null;
  return mapTmdbToAnime(show);
}

export async function getAnimeReviews(id: number): Promise<AnimeReview[]> {
  const data = await tmdbFetch<TmdbReviewsResponse>(`/tv/${id}/reviews`, {
    page: "1",
  });
  if (!data?.results) return [];

  return data.results.map(mapTmdbReview);
}

export async function getPopularAnime(page = 1): Promise<{
  anime: Anime[];
  page: number;
  totalPages: number;
  totalResults: number;
}> {
  const safePage = Math.max(1, page);
  const data = await tmdbFetch<TmdbDiscoverResponse>("/discover/tv", {
    with_genres: String(ANIMATION_GENRE_ID),
    with_keywords: String(ANIME_KEYWORD_ID),
    with_origin_country: "JP",
    with_status: "0",
    sort_by: "popularity.desc",
    page: String(safePage),
  });

  if (!data?.results) {
    return { anime: [], page: safePage, totalPages: 1, totalResults: 0 };
  }

  return {
    anime: data.results.filter((show) => show.poster_path).map(mapTmdbToAnime),
    page: data.page,
    totalPages: Math.max(1, data.total_pages),
    totalResults: data.total_results,
  };
}

export async function getSeasonalAnime(): Promise<Anime[]> {
  const { anime } = await getPopularAnime(1);
  return anime.slice(0, 20);
}

export async function getAnimeStatsMetadata(id: number): Promise<AnimeStatsMetadata | null> {
  const show = await tmdbFetch<TmdbTvStats>(`/tv/${id}`);
  if (!show) return null;

  const episodes = show.number_of_episodes > 0 ? show.number_of_episodes : 0;
  const runtimeMinutes =
    show.episode_run_time?.length > 0
      ? Math.round(
          show.episode_run_time.reduce((sum, value) => sum + value, 0) /
            show.episode_run_time.length
        )
      : 24;

  return {
    id: show.id,
    episodes,
    runtimeMinutes,
    genres: show.genres.map((genre) => genre.name),
  };
}

export async function getAnimeStatsMetadataBatch(
  ids: number[]
): Promise<Map<number, AnimeStatsMetadata>> {
  const uniqueIds = [...new Set(ids)];
  const results = await Promise.all(
    uniqueIds.map(async (id) => {
      const metadata = await getAnimeStatsMetadata(id);
      return metadata ? ([id, metadata] as const) : null;
    })
  );

  return new Map(results.filter((entry): entry is [number, AnimeStatsMetadata] => entry !== null));
}

export async function getAnimeSeasons(id: number): Promise<AnimeSeasonSummary[]> {
  const data = await tmdbFetch<TmdbTvWithSeasons>(`/tv/${id}`);
  if (!data?.seasons) return [];

  return data.seasons
    .filter((season) => season.episode_count > 0)
    .sort((a, b) => a.season_number - b.season_number)
    .map((season) => ({
      seasonNumber: season.season_number,
      name: season.name,
      episodeCount: season.episode_count,
    }));
}

export async function getAnimeSeasonEpisodes(
  id: number,
  seasonNumber: number
): Promise<AnimeEpisode[]> {
  const data = await tmdbFetch<TmdbSeasonDetails>(`/tv/${id}/season/${seasonNumber}`);
  if (!data?.episodes) return [];

  return data.episodes
    .filter((episode) => episode.episode_number > 0)
    .sort((a, b) => a.episode_number - b.episode_number)
    .map((episode) => ({
      episodeNumber: episode.episode_number,
      name: episode.name,
      overview: episode.overview || null,
      runtime: episode.runtime,
    }));
}

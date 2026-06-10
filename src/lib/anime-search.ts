import type { Anime } from "./tmdb";
import { isAnimeShow } from "./is-anime-show";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_LANG = "fr-FR";
const SEARCH_PER_PAGE = 20;
const MIN_QUERY_LENGTH = 2;
const JIKAN_FALLBACK_THRESHOLD = 15;
const JIKAN_MAX_ITEMS = 12;
const RESULT_CACHE_TTL_MS = 5 * 60 * 1000;
const RESULT_CACHE_MAX = 200;

export interface SearchPageResult {
  anime: Anime[];
  page: number;
  totalPages: number;
  totalResults: number;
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

interface TmdbSearchResponse {
  results: TmdbTvShow[];
}

interface JikanAnime {
  mal_id: number;
  title: string;
  title_english: string | null;
  images: { jpg: { image_url: string; large_image_url: string } };
}

interface JikanSearchResponse {
  data: JikanAnime[];
}

interface ScoredAnime extends Anime {
  relevance: number;
}

type SearchCache = Map<string, TmdbTvShow[]>;

const resultCache = new Map<string, { data: Anime[]; expires: number }>();

function getApiKey(): string {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    throw new Error("TMDB_API_KEY n'est pas défini dans les variables d'environnement");
  }
  return key;
}

function mapTmdbToAnime(show: TmdbTvShow): Anime {
  const poster = show.poster_path;
  const image = poster ? `https://image.tmdb.org/t/p/w342${poster}` : "";
  const imageLarge = poster ? `https://image.tmdb.org/t/p/w500${poster}` : "";

  return {
    id: show.id,
    title: show.name,
    originalTitle: show.original_name !== show.name ? show.original_name : null,
    image,
    imageLarge,
    synopsis: show.overview || null,
    score: show.vote_average > 0 ? Math.round(show.vote_average * 10) / 10 : null,
    episodes: show.number_of_episodes > 0 ? show.number_of_episodes : null,
    seasons: show.number_of_seasons > 0 ? show.number_of_seasons : null,
    status: show.status,
    genres: (show.genres ?? []).map((genre) => ({ name: genre.name })),
  };
}

function titleContains(show: TmdbTvShow, query: string): boolean {
  const q = query.toLowerCase().trim();
  return [show.name, show.original_name]
    .filter(Boolean)
    .some((title) => title.toLowerCase().includes(q));
}

function scoreMatch(show: TmdbTvShow, query: string): number {
  const q = query.toLowerCase().trim();
  const titles = [show.name, show.original_name]
    .filter(Boolean)
    .map((title) => title.toLowerCase());

  let best = 0;
  for (const title of titles) {
    if (title === q) best = Math.max(best, 120);
    else if (title.startsWith(q)) best = Math.max(best, 100);
    else if (title.split(/\s+/).some((word) => word.startsWith(q))) {
      best = Math.max(best, 85);
    } else if (title.includes(q)) best = Math.max(best, 65);
  }
  return best;
}

function minRelevanceForQuery(query: string): number {
  if (query.length <= MIN_QUERY_LENGTH) return 0;
  return 1;
}

function pagesForQuery(query: string): number[] {
  if (query.length === 2) return [1, 2, 3, 4, 5, 6, 7, 8];
  if (query.length === 3) return [1, 2, 3, 4, 5];
  return [1, 2, 3, 4];
}

function cacheKey(language: string, page: number, query: string) {
  return `${language}:${page}:${query.toLowerCase()}`;
}

async function tmdbSearch(
  query: string,
  language: string,
  page: number
): Promise<TmdbTvShow[]> {
  const url = new URL(`${TMDB_BASE}/search/tv`);
  url.searchParams.set("api_key", getApiKey());
  url.searchParams.set("language", language);
  url.searchParams.set("query", query);
  url.searchParams.set("page", String(page));
  url.searchParams.set("include_adult", "false");

  const res = await fetch(url.toString(), { next: { revalidate: 300 } });
  if (!res.ok) return [];
  const data: TmdbSearchResponse = await res.json();
  return data.results ?? [];
}

async function cachedTmdbSearch(
  query: string,
  language: string,
  page: number,
  searchCache: SearchCache
): Promise<TmdbTvShow[]> {
  const key = cacheKey(language, page, query);
  const cached = searchCache.get(key);
  if (cached) return cached;

  const results = await tmdbSearch(query, language, page);
  searchCache.set(key, results);
  return results;
}

function collectTmdbResults(
  shows: TmdbTvShow[],
  query: string,
  seen: Set<number>,
  results: ScoredAnime[]
) {
  const minRelevance = minRelevanceForQuery(query);
  const requireContains = query.length >= MIN_QUERY_LENGTH;

  for (const show of shows) {
    if (!isAnimeShow(show) || !show.poster_path || seen.has(show.id)) continue;
    if (requireContains && !titleContains(show, query)) continue;

    const relevance = scoreMatch(show, query);
    if (relevance < minRelevance && !(requireContains && titleContains(show, query))) continue;

    seen.add(show.id);
    results.push({
      ...mapTmdbToAnime(show),
      relevance: relevance || (requireContains ? 60 : relevance),
    });
  }
}

async function searchViaTmdb(query: string, searchCache: SearchCache): Promise<ScoredAnime[]> {
  const seen = new Set<number>();
  const results: ScoredAnime[] = [];
  const pages = pagesForQuery(query);

  const batches = await Promise.all(
    pages.map((page) => cachedTmdbSearch(query, TMDB_LANG, page, searchCache))
  );

  for (const shows of batches) {
    collectTmdbResults(shows, query, seen, results);
  }

  if (results.length < 15) {
    const englishPages = query.length === 2 ? [1, 2] : [1];
    const englishBatches = await Promise.all(
      englishPages.map((page) => cachedTmdbSearch(query, "en-US", page, searchCache))
    );
    for (const shows of englishBatches) {
      collectTmdbResults(shows, query, seen, results);
    }
  }

  return results;
}

function jikanSearchTitles(anime: JikanAnime): string[] {
  const titles = new Set<string>();
  if (anime.title_english) {
    titles.add(anime.title_english.split(":")[0].trim());
  }
  titles.add(anime.title.split(":")[0].trim());
  return [...titles].filter(Boolean);
}

async function findTmdbMatch(
  titles: string[],
  searchCache: SearchCache
): Promise<TmdbTvShow | null> {
  for (const title of titles.slice(0, 2)) {
    const results = await cachedTmdbSearch(title, TMDB_LANG, 1, searchCache);
    const match = results.find((show) => isAnimeShow(show) && show.poster_path);
    if (match) return match;
  }
  return null;
}

async function fetchJikanPage(query: string): Promise<JikanAnime[]> {
  const res = await fetch(
    `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=25&page=1&sfw=true`,
    { next: { revalidate: 300 } }
  );
  if (!res.ok) return [];
  const data: JikanSearchResponse = await res.json();
  return data.data ?? [];
}

async function searchViaJikan(query: string, searchCache: SearchCache): Promise<ScoredAnime[]> {
  const jikanAnime = await fetchJikanPage(query);
  const seenMal = new Set<number>();
  const uniqueJikan = jikanAnime
    .filter((anime) => {
      if (seenMal.has(anime.mal_id)) return false;
      seenMal.add(anime.mal_id);
      return true;
    })
    .slice(0, JIKAN_MAX_ITEMS);

  const seenTmdb = new Set<number>();
  const results: ScoredAnime[] = [];

  const mapped = await Promise.all(
    uniqueJikan.map(async (anime, index) => {
      const tmdbShow = await findTmdbMatch(jikanSearchTitles(anime), searchCache);
      if (!tmdbShow || seenTmdb.has(tmdbShow.id)) return null;
      if (query.length >= MIN_QUERY_LENGTH && !titleContains(tmdbShow, query)) return null;

      const titles = jikanSearchTitles(anime);
      const relevance = Math.max(
        scoreMatch(tmdbShow, query),
        ...titles.map((title) =>
          scoreMatch({ ...tmdbShow, name: title, original_name: title }, query)
        ),
        90 - index
      );

      return { show: tmdbShow, relevance };
    })
  );

  for (const item of mapped) {
    if (!item || seenTmdb.has(item.show.id)) continue;
    seenTmdb.add(item.show.id);
    results.push({ ...mapTmdbToAnime(item.show), relevance: item.relevance });
  }

  return results;
}

function mergeResults(items: ScoredAnime[]): Anime[] {
  const merged = new Map<number, ScoredAnime>();

  for (const item of items) {
    const existing = merged.get(item.id);
    if (!existing || item.relevance > existing.relevance) {
      merged.set(item.id, item);
    }
  }

  return [...merged.values()]
    .sort((a, b) => b.relevance - a.relevance)
    .map(({ relevance: _relevance, ...anime }) => anime);
}

function readResultCache(query: string): Anime[] | null {
  const cached = resultCache.get(query);
  if (!cached || cached.expires <= Date.now()) {
    if (cached) resultCache.delete(query);
    return null;
  }
  return cached.data;
}

function writeResultCache(query: string, data: Anime[]) {
  resultCache.set(query, { data, expires: Date.now() + RESULT_CACHE_TTL_MS });

  if (resultCache.size > RESULT_CACHE_MAX) {
    const oldestKey = resultCache.keys().next().value;
    if (oldestKey) resultCache.delete(oldestKey);
  }
}

export async function searchAnimeAll(query: string): Promise<Anime[]> {
  const trimmed = query.trim();
  if (trimmed.length < MIN_QUERY_LENGTH) return [];

  const cacheKey = trimmed.toLowerCase();
  const cached = readResultCache(cacheKey);
  if (cached) return cached;

  const searchCache: SearchCache = new Map();
  const tmdbResults = await searchViaTmdb(trimmed, searchCache);

  let jikanResults: ScoredAnime[] = [];
  if (tmdbResults.length < JIKAN_FALLBACK_THRESHOLD) {
    jikanResults = await searchViaJikan(trimmed, searchCache);
  }

  const results = mergeResults([...jikanResults, ...tmdbResults]);
  writeResultCache(cacheKey, results);
  return results;
}

export async function searchAnimePaginated(
  query: string,
  page = 1
): Promise<SearchPageResult> {
  const trimmed = query.trim();
  if (trimmed.length < MIN_QUERY_LENGTH) {
    return { anime: [], page: 1, totalPages: 1, totalResults: 0 };
  }

  const all = await searchAnimeAll(trimmed);
  const totalResults = all.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / SEARCH_PER_PAGE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * SEARCH_PER_PAGE;

  return {
    anime: all.slice(start, start + SEARCH_PER_PAGE),
    page: safePage,
    totalPages,
    totalResults,
  };
}

/** @deprecated Utiliser searchAnimePaginated */
export async function searchAnime(query: string): Promise<Anime[]> {
  const { anime } = await searchAnimePaginated(query, 1);
  return anime;
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import AnimeCard from "@/components/AnimeCard";
import type { Anime } from "@/lib/tmdb";

const MIN_SEARCH_LENGTH = 2;
const INSTANT_POOL_PAGES = 5;

function filterAnimeByQuery(animeList: Anime[], search: string): Anime[] {
  const q = search.toLowerCase().trim();
  if (q.length < MIN_SEARCH_LENGTH) return [];

  return animeList.filter(
    (anime) =>
      anime.title.toLowerCase().includes(q) ||
      (anime.originalTitle?.toLowerCase().includes(q) ?? false)
  );
}

function mergeAnimeLists(primary: Anime[], secondary: Anime[]): Anime[] {
  const merged = new Map<number, Anime>();
  for (const anime of [...primary, ...secondary]) {
    merged.set(anime.id, anime);
  }
  return [...merged.values()];
}

function buildSearchUrl(query: string, page: number) {
  return `/search?q=${encodeURIComponent(query)}&page=${page}`;
}

export default function SearchPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryFromUrl = searchParams.get("q") ?? "";
  const pageFromUrl = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);

  const [query, setQuery] = useState(queryFromUrl);
  const [results, setResults] = useState<Anime[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(pageFromUrl);
  const [instantPool, setInstantPool] = useState<Anime[]>([]);
  const instantPoolRef = useRef<Anime[]>([]);

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length >= MIN_SEARCH_LENGTH;
  const hasSingleChar = trimmedQuery.length === 1;

  const upsertInstantPool = useCallback((animeList: Anime[]) => {
    if (animeList.length === 0) return;
    setInstantPool((current) => {
      const next = mergeAnimeLists(animeList, current);
      instantPoolRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    instantPoolRef.current = instantPool;
  }, [instantPool]);

  useEffect(() => {
    setQuery(queryFromUrl);
  }, [queryFromUrl]);

  useEffect(() => {
    setCurrentPage(pageFromUrl);
  }, [pageFromUrl]);

  useEffect(() => {
    let cancelled = false;

    Promise.all(
      Array.from({ length: INSTANT_POOL_PAGES }, (_, index) =>
        fetch(`/api/anime/popular?page=${index + 1}`).then((res) => res.json())
      )
    )
      .then((pages) => {
        if (cancelled) return;
        const anime = pages.flatMap((page) =>
          Array.isArray(page.anime) ? page.anime : []
        ) as Anime[];
        upsertInstantPool(anime);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [upsertInstantPool]);

  useEffect(() => {
    if (isSearching) return;

    const controller = new AbortController();
    setLoading(true);

    fetch(`/api/anime/popular?page=${pageFromUrl}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (controller.signal.aborted) return;
        const anime = Array.isArray(data.anime) ? data.anime : [];
        setResults(anime);
        upsertInstantPool(anime);
        setTotalPages(data.totalPages ?? 1);
        setTotalResults(data.totalResults ?? 0);
        setCurrentPage(data.page ?? pageFromUrl);
      })
      .catch((err) => {
        if (err instanceof Error && err.name !== "AbortError") {
          setResults([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [isSearching, pageFromUrl, upsertInstantPool]);

  useEffect(() => {
    if (!isSearching) return;

    if (pageFromUrl === 1) {
      setResults(filterAnimeByQuery(instantPoolRef.current, trimmedQuery));
    } else {
      setResults([]);
    }
    setLoading(true);

    const controller = new AbortController();

    fetch(
      `/api/anime/search?q=${encodeURIComponent(trimmedQuery)}&page=${pageFromUrl}`,
      { signal: controller.signal }
    )
      .then((res) => res.json())
      .then((data) => {
        if (controller.signal.aborted) return;

        const apiResults = Array.isArray(data.anime) ? data.anime : [];
        if (pageFromUrl === 1) {
          const poolMatches = filterAnimeByQuery(instantPoolRef.current, trimmedQuery);
          setResults(mergeAnimeLists(apiResults, poolMatches));
        } else {
          setResults(apiResults);
        }

        setTotalPages(data.totalPages ?? 1);
        setTotalResults(data.totalResults ?? apiResults.length);
        setCurrentPage(data.page ?? pageFromUrl);
        upsertInstantPool(apiResults);
      })
      .catch((err) => {
        if (err instanceof Error && err.name !== "AbortError") {
          setResults(
            pageFromUrl === 1
              ? filterAnimeByQuery(instantPoolRef.current, trimmedQuery)
              : []
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [trimmedQuery, isSearching, pageFromUrl, upsertInstantPool]);

  function handleQueryChange(value: string) {
    setQuery(value);
    const trimmed = value.trim();

    if (trimmed.length >= MIN_SEARCH_LENGTH) {
      setResults(filterAnimeByQuery(instantPoolRef.current, trimmed));
      setLoading(true);
      router.replace(buildSearchUrl(trimmed, 1));
    } else {
      router.replace(pageFromUrl > 1 ? `/search?page=${pageFromUrl}` : "/search");
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16">
        <h1 className="text-2xl font-bold text-navy dark:text-gray-100 mb-2 flex items-center gap-2">
          <span className="w-1.5 h-8 bg-sky rounded-full" />
          Rechercher un animé
        </h1>
        {!isSearching && !hasSingleChar && (
          <p className="text-sm text-navy/50 dark:text-gray-400 mb-6 ml-5">
            Animés populaires du moment
            {totalResults > 0 && (
              <span> · {totalResults.toLocaleString("fr-FR")} titres</span>
            )}
          </p>
        )}
        {hasSingleChar && (
          <p className="text-sm text-navy/50 dark:text-gray-400 mb-6 ml-5">
            Tapez au moins 2 lettres pour lancer la recherche
          </p>
        )}

        <div className="relative mb-8">
          <input
            type="text"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder="Nom de l'animé..."
            className="w-full px-5 py-3 rounded-2xl border border-sky/30 dark:border-sky/20 bg-white dark:bg-navy/50 text-navy dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-gold/50 text-lg"
          />
          {loading && isSearching && (
            <div className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 border-2 border-sky/30 border-t-gold rounded-full animate-spin" />
          )}
        </div>

        {!loading && isSearching && totalResults > 0 && (
          <p className="text-sm text-navy/50 dark:text-gray-400 mb-4">
            {totalResults} animé{totalResults > 1 ? "s" : ""} contenant &quot;{trimmedQuery}&quot;
            {totalPages > 1 && (
              <span>
                {" "}
                · page {currentPage}/{totalPages}
              </span>
            )}
          </p>
        )}

        {!loading && isSearching && totalResults === 0 && (
          <p className="text-center text-navy/40 dark:text-gray-500 py-8">
            Aucun animé contenant &quot;{trimmedQuery}&quot;.
          </p>
        )}

        {!loading && !isSearching && !hasSingleChar && results.length === 0 && (
          <p className="text-center text-navy/40 dark:text-gray-500 py-8">
            Aucun animé disponible pour le moment.
          </p>
        )}

        {results.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {results.map((anime) => (
              <AnimeCard
                key={anime.id}
                id={anime.id}
                title={anime.title}
                image={anime.imageLarge}
                score={anime.score}
              />
            ))}
          </div>
        )}

        {!loading && isSearching && totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            query={trimmedQuery}
          />
        )}

        {!loading && !isSearching && !hasSingleChar && totalPages > 1 && (
          <Pagination currentPage={currentPage} totalPages={totalPages} />
        )}
      </main>
    </>
  );
}

function Pagination({
  currentPage,
  totalPages,
  query,
}: {
  currentPage: number;
  totalPages: number;
  query?: string;
}) {
  const prevPage = currentPage > 1 ? currentPage - 1 : null;
  const nextPage = currentPage < totalPages ? currentPage + 1 : null;

  function pageHref(page: number) {
    return query ? buildSearchUrl(query, page) : `/search?page=${page}`;
  }

  return (
    <nav
      className="flex flex-wrap items-center justify-center gap-3 mt-10"
      aria-label="Pagination"
    >
      {prevPage ? (
        <Link
          href={pageHref(prevPage)}
          className="px-4 py-2 rounded-xl text-sm font-semibold bg-sky/10 dark:bg-sky/15 text-navy dark:text-gray-200 hover:bg-sky/20 transition-colors"
        >
          ← Précédent
        </Link>
      ) : (
        <span className="px-4 py-2 rounded-xl text-sm font-semibold text-navy/30 dark:text-gray-600">
          ← Précédent
        </span>
      )}

      <span className="text-sm font-medium text-navy/60 dark:text-gray-400 px-2">
        Page {currentPage} sur {totalPages}
      </span>

      {nextPage ? (
        <Link
          href={pageHref(nextPage)}
          className="px-4 py-2 rounded-xl text-sm font-semibold bg-sky/10 dark:bg-sky/15 text-navy dark:text-gray-200 hover:bg-sky/20 transition-colors"
        >
          Suivant →
        </Link>
      ) : (
        <span className="px-4 py-2 rounded-xl text-sm font-semibold text-navy/30 dark:text-gray-600">
          Suivant →
        </span>
      )}
    </nav>
  );
}

const ANIMATION_GENRE_ID = 16;

export interface AnimeShowLike {
  origin_country?: string[];
  original_language?: string;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
}

export function isAnimeShow(show: AnimeShowLike): boolean {
  const genreIds = show.genre_ids ?? show.genres?.map((genre) => genre.id) ?? [];
  const isJapanese =
    show.origin_country?.includes("JP") || show.original_language === "ja";
  if (!isJapanese) return false;

  const isAnimation = genreIds.includes(ANIMATION_GENRE_ID);
  return isAnimation || show.original_language === "ja";
}

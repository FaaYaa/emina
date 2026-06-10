export interface WatchedEpisodeRef {
  season: number;
  episode: number;
}

export function episodeKey(season: number, episode: number): string {
  return `${season}-${episode}`;
}

import { NextRequest, NextResponse } from "next/server";
import { getAnimeSeasonEpisodes } from "@/lib/tmdb";

interface RouteParams {
  params: Promise<{ id: string; season: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { id, season } = await params;
  const animeId = parseInt(id, 10);
  const seasonNumber = parseInt(season, 10);

  if (isNaN(animeId) || isNaN(seasonNumber)) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const episodes = await getAnimeSeasonEpisodes(animeId, seasonNumber);
  return NextResponse.json({ episodes });
}

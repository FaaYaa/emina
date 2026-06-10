import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import {
  getWatchedEpisodes,
  setEpisodeWatched,
  setSeasonWatched,
} from "@/lib/watch-progress";
import { syncListCategoryFromProgress } from "@/lib/list-sync";
import { getAnimeSeasonEpisodes } from "@/lib/tmdb";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const animeId = parseInt(id, 10);
  if (isNaN(animeId)) {
    return NextResponse.json({ error: "Animé invalide" }, { status: 400 });
  }

  const watched = await getWatchedEpisodes(session.user.id, animeId);
  return NextResponse.json({ watched });
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const animeId = parseInt(id, 10);
  if (isNaN(animeId)) {
    return NextResponse.json({ error: "Animé invalide" }, { status: 400 });
  }

  const body = await req.json();
  const season = Number(body.season);
  const episode = body.episode !== undefined ? Number(body.episode) : undefined;
  const watched = Boolean(body.watched);
  const action = body.action as string | undefined;

  if (action === "season") {
    if (isNaN(season)) {
      return NextResponse.json({ error: "Saison invalide" }, { status: 400 });
    }

    const episodes = await getAnimeSeasonEpisodes(animeId, season);
    const episodeNumbers = episodes.map((item) => item.episodeNumber);
    const updated = await setSeasonWatched(
      session.user.id,
      animeId,
      season,
      episodeNumbers,
      watched
    );
    const listCategory = await syncListCategoryFromProgress(session.user.id, animeId);

    return NextResponse.json({ watched: updated, listCategory });
  }

  if (isNaN(season) || episode === undefined || isNaN(episode)) {
    return NextResponse.json({ error: "Épisode invalide" }, { status: 400 });
  }

  const updated = await setEpisodeWatched(
    session.user.id,
    animeId,
    season,
    episode,
    watched
  );
  const listCategory = await syncListCategoryFromProgress(session.user.id, animeId);

  return NextResponse.json({ watched: updated, listCategory });
}

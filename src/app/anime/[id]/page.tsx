import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import Image from "next/image";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAnimeById, getAnimeReviews, getAnimeSeasons } from "@/lib/tmdb";
import { getEminaReviewData } from "@/lib/emina-reviews";
import { getWatchedEpisodes } from "@/lib/watch-progress";
import { getAnimeListStatus, LIST_STATUS_CATEGORIES } from "@/lib/list-status";
import { syncListCategoryFromProgress } from "@/lib/list-sync";
import Navbar from "@/components/Navbar";
import AddToListDropdown from "@/components/AddToListDropdown";
import AnimeReviews from "@/components/AnimeReviews";
import EminaReviewsSection from "@/components/EminaReviewsSection";
import EpisodeProgressSection from "@/components/EpisodeProgressSection";
import { ListCategoryProvider, type ListCategory } from "@/components/ListCategoryProvider";
import UserListStatusBadge from "@/components/UserListStatusBadge";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AnimePage({ params }: Props) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const { id } = await params;
  const animeId = parseInt(id, 10);
  if (isNaN(animeId)) notFound();

  const [anime, reviews, eminaReviews, seasons, watchedEpisodes, statusCount] =
    await Promise.all([
      getAnimeById(animeId),
      getAnimeReviews(animeId),
      getEminaReviewData(animeId, session.user.id),
      getAnimeSeasons(animeId),
      getWatchedEpisodes(session.user.id, animeId),
      prisma.listItem.count({
        where: {
          userId: session.user.id,
          animeId,
          category: { in: [...LIST_STATUS_CATEGORIES] },
        },
      }),
    ]);
  if (!anime) notFound();

  let initialListCategory: ListCategory = await getAnimeListStatus(
    session.user.id,
    animeId
  );

  if (statusCount > 1 || watchedEpisodes.length > 0) {
    initialListCategory = await syncListCategoryFromProgress(session.user.id, animeId);
  }

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="card-glow rounded-2xl overflow-hidden bg-white dark:bg-navy-light/35">
              <div className="relative aspect-[3/4]">
                {anime.imageLarge ? (
                  <Image
                    src={anime.imageLarge}
                    alt={anime.title}
                    fill
                    className="object-cover"
                    priority
                  />
                ) : (
                  <div className="absolute inset-0 bg-sky/10 flex items-center justify-center text-navy/40">
                    Pas d&apos;image
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <ListCategoryProvider initialCategory={initialListCategory}>
              <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <h1 className="text-3xl sm:text-4xl font-black text-navy dark:text-gray-100">
                    {anime.title}
                  </h1>
                  {anime.originalTitle && (
                    <p className="text-navy/50 dark:text-gray-400 mt-1">{anime.originalTitle}</p>
                  )}
                </div>
                <AddToListDropdown
                  animeId={anime.id}
                  animeTitle={anime.title}
                  animeImage={anime.image}
                />
              </div>

              <div className="flex flex-wrap gap-3">
              {anime.score && (
                <Badge label={`★ ${anime.score} TMDB`} color="gold" />
              )}
              {eminaReviews.averageRating != null && (
                <Badge
                  label={`★ ${eminaReviews.averageRating} Emina`}
                  color="sky"
                />
              )}
              {anime.seasons && (
                <Badge
                  label={`${anime.seasons} saison${anime.seasons > 1 ? "s" : ""}`}
                  color="sky"
                />
              )}
              {anime.episodes && (
                <Badge label={`${anime.episodes} épisodes`} color="sky" />
              )}
              <UserListStatusBadge />
              <Badge label={anime.status} color="navy" />
            </div>

            {anime.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {anime.genres.map((g) => (
                  <span
                    key={g.name}
                    className="px-3 py-1 bg-sky/10 dark:bg-sky/20 text-navy/70 dark:text-gray-300 rounded-full text-sm"
                  >
                    {g.name}
                  </span>
                ))}
              </div>
            )}

            {anime.synopsis && (
              <div className="bg-white/60 dark:bg-navy/50 backdrop-blur rounded-2xl p-6 card-glow">
                <h2 className="font-bold text-navy dark:text-gray-100 mb-3">Synopsis</h2>
                <p className="text-navy/70 dark:text-gray-300 leading-relaxed text-sm">
                  {anime.synopsis}
                </p>
              </div>
            )}

            <EpisodeProgressSection
              animeId={animeId}
              seasons={seasons}
              initialWatched={watchedEpisodes}
            />

              </div>
            </ListCategoryProvider>
          </div>
        </div>

        <div className="mt-10 space-y-6">
          <EminaReviewsSection animeId={animeId} initialData={eminaReviews} />
          <AnimeReviews reviews={reviews} />
        </div>
      </main>
    </>
  );
}

function Badge({
  label,
  color,
}: {
  label: string;
  color: "gold" | "sky" | "navy";
}) {
  const colors = {
    gold: "bg-gold/20 text-navy dark:text-gray-900",
    sky: "bg-sky/20 text-navy dark:text-gray-100",
    navy: "bg-navy/10 dark:bg-white/10 text-navy dark:text-gray-200",
  };
  return (
    <span className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${colors[color]}`}>
      {label}
    </span>
  );
}

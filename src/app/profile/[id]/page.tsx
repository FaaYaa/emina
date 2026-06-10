import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import FriendButton from "@/components/FriendButton";
import AnimeCard from "@/components/AnimeCard";
import RecommendationCard from "@/components/RecommendationCard";
import ProfileAvatar from "@/components/ProfileAvatar";
import ProfileEditor from "@/components/ProfileEditor";
import PrivacySettings from "@/components/PrivacySettings";
import UserStatsSection from "@/components/UserStatsSection";
import { getDisplayName } from "@/lib/user";
import { computeUserStats } from "@/lib/user-stats";
import {
  countFriends,
  getFriendRequestBetween,
  getFriendStatus,
} from "@/lib/friends";
import {
  canAccessProfile,
  canViewLists,
  canViewProfileDetails,
  canViewStats,
  getUserPrivacy,
} from "@/lib/privacy";

interface Props {
  params: Promise<{ id: string }>;
}

const CATEGORY_LABELS: Record<string, string> = {
  watching: "En cours",
  completed: "Terminé",
  plan_to_watch: "À voir",
  on_hold: "En pause",
  dropped: "Abandonné",
  recommendation: "Recommandations",
};

export default async function ProfilePage({ params }: Props) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) notFound();

  const isSelf = session.user.id === id;
  const privacy = getUserPrivacy(user);

  const friendRequest = !isSelf
    ? await getFriendRequestBetween(session.user.id, id)
    : null;
  const friendStatus = !isSelf
    ? await getFriendStatus(session.user.id, id)
    : "none";
  const isFriend = friendStatus === "friends";
  const canViewProfile = canAccessProfile(isSelf, isFriend);

  const showProfileDetails = canViewProfile && canViewProfileDetails(privacy, isSelf);
  const showLists = canViewProfile && canViewLists(privacy, isSelf);
  const showStats = canViewProfile && canViewStats(privacy, isSelf);

  const needsListItems = showLists || isSelf || showStats;

  const [listItems, recommendations, friendCount, userReviews] = await Promise.all([
    needsListItems
      ? prisma.listItem.findMany({
          where: { userId: id },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    canViewProfile
      ? prisma.recommendation.findMany({
          where: { toUserId: id },
          include: {
            fromUser: {
              select: { id: true, name: true, username: true, image: true },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    canViewProfile ? countFriends(id) : Promise.resolve(0),
    showStats || isSelf
      ? prisma.eminaReview.findMany({
          where: { userId: id },
          select: { animeId: true, rating: true },
        })
      : Promise.resolve([]),
  ]);

  const friendRequestId =
    friendRequest?.status === "pending" || friendRequest?.status === "accepted"
      ? friendRequest.id
      : null;

  const grouped = listItems.reduce(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<string, (typeof listItems)[number][]>
  );

  const listCategories = Object.entries(grouped).filter(
    ([cat]) => cat !== "recommendation"
  );
  const animeCount = listItems.filter((i) => i.category !== "recommendation").length;
  const completedCount = listItems.filter((i) => i.category === "completed").length;
  const userStats =
    showStats && completedCount > 0
      ? await computeUserStats(listItems, userReviews)
      : null;
  const hasPrivateBadge =
    canViewProfile &&
    !isSelf &&
    (privacy.profilePrivate || privacy.listsPrivate || privacy.statsPrivate);

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <section className="flex flex-col sm:flex-row items-center gap-6 bg-white/60 dark:bg-navy/50 backdrop-blur rounded-3xl p-8 card-glow">
          <ProfileAvatar
            src={user.image}
            name={getDisplayName(user)}
            size={96}
            className="ring-4 ring-gold"
          />
          <div className="text-center sm:text-left flex-1">
            <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <h1 className="text-3xl font-black text-navy dark:text-gray-100">
                {getDisplayName(user)}
              </h1>
              {hasPrivateBadge && (
                <span className="px-2.5 py-1 rounded-lg bg-navy/10 dark:bg-white/10 text-navy/60 dark:text-gray-400 text-xs font-semibold">
                  🔒 Privé
                </span>
              )}
            </div>
            {canViewProfile ? (
              <>
                {showProfileDetails ? (
                  <p className="text-navy/50 dark:text-gray-400">{user.email}</p>
                ) : (
                  <p className="text-navy/40 dark:text-gray-500 text-sm italic">Profil privé</p>
                )}
                <div className="flex gap-6 mt-3 justify-center sm:justify-start">
                  {showStats ? (
                    <>
                      <Stat label="Amis" value={friendCount} />
                      <Stat label="Animés" value={animeCount} />
                    </>
                  ) : (
                    <>
                      <StatPrivate label="Amis" />
                      <StatPrivate label="Animés" />
                    </>
                  )}
                </div>
              </>
            ) : (
              <p className="text-navy/40 dark:text-gray-500 text-sm italic mt-1">
                Profil visible uniquement par ses amis
              </p>
            )}
          </div>
          <div className="flex flex-col gap-3 items-center sm:items-end">
            {isSelf && (
              <>
                <ProfileEditor
                  initialUsername={user.username ?? ""}
                  initialImage={user.image ?? ""}
                  googleName={user.name}
                />
                <PrivacySettings
                  initialProfilePrivate={user.profilePrivate}
                  initialListsPrivate={user.listsPrivate}
                  initialStatsPrivate={user.statsPrivate}
                />
              </>
            )}
            <FriendButton
              userId={id}
              initialStatus={friendStatus}
              requestId={friendRequestId}
              isSelf={isSelf}
            />
          </div>
        </section>

        {!canViewProfile && !isSelf && (
          <div className="text-center py-16 px-6 rounded-2xl bg-white/50 dark:bg-navy/50 backdrop-blur card-glow border border-sky/10 dark:border-sky/20">
            <p className="text-4xl mb-4">🔒</p>
            <p className="text-lg font-semibold text-navy dark:text-gray-100 mb-2">
              Profil réservé aux amis
            </p>
            <p className="text-sm text-navy/50 dark:text-gray-400 max-w-md mx-auto">
              Ajoutez {getDisplayName(user)} en ami pour voir sa collection, ses statistiques et
              ses recommandations.
            </p>
          </div>
        )}

        {canViewProfile && recommendations.length > 0 && (
          <section>
            <h2 className="text-2xl font-bold text-navy dark:text-gray-100 mb-6 flex items-center gap-2">
              <span className="w-1.5 h-8 bg-gold rounded-full" />
              Recommandations
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {recommendations.map((rec) => (
                <RecommendationCard
                  key={rec.id}
                  animeId={rec.animeId}
                  animeTitle={rec.animeTitle}
                  animeImage={rec.animeImage}
                  recommenderName={getDisplayName(rec.fromUser)}
                  recommenderImage={rec.fromUser.image}
                />
              ))}
            </div>
          </section>
        )}

        {canViewProfile && showStats && userStats ? (
          <UserStatsSection overall={userStats.overall} byGenre={userStats.byGenre} />
        ) : (
          canViewProfile &&
          !isSelf &&
          !showStats && (
            <div className="text-center py-12 px-6 rounded-2xl bg-white/50 dark:bg-navy/50 backdrop-blur card-glow border border-sky/10 dark:border-sky/20">
              <p className="text-3xl mb-3">🔒</p>
              <p className="font-semibold text-navy dark:text-gray-100">Statistiques privées</p>
              <p className="text-sm text-navy/50 dark:text-gray-400 mt-1">
                Cet utilisateur a choisi de garder ses statistiques confidentielles.
              </p>
            </div>
          )
        )}

        {canViewProfile && showLists ? (
          <>
            {listCategories.map(([category, items]) => (
              <section key={category}>
                <h2 className="text-2xl font-bold text-navy dark:text-gray-100 mb-6 flex items-center gap-2">
                  <span className="w-1.5 h-8 bg-sky rounded-full" />
                  {CATEGORY_LABELS[category] || category}
                  <span className="text-sm font-normal text-navy/40 dark:text-gray-500">
                    ({items.length})
                  </span>
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {items.map((item) => (
                    <AnimeCard
                      key={item.id}
                      id={item.animeId}
                      title={item.animeTitle}
                      image={item.animeImage}
                    />
                  ))}
                </div>
              </section>
            ))}

            {isSelf && listCategories.length === 0 && recommendations.length === 0 && (
              <div className="text-center py-16 text-navy/40 dark:text-gray-500">
                <p className="text-lg">Aucun animé dans la liste pour le moment.</p>
                <p className="text-sm mt-2">
                  Recherchez un animé et ajoutez-le à votre collection !
                </p>
              </div>
            )}
          </>
        ) : (
          canViewProfile &&
          !isSelf && (
            <div className="text-center py-12 px-6 rounded-2xl bg-white/50 dark:bg-navy/50 backdrop-blur card-glow border border-sky/10 dark:border-sky/20">
              <p className="text-3xl mb-3">🔒</p>
              <p className="font-semibold text-navy dark:text-gray-100">Listes privées</p>
              <p className="text-sm text-navy/50 dark:text-gray-400 mt-1">
                Cet utilisateur a choisi de garder ses listes confidentielles.
              </p>
            </div>
          )
        )}
      </main>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-2xl font-bold text-navy dark:text-gray-100">{value}</p>
      <p className="text-xs text-navy/50 dark:text-gray-400">{label}</p>
    </div>
  );
}

function StatPrivate({ label }: { label: string }) {
  return (
    <div>
      <p className="text-2xl font-bold text-navy/30">—</p>
      <p className="text-xs text-navy/40 dark:text-gray-500">{label}</p>
    </div>
  );
}

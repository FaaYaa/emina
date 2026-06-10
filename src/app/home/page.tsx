import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getSeasonalAnime } from "@/lib/tmdb";
import Navbar from "@/components/Navbar";
import AnimeCard from "@/components/AnimeCard";

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const seasonal = await getSeasonalAnime();
  const firstName = session.user.name?.split(" ")[0] ?? "Utilisateur";
  const hour = new Date().getHours();
  const greeting = hour < 18 ? "Bonjour" : "Bonsoir";

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-12">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-navy via-navy-light to-navy text-white shadow-xl shadow-navy/20">
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 right-0 w-72 h-72 bg-gold rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
            <div className="absolute bottom-0 left-0 w-56 h-56 bg-sky rounded-full blur-3xl translate-y-1/3 -translate-x-1/4" />
            <div className="absolute top-1/2 left-1/2 w-40 h-40 bg-gold/40 rounded-full blur-2xl -translate-x-1/2 -translate-y-1/2" />
          </div>

          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjA0KSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-60" />

          <div className="relative z-10 px-8 py-12 sm:px-14 sm:py-16 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10">
            <div className="max-w-2xl space-y-5">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-sm font-medium text-gold">
                <span className="w-2 h-2 rounded-full bg-gold animate-pulse" />
                Votre espace anime
              </span>
              <h1 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight">
                {greeting},{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-gold to-sky-light">
                  {firstName}
                </span>
                !
              </h1>
              <p className="text-lg text-white/70 leading-relaxed max-w-lg">
                Explorez les animés du moment, enrichissez votre collection et
                partagez vos coups de cœur avec vos amis en follow mutuel.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/search"
                  className="btn-primary px-6 py-3 rounded-2xl text-sm shadow-lg shadow-gold/25"
                >
                  Rechercher un animé
                </Link>
                <Link
                  href={`/profile/${session.user.id}`}
                  className="px-6 py-3 rounded-2xl text-sm font-semibold bg-white/10 hover:bg-white/20 border border-white/20 transition-all"
                >
                  Ma liste
                </Link>
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-2 gap-3 shrink-0">
              <HeroStat value={String(seasonal.length)} label="Animés populaires" accent="gold" />
              <HeroStat value="∞" label="À découvrir" accent="sky" />
              <HeroStat value="★" label="Notes Emina" accent="gold" />
              <HeroStat value="💛" label="Recommandations" accent="sky" />
            </div>
          </div>
        </section>

        {/* Seasonal anime */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="w-1.5 h-9 bg-gold rounded-full" />
                <h2 className="text-2xl sm:text-3xl font-bold text-navy dark:text-gray-100">
                  Animés populaires
                </h2>
                {seasonal.length > 0 && (
                  <span className="px-3 py-1 rounded-full bg-gold/20 text-navy dark:text-gray-900 text-xs font-bold">
                    {seasonal.length}
                  </span>
                )}
              </div>
              <p className="text-navy/50 dark:text-gray-400 text-sm sm:text-base ml-5">
                Les animés japonais les plus suivis en ce moment
              </p>
            </div>
            <Link
              href="/search"
              className="text-sm font-semibold text-sky hover:text-navy dark:hover:text-gray-100 transition-colors flex items-center gap-1 ml-5 sm:ml-0"
            >
              Voir tout
              <span aria-hidden>→</span>
            </Link>
          </div>

          {seasonal.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {seasonal.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  id={anime.id}
                  title={anime.title}
                  image={anime.imageLarge}
                  score={anime.score}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-6 rounded-3xl bg-white/50 dark:bg-navy/50 backdrop-blur card-glow border border-sky/10 dark:border-sky/20">
              <p className="text-4xl mb-4">🎬</p>
              <p className="text-lg font-semibold text-navy dark:text-gray-100 mb-2">
                Aucun animé disponible pour le moment
              </p>
              <p className="text-navy/50 dark:text-gray-400 text-sm mb-6">
                Lancez une recherche pour découvrir des animés
              </p>
              <Link href="/search" className="btn-primary inline-block px-6 py-3 rounded-2xl text-sm">
                Explorer les animés
              </Link>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function HeroStat({
  value,
  label,
  accent,
}: {
  value: string;
  label: string;
  accent: "gold" | "sky";
}) {
  return (
    <div
      className={`px-5 py-4 rounded-2xl backdrop-blur-sm border ${
        accent === "gold"
          ? "bg-gold/10 border-gold/20"
          : "bg-sky/10 border-sky/20"
      }`}
    >
      <p className={`text-2xl font-black ${accent === "gold" ? "text-gold" : "text-sky-light"}`}>
        {value}
      </p>
      <p className="text-xs text-white/60 mt-1 font-medium">{label}</p>
    </div>
  );
}

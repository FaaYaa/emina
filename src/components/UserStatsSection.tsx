import { formatAverage, formatDuration, type GenreStat, type StatBlock } from "@/lib/user-stats";

interface UserStatsSectionProps {
  overall: StatBlock;
  byGenre: GenreStat[];
}

export default function UserStatsSection({ overall, byGenre }: UserStatsSectionProps) {
  if (overall.animeCount === 0) return null;

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="w-1.5 h-9 bg-gold rounded-full" />
            <h2 className="text-2xl sm:text-3xl font-bold text-navy dark:text-gray-100">
              Statistiques
            </h2>
          </div>
          <p className="text-navy/50 dark:text-gray-400 text-sm sm:text-base ml-5">
            Animés terminés — notes, durée et répartition par genre
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-navy/[0.04] via-white/70 to-sky/10 dark:from-navy/90 dark:via-navy/70 dark:to-navy-light/40 backdrop-blur card-glow border border-sky/15 dark:border-sky/20 p-6 sm:p-8 mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-navy/40 dark:text-gray-500 mb-6">
          Terminés
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            icon="📺"
            value={String(overall.animeCount)}
            label="Anime"
            accent="gold"
          />
          <StatCard
            icon="★"
            value={formatAverage(overall.averageRating)}
            label="Moyenne"
            accent="sky"
            muted={overall.averageRating === null}
          />
          <StatCard
            icon="⏱"
            value={formatDuration(overall.totalMinutes)}
            label="Durée totale"
            accent="navy"
            compact
          />
        </div>
      </div>

      {byGenre.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <span className="w-1 h-6 bg-sky rounded-full" />
            <h3 className="text-lg font-bold text-navy dark:text-gray-100">
              Par genre
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-sky/15 text-navy/60 dark:text-gray-400 text-xs font-semibold">
              {byGenre.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {byGenre.map((genreStat) => (
              <GenreStatCard key={genreStat.genre} genreStat={genreStat} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function StatCard({
  icon,
  value,
  label,
  accent,
  muted = false,
  compact = false,
}: {
  icon: string;
  value: string;
  label: string;
  accent: "gold" | "sky" | "navy";
  muted?: boolean;
  compact?: boolean;
}) {
  const styles = {
    gold: "bg-gold/10 border-gold/25 dark:bg-gold/15 dark:border-gold/30",
    sky: "bg-sky/10 border-sky/25 dark:bg-sky/15 dark:border-sky/30",
    navy: "bg-navy/5 border-navy/10 dark:bg-white/5 dark:border-white/10",
  }[accent];

  const valueColor = {
    gold: "text-navy dark:text-gold",
    sky: "text-navy dark:text-sky-light",
    navy: "text-navy dark:text-gray-100",
  }[accent];

  return (
    <div
      className={`flex items-center gap-4 px-5 py-5 rounded-2xl border backdrop-blur-sm transition-colors ${styles}`}
    >
      <span
        className="flex items-center justify-center w-12 h-12 rounded-xl bg-white/60 dark:bg-white/10 text-xl shrink-0 shadow-sm"
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p
          className={`font-black leading-none tracking-tight ${valueColor} ${
            compact ? "text-xl sm:text-2xl" : "text-3xl sm:text-4xl"
          } ${muted ? "opacity-40" : ""}`}
        >
          {value}
        </p>
        <p className="text-xs sm:text-sm font-medium text-navy/50 dark:text-gray-400 mt-1.5 uppercase tracking-wide">
          {label}
        </p>
      </div>
    </div>
  );
}

function GenreStatCard({ genreStat }: { genreStat: GenreStat }) {
  return (
    <article className="group rounded-2xl bg-white/60 dark:bg-navy/50 backdrop-blur card-glow border border-sky/10 dark:border-sky/20 overflow-hidden hover:border-sky/30 dark:hover:border-sky/35 transition-colors">
      <div className="px-5 py-3.5 border-b border-sky/10 dark:border-sky/15 bg-gradient-to-r from-navy/5 to-transparent dark:from-white/5">
        <h4 className="font-black text-navy dark:text-gray-100 uppercase tracking-wider text-sm">
          {genreStat.genre}
        </h4>
      </div>

      <div className="grid grid-cols-3 divide-x divide-sky/10 dark:divide-sky/15">
        <MiniStat
          value={String(genreStat.animeCount)}
          label="Anime"
        />
        <MiniStat
          value={formatAverage(genreStat.averageRating)}
          label="Moyenne"
          muted={genreStat.averageRating === null}
        />
        <MiniStat
          value={formatDuration(genreStat.totalMinutes)}
          label="Durée"
          compact
        />
      </div>
    </article>
  );
}

function MiniStat({
  value,
  label,
  muted = false,
  compact = false,
}: {
  value: string;
  label: string;
  muted?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="px-3 py-4 text-center group-hover:bg-sky/[0.03] dark:group-hover:bg-white/[0.02] transition-colors">
      <p
        className={`font-bold text-navy dark:text-gray-100 leading-tight ${
          compact ? "text-xs sm:text-sm" : "text-lg sm:text-xl"
        } ${muted ? "opacity-40" : ""}`}
      >
        {value}
      </p>
      <p className="text-[10px] sm:text-xs text-navy/45 dark:text-gray-500 mt-1 font-medium">
        {label}
      </p>
    </div>
  );
}

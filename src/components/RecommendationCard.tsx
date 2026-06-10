import Link from "next/link";
import Image from "next/image";
import ProfileAvatar from "@/components/ProfileAvatar";

interface RecommendationCardProps {
  animeId: number;
  animeTitle: string;
  animeImage: string;
  recommenderName: string;
  recommenderImage?: string | null;
}

export default function RecommendationCard({
  animeId,
  animeTitle,
  animeImage,
  recommenderName,
  recommenderImage,
}: RecommendationCardProps) {
  return (
    <div className="card-glow rounded-2xl overflow-hidden bg-white dark:bg-navy-light/35">
      <Link href={`/anime/${animeId}`} className="block group">
        <div className="relative aspect-[3/4] overflow-hidden">
          <Image
            src={animeImage || "/placeholder-anime.jpg"}
            alt={animeTitle}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, 20vw"
          />
          <div className="absolute top-2 left-2 bg-gold text-navy text-xs font-bold px-2 py-1 rounded-lg">
            Recommandation
          </div>
        </div>
      </Link>
      <div className="p-3 space-y-2">
        <Link href={`/anime/${animeId}`}>
          <h3 className="text-sm font-semibold text-navy dark:text-gray-100 line-clamp-2 hover:text-navy-light dark:hover:text-sky transition-colors">
            {animeTitle}
          </h3>
        </Link>
        <div className="flex items-center gap-2 pt-1 border-t border-sky/20">
          <ProfileAvatar
            src={recommenderImage}
            name={recommenderName}
            size={24}
            className="ring-1 ring-gold"
          />
          <p className="text-xs text-navy/60 dark:text-gray-400">
            Recommandé par{" "}
            <span className="font-semibold text-navy dark:text-gray-200">{recommenderName}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

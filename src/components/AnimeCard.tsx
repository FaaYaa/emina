import Link from "next/link";
import Image from "next/image";

interface AnimeCardProps {
  id: number;
  title: string;
  image: string;
  score?: number | null;
}

export default function AnimeCard({ id, title, image, score }: AnimeCardProps) {
  const hasImage = Boolean(image);

  return (
    <Link href={`/anime/${id}`} className="group block">
      <div className="card-glow rounded-2xl overflow-hidden bg-white dark:bg-navy-light/35 transition-all duration-300 group-hover:-translate-y-1">
        <div className="relative aspect-[3/4] overflow-hidden bg-sky/10">
          {hasImage ? (
            <Image
              src={image}
              alt={title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-navy/30 dark:text-gray-500 text-3xl">
              🎬
            </div>
          )}
          {score && (
            <div className="absolute top-2 right-2 bg-navy/90 text-gold text-xs font-bold px-2 py-1 rounded-lg">
              ★ {score}
            </div>
          )}
        </div>
        <div className="p-3">
          <h3 className="text-sm font-semibold text-navy dark:text-gray-100 line-clamp-2 leading-tight">
            {title}
          </h3>
        </div>
      </div>
    </Link>
  );
}

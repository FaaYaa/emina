import { prisma } from "./prisma";
import { getDisplayName } from "./user";

export interface EminaReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    image: string | null;
  };
}

export interface EminaReviewData {
  averageRating: number | null;
  count: number;
  reviews: EminaReviewItem[];
  userReview: EminaReviewItem | null;
}

export async function getEminaReviewData(
  animeId: number,
  currentUserId?: string
): Promise<EminaReviewData> {
  const reviews = await prisma.eminaReview.findMany({
    where: { animeId },
    include: {
      user: { select: { id: true, name: true, username: true, image: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const count = reviews.length;
  const averageRating =
    count > 0
      ? Math.round(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10
        ) / 10
      : null;

  const userReviewRecord = currentUserId
    ? reviews.find((r) => r.userId === currentUserId) ?? null
    : null;

  const mapReview = (r: (typeof reviews)[number]): EminaReviewItem => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    user: {
      id: r.user.id,
      name: getDisplayName(r.user),
      image: r.user.image,
    },
  });

  return {
    averageRating,
    count,
    reviews: reviews.map(mapReview),
    userReview: userReviewRecord ? mapReview(userReviewRecord) : null,
  };
}

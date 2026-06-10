import { prisma } from "./prisma";

export const LIST_STATUS_CATEGORIES = [
  "watching",
  "completed",
  "plan_to_watch",
  "on_hold",
  "dropped",
] as const;

export type ListStatusCategory = (typeof LIST_STATUS_CATEGORIES)[number];

export async function getAnimeListStatus(
  userId: string,
  animeId: number
): Promise<ListStatusCategory | null> {
  const items = await prisma.listItem.findMany({
    where: {
      userId,
      animeId,
      category: { in: [...LIST_STATUS_CATEGORIES] },
    },
    select: { category: true },
  });

  if (items.length === 0) return null;

  const priority: ListStatusCategory[] = [
    "completed",
    "watching",
    "on_hold",
    "plan_to_watch",
    "dropped",
  ];

  for (const category of priority) {
    if (items.some((item) => item.category === category)) {
      return category;
    }
  }

  return null;
}

export async function setUniqueListStatus(
  userId: string,
  animeId: number,
  category: ListStatusCategory | null,
  animeTitle: string,
  animeImage: string
): Promise<ListStatusCategory | null> {
  await prisma.$transaction(async (tx) => {
    await tx.listItem.deleteMany({
      where: {
        userId,
        animeId,
        category: { in: [...LIST_STATUS_CATEGORIES] },
      },
    });

    if (category) {
      await tx.listItem.create({
        data: { userId, animeId, animeTitle, animeImage, category },
      });
    }
  });

  return category;
}

export async function removeOtherListStatuses(
  userId: string,
  animeId: number,
  keepCategory: ListStatusCategory
) {
  await prisma.listItem.deleteMany({
    where: {
      userId,
      animeId,
      category: {
        in: LIST_STATUS_CATEGORIES.filter((category) => category !== keepCategory),
      },
    },
  });
}

import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { areFriends } from "@/lib/friends";
import {
  LIST_STATUS_CATEGORIES,
  removeOtherListStatuses,
  type ListStatusCategory,
} from "@/lib/list-status";
import { prisma } from "@/lib/prisma";

const VALID_CATEGORIES = [
  "watching",
  "completed",
  "plan_to_watch",
  "on_hold",
  "dropped",
  "recommendation",
];

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { animeId, animeTitle, animeImage, category, userId } = await req.json();

  if (!animeId || !animeTitle || !category) {
    return NextResponse.json({ error: "Données manquantes" }, { status: 400 });
  }

  if (!VALID_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "Catégorie invalide" }, { status: 400 });
  }

  const targetUserId = userId || session.user.id;

  if (targetUserId !== session.user.id) {
    const friends = await areFriends(session.user.id, targetUserId);

    if (!friends) {
      return NextResponse.json(
        { error: "Vous devez être amis pour ajouter à la liste d'un autre" },
        { status: 403 }
      );
    }
  }

  if (LIST_STATUS_CATEGORIES.includes(category as ListStatusCategory)) {
    await removeOtherListStatuses(
      targetUserId,
      animeId,
      category as ListStatusCategory
    );
  }

  const item = await prisma.listItem.upsert({
    where: {
      userId_animeId_category: {
        userId: targetUserId,
        animeId,
        category,
      },
    },
    update: { animeTitle, animeImage },
    create: {
      userId: targetUserId,
      animeId,
      animeTitle,
      animeImage: animeImage || "",
      category,
    },
  });

  if (category === "recommendation" && targetUserId !== session.user.id) {
    await prisma.recommendation.upsert({
      where: {
        fromUserId_toUserId_animeId: {
          fromUserId: session.user.id,
          toUserId: targetUserId,
          animeId,
        },
      },
      update: { animeTitle, animeImage },
      create: {
        fromUserId: session.user.id,
        toUserId: targetUserId,
        animeId,
        animeTitle,
        animeImage: animeImage || "",
      },
    });
  }

  return NextResponse.json(item);
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const userId = req.nextUrl.searchParams.get("userId") || session.user.id;
  const category = req.nextUrl.searchParams.get("category");

  if (userId !== session.user.id) {
    const friends = await areFriends(session.user.id, userId);
    if (!friends) {
      return NextResponse.json({ error: "Profil réservé aux amis" }, { status: 403 });
    }

    const owner = await prisma.user.findUnique({
      where: { id: userId },
      select: { listsPrivate: true },
    });
    if (owner?.listsPrivate) {
      return NextResponse.json({ error: "Listes privées" }, { status: 403 });
    }
  }

  const where: { userId: string; category?: string } = { userId };
  if (category) where.category = category;

  const items = await prisma.listItem.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(items);
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { animeId, category } = await req.json();

  await prisma.listItem.deleteMany({
    where: {
      userId: session.user.id,
      animeId,
      category,
    },
  });

  return NextResponse.json({ success: true });
}

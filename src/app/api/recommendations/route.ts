import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { areFriends } from "@/lib/friends";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { toUserId, animeId, animeTitle, animeImage } = await req.json();

  if (!toUserId || !animeId || !animeTitle) {
    return NextResponse.json({ error: "Données manquantes" }, { status: 400 });
  }

  const friends = await areFriends(session.user.id, toUserId);

  if (!friends) {
    return NextResponse.json(
      { error: "Vous devez être amis pour recommander un animé" },
      { status: 403 }
    );
  }

  await prisma.recommendation.upsert({
    where: {
      fromUserId_toUserId_animeId: {
        fromUserId: session.user.id,
        toUserId,
        animeId,
      },
    },
    update: { animeTitle, animeImage },
    create: {
      fromUserId: session.user.id,
      toUserId,
      animeId,
      animeTitle,
      animeImage: animeImage || "",
    },
  });

  await prisma.listItem.upsert({
    where: {
      userId_animeId_category: {
        userId: toUserId,
        animeId,
        category: "recommendation",
      },
    },
    update: { animeTitle, animeImage },
    create: {
      userId: toUserId,
      animeId,
      animeTitle,
      animeImage: animeImage || "",
      category: "recommendation",
    },
  });

  return NextResponse.json({ success: true });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const userId = req.nextUrl.searchParams.get("userId") || session.user.id;

  const recommendations = await prisma.recommendation.findMany({
    where: { toUserId: userId },
    include: {
      fromUser: { select: { id: true, name: true, image: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(recommendations);
}

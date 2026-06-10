import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getEminaReviewData } from "@/lib/emina-reviews";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const animeId = parseInt(id, 10);
  if (isNaN(animeId)) {
    return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  }

  const data = await getEminaReviewData(animeId, session.user.id);
  return NextResponse.json(data);
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const animeId = parseInt(id, 10);
  if (isNaN(animeId)) {
    return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  }

  const body = await req.json();
  const rating = Number(body.rating);
  const comment =
    typeof body.comment === "string" ? body.comment.trim() : "";

  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    return NextResponse.json(
      { error: "La note doit être un entier entre 1 et 10." },
      { status: 400 }
    );
  }

  if (comment.length > 2000) {
    return NextResponse.json(
      { error: "Le commentaire ne peut pas dépasser 2000 caractères." },
      { status: 400 }
    );
  }

  await prisma.eminaReview.upsert({
    where: {
      userId_animeId: {
        userId: session.user.id,
        animeId,
      },
    },
    update: {
      rating,
      comment: comment || null,
    },
    create: {
      userId: session.user.id,
      animeId,
      rating,
      comment: comment || null,
    },
  });

  const data = await getEminaReviewData(animeId, session.user.id);
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await params;
  const animeId = parseInt(id, 10);
  if (isNaN(animeId)) {
    return NextResponse.json({ error: "ID invalide" }, { status: 400 });
  }

  await prisma.eminaReview.deleteMany({
    where: { userId: session.user.id, animeId },
  });

  const data = await getEminaReviewData(animeId, session.user.id);
  return NextResponse.json(data);
}

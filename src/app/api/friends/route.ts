import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import {
  acceptFriendRequest,
  countFriends,
  getFriends,
  getFriendStatus,
  removeMutualFollow,
  sendFriendRequest,
} from "@/lib/friends";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const targetUserId = req.nextUrl.searchParams.get("userId");
  const statusFor = req.nextUrl.searchParams.get("statusFor");

  if (statusFor) {
    const status = await getFriendStatus(session.user.id, statusFor);
    return NextResponse.json({ status });
  }

  const userId = targetUserId || session.user.id;
  const [friends, friendCount] = await Promise.all([
    getFriends(userId),
    countFriends(userId),
  ]);

  return NextResponse.json({ friends, friendCount });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { userId } = await req.json();
  if (!userId) {
    return NextResponse.json({ error: "Utilisateur invalide" }, { status: 400 });
  }

  try {
    const result = await sendFriendRequest(session.user.id, userId);
    const status = await getFriendStatus(session.user.id, userId);
    return NextResponse.json({ ...result, status });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { requestId, action, userId } = await req.json();

  if (action === "accept" && requestId) {
    const accepted = await acceptFriendRequest(requestId, session.user.id);
    if (!accepted) {
      return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });
    }
    const status = await getFriendStatus(session.user.id, accepted.fromUserId);
    return NextResponse.json({ status, requestId: accepted.id });
  }

  if (action === "reject" && requestId) {
    const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
    if (!request || request.toUserId !== session.user.id || request.status !== "pending") {
      return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });
    }

    await prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: "rejected" },
    });

    return NextResponse.json({ status: "none" });
  }

  if (action === "cancel" && requestId) {
    const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
    if (!request || request.fromUserId !== session.user.id || request.status !== "pending") {
      return NextResponse.json({ error: "Demande introuvable" }, { status: 404 });
    }

    await prisma.friendRequest.delete({ where: { id: requestId } });
    return NextResponse.json({ status: "none" });
  }

  if (action === "remove" && userId) {
    const request = await prisma.friendRequest.findFirst({
      where: {
        status: "accepted",
        OR: [
          { fromUserId: session.user.id, toUserId: userId },
          { fromUserId: userId, toUserId: session.user.id },
        ],
      },
    });

    if (!request) {
      return NextResponse.json({ error: "Ami introuvable" }, { status: 404 });
    }

    await prisma.friendRequest.delete({ where: { id: request.id } });
    await removeMutualFollow(session.user.id, userId);
    return NextResponse.json({ status: "none" });
  }

  return NextResponse.json({ error: "Action invalide" }, { status: 400 });
}

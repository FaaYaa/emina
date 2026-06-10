import { prisma } from "./prisma";

import type { FriendStatus } from "./friend-types";

export type { FriendStatus };

const userSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  image: true,
} as const;

export async function getFriendRequestBetween(userId: string, otherUserId: string) {
  return prisma.friendRequest.findFirst({
    where: {
      OR: [
        { fromUserId: userId, toUserId: otherUserId },
        { fromUserId: otherUserId, toUserId: userId },
      ],
    },
  });
}

export async function getFriendStatus(
  userId: string,
  otherUserId: string
): Promise<FriendStatus> {
  const request = await getFriendRequestBetween(userId, otherUserId);
  if (!request) return "none";
  if (request.status === "accepted") return "friends";
  if (request.status !== "pending") return "none";

  return request.fromUserId === userId ? "pending_sent" : "pending_received";
}

export async function areFriends(userId: string, otherUserId: string): Promise<boolean> {
  const request = await getFriendRequestBetween(userId, otherUserId);
  return request?.status === "accepted";
}

export async function ensureMutualFollow(userA: string, userB: string) {
  await Promise.all([
    prisma.follow.upsert({
      where: {
        followerId_followingId: { followerId: userA, followingId: userB },
      },
      create: { followerId: userA, followingId: userB },
      update: {},
    }),
    prisma.follow.upsert({
      where: {
        followerId_followingId: { followerId: userB, followingId: userA },
      },
      create: { followerId: userB, followingId: userA },
      update: {},
    }),
  ]);
}

export async function removeMutualFollow(userA: string, userB: string) {
  await Promise.all([
    prisma.follow.deleteMany({
      where: {
        OR: [
          { followerId: userA, followingId: userB },
          { followerId: userB, followingId: userA },
        ],
      },
    }),
  ]);
}

export async function getFriends(userId: string) {
  const requests = await prisma.friendRequest.findMany({
    where: {
      status: "accepted",
      OR: [{ fromUserId: userId }, { toUserId: userId }],
    },
    include: {
      fromUser: { select: userSelect },
      toUser: { select: userSelect },
    },
    orderBy: { updatedAt: "desc" },
  });

  return requests.map((request) =>
    request.fromUserId === userId ? request.toUser : request.fromUser
  );
}

export async function getFriendRequests(userId: string) {
  const [incoming, outgoing] = await Promise.all([
    prisma.friendRequest.findMany({
      where: { toUserId: userId, status: "pending" },
      include: { fromUser: { select: userSelect } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.friendRequest.findMany({
      where: { fromUserId: userId, status: "pending" },
      include: { toUser: { select: userSelect } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return { incoming, outgoing };
}

export async function countFriends(userId: string) {
  return prisma.friendRequest.count({
    where: {
      status: "accepted",
      OR: [{ fromUserId: userId }, { toUserId: userId }],
    },
  });
}

export async function acceptFriendRequest(requestId: string, userId: string) {
  const request = await prisma.friendRequest.findUnique({ where: { id: requestId } });
  if (!request || request.toUserId !== userId || request.status !== "pending") {
    return null;
  }

  const updated = await prisma.friendRequest.update({
    where: { id: requestId },
    data: { status: "accepted" },
  });

  await ensureMutualFollow(request.fromUserId, request.toUserId);
  return updated;
}

export async function sendFriendRequest(fromUserId: string, toUserId: string) {
  if (fromUserId === toUserId) {
    throw new Error("Utilisateur invalide");
  }

  const existing = await getFriendRequestBetween(fromUserId, toUserId);

  if (existing?.status === "accepted") {
    throw new Error("Vous êtes déjà amis");
  }

  if (existing?.status === "pending") {
    if (existing.fromUserId === toUserId) {
      const accepted = await acceptFriendRequest(existing.id, fromUserId);
      return { request: accepted, autoAccepted: true };
    }
    throw new Error("Demande déjà envoyée");
  }

  if (existing?.status === "rejected") {
    const updated = await prisma.friendRequest.update({
      where: { id: existing.id },
      data: { fromUserId, toUserId, status: "pending" },
    });
    return { request: updated, autoAccepted: false };
  }

  const request = await prisma.friendRequest.create({
    data: { fromUserId, toUserId, status: "pending" },
  });

  return { request, autoAccepted: false };
}

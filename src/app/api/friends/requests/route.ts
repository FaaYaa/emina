import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { getFriendRequests } from "@/lib/friends";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const requests = await getFriendRequests(session.user.id);

  return NextResponse.json({
    incoming: requests.incoming.map((request) => ({
      id: request.id,
      user: request.fromUser,
      createdAt: request.createdAt,
    })),
    outgoing: requests.outgoing.map((request) => ({
      id: request.id,
      user: request.toUser,
      createdAt: request.createdAt,
    })),
  });
}

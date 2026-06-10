import { getServerSession } from "next-auth";

import { NextRequest, NextResponse } from "next/server";

import { authOptions } from "@/lib/auth";

import { getFriendStatus, getFriendRequestBetween } from "@/lib/friends";

import { prisma } from "@/lib/prisma";



export async function GET(req: NextRequest) {

  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {

    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  }



  const q = req.nextUrl.searchParams.get("q") || "";

  if (q.length < 1) {

    return NextResponse.json([]);

  }



  const users = await prisma.user.findMany({

    where: {

      AND: [

        { id: { not: session.user.id } },

        {

          OR: [

            { name: { contains: q } },

            { username: { contains: q } },

            { email: { contains: q } },

          ],

        },

      ],

    },

    select: { id: true, name: true, username: true, email: true, image: true },

    take: 10,

  });



  const userId = session.user.id;



  const enriched = await Promise.all(

    users.map(async (user) => {

      const [friendStatus, request] = await Promise.all([

        getFriendStatus(userId, user.id),

        getFriendRequestBetween(userId, user.id),

      ]);



      return {

        ...user,

        friendStatus,

        requestId: request?.status === "pending" || request?.status === "accepted" ? request.id : null,

        isFriend: friendStatus === "friends",

        isMutual: friendStatus === "friends",

        isFollowing: friendStatus === "friends",

      };

    })

  );



  return NextResponse.json(enriched);

}


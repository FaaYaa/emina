import { getServerSession } from "next-auth";

import { NextResponse } from "next/server";

import { authOptions } from "@/lib/auth";

import { getFriends } from "@/lib/friends";



export async function GET() {

  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {

    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  }



  const users = await getFriends(session.user.id);



  return NextResponse.json(users);

}


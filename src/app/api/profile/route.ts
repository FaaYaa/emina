import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDisplayName, validateImageUrl, validateUsername } from "@/lib/user";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      image: true,
      profilePrivate: true,
      listsPrivate: true,
      statsPrivate: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
  }

  return NextResponse.json({
    ...user,
    displayName: getDisplayName(user),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await req.json();
  const username = typeof body.username === "string" ? body.username.trim() : undefined;
  const image = typeof body.image === "string" ? body.image.trim() : undefined;
  const profilePrivate =
    typeof body.profilePrivate === "boolean" ? body.profilePrivate : undefined;
  const listsPrivate =
    typeof body.listsPrivate === "boolean" ? body.listsPrivate : undefined;
  const statsPrivate =
    typeof body.statsPrivate === "boolean" ? body.statsPrivate : undefined;

  if (username !== undefined) {
    const usernameError = validateUsername(username);
    if (usernameError) {
      return NextResponse.json({ error: usernameError }, { status: 400 });
    }

    const taken = await prisma.user.findFirst({
      where: {
        username,
        NOT: { id: session.user.id },
      },
    });
    if (taken) {
      return NextResponse.json({ error: "Ce pseudo est déjà pris." }, { status: 409 });
    }
  }

  if (image !== undefined && image !== "") {
    const imageError = validateImageUrl(image);
    if (imageError) {
      return NextResponse.json({ error: imageError }, { status: 400 });
    }
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(username !== undefined && { username: username || null }),
      ...(image !== undefined && { image: image || null }),
      ...(profilePrivate !== undefined && { profilePrivate }),
      ...(listsPrivate !== undefined && { listsPrivate }),
      ...(statsPrivate !== undefined && { statsPrivate }),
    },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      image: true,
      profilePrivate: true,
      listsPrivate: true,
      statsPrivate: true,
    },
  });

  return NextResponse.json({
    ...user,
    displayName: getDisplayName(user),
  });
}

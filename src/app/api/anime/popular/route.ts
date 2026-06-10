import { NextRequest, NextResponse } from "next/server";
import { getPopularAnime } from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const pageParam = req.nextUrl.searchParams.get("page") ?? "1";
  const page = Math.max(1, parseInt(pageParam, 10) || 1);
  const data = await getPopularAnime(page);

  return NextResponse.json(data);
}

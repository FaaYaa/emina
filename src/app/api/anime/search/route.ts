import { NextRequest, NextResponse } from "next/server";
import { searchAnimePaginated } from "@/lib/anime-search";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") || "";
  const page = Math.max(1, parseInt(req.nextUrl.searchParams.get("page") ?? "1", 10) || 1);

  if (q.trim().length < 2) {
    return NextResponse.json({ anime: [], page: 1, totalPages: 1, totalResults: 0 });
  }

  const results = await searchAnimePaginated(q, page);
  return NextResponse.json(results);
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePlatformSession } from "@/lib/auth";

// Finds clubs by name, code or web address so staff can pick the OLD club a returning customer used to have. Staff only; at most 8
// answers and only the few fields needed to recognise a club.
export async function GET(req: NextRequest) {
  const staff = await requirePlatformSession().catch(() => null);
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ clubs: [] });
  const clubs = await prisma.club.findMany({
    where: { OR: [
      { name: { contains: q, mode: "insensitive" } },
      { code: { contains: q, mode: "insensitive" } },
      { slug: { contains: q.replace(/^https?:\/\//i, "").split(".")[0], mode: "insensitive" } },
    ] },
    orderBy: { createdAt: "desc" },
    take: 8,
    select: { id: true, name: true, code: true, slug: true, active: true },
  });
  return NextResponse.json({ clubs });
}

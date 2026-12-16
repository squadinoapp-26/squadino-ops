import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPlatformUser, canReviewSignups, PLATFORM_ROLE_LABELS } from "@/lib/auth";
import { recordAudit } from "@/lib/auditLog.server";
import { parseClubLinkRequest } from "@/lib/clubLinks";
import { isMissingTable } from "@/lib/prismaErrors";

// Staff link a new signup to the OLD club it replaces (a returning customer). Only a record is made: nothing is copied or changed in
// either club. A written reason is required, and the Logs get an entry on the signup and one on the old club, with the person's name.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await getPlatformUser();
  if (!staff || !canReviewSignups(staff.role)) return NextResponse.json({ error: "Only platform staff who review signups can link clubs." }, { status: 403 });

  const parsed = parseClubLinkRequest(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const signup = await prisma.signupRequest.findUnique({ where: { id }, select: { id: true, clubName: true, contactEmail: true, status: true } });
  if (!signup) return NextResponse.json({ error: "Signup not found" }, { status: 404 });
  if (signup.status === "REJECTED") return NextResponse.json({ error: "A rejected signup can't be linked to an old club." }, { status: 409 });

  const oldClub = await prisma.club.findUnique({ where: { id: parsed.value.oldClubId }, select: { id: true, name: true, code: true } });
  if (!oldClub) return NextResponse.json({ error: "That club was not found." }, { status: 404 });

  // If the signup has already been approved, its club is the one made from it (found by name and owner, like the signup page does).
  const newClub = signup.status === "APPROVED"
    ? await prisma.club.findFirst({
        where: { name: signup.clubName, users: { some: { email: signup.contactEmail, role: "ADMIN" } } },
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true },
      })
    : null;
  if (newClub && newClub.id === oldClub.id) return NextResponse.json({ error: "A club can't be linked to itself." }, { status: 400 });

  try {
    const existing = await prisma.clubLink.findFirst({ where: { signupId: id, oldClubId: oldClub.id }, select: { id: true } });
    if (existing) return NextResponse.json({ error: "These two are already linked." }, { status: 409 });
    await prisma.clubLink.create({
      data: {
        signupId: id,
        oldClubId: oldClub.id,
        oldClubName: oldClub.name,
        newClubId: newClub?.id ?? null,
        note: parsed.value.note,
        linkedByName: staff.name,
        linkedByRole: staff.role,
      },
    });
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ error: "The database update for linking clubs hasn't been run yet (neon-returning-clubs.sql)." }, { status: 503 });
    throw e;
  }

  const who = `${staff.name} (${PLATFORM_ROLE_LABELS[staff.role] ?? staff.role})`;
  await recordAudit(staff, {
    action: "signup.club_linked",
    targetType: "signup",
    targetId: id,
    targetLabel: signup.clubName,
    note: `Linked to the old club ${oldClub.name} (${oldClub.code}) by ${who} · Reason: ${parsed.value.note}`,
  });
  await recordAudit(staff, {
    action: "club.linked",
    targetType: "club",
    targetId: oldClub.id,
    targetLabel: oldClub.name,
    note: `The new account ${signup.clubName} replaces this club (linked by ${who}) · Reason: ${parsed.value.note}`,
  });
  return NextResponse.json({ ok: true });
}

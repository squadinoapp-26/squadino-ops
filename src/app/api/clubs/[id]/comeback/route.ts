import { NextRequest, NextResponse } from "next/server";
import { requirePlatformSession } from "@/lib/auth";
import { assertClubAccess } from "@/lib/clubAccess.server";
import { ClubAppError, runClubBillingAction } from "@/lib/clubBillingApi.server";

// Re-sends the "come back" link to a club inside its 7 days after a cancellation (grace period). Every staff role may do it: it
// only emails the customer a private link, changes nothing in Stripe and takes no money. The club app checks the club really is
// inside its 7 days and writes the Logs entry (billing.comeback_link_sent) with this person's name.
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await requirePlatformSession().catch(() => null);
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const locked = await assertClubAccess(staff, id);
  if (locked) return locked;
  try {
    await runClubBillingAction(id, "send_comeback", staff.name);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof ClubAppError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}

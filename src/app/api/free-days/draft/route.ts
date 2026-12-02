import { NextRequest, NextResponse } from "next/server";
import { requirePlatformSession, canPrepareFreeDays } from "@/lib/auth";
import { readJson } from "@/lib/readJson";
import { assertNotRateLimited, recordFailedAttempt, RateLimitedError } from "@/lib/rateLimit";
import { parseDraftRequest } from "@/lib/freeDaysDraft";
import { draftFreeDaysText } from "@/lib/freeDaysDraft.server";

// "Write it for me": turns a few key words into a draft of the Free days email boxes. It only returns text for the form; it changes nothing,
// sends nothing and is not written to the Logs (the free days themselves are, with the words staff finally chose). Everyone who can prepare
// Free days may use it. 30 drafts per person per 15 minutes (the `ip:` prefix gives the 30 cap) so a stuck button can't run up a bill.
export async function POST(req: NextRequest) {
  const staff = await requirePlatformSession().catch(() => null);
  if (!staff || !canPrepareFreeDays(staff.role)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const input = parseDraftRequest(await readJson(req));
  if (typeof input === "string") return NextResponse.json({ error: input }, { status: 400 });
  const key = `ip:fddraft:${staff.id}`;
  try {
    await assertNotRateLimited([key]);
  } catch (e) {
    if (e instanceof RateLimitedError) return NextResponse.json({ error: "That's a lot of drafts. Try again in a few minutes, or type the boxes yourself." }, { status: 429 });
    return NextResponse.json({ error: "Try again in a minute." }, { status: 503 });
  }
  await recordFailedAttempt([key]).catch(() => {});
  const draft = await draftFreeDaysText(input.notes, "Squadino");
  if (typeof draft === "string") return NextResponse.json({ error: draft }, { status: 502 });
  return NextResponse.json({ ok: true, draft });
}

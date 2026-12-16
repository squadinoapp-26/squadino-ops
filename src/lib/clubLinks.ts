import { cleanReason } from "@/lib/cleanReason";

// Linking a NEW club's signup to the OLD club it replaces (owner, 2026-12-15): a record both club pages show. Nothing is copied.
// The customer's typed answer ("Are you a returning club?") is only a hint: an email or a club name is not proof of who someone is
// (security rule 1), so staff pick the old club themselves and always say why they are sure.
export interface ClubLinkRequest { oldClubId: string; note: string }

export function parseClubLinkRequest(body: unknown): { ok: true; value: ClubLinkRequest } | { ok: false; error: string } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const oldClubId = typeof b.oldClubId === "string" ? b.oldClubId.trim() : "";
  if (!oldClubId) return { ok: false, error: "Choose the old club first." };
  const note = cleanReason(b.note);
  if (!note) return { ok: false, error: "Say how you know this is the same customer (for example, same owner email, or they confirmed it)." };
  return { ok: true, value: { oldClubId, note } };
}

/** What the old club page says about a link (this club is the OLD one). */
export function replacedByLine(newName: string | null): string {
  return newName ? `Replaced by a new account: ${newName}` : "Replaced by a new account (not created yet)";
}

/** What the new club page says about a link (this club is the NEW one). */
export function replacesLine(oldName: string): string {
  return `Replaces the old club ${oldName}`;
}

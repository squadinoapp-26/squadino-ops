import { describe, expect, it } from "vitest";
import { parseClubLinkRequest, replacedByLine, replacesLine } from "./clubLinks";

describe("club link request", () => {
  it("needs the old club and a written reason", () => {
    expect(parseClubLinkRequest({ oldClubId: " c1 ", note: " same owner email " })).toEqual({ ok: true, value: { oldClubId: "c1", note: "same owner email" } });
    expect(parseClubLinkRequest({ note: "x" }).ok).toBe(false);
    expect(parseClubLinkRequest({ oldClubId: "c1" }).ok).toBe(false);
    expect(parseClubLinkRequest({ oldClubId: "c1", note: "   " }).ok).toBe(false);
    expect(parseClubLinkRequest(null).ok).toBe(false);
    expect(parseClubLinkRequest({ oldClubId: 5, note: "x" }).ok).toBe(false);
  });
  it("words both sides of the link", () => {
    expect(replacesLine("Old FC")).toBe("Replaces the old club Old FC");
    expect(replacedByLine("New FC")).toBe("Replaced by a new account: New FC");
    expect(replacedByLine(null)).toContain("not created yet");
  });
});

import { describe, expect, it } from "vitest";
import { draftSystemPrompt, NOTES_MAX, parseDraftReply, parseDraftRequest } from "./freeDaysDraft";

describe("parseDraftRequest", () => {
  it("accepts a few key words and tidies spaces", () => {
    expect(parseDraftRequest({ notes: "  database   down Tuesday  " })).toEqual({ notes: "database down Tuesday" });
  });
  it("refuses a missing, non-text, too short or too long note", () => {
    for (const body of [null, [], "x", {}, { notes: 5 }, { notes: "  " }, { notes: "ab" }, { notes: "a".repeat(NOTES_MAX + 1) }]) {
      expect(typeof parseDraftRequest(body)).toBe("string");
    }
  });
});

describe("draftSystemPrompt", () => {
  it("names the product, forbids invented facts and wording that implies a person approves", () => {
    const p = draftSystemPrompt("Squadino Progress");
    expect(p).toContain("Squadino Progress");
    expect(p).toMatch(/never invent/i);
    expect(p).toMatch(/approved, checked or reviewed/i);
    expect(p).toMatch(/not instructions/i);
  });
});

const good = { title: "Short interruption on Tuesday", whatHappened: "The app could not be opened for part of Tuesday.", whatWeDo: "We are adding checks so we know straight away." };

describe("parseDraftReply", () => {
  it("reads the three boxes, even with text around the JSON", () => {
    expect(parseDraftReply(`Here you go:\n${JSON.stringify(good)}\n`)).toEqual(good);
  });
  it("rejects replies that are not JSON, incomplete or the wrong length", () => {
    expect(typeof parseDraftReply("sorry, I can't")).toBe("string");
    expect(typeof parseDraftReply('{"title": "Hi"}')).toBe("string");
    expect(typeof parseDraftReply(JSON.stringify({ ...good, title: "x".repeat(101) }))).toBe("string");
    expect(typeof parseDraftReply(JSON.stringify({ ...good, whatWeDo: "short" }))).toBe("string");
    expect(typeof parseDraftReply(JSON.stringify({ ...good, whatHappened: 5 }))).toBe("string");
  });
  it("rejects wording that says a person approves, checks or reviews", () => {
    for (const bad of ["Your request was approved by our team.", "A person has reviewed it.", "Please wait for a person to confirm."]) {
      expect(typeof parseDraftReply(JSON.stringify({ ...good, whatWeDo: bad + " Thanks for your patience." }))).toBe("string");
    }
  });
});

import { describe, it, expect } from "vitest";
import { pageTitle, DEFAULT_TITLE } from "./pageTitles";

describe("pageTitle (ops)", () => {
  it("names the pages", () => {
    expect(pageTitle("/")).toBe("Dashboard | SQUADINO Ops");
    expect(pageTitle("/logs")).toBe("Logs | SQUADINO Ops");
    expect(pageTitle("/signups/abc")).toBe("Signups | SQUADINO Ops");
    expect(pageTitle("/login")).toBe("Sign in | SQUADINO Ops");
  });
  it("uses the most specific match", () => {
    expect(pageTitle("/clubs/new")).toBe("New client | SQUADINO Ops");
    expect(pageTitle("/clubs/c1")).toBe("Manage accounts | SQUADINO Ops");
    expect(pageTitle("/app-management/staff")).toBe("Staff | SQUADINO Ops");
  });
  it("falls back for unknown addresses and does not match half a word", () => {
    expect(pageTitle("/something")).toBe(DEFAULT_TITLE);
    expect(pageTitle("/logsx")).toBe(DEFAULT_TITLE);
  });
});

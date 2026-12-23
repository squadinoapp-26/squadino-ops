// The title of each ops page in the browser tab (and the first thing a screen reader says when a page opens).
// Without this every page said "SQUADINO Ops". Longest matching start of the address wins.

export const DEFAULT_TITLE = "SQUADINO Ops";

const TITLES: [string, string][] = [
  ["/login", "Sign in"],
  ["/forgot-password", "Forgotten password"],
  ["/reset-password", "Set a new password"],
  ["/clubs/new", "New client"],
  ["/clubs", "Manage accounts"],
  ["/signups", "Signups"],
  ["/approvals", "Approvals"],
  ["/free-days", "Free days"],
  ["/logs", "Logs"],
  ["/restricted-words", "Restricted words"],
  ["/sports", "Sports list"],
  ["/app-management/packages", "Packages"],
  ["/app-management/staff", "Staff"],
  ["/app-management", "App management"],
];

const SORTED = [...TITLES].sort((a, b) => b[0].length - a[0].length);

/** The tab title for an address such as "/signups/abc", or "Dashboard | SQUADINO Ops" for the home page. */
export function pageTitle(pathname: string): string {
  const path = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  if (path === "/") return "Dashboard | SQUADINO Ops";
  for (const [prefix, title] of SORTED) {
    if (path === prefix || path.startsWith(prefix + "/")) return `${title} | SQUADINO Ops`;
  }
  return DEFAULT_TITLE;
}

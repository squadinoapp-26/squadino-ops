"use client";

import { usePathname } from "next/navigation";
import { pageTitle } from "@/lib/pageTitles";

// The page's own title in the browser tab (WCAG 2.4.2). React puts a <title> rendered here into the document head, on
// the server as well, so the right title is in the page from the first byte. The root layout deliberately has no fixed
// `title`: Next would write it back over this one.
export default function PageTitle() {
  const pathname = usePathname();
  return <title>{pageTitle(pathname)}</title>;
}

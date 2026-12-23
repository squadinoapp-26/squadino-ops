import type { Metadata } from "next";
import "./globals.css";
import LiveRefresh from "@/components/LiveRefresh";
import PageTitle from "@/components/PageTitle";

export const metadata: Metadata = {
  description: "Squadino platform management console",
  robots: { index: false, follow: false },
  icons: { icon: "/logo.png", apple: "/apple-touch-icon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <PageTitle />
        <main>{children}</main>
        <LiveRefresh />
      </body>
    </html>
  );
}

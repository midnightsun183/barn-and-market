import type { Metadata, Viewport } from "next";
import { Fraunces, Libre_Franklin } from "next/font/google";
import type { ReactNode } from "react";
import { Footer, Header } from "@/components/shell";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { colorVars, colors } from "@/lib/tokens";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "opsz"], variable: "--font-fraunces" });
const franklin = Libre_Franklin({ subsets: ["latin"], variable: "--font-franklin" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: know the people who grow your food`, template: `%s | ${SITE_NAME}` },
  description: "Find the farms, stands, CSAs, farmers markets and backyard gardens near you.",
  openGraph: { siteName: SITE_NAME, type: "website", images: ["/icon-512.png"] },
};
export const viewport: Viewport = { themeColor: colors.paper };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${franklin.variable}`} style={colorVars}>
      <body>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

// metadataBase lets the per-verdict OG image URLs (relative "/api/og?…") resolve to absolute
// for crawlers. Overridable by env for the tailnet deploy; defaults to the public app.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://modelmap.vercel.app"),
  alternates: { canonical: "/" },
  title: "ModelMap: find a genomic AI model",
  description:
    "Say what data you have and what you want to get from it. ModelMap tells you which class of genomic model fits, warns you about the wrong tool, and lists models to try. Research-use only.",
  openGraph: {
    title: "ModelMap: find a genomic AI model",
    description:
      "Say what data you have and what you want to get from it. ModelMap tells you which class of genomic model fits, warns you about the wrong tool, and lists models to try. Research-use only.",
    url: "/",
    siteName: "ModelMap",
    type: "website",
    images: [{ url: "/api/og", width: 1200, height: 630, alt: "ModelMap" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ModelMap: find a genomic AI model",
    description:
      "Say what data you have and what you want to get from it. ModelMap tells you which class of genomic model fits, warns you about the wrong tool, and lists models to try. Research-use only.",
    images: ["/api/og"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}

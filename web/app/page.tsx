// Server wrapper. Its only job beyond rendering the app is per-verdict metadata: when the
// URL carries a shared verdict (?have=…&tools=…), generateMetadata runs the SAME engine and
// emits verdict-specific OG/Twitter tags + a dynamic OG image, so a pasted ModelMap link
// unfurls into the actual ruling. No DB — the verdict is reconstructed from the URL.
import type { Metadata } from "next";
import ModelMapApp from "./ModelMapApp";
import { decodeShare, encodeShare, hasShare } from "@/lib/share";
import { summarize } from "@/lib/verdict";

type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const state = decodeShare(sp);

  if (!hasShare(state)) {
    // bare app: inherit the default site card from layout.tsx
    return {};
  }

  const v = summarize(state);
  const ogUrl = `/api/og?${encodeShare(state)}`;
  const canonical = `/?${encodeShare(state)}`;

  return {
    title: v.title,
    description: v.description,
    alternates: { canonical },
    openGraph: {
      title: v.title,
      description: v.description,
      url: canonical,
      siteName: "ModelMap",
      type: "website",
      images: [{ url: ogUrl, width: 1200, height: 630, alt: v.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: v.title,
      description: v.description,
      images: [ogUrl],
    },
  };
}

export default function Page() {
  return <ModelMapApp />;
}

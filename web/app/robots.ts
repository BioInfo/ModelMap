import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    // The share picture lives under /api, and link previews need it.
    rules: { userAgent: "*", allow: ["/", "/api/og"], disallow: ["/api/ask", "/api/report"] },
    sitemap: "https://modelmap.vercel.app/sitemap.xml",
  };
}

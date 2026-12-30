/** @type {import('next').NextConfig} */
// The public app is fully client-side: the wizard, browse, and the bring-your-own-key
// "Ask" flow all run in the browser, so it deploys to any static/serverless host with no
// secret. The optional /api/ask route is a local/dev fallback that reads MODELMAP_GATEWAY
// + a key at runtime; it stays dormant (503) when unconfigured.
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
module.exports = nextConfig;

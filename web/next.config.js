/** @type {import('next').NextConfig} */
// The public app is fully client-side: the wizard, browse, and the bring-your-own-key
// "Ask" flow all run in the browser, so it deploys to any static/serverless host with no
// secret. The optional /api/ask route is a local/dev fallback that reads MODELMAP_GATEWAY
// + a key at runtime; it stays dormant (503) when unconfigured.
const nextConfig = {};
module.exports = nextConfig;

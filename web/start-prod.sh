#!/usr/bin/env bash
# Production launcher: ensure deps, rebuild if source changed, then serve with `next start`.
# Used for a self-hosted deploy (a LaunchAgent / systemd unit running this script). The
# public app is also deployable to any static/serverless host (e.g. Vercel) with no script.
#
# The optional /api/ask route reads its endpoint + key from env or a local config file
# (see .env.example); it stays dormant (503) when unconfigured. The deterministic wizard,
# browse, and the bring-your-own-key Ask flow need no server key.
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
cd "$HOME/apps/ModelMap/web" || exit 1

# First boot after a fresh sync: install deps.
if [ ! -d node_modules ]; then
  npm ci 2>/dev/null || npm install || exit 1
fi

# Rebuild when source changed or no build exists. Turbopack panics on this fleet; use webpack.
if [ ! -d .next ] || [ app -nt .next/BUILD_ID ] 2>/dev/null; then
  npm run build || exit 1
fi

exec npm run start

#!/usr/bin/env bash
# Start the فاتورة server edition. Needs Node 22.5+ (built-in node:sqlite).
set -euo pipefail
cd "$(dirname "$0")"
if ! node -e "require('node:sqlite')" >/dev/null 2>&1; then
  echo "This edition needs Node 22.5 or newer (for the built-in SQLite module)."
  echo "Installed: $(node -v 2>/dev/null || echo 'node not found')"
  exit 1
fi
exec node server.js "$@"

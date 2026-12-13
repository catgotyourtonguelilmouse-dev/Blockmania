#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/app/src/main/assets/three.module.js"
URL='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'
mkdir -p "$(dirname "$DEST")"
curl --fail --location --retry 3 --output "$DEST.tmp" "$URL"
if ! grep -q 'REVISION' "$DEST.tmp"; then
  echo 'Downloaded file does not look like the expected Three.js module.' >&2
  rm -f "$DEST.tmp"
  exit 1
fi
mv "$DEST.tmp" "$DEST"
echo "Prepared bundled Three.js: $(wc -c < "$DEST") bytes"

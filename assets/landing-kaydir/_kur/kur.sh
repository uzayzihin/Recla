#!/bin/sh
# landing-kaydir paketi: kaydir.src.js + beyin.src.js + ../sahne-fabrika/cekirdek.js + three@0.186.1 (MIT) → kaydir.js
# Kullanım: mkdir -p /gecici/x && cd /gecici/x && npm i three@0.186.1 esbuild@0.25.10 ; sh kur.sh /gecici/x
set -e
NM="$1/node_modules"
D="$(cd "$(dirname "$0")/.." && pwd)"
"$NM/.bin/esbuild" "$D/kaydir.src.js" --bundle --minify --format=esm --target=es2020 \
  --alias:three/webgpu="$NM/three/build/three.webgpu.js" --alias:three="$NM/three/build/three.webgpu.js" \
  --alias:three/addons="$NM/three/examples/jsm" \
  --legal-comments=none --outfile="$D/kaydir.js" --log-level=warning
cp "$NM/three/LICENSE" "$D/LISANS-three.txt"
ls -l "$D/kaydir.js"

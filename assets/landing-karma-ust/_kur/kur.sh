#!/bin/sh
# Karma 1 paketi: karma.src.js + beyin3.js + ../sahne-fabrika/cekirdek.js + three@0.186.1 (MIT) → karma.js (tek dosya, küçültülmüş, harici CDN yok)
# Ön kare (on-izleme) prototip/landing-fabrika ile aynı blok: kadraj orijinalle aynı olduğu için ayrıca basılmaz.
# Kullanım: mkdir -p /gecici/x && cd /gecici/x && npm i three@0.186.1 esbuild@0.25.10 ; sh kur.sh /gecici/x
set -e
NM="$1/node_modules"
D="$(cd "$(dirname "$0")/.." && pwd)"
"$NM/.bin/esbuild" "$D/karma.src.js" --bundle --minify --format=esm --target=es2020 \
  --alias:three/webgpu="$NM/three/build/three.webgpu.js" --alias:three="$NM/three/build/three.webgpu.js" \
  --alias:three/addons="$NM/three/examples/jsm" \
  --legal-comments=none --outfile="$D/karma.js" --log-level=warning
ls -l "$D/karma.js"

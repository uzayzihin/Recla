#!/bin/sh
# Recla Fabrikası paketi: fabrika.src.js + three@0.186.1 (MIT) → fabrika.js (tek dosya, küçültülmüş, harici CDN yok).
# Kullanım: sh assets/sahne-fabrika/_kur/kur.sh <three ve esbuild kurulu node_modules klasörünün üstü>
# Örnek:   mkdir -p /gecici/x && cd /gecici/x && npm i three@0.186.1 esbuild@0.25.10 ; sh kur.sh /gecici/x
set -e
NM="$1/node_modules"
D="$(cd "$(dirname "$0")/.." && pwd)"
"$NM/.bin/esbuild" "$D/fabrika.src.js" --bundle --minify --format=esm --target=es2020 \
  --alias:three/webgpu="$NM/three/build/three.webgpu.js" --alias:three="$NM/three/build/three.webgpu.js" \
  --alias:three/addons="$NM/three/examples/jsm" \
  --legal-comments=none --outfile="$D/fabrika.js" --metafile="$D/_kur/meta.json" --log-level=warning
cp "$NM/three/LICENSE" "$D/LISANS-three.txt"
ls -l "$D/fabrika.js"

#!/bin/sh
# Recla Fabrikası paketi: fabrika.src.js + cekirdek.js + three@0.186.1 (MIT) → fabrika.js (tek dosya, küçültülmüş, harici CDN yok)
# + onizleme.src.js + cekirdek.js → küçültülmüş IIFE, sahne/fabrika/index.html içindeki <script id="on-izleme"> bloğuna gömülür.
# Kullanım: sh assets/sahne-fabrika/_kur/kur.sh <three ve esbuild kurulu node_modules klasörünün üstü>
# Örnek:   mkdir -p /gecici/x && cd /gecici/x && npm i three@0.186.1 esbuild@0.25.10 ; sh kur.sh /gecici/x
set -e
NM="$1/node_modules"
D="$(cd "$(dirname "$0")/.." && pwd)"
"$NM/.bin/esbuild" "$D/fabrika.src.js" --bundle --minify --format=esm --target=es2020 \
  --alias:three/webgpu="$NM/three/build/three.webgpu.js" --alias:three="$NM/three/build/three.webgpu.js" \
  --alias:three/addons="$NM/three/examples/jsm" \
  --legal-comments=none --outfile="$D/fabrika.js" --metafile="$D/_kur/meta.json" --log-level=warning
"$NM/.bin/esbuild" "$D/onizleme.src.js" --bundle --minify --format=iife --target=es2020 --legal-comments=none \
  --outfile="$D/_kur/onizleme.min.js" --log-level=warning
# KA22 (12 Eki): sayfa köke taşındı (hat_bas.py SAYFA ile aynı)
python3 - "$D/_kur/onizleme.min.js" "$D/../../sahne/fabrika/index.html" <<'PY'
import sys, re
js = open(sys.argv[1], encoding="utf-8").read().strip().replace("</", "<\\/")
p = sys.argv[2]; h = open(p, encoding="utf-8").read()
h, n = re.subn(r'(<script id="on-izleme">).*?(</script>)', lambda m: m.group(1) + js + m.group(2), h, flags=re.S)
assert n == 1, "on-izleme bloğu yok"
open(p, "w", encoding="utf-8").write(h)
print("ön kare gömüldü", len(js), "B")
PY
cp "$NM/three/LICENSE" "$D/LISANS-three.txt"
ls -l "$D/fabrika.js"

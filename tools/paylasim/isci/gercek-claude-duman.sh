#!/bin/sh
# Gerçek claude CLI ile başsız kip duman sınaması (planın kullanımından az bir miktar düşer; kredi ve paylaşım yok: köprü sahte kipte).
# Ölçer: --mcp-config içindeki ${VAR} genişletmesi · --tools "" ile yalnız köprü araçları · stream-json satırları · --resume.
# Koşu: CLAUDE_BIN=<claude yolu> sh isci/gercek-claude-duman.sh   (tools/paylasim kökünden)
set -e
K=$(cd "$(dirname "$0")/.." && pwd); C=${CLAUDE_BIN:-claude}; T=$(mktemp -d)
mkdir -p "$T/veri" "$T/calisma"
sed "s|/motor/mcp-sunucu.mjs|$K/mcp-sunucu.mjs|" "$K/isci/mcp-bassiz.json" > "$T/mcp.json"
kos() { i=$1; shift; (cd "$T/calisma" && env -u FFMPEG PAYLASIM_VERI="$T/veri" HIGGSFIELD_KIP=sahte "$C" -p "$i" --output-format stream-json --verbose \
  --mcp-config "$T/mcp.json" --strict-mcp-config --tools "" --allowedTools "mcp__recla-paylasim__*" --permission-mode dontAsk --max-turns 4 "$@" < /dev/null) }
kos "recla-paylasim hesaplari_listele aracını bir kez çağır; araç listende paylas ve onayla var mı, tek satır yaz." > "$T/1.jsonl"
S=$(node -e "const l=require('fs').readFileSync(process.argv[1],'utf8').trim().split('\n').map(JSON.parse);console.log(l.at(-1).session_id)" "$T/1.jsonl")
kos "Önceki cevabında kaç hesap vardı? Yalnız sayıyı yaz." --resume "$S" > "$T/2.jsonl"
node -e "
const fs=require('fs'),oku=f=>fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse)
const a=oku(process.argv[1]),b=oku(process.argv[2]),ini=a.find(x=>x.type==='system'&&x.subtype==='init')
const araclar=ini.tools||[], yerlesik=araclar.filter(t=>!t.startsWith('mcp__'))
console.log('VERI genişledi:', fs.existsSync(process.argv[3]+'/veri/durum.json'))
console.log('yerleşik araç:', yerlesik.length, '| köprü aracı:', araclar.length, '| paylas:', araclar.some(t=>t.endsWith('__paylas')), '| onayla:', araclar.some(t=>t.endsWith('__onayla')))
console.log('1. sonuç:', a.at(-1).result)
console.log('2. sonuç:', b.at(-1).result, '| aynı oturum:', b.at(-1).session_id===a.at(-1).session_id)
" "$T/1.jsonl" "$T/2.jsonl" "$T"

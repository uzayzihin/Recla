#!/bin/bash
# PR'ı yalnız dev'e, ölçülen başta ve bütün kontroller «pass/skipping» iken birleştirir (recla-bilinc#785).
# 21 Kas ölçümü: «durum: ,SUCCESS» koşulu sonucu gelmemiş kontrolü atladı; burada bekleyen kontrol de başarısız sayılır.
# kullanım: dev_birlestir.sh <PR no>     · main PR'ı reddeder (main yalnız The Reader'ın «birleştir #N» sözüyle).
set -u; G=${GH:-~/.local/bin/gh}; R=uzayzihin/Recla; N=$1
b=$($G pr view "$N" -R $R --json baseRefName -q .baseRefName); [ "$b" = dev ] || { echo "RET: taban $b, dev değil"; exit 3; }
H=$($G pr view "$N" -R $R --json headRefOid -q .headRefOid)
$G pr checks "$N" -R $R --watch --interval 20 >/dev/null 2>&1
f=$($G pr checks "$N" -R $R 2>&1 | grep -v '^ \|hint' | awk -F'\t' 'NF>1 && $2!="pass" && $2!="skipping"' | wc -l | tr -d ' ')
n=$($G pr checks "$N" -R $R 2>&1 | grep -v '^ \|hint' | awk -F'\t' 'NF>1' | wc -l | tr -d ' ')
[ "$n" -gt 0 ] && [ "$f" = 0 ] || { echo "RET: kontrol $n, geçmeyen $f"; exit 4; }
$G pr merge "$N" -R $R --merge --match-head-commit "$H" >/dev/null 2>&1
$G pr view "$N" -R $R --json state,mergeCommit -q '"\(.state) \(.mergeCommit.oid)"'

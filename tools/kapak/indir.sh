#!/bin/bash
# Higgsfield üretim kimliğinden (hf_…) tam boy görseli indirir: önce .png, olmazsa _min.webp.
# kullanım: indir.sh <kullanıcı yolu, ör. user_3MF…> <hf_… kimliği> <çıktı.png>
B="https://d8j0ntlcm91z4.cloudfront.net/$1/$2"
for s in .png _min.webp; do c=$(curl -s -o "$3" -w '%{http_code}' "$B$s"); [ "$c" = 200 ] && { file "$3" | cut -d: -f2; exit 0; }; done
echo "indirilemedi"; rm -f "$3"; exit 1

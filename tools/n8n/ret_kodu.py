#!/usr/bin/env python3
"""Ret kodu onarımı (26 Eki): n8n respondToWebhook v1 yanıt kodunu `options.responseCode` altında okur; üst düzey
`responseCode` yok sayılıp 200 dönüyordu (ilk deneme `options: {}` eklemek yetmedi, 13:40 canlı ölçüm). Canlı akışlarda
yalnız üst düzey `responseCode`'u `options.responseCode`'a TAŞIR; başka hiçbir alana dokunmaz.

  prova (varsayılan): canlı akışı okur, eklenecek düğümleri yazar, canlıya yazmaz.
  --uygula: yedek (akış JSON'u; credential değeri akışta yoktur) → PUT → önceden aktifse yeniden aktive →
            imzasız POST '{}' ile ret sınaması (beklenen 401; ret dalı yan etkisizdir, DB'ye yazmaz).
Sırlar ortamdan (kasa.sh n8n-api) gelir; ekrana basılmaz.
"""
import argparse, datetime, json, os, sys, urllib.request, urllib.error

AKISLAR = [  # (ad, canlı kimlik, ret sınaması yolu ya da None)
    ("cal-booking", "JiyjlAC5YflU8jAm", "/webhook/cal-booking"),
    ("ig-inbound", "OAHEbl4E297SBpuo", "/webhook/ig-inbound"),
    ("mail-inbound", "isE7638SSTLzaLgA", None),  # PASİF: sınama 404 döner, yapılmaz
    # İç zincir (26 Eki ölçüldü: api/teshis.js 4xx ile ok:false'u aynı 502'ye çevirir; send-mail çağıranları neverError /
    # continueRegularOutput). Webhook'ları n8n Header Auth'lu: imzasız POST akışa girmeden 403 alır → düğüm kodu
    # imzasız sınamayla ölçülemez; doğrulama yapısal (üst düzey responseCode kalmadı) + sonraki gerçek çalışma kaydı.
    ("teshis-formu", "9gJuJIf8tcAgWAyX", None),
    ("mail-outbound", "NP7jSGMCIkwy8sbh", None),
]
B = os.environ.get("N8N_API_URL", "https://n8n.recla.app").rstrip("/")
K = os.environ.get("N8N_API_KEY", "")


def api(yontem, yol, govde=None):
    veri = json.dumps(govde).encode() if govde is not None else None
    r = urllib.request.Request(B + yol, data=veri, method=yontem,
                               headers={"X-N8N-API-KEY": K, "accept": "application/json", "content-type": "application/json"})
    with urllib.request.urlopen(r, timeout=60) as y:
        return json.load(y)


def eksikler(akis):
    return [n["name"] for n in akis["nodes"]
            if n["type"] == "n8n-nodes-base.respondToWebhook" and "responseCode" in n.get("parameters", {})]


def ret_sinamasi(yol):
    r = urllib.request.Request(B + yol, data=b"{}", method="POST", headers={"content-type": "application/json"})
    try:
        with urllib.request.urlopen(r, timeout=30) as y:
            return y.status
    except urllib.error.HTTPError as e:
        return e.code


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--uygula", action="store_true")
    ap.add_argument("--yedek", required=True)
    a = ap.parse_args()
    if not K:
        sys.exit("N8N_API_KEY yok (kasa.sh n8n-api ile koş)")
    kip = "UYGULA" if a.uygula else "PROVA"
    print(f"ret kodu onarımı · kip {kip} · {datetime.datetime.now():%Y-%m-%d %H:%M}")
    hata = 0
    for ad, wid, yol in AKISLAR:
        akis = api("GET", f"/api/v1/workflows/{wid}")
        ek = eksikler(akis)
        print(f"== {ad} · {wid} · {'AKTİF' if akis.get('active') else 'PASİF'} · üst düzey responseCode: {ek or 'yok'}")
        if not ek:
            continue
        if not a.uygula:
            print("   PROVA — yazılmadı")
            continue
        os.makedirs(a.yedek, exist_ok=True)
        with open(os.path.join(a.yedek, f"{ad}-{wid}.json"), "w") as f:
            json.dump(akis, f, ensure_ascii=False, indent=2)
        for n in akis["nodes"]:
            if n["name"] in ek:
                p = n["parameters"]
                p.setdefault("options", {})["responseCode"] = p.pop("responseCode")
        govde = {k: akis[k] for k in ("name", "nodes", "connections", "settings") if k in akis}
        govde["settings"] = {k: v for k, v in (govde.get("settings") or {}).items()
                             if k in ("executionOrder", "saveManualExecutions", "saveExecutionProgress",
                                      "saveDataErrorExecution", "saveDataSuccessExecution", "executionTimeout",
                                      "errorWorkflow", "timezone", "callerPolicy")}
        aktifti = bool(akis.get("active"))
        api("PUT", f"/api/v1/workflows/{wid}", govde)
        if aktifti and not api("GET", f"/api/v1/workflows/{wid}").get("active"):
            api("POST", f"/api/v1/workflows/{wid}/activate")
        son = api("GET", f"/api/v1/workflows/{wid}")
        print(f"   yazıldı · aktif {son.get('active')} · üst düzey responseCode: {eksikler(son) or 'yok'}")
        if aktifti and not son.get("active"):
            hata += 1
    for ad, wid, yol in AKISLAR:
        if yol and a.uygula:
            kod = ret_sinamasi(yol)
            print(f"   {'✅' if kod == 401 else '❌'} POST {yol} '{{}}' → {kod} (beklenen 401)")
            hata += kod != 401
        elif yol:
            print(f"   PROVA — POST {yol} → beklenen 401")
    print("BİTTİ" if not hata else f"DUR: {hata} sorun · geri alma: yedek klasöründeki JSON'lar PUT ile geri yüklenir")
    sys.exit(1 if hata else 0)


if __name__ == "__main__":
    main()

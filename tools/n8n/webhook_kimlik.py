#!/usr/bin/env python3
"""Kimliksiz webhook onarımı · canlıya alma (26 Eki 2026). Doğrudan çağrılmaz: webhook_kimlik_uygula.sh
sırları kasadan ortama verir (N8N_API_KEY · DATABASE_URL) ve dosyaları --ref'ten (varsayılan origin/main) çıkarır.

Kip:
  prova (varsayılan)   yalnız okur (n8n GET · SQL SELECT · kasa dosya VAR/YOK); ne yapacağını yazar
  uygula               yedek → göç 0110 → sırlar → pasif içe aktar → eski pasif → yeni aktif → ret sınaması
  --resend-inbound-ac  (uygula ile) yalnız resend-inbound: kasadaki imza sırrı → Vault → akışı aktive et
  --geri <manifest>    (uygula ile) bu betiğin kurduğu yeni akışları pasife, eskileri aktife alır

Kurallar: sır DEĞERİ hiçbir çıktıya, log'a, argv'ye yazılmaz (yalnız ortam, stdin, kasa dosyası, n8n credential).
Eski akış SİLİNMEZ: pasife alınır, adına " -eski <zaman>" eklenir. Hiçbir adım dış ileti göndermez.
Dayanak: KARAR.md (DKS hükmü Zq08YOqu 04-…:1741 · jUr8cr0P 09-kurulum-prosedurleri.md:806, 882).
"""
import argparse, json, os, pathlib, re, secrets, ssl, subprocess, sys, time, urllib.error, urllib.request
from datetime import datetime

TABAN = os.environ.get("N8N_BASE", "https://n8n.recla.app").rstrip("/")
ANAHTAR = os.environ.get("N8N_API_KEY", "").strip()
DBURL = os.environ.get("DATABASE_URL", "").strip()
KASA = pathlib.Path(os.environ.get("RECLA_KASA", pathlib.Path.home() / "Documents/Recla/Recla"))
MOTOR = pathlib.Path(os.environ.get("RECLA_MOTOR", pathlib.Path.home() / "Documents/$/Robotlar/motor"))
ZAMAN = datetime.now().strftime("%Y%m%d-%H%M%S")

PG_CRED = "Recla Supabase Postgres"
CAL_CRED = "Recla Cal.com Webhook İmza 2"            # 12 Eki E6: canlıda kurulu, Cal.com panelindeki Secret ile aynı
ENRICH_CRED = "Recla Enrich-Lead Webhook Header Auth"
ENRICH_BASLIK = "x-recla-enrich-key"
ENRICH_KASA = "enrich-lead-webhook-key.txt"
RESEND_IN_KASA = "resend-inbound-webhook-secret"     # .txt ya da .rtf; Resend panelinin Signing Secret'i (whsec_…)
RESEND_IN_VAULT = "resend_inbound_webhook_secret"

# anahtar · depo dosyası · canlıdaki kimlik (26 Eki ölçümü) · webhook yolu
AKISLAR = [
    {"k": "enrich", "dosya": "enrich-lead.json", "canli": "L2o6B2KyovTd6NKj", "yol": "enrich-lead", "isaret": "Kota var mı?"},
    {"k": "cal", "dosya": "cal-booking.json", "canli": "UCoUUK8ozrbKuAuc", "yol": "cal-booking", "isaret": "İmza: HMAC-SHA256 (credential)"},
    {"k": "mailin", "dosya": "mail-inbound.json", "canli": "V2FPSu0EQMhmVllb", "yol": "resend-inbound", "isaret": "Kapı 2: imza doğrula"},
]
IG = {"k": "ig", "canli": "OAHEbl4E297SBpuo", "yol": "ig-inbound"}   # kapı canlıda VAR; dokunulmaz, yalnız sınanır
AYAR_IZIN = ("executionOrder", "saveManualExecutions", "saveExecutionProgress", "saveDataErrorExecution",
             "saveDataSuccessExecution", "executionTimeout", "errorWorkflow", "timezone")

A = argparse.ArgumentParser()
A.add_argument("--kip", choices=["prova", "uygula"], default="prova")
A.add_argument("--soz", default="")
A.add_argument("--dosyalar", required=True, help="--ref'ten çıkarılmış dosyaların klasörü")
A.add_argument("--ref", default="origin/main")
A.add_argument("--cikti", required=True)
A.add_argument("--resend-inbound-ac", action="store_true")
A.add_argument("--geri", default="")
ARG = A.parse_args()
UYGULA = ARG.kip == "uygula"
CIKTI = pathlib.Path(ARG.cikti); D = pathlib.Path(ARG.dosyalar)


def log(*a):
    print(*a, flush=True)


def dur(m, kod=3):
    log(f"DUR: {m}"); sys.exit(kod)


def yazma_izni(ne):
    if not UYGULA:
        raise RuntimeError(f"PROVA kipinde yazma denendi: {ne}")


# ── n8n ──────────────────────────────────────────────────────────────────────
def n8n(yol, veri=None, yontem=None):
    yontem = yontem or ("POST" if veri is not None else "GET")
    if yontem != "GET":
        yazma_izni(f"{yontem} {yol}")
    if not ANAHTAR:
        dur("N8N_API_KEY yok (betiği webhook_kimlik_uygula.sh ile koş)")
    r = urllib.request.Request(f"{TABAN}/api/v1{yol}", method=yontem,
                               data=json.dumps(veri).encode() if veri is not None else None)
    r.add_header("X-N8N-API-KEY", ANAHTAR); r.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(r, timeout=60, context=ssl.create_default_context()) as f:
            g = f.read().decode()
            return json.loads(g) if g.strip() else {}
    except urllib.error.HTTPError as e:
        dur(f"n8n API {e.code} · {yontem} {yol} · {e.read().decode(errors='replace')[:300]}", 4)


def credentials():
    return n8n("/credentials?limit=250").get("data", [])


def cred_bul(ad, tip):
    adaylar = [c for c in credentials() if c["name"] == ad and c["type"] == tip]
    return sorted(adaylar, key=lambda c: c.get("createdAt", ""))[-1] if adaylar else None


def webhook_yollari(wf):
    return {n["parameters"].get("path") for n in wf.get("nodes", []) if n.get("type", "").endswith(".webhook")}


# ── SQL (yalnız DATABASE_URL · stdin; sır argv'ye girmez) ─────────────────────
def sql(q, yazma=False):
    if yazma:
        yazma_izni("SQL yazma")
    if not DBURL:
        dur("DATABASE_URL yok (kasa supabase-db)")
    p = subprocess.run(["psql", DBURL, "-X", "-At", "-v", "ON_ERROR_STOP=1", "-f", "-"], input=q,
                       capture_output=True, text=True, timeout=120)
    if p.returncode != 0:
        dur(f"SQL hata: {(p.stderr or '').strip().splitlines()[-1:] }", 5)
    return p.stdout.strip()


def db_durum():
    s = sql("select (select count(*) from pg_proc where proname='resend_inbound_imza_beklenen')"
            " || '|' || (select count(*) from pg_proc where proname='enrich_hunter_kota_al')"
            " || '|' || (select count(*) from vault.secrets where name='resend_inbound_webhook_secret')"
            " || '|' || (select count(*) from vault.secrets where name='meta_app_secret')"
            " || '|' || (select count(*) from events where type='enrich.hunter_sorgu')"
            " || '|' || (select count(*) from events where type like 'teshis.cal_%')"
            " || '|' || (select count(*) from system_replies)"
            " || '|' || (select count(*) from messages where direction='in');")
    a = [int(x) for x in s.split("|")]
    return dict(zip(["f_resend_in", "f_kota", "vault_resend_in", "vault_meta", "ev_enrich", "ev_cal", "system_replies", "msg_in"], a))


# ── kasa ─────────────────────────────────────────────────────────────────────
def kasa_dosya(on_ek):
    for f in sorted(KASA.glob(on_ek + "*")):
        if f.is_file() and not f.name.endswith(".onceki"):
            return f
    return None


def kasa_oku(f):  # kasa.sh sir_oku ile aynı: en uzun boşluksuz belirteç; .rtf düz metne çevrilir. ÇIKTI BASILMAZ.
    duz = subprocess.run(["textutil", "-convert", "txt", "-stdout", str(f)], capture_output=True, text=True).stdout \
        if f.suffix == ".rtf" else f.read_text(encoding="utf-8", errors="replace")
    return max(duz.split(), key=len, default="")


def kasa_yaz(ad, deger):
    yazma_izni(f"kasa {ad}")
    p = KASA / ad
    if p.exists():
        p.rename(KASA / f"{ad}.onceki-{ZAMAN}")          # silme yok
    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(deger + "\n")


# ── adımlar ──────────────────────────────────────────────────────────────────
def on_olcum():
    log(f"== 0 · ön ölçüm (salt okur) · {TABAN} · ref {ARG.ref} · {datetime.now():%Y-%m-%d %H:%M} ==")
    canli = {}
    for a in AKISLAR + [IG]:
        w = n8n(f"/workflows/{a['canli']}")
        canli[a["k"]] = w
        whs = [(n["name"], n["parameters"].get("authentication", "none")) for n in w["nodes"] if n["type"].endswith(".webhook")]
        log(f"  canlı {a['k']:7} {a['canli']} · {'AKTİF' if w['active'] else 'pasif'} · düğüm {len(w['nodes'])} · webhook {whs}")
    for a in AKISLAR:
        f = D / a["dosya"]
        if not f.is_file():
            dur(f"{ARG.ref}:{a['dosya']} yok")
        wf = json.loads(f.read_text())
        if a["isaret"] not in {n["name"] for n in wf["nodes"]}:
            dur(f"{ARG.ref}:{a['dosya']} kimlik kapısını içermiyor ('{a['isaret']}' yok) → PR birleşmeden uygulanmaz", 2)
        log(f"  depo  {a['k']:7} {a['dosya']} · düğüm {len(wf['nodes'])} · kapı düğümü '{a['isaret']}' VAR")
    if not (D / "0110_webhook_kimlik.sql").is_file():
        dur(f"{ARG.ref}:supabase/migrations/0110_webhook_kimlik.sql yok", 2)
    db = db_durum()
    log(f"  DB: 0110 fonksiyonları {db['f_resend_in']}/{db['f_kota']} · Vault resend_inbound_webhook_secret "
        f"{'VAR' if db['vault_resend_in'] else 'YOK'} · Vault meta_app_secret {'VAR' if db['vault_meta'] else 'YOK'}")
    log(f"  DB sayaç (yan etki ölçüsü): enrich.hunter_sorgu {db['ev_enrich']} · teshis.cal_* {db['ev_cal']} · "
        f"system_replies {db['system_replies']} · messages.in {db['msg_in']}")
    cr = {c["name"]: c for c in credentials()}
    log(f"  credential: '{PG_CRED}' {'VAR' if PG_CRED in cr else 'YOK'} · '{CAL_CRED}' {'VAR' if CAL_CRED in cr else 'YOK'} · "
        f"'{ENRICH_CRED}' {'VAR' if ENRICH_CRED in cr else 'YOK (üretilecek)'}")
    log(f"  kasa: {ENRICH_KASA} {'VAR' if kasa_dosya(ENRICH_KASA) else 'YOK (üretilecek)'} · "
        f"{RESEND_IN_KASA}.* {'VAR' if kasa_dosya(RESEND_IN_KASA) else 'YOK (Resend panel adımı)'}")
    if PG_CRED not in cr:
        dur(f"'{PG_CRED}' credential canlıda yok", 2)
    return canli, db


def yedekle(canli):
    d = CIKTI / f"yedek-{ZAMAN}"
    log(f"== 1 · canlı yedek (sırsız: pinData/staticData atılır; credential değeri akış JSON'unda zaten yok) → {d} ==")
    if not UYGULA:
        log("  PROVA — yazılmadı"); return d
    d.mkdir(parents=True, exist_ok=True)
    for k, w in canli.items():
        w = {x: v for x, v in w.items() if x not in ("pinData", "staticData", "shared")}
        (d / f"{k}__{w['id']}.json").write_text(json.dumps(w, ensure_ascii=False, indent=2) + "\n")
    log(f"  ✅ {len(canli)} akış yedeklendi")
    return d


def goc():
    log("== 2 · göç 0110 (resend_inbound_imza_beklenen + enrich_hunter_kota_al; yalnız yeni fonksiyon, tek işlem) ==")
    komut = [str(MOTOR / "supabase.sh"), "tek", str(D / "0110_webhook_kimlik.sql")] + (["--uygula"] if UYGULA else [])
    p = subprocess.run(komut, capture_output=True, text=True, timeout=900)
    for s in (p.stdout + p.stderr).splitlines()[-8:]:
        log("  " + s[:200])
    if p.returncode != 0:
        dur("göç düştü (tek işlem: değişiklik yok)", 6)
    if UYGULA:
        db = db_durum()
        if not (db["f_resend_in"] and db["f_kota"]):
            dur("göç sonrası 0110 fonksiyonları bulunamadı", 6)
        log("  ✅ ölçüldü: iki fonksiyon canlıda")


def sir_enrich():
    log(f"== 3a · enrich-lead sırrı: '{ENRICH_CRED}' (başlık {ENRICH_BASLIK}) ==")
    c = cred_bul(ENRICH_CRED, "httpHeaderAuth"); k = kasa_dosya(ENRICH_KASA)
    if c and k:
        log(f"  credential {c['id']} + kasa {k.name} VAR → yeniden kullanılır (yeni sır üretilmez)")
        return c["id"]
    if not UYGULA:
        log(f"  PROVA — üretilecek: 32 bayt rastgele değer → önce kasa {KASA.name}/{ENRICH_KASA} (0600), sonra n8n credential; ekrana basılmaz")
        return "<yeni>"
    deger = secrets.token_hex(32)
    kasa_yaz(ENRICH_KASA, deger)
    yeni = n8n("/credentials", {"name": ENRICH_CRED, "type": "httpHeaderAuth",
                                "data": {"name": ENRICH_BASLIK, "value": deger, "allowedHttpRequestDomains": "none"}})
    del deger
    log(f"  ✅ kasa {ENRICH_KASA} + credential {yeni['id']} (değer basılmadı)")
    return yeni["id"]


def vault_resend_inbound(db):
    log(f"== 3b · resend-inbound imza sırrı → Vault '{RESEND_IN_VAULT}' ==")
    if db["vault_resend_in"]:
        log("  Vault'ta VAR → akış aktive edilebilir"); return True
    k = kasa_dosya(RESEND_IN_KASA)
    if not k:
        log(f"  kasada {RESEND_IN_KASA}.* YOK → akış PASİF kurulur (panel adımı sonda)"); return False
    if not UYGULA:
        log(f"  PROVA — kasa {k.name} → Vault (stdin üzerinden, değer basılmaz)"); return True
    deger = kasa_oku(k)
    if not re.fullmatch(r"whsec_[A-Za-z0-9+/=]{16,}", deger):
        log(f"  ⚠️ {k.name} 'whsec_…' biçiminde değil → Vault'a yazılmadı, akış PASİF"); return False
    etiket = "s" + secrets.token_hex(8)                   # dolar tırnağı: değer SQL metnine kaçışsız girer
    sql(f"select vault.create_secret(${etiket}${deger}${etiket}$, '{RESEND_IN_VAULT}', "
        f"'Resend inbound webhook imza sırrı (mail-inbound.json · 0110) · {ZAMAN}');", yazma=True)
    del deger
    log("  ✅ Vault'a yazıldı (değer basılmadı)")
    return True


def govde_hazirla(wf, esleme):
    dug = json.loads(json.dumps(wf["nodes"]))
    for n in dug:
        for tip, c in (n.get("credentials") or {}).items():
            if str(c.get("id", "")).startswith("recla-"):
                if tip not in esleme:
                    dur(f"{wf['name']} · {n['name']}: {tip} yer tutucusu ({c['id']}) için canlı credential yok", 2)
                n["credentials"][tip] = esleme[tip]
    ayar = {k: v for k, v in (wf.get("settings") or {}).items() if k in AYAR_IZIN}
    ayar.setdefault("executionOrder", "v1")
    return {"name": wf["name"], "nodes": dug, "connections": wf["connections"], "settings": ayar}


def ice_aktar(a, esleme, aktif, manifest):
    wf = json.loads((D / a["dosya"]).read_text())
    govde = govde_hazirla(wf, esleme)
    eskiler = [w for w in n8n("/workflows?limit=250").get("data", [])
               if w.get("active") and (w["id"] == a["canli"] or a["yol"] in webhook_yollari(w))]
    log(f"== 4 · {a['dosya']} → '{wf['name'][:60]}' · eşleme {[(t, v['id']) for t, v in esleme.items()]} · "
        f"eski aktif {[w['id'] for w in eskiler]} · yeni {'AKTİF' if aktif else 'PASİF kalır'} ==")
    # önceki koşunun PASİF bıraktığı kopya (ör. resend-inbound panel adımı bekliyordu) varsa yeniden kurulmaz
    onceki = [w for w in n8n("/workflows?limit=250").get("data", [])
              if not w.get("active") and w["name"] == wf["name"] and " -eski " not in w["name"]
              and a["yol"] in webhook_yollari(w) and a["isaret"] in {n["name"] for n in w.get("nodes", [])}]
    if not UYGULA:
        log(f"  PROVA — sıra: {'önceki pasif kopya ' + onceki[-1]['id'] + ' kullanılır' if onceki else 'yeni kopya PASİF kurulur'}"
            " → eski pasife + ' -eski' → yeni aktive (ya da pasif kalır)"); return None
    if onceki:
        yeni = sorted(onceki, key=lambda w: w.get("updatedAt", ""))[-1]
        log(f"  önceki koşunun pasif kopyası kullanılıyor: {yeni['id']}")
    else:
        yeni = n8n("/workflows", govde)                                # POST: pasif kurulur
        log(f"  yeni kopya PASİF kuruldu: {yeni['id']}")
    for w in eskiler:
        n8n(f"/workflows/{w['id']}/deactivate", {}, "POST")
        tam = n8n(f"/workflows/{w['id']}")
        n8n(f"/workflows/{w['id']}", {"name": f"{tam['name']} -eski {ZAMAN}"[:120], "nodes": tam["nodes"],
                                     "connections": tam["connections"],
                                     "settings": {k: v for k, v in (tam.get("settings") or {}).items() if k in AYAR_IZIN} or {"executionOrder": "v1"}}, "PUT")
        log(f"  eski pasife alındı + adlandırıldı: {w['id']}")
    manifest["akislar"].append({"k": a["k"], "yol": a["yol"], "yeni": yeni["id"], "eski": [w["id"] for w in eskiler], "aktif": False})
    kaydet(manifest)
    if aktif:
        r = urllib.request.Request(f"{TABAN}/api/v1/workflows/{yeni['id']}/activate", method="POST", data=b"{}")
        r.add_header("X-N8N-API-KEY", ANAHTAR); r.add_header("Content-Type", "application/json")
        try:
            urllib.request.urlopen(r, timeout=60, context=ssl.create_default_context()).read()
        except urllib.error.HTTPError as e:
            log(f"  ❌ aktive edilemedi ({e.code}) → eski geri aktive ediliyor")
            for w in eskiler:
                n8n(f"/workflows/{w['id']}/activate", {}, "POST")
            dur(f"{a['dosya']} aktive edilemedi; eski hâl geri alındı", 7)
        manifest["akislar"][-1]["aktif"] = True; kaydet(manifest)
        log(f"  ✅ yeni aktif: {yeni['id']}")
    else:
        log(f"  yeni kopya PASİF bırakıldı (sır yok): {yeni['id']}")
    eylem(f"n8n {yeni['id']} {wf['name'][:50]}", f"import pasif → eski {len(eskiler)} pasif → {'aktif' if aktif else 'PASİF'}")
    return yeni["id"]


def ret_sinamasi(beklenen, db_once):
    log("== 5 · yan etkisiz ret sınaması: imzasız/başlıksız POST '{}' (dış ileti yok, DB sayaçları önce/sonra) ==")
    if not UYGULA:
        for yol, kod in beklenen.items():
            log(f"  PROVA — POST {TABAN}/webhook/{yol} → beklenen {sorted(kod)}")
        return True
    tamam = True
    for yol, kod in beklenen.items():
        r = urllib.request.Request(f"{TABAN}/webhook/{yol}", method="POST", data=b"{}")
        r.add_header("Content-Type", "application/json")
        try:
            gelen = urllib.request.urlopen(r, timeout=30, context=ssl.create_default_context()).status
        except urllib.error.HTTPError as e:
            gelen = e.code
        iyi = gelen in kod; tamam &= iyi
        log(f"  {'✅' if iyi else '❌'} POST /webhook/{yol} → {gelen} (beklenen {sorted(kod)})")
    time.sleep(3)
    db = db_durum()
    for k in ("ev_enrich", "ev_cal", "system_replies", "msg_in"):
        iyi = db[k] == db_once[k]; tamam &= iyi
        log(f"  {'✅' if iyi else '❌'} DB {k}: {db_once[k]} → {db[k]}")
    return tamam


def geri_al(yol):
    m = json.loads(pathlib.Path(yol).read_text())
    log(f"== GERİ AL · {yol} ==")
    for a in m["akislar"]:
        if not UYGULA:
            log(f"  PROVA — {a['k']}: yeni {a['yeni']} pasife, eski {a['eski']} aktife"); continue
        n8n(f"/workflows/{a['yeni']}/deactivate", {}, "POST")
        for e in a["eski"]:
            tam = n8n(f"/workflows/{e}")
            ad = re.sub(r" -eski \d{8}-\d{6}$", "", tam["name"])
            n8n(f"/workflows/{e}", {"name": ad, "nodes": tam["nodes"], "connections": tam["connections"],
                                   "settings": {k: v for k, v in (tam.get("settings") or {}).items() if k in AYAR_IZIN} or {"executionOrder": "v1"}}, "PUT")
            n8n(f"/workflows/{e}/activate", {}, "POST")
        log(f"  ✅ {a['k']}: yeni {a['yeni']} pasif · eski {a['eski']} aktif")
        eylem(f"n8n geri al {a['k']}", f"yeni {a['yeni']} pasif · eski {a['eski']} aktif")
    log("  not: 0110 fonksiyonları ve yeni credential yerinde kalır (eklemeli, eski akışlar kullanmaz)")


def kaydet(m):
    (CIKTI / f"manifest-{ZAMAN}.json").write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n")


def eylem(hedef, sonuc):
    if not UYGULA:
        return
    try:
        sys.path.insert(0, str(MOTOR))
        from eylem_yaz import guvenli_ekle
        guvenli_ekle(sef="robot:webhook_kimlik", sinif="H18", onay=ARG.soz, tur="akış değişti", hedef=hedef, sonuc=sonuc,
                     kanit=f"tools/n8n/webhook_kimlik.py · {ARG.ref}")
    except Exception:
        pass


def main():
    log(f"##### webhook kimlik onarımı · kip {'UYGULA · söz: ' + repr(ARG.soz) if UYGULA else 'PROVA (canlıya yazma yok)'} #####")
    if ARG.geri:
        return geri_al(ARG.geri)
    CIKTI.mkdir(parents=True, exist_ok=True)
    canli, db = on_olcum()
    manifest = {"zaman": ZAMAN, "ref": ARG.ref, "akislar": []}
    hedefler = AKISLAR
    if ARG.resend_inbound_ac:
        hedefler = [a for a in AKISLAR if a["k"] == "mailin"]
    yedekle({k: v for k, v in canli.items() if k in {a["k"] for a in hedefler}})
    goc()
    pg = cred_bul(PG_CRED, "postgres"); cal = cred_bul(CAL_CRED, "crypto")
    esleme = {"postgres": {"id": pg["id"], "name": PG_CRED}}
    enrich_id = sir_enrich() if not ARG.resend_inbound_ac else None
    resend_hazir = vault_resend_inbound(db)
    beklenen = {}
    for a in hedefler:
        e = dict(esleme)
        if a["k"] == "enrich":
            e["httpHeaderAuth"] = {"id": enrich_id, "name": ENRICH_CRED}
            ice_aktar(a, e, True, manifest); beklenen[a["yol"]] = {401, 403}
        elif a["k"] == "cal":
            if not cal:
                log(f"  ⚠️ '{CAL_CRED}' canlıda yok → cal-booking ATLANDI (eski hâl sürer)"); continue
            e["crypto"] = {"id": cal["id"], "name": CAL_CRED}
            ice_aktar(a, e, True, manifest); beklenen[a["yol"]] = {401}
        elif a["k"] == "mailin":
            ice_aktar(a, e, resend_hazir, manifest); beklenen[a["yol"]] = {401} if resend_hazir else {404}
    if not ARG.resend_inbound_ac:
        beklenen[IG["yol"]] = {401}
    tamam = ret_sinamasi(beklenen, db)
    if UYGULA:
        kaydet(manifest)
        log(f"\nmanifest: {CIKTI / f'manifest-{ZAMAN}.json'}")
        log(f"GERİ ALMA: bash tools/n8n/webhook_kimlik_uygula.sh --uygula \"geri al\" --geri '{CIKTI / f'manifest-{ZAMAN}.json'}'")
    if not resend_hazir:
        log("\nPANEL ADIMI (resend-inbound PASİF kalır, sır değeri burada yok):")
        log(f"  Resend → Webhooks → Add endpoint {TABAN}/webhook/resend-inbound · olay email.received → Signing Secret'i "
            f"kasaya {KASA}/{RESEND_IN_KASA}.txt olarak kaydet → "
            "bash tools/n8n/webhook_kimlik_uygula.sh --uygula \"<söz>\" --resend-inbound-ac")
    if UYGULA and not tamam:
        dur("ret sınaması tutmadı → yukarıdaki GERİ ALMA satırını koş ve şefe yaz", 8)
    log(f"BİTTİ · kip {ARG.kip} · {datetime.now():%H:%M}")


if __name__ == "__main__":
    main()

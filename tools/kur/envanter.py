# -*- coding: utf-8 -*-
"""Kadro envanteri: /robots'un robot, asistan robot, sistem, araç ve kaynak sayıları DİSKTEN ve KAYITTAN ölçülür.

Kullanıcı (25 Eyl 2026, birebir): "robot sayisini yanlis soyluyon sirf benim bildigim 15 tane robot var sen siteye 3 yazmissin
bir de simdi bir robot daha cikti bagimsiz soguk okuyucu robotu sen neden robotlari sistemleri yok sayiyior log vermiyorsun"
· "Beni yani The Run Keyboard u kullanan The Reader i da unutma" · "e mail botu soguk okuyucu whats app asistanlar tool
sahipleri yuzlerce belki binlerce robot ve sistem var." · "hangi robotun ajanlariysa onlara o robotun asistan robotu de".
Önce /robots "Üç robot, iki üst rol" yazıyordu; "3" şema bölümlerinin (organized · optimized · systemized) sayısıydı, robot değil.

    python3 tools/kur/envanter.py                  # ölçer, özeti yazar; hiçbir dosya yazmaz
    python3 tools/kur/envanter.py --yaz <dosya>    # ölçer, JSON yazar (sayfanın kaynağı: tools/kur/envanter-son.json)
    python3 tools/kur/envanter.py --sina           # kırmızı/yeşil sınama, geçici kopyada (gerçek kayda ve depoya yazmaz)

Katmanlar (sayfada bu sırayla, KATMAN; kullanıcı 25 Eyl 23:0x-23:2x): TEPE = The Reader · The Run Keyboard (ikisi birlikte TEK robot)
· Recla · lider robot (şef) · One Key Robotu · Recla'nın asistan robotları; sonra adlı robotlar · işçi ve öteki asistan robotlar
· sistemler · araçlar ve sahipleri · numaralı robotlar (6. Robot; "1–5. Robot · zamanla açıklanacak") · kaynak alanları.
Kullanıcı (birebir): "hiyerarsi de The Reader - The Run Keyboard - Reader Robot - One Key - Reader Asistanlari bunlardan once hicbir
zaman bir baska robot once gelemez" · "The Run Keyboard ... ikisinin birlesimi 1 adet robot ediyor ikisi de tek basina bir robot degil"
· "Reader Robot dan hemen sonra One Key Robotu gelir bunlarin arasina da hic bir sey giremez" · 6. Robot ve 1-5: "bunlar insan degil
ve de neredeyse hiyerarside sonlara geliyorlar". İnsan olan yalnız The Reader. Sıra kapısı: sira_kapisi() (JSON) + kur_kadro.
hiyerarsi_kapisi() (basılı sayfa); ikisinin kırmızı örneği --sina'da.

KURAL (XJUqWH34 "Proof is best. Proxies are acceptable. Lying is never allowed." · a0GjG6td "Log everything"):
  · Robot sayısı ile koşu sayısı karışmaz: robot = tanım dosyası ya da çalışan betiği olan adlı işçi; koşu = o işçinin bir çalışması.
    Tanım dosyası olmayan klasör robot sayılmaz (kırmızı örnek: --sina).
  · Kurulmamış olan 0 değil "kurulmadı" yazar (XJUqWH34:15 "I don't recommend any of you pretend that something is implemented
    when it isn't.").
  · JSON'a yalnız SAYI, ZAMAN ve bu dosyadaki SABİT SÖZLÜKTEN kimlik girer. Ajanın açıklaması (description), görev metni, oturum
    başlığı, dizin adı, kişi/müşteri adı, e-posta GİRMEZ: rol, açıklamadan bu dosyadaki kurallarla bulunur ve yalnız rolün kimliği
    yazılır (kırmızı örnek: kişi adı taşıyan açıklama JSON'da ve sayfada 0). Girmeye kalkarsa EnvanterDurdu.
  · Ölçüm kaynağı okunamazsa durur; uydurma sayı yerine sessizlik.
"""
import collections, datetime, glob, json, os, pathlib, re, subprocess, sys

KUR = pathlib.Path(__file__).resolve().parent
DEPO = KUR.parent.parent
KOK = pathlib.Path(os.environ.get("RECLA_ENVANTER_KOK", str(pathlib.Path.home()/"Documents"/"$")))
DOKUM = pathlib.Path(os.environ.get("RECLA_DOKUM_KOK", str(pathlib.Path.home()/".claude"/"projects")))
SON_DOSYA = KUR/"envanter-son.json"
SURUM = 1
SURUYOR_DK = 30          # son satırı bu kadar dakikadan yeni olan bitmemiş koşu "sürüyor"; eskisi "durduruldu"


class EnvanterDurdu(SystemExit):
    """Ölçüm kaynağı okunamadı ya da JSON'a sözlük dışı bir şey girecekti. Envanter YAZILMAZ."""


# ——— yardımcılar ———————————————————————————————————————————————————————————————————————————————————————
_KATLA = str.maketrans("ÇĞIİÖŞÜÂÎÛçğıöşüâîû", "cgiiosuaiucgiosuaiu")
def katla(s):
    """Recla/CLAUDE.md §2: karşılaştırma iki tarafta aynı uzayda (İ·I·i·ı → i, aksan düşer). Yalnız eşleştirme için."""
    return (s or "").translate(_KATLA).lower()

def zaman(s):
    """Döküm damgası (ISO, 'Z') → yerel saat, saniyeye kadar. Python 3.9 'Z' okumaz."""
    if not s or not isinstance(s, str):
        return None
    try:
        return datetime.datetime.fromisoformat(s.replace("Z", "+00:00")).astimezone().replace(tzinfo=None, microsecond=0)
    except ValueError:
        return None

def iso(t):
    return t.strftime("%Y-%m-%dT%H:%M:%S") if t else None

def ilk_son_satir(yol, bas=65536):
    """Büyük dökümü baştan sona okumadan ilk ve son JSON satırı."""
    with open(yol, "rb") as fh:
        ilk = fh.readline()
        fh.seek(0, 2)
        boy = fh.tell()
        fh.seek(max(0, boy - bas))
        kuyruk = fh.read().splitlines()
    son = None
    for ham in reversed(kuyruk):
        try:
            son = json.loads(ham.decode("utf-8", "replace"))
            break
        except ValueError:
            continue
    try:
        ilk = json.loads(ilk.decode("utf-8", "replace"))
    except ValueError:
        ilk = None
    return ilk, son

def metin(icerik):
    if isinstance(icerik, str):
        return icerik
    if isinstance(icerik, list):
        return " ".join(x.get("text", "") for x in icerik if isinstance(x, dict) and x.get("type") == "text")
    return ""


# ——— 3 · asistan robot rolleri: SABİT SÖZLÜK ————————————————————————————————————————————————————————
# Rol kimliği → (TR ad, EN ad, TR ne yapar, EN ne yapar, kaynak izi). Kaynak izi yalnız şefin tanım dosyasındaki
# (Bilinc/orkestra/00-SEF.md §2 tablosu) satırdan: denetçi/çürütme/soğuk okur 00-SEF.md:61 "Denetçi ayrı, salt okur; the process
# must not certify itself" (01M080C5 · lX9YlG3M) · onarıcı 00-SEF.md:31 "denetçiyi ayrı tutar (01M080C5: auditor flags, never
# fixes)". Öteki rollerin kendi satırı yok; bölüm başlığı 00-SEF.md:59 ve :63 (01M080C5 · 01M0YYWE) izini taşır. Uydurma iz yok.
ROL = {
  "kaynak_okuyucu": ("Kaynak okuyucu", "Source reader",
      "Ham kaynağı (altyazı, ekran, metin) okur ve kaynak izli karta çevirir.",
      "Reads the raw source (captions, screens, text) and turns it into cards with a Source Trail.", ()),
  "soguk_okur": ("Bağımsız soğuk okur", "Independent cold reader",
      "Bir metni ilk kez gören biri gibi okur: yazanın bağlamını bilmeden neyin anlaşılmadığını söyler.",
      "Reads a text as someone seeing it for the first time and says what does not land, without the writer's context.",
      ("01M080C5", "lX9YlG3M")),
  "curutucu": ("Çürütme ajanı", "Refutation agent",
      "Bir iddiayı onaylamak için değil çürütmek için okur; kanıtı tutmayan cümleyi işaretler.",
      "Reads a claim to refute it, not to approve it, and flags every sentence its evidence does not support.",
      ("01M080C5", "lX9YlG3M")),
  "denetci": ("Denetçi", "Auditor",
      "Çıkan işi fişiyle ve kurallarıyla karşılaştırır, hükmünü yazar; bulduğu kusuru kendisi düzeltmez.",
      "Checks the result against its brief and rules and writes a verdict; it does not fix what it finds.",
      ("01M080C5", "lX9YlG3M")),
  "onarici": ("Onarıcı", "Repairer",
      "Denetçinin işaretlediği kusuru düzeltir; iş sonra yeniden denetlenir.",
      "Fixes what the auditor flagged; the work is then audited again.", ("01M080C5",)),
  "birlestirici": ("Birleştirici", "Consolidator",
      "Ayrı ajanların bulgularını tek dosyada birleştirir ve sistemleri robotlara yerleştirir.",
      "Merges the findings of separate agents into one file and places systems onto robots.", ()),
  "konusma_okuyucu": ("Konuşma okuyucu", "Conversation reader",
      "Lider robotun konuşma kayıtlarını okur; kararları, istekleri ve açık kalanları çıkarır.",
      "Reads the lead robot's conversation records and extracts decisions, requests and what is still open.", ()),
  "yazar": ("Yazım ajanı", "Writing agent",
      "Taslak, değişiklik gövdesi, tablo ya da belge yazar; gönderim yapmaz.",
      "Writes drafts, change descriptions, tables or documents; it sends nothing.", ()),
  "yapici": ("Yapıcı", "Builder",
      "Fişteki işi kurar: kod, sayfa, akış ya da kayıt; sonra kapıya getirir.",
      "Builds what the brief asks for (code, a page, a flow or a record) and brings it to the gate.", ()),
  "olcucu": ("Ölçüm ve araştırma ajanı", "Measurement and research agent",
      "Ölçer, arar, sayar ve bulduğunu kanıtıyla getirir; karar vermez.",
      "Measures, searches and counts, and brings back what it found with its evidence; it does not decide.", ()),
  "planlayici": ("Plan ve karar ajanı", "Planning agent",
      "Seçenekleri tartar ve bir plan ya da karar önerisi yazar.",
      "Weighs the options and writes a plan or a decision proposal.", ()),
  "web_okuyucu": ("Web okuyucu", "Web reader",
      "Bir web sayfasını okur ve istenen bilgiyi çıkarır; siteye yazmaz.",
      "Reads a web page and extracts the information asked for; it writes nothing to the site.", ()),
  "rehber": ("Araç rehberi", "Tool guide",
      "Kullanılan aracın belgesinden cevap getirir.", "Brings answers from the tool's own documentation.", ()),
  "diger": ("Genel ajan", "General agent",
      "Açıklaması yukarıdaki rollerin hiçbirine uymayan koşu.", "A run whose description matches none of the roles above.", ()),
}
# "<üst rol>'ün asistan robotu" (kullanıcı 25 Eyl: "hangi robotun ajanlariysa onlara o robotun asistan robotu de"): tamlayan biçim.
ROL_TAMLAYAN = {"kaynak_okuyucu": ("Kaynak okuyucunun", "The source reader's"), "soguk_okur": ("Bağımsız soğuk okurun", "The cold reader's"),
                "curutucu": ("Çürütme ajanının", "The refutation agent's"), "denetci": ("Denetçinin", "The auditor's"),
                "onarici": ("Onarıcının", "The repairer's"), "birlestirici": ("Birleştiricinin", "The consolidator's"),
                "konusma_okuyucu": ("Konuşma okuyucunun", "The conversation reader's"), "yazar": ("Yazım ajanının", "The writing agent's"),
                "yapici": ("Yapıcının", "The builder's"), "olcucu": ("Ölçüm ve araştırma ajanının", "The measurement agent's"),
                "planlayici": ("Plan ve karar ajanının", "The planning agent's"), "web_okuyucu": ("Web okuyucunun", "The web reader's"),
                "rehber": ("Araç rehberinin", "The tool guide's"), "diger": ("Genel ajanın", "The general agent's")}
# İş akışı adımı (workflowPhase) → rol. Katlanmış adın başı karşılaştırılır ("Çürüt 3" → "curut").
FAZ = [
  (r"^curut|^curutme|^elestir", "curutucu"),
  (r"^onar|^duzelt|^teshis\+onar|^guncelle", "onarici"),
  (r"^denet|^dogrula|^sina|^juri|^kapi|^oz-denetim|^son kilit|^tam kilit|^genel kilit|^kilitle|^notlandir", "denetci"),
  (r"^kart|^oku$|^ders", "kaynak_okuyucu"),
  (r"^sentez|^derle|^birlestir", "birlestirici"),
  (r"^yaz|^govde|^runbook|^tablo|^ozet|^hitap", "yazar"),
  (r"^insa|^kur$|^yap$|^uygula|^uret|^landing|^hazirla|^tasarla|^tasarim|^pilot|^rebase|^gecis|^kimlik", "yapici"),
  (r"^olc|^topla|^arastir|^bul$|^tara|^cikar|^envanter|^esle", "olcucu"),
  (r"^plan|^karar|^oner|^canlan", "planlayici"),
]
# Açıklama (ya da etiketsiz iş akışında istemin ilk 300 harfi) → rol. SIRA ÖNEMLİ: ilk eşleşen kazanır. Katlanmış metinde
# eşleşir (Türkçe harf yok), gövde/ön ek araması (Recla/CLAUDE.md §1: sözcük sınırı Türkçe ekleri kaçırır).
ACIKLAMA = [
  (r"soguk okur|soguk okuyucu|cold read", "soguk_okur"),
  (r"curut|refute|red.?team|elestir|sadakat denetcisi", "curutucu"),
  (r"birlestir|sentez|merge|derle|yerlestir|damitma birles", "birlestirici"),
  (r"konusma okuyucu|konusma bilinci", "konusma_okuyucu"),
  (r"onar|duzelt|fix|repair|tazele|hata", "onarici"),
  (r"denet|dogrula|sinayici|sina|audit|verify|review|kontrol|orneklem|karsilastir|gate|kapi ", "denetci"),
  (r"ders|kart|lesson|cheatsheet|damitma|atolye|ham alinti|parti\d|okuma|kampus|sistem kesfi|transcript|read .*(card|source)", "kaynak_okuyucu"),
  (r"taslak|mail|yaz|govde|draft|write|runbook|tablo|table|metin|teklif|referans|belge", "yazar"),
  (r"kur|insa|build|implement|uygula|generator|uret|galeri|favicon|palet|migration|hazirl|skill|sayfa|kaydi|defter", "yapici"),
  (r"olc|measure|arastir|arama|research|bul|find|locate|tara|scan|kesif|kesf|explore|map|extract|fetch|capture|trace|envanter|summar|ozet|inventory|evidence|kanit|status|durum|teshis|dizin|erisim", "olcucu"),
  (r"plan|karar|oner|ruling|selector|secici", "planlayici"),
]
_FAZ = [(re.compile(d), r) for d, r in FAZ]
_ACIKLAMA = [(re.compile(d), r) for d, r in ACIKLAMA]

def rol_bul(tip, faz, aciklama, istem_basi=""):
    """Bir koşunun rolü. Yalnız rol kimliği döner; açıklamanın kendisi hiçbir yere yazılmaz."""
    if tip == "web-fetch":
        return "web_okuyucu"
    if tip == "claude-code-guide":
        return "rehber"
    a = katla(aciklama)
    if re.search(r"soguk okur|soguk okuyucu|cold read", a):
        return "soguk_okur"
    f = katla(faz).strip()
    if f:
        for d, r in _FAZ:
            if d.search(f):
                return r
    for kaynak in (a, katla(istem_basi)[:300]):
        if not kaynak:
            continue
        for d, r in _ACIKLAMA:
            if d.search(kaynak):
                return r
    return "diger"


# ——— oturumlar: The Reader · Recla · işçi oturumu · başsız robot koşusu ——————————————————————————————
def robot_oturum_haritasi(kok=KOK):
    """robot.sh başsız koşusunun akis.jsonl'ündeki session_id → robot. Denetçi koşusu geçici dizinde koşar
    (github_araci.py: tempfile.mkdtemp(prefix="recla-denetci-")); onun dökümü proje adından tanınır."""
    harita = {}
    for a in sorted((kok/"Robotlar").glob("*/kayit/*/akis.jsonl")):
        robot = a.relative_to(kok/"Robotlar").parts[0]
        try:
            with open(a, encoding="utf-8", errors="replace") as fh:
                for i, satir in enumerate(fh):
                    if i > 5:
                        break
                    d = json.loads(satir)
                    if isinstance(d, dict) and d.get("session_id"):
                        harita[d["session_id"]] = robot
                        break
        except (OSError, ValueError):
            continue
    return harita

def _proje_robotu(proje, robotlar):
    p = katla(proje)
    if "recla-denetci" in p:
        return "organizasyon"
    for r in robotlar:
        if ("-robotlar-%s" % r) in p:
            return r
    return None

_INSAN = re.compile(r'"kind":\s*"human"')
_KULLANICI = re.compile(r'"type":\s*"user"')
def oturumlar(dokum=DOKUM, kok=KOK, robot_harita=None):
    """projects/<proje>/<oturum>.jsonl → {id, tur, robot, insan[], ilk, son}. İnsan mesajı: type=user, origin.kind=human,
    isMeta değil (araç sonucu, görev bildirimi, eş oturum iletisi ve sistem notu insan sayılmaz)."""
    if not dokum.is_dir():
        raise EnvanterDurdu("döküm kökü yok: %s" % dokum)
    robot_harita = robot_oturum_haritasi(kok) if robot_harita is None else robot_harita
    robotlar = sorted(d.name for d in (kok/"Robotlar").iterdir() if (d/"KIMLIK.md").is_file()) if (kok/"Robotlar").is_dir() else []
    sonuc = []
    for f in sorted(dokum.glob("*/*.jsonl")):
        insan, baslik, ilk_insan, isaret = [], "", "", {}
        ilk = son = None
        with open(f, encoding="utf-8", errors="replace") as fh:
            for satir in fh:
                if '"timestamp"' in satir and ilk is None:
                    m = re.search(r'"timestamp":\s*"([^"]+)"', satir)
                    ilk = zaman(m.group(1)) if m else None
                if '"custom-title"' in satir or '"type":"summary"' in satir:
                    try:
                        d = json.loads(satir)
                        baslik = d.get("customTitle") or d.get("summary") or baslik
                    except ValueError:
                        pass
                if not (_INSAN.search(satir) and _KULLANICI.search(satir)):     # hızlı ön süzgeç; kesin hüküm aşağıda
                    continue
                try:
                    d = json.loads(satir)
                except ValueError:
                    continue
                if d.get("type") != "user" or d.get("isMeta") or (d.get("origin") or {}).get("kind") != "human":
                    continue
                t = zaman(d.get("timestamp"))
                if t:
                    insan.append(t)
                    govde = metin((d.get("message") or {}).get("content"))
                    if not ilk_insan:
                        ilk_insan = govde[:400]
                    # Katman 0: The Reader'ın bir üyeyi adlandırdığı mesajın yalnız ANI (içerik saklanmaz, JSON'a girmez)
                    for uid, desen in INSAN_ISARET.items():
                        if desen.search(govde) and (uid not in isaret or t < isaret[uid]):
                            isaret[uid] = t
        _, sd = ilk_son_satir(f)
        son = zaman((sd or {}).get("timestamp")) or (max(insan) if insan else ilk)
        oid = f.stem
        if insan:
            b, i0 = katla(baslik), katla(ilk_insan)
            tur = "sef" if (b.startswith(("reader claude", "recla - the first systemized", "recla · the first systemized", "recla move"))
                             or any(x in i0 for x in ("reader claude olarak acil", "recla olarak acil", "reader move", "recla move"))) else "isci"
            robot = None
        else:
            tur = "robot"
            robot = robot_harita.get(oid) or _proje_robotu(f.parent.name, robotlar)
        sonuc.append({"id": oid, "tur": tur, "robot": robot, "insan": sorted(insan), "ilk": ilk, "son": son,
                      "tek_tus": bool(insan) and len(insan) == 1 and tur == "isci", "isaret": isaret})
    return sonuc


# ——— asistan robot koşuları (alt ajanlar) ————————————————————————————————————————————————————————————
def _durum(meta, jyol, gunluk_durumu, an):
    """bitti · durduruldu · sürüyor. İş akışında önce günlüğün (journal.jsonl) hükmü: result = bitti, failed = durduruldu.
    Hüküm yoksa döküm: son satır asistanın bitirdiği tur (end_turn) = bitti; son satırı SURUYOR_DK'dan yeni = sürüyor;
    ötekisi yarıda kalmıştır = durduruldu. Kullanıcının durdurduğu (stoppedByUser) = durduruldu."""
    if meta.get("stoppedByUser"):
        return "durduruldu"
    if gunluk_durumu == "result":
        return "bitti"
    if gunluk_durumu == "failed":
        return "durduruldu"
    try:
        _, son = ilk_son_satir(jyol)
    except OSError:
        return "durduruldu"
    son = son or {}
    m = son.get("message") if isinstance(son.get("message"), dict) else {}
    if son.get("type") == "assistant" and m.get("stop_reason") == "end_turn":
        return "bitti"
    t = zaman(son.get("timestamp"))
    if t and (an - t).total_seconds() < SURUYOR_DK * 60:
        return "suruyor"
    return "durduruldu"

def ajanlar(dokum=DOKUM, oturum_turu=None, an=None):
    """subagents/**/*.meta.json → {rol, derinlik, ebeveyn, sahip, oturum, is_akisi, durum, zaman}. Sahip: oturumun türü
    (şef → 'reader', işçi → 'isci', başsız robot koşusu → robotun kimliği)."""
    an = an or datetime.datetime.now().replace(microsecond=0)
    oturum_turu = oturum_turu or {}
    gunluk = {}
    for j in dokum.glob("*/*/subagents/workflows/*/journal.jsonl"):
        try:
            with open(j, encoding="utf-8", errors="replace") as fh:
                for satir in fh:
                    try:
                        d = json.loads(satir)
                    except ValueError:
                        continue
                    if d.get("agentId") and d.get("type") in ("started", "result", "failed"):
                        onceki = gunluk.get(d["agentId"])
                        if onceki in ("result", "failed") and d["type"] == "started":
                            continue
                        gunluk[d["agentId"]] = d["type"]
        except OSError:
            continue
    kayit = []
    for m in sorted(dokum.glob("*/*/subagents/**/*.meta.json")):
        try:
            meta = json.loads(m.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            raise EnvanterDurdu("okunamayan ajan kaydı: %s" % m.name)
        parca = m.relative_to(dokum).parts
        oturum, is_akisi = parca[1], "workflows" in parca
        wf = parca[parca.index("workflows") + 1] if is_akisi else None
        aid = m.name[len("agent-"):-len(".meta.json")] if m.name.startswith("agent-") else m.stem
        jyol = m.with_name(m.name[:-len(".meta.json")] + ".jsonl")
        istem, t0 = "", None
        if jyol.is_file():
            ilk, _ = ilk_son_satir(jyol)
            ilk = ilk or {}
            t0 = zaman(ilk.get("timestamp"))
            if is_akisi and not meta.get("workflowPhase") and not meta.get("description"):
                istem = metin((ilk.get("message") or {}).get("content"))[:300]
        durum = _durum(meta, jyol, gunluk.get(aid) if is_akisi else None, an)
        kayit.append({"id": aid, "oturum": oturum, "is_akisi": is_akisi, "wf": wf,
                      "derinlik": meta.get("spawnDepth") or 1, "ebeveyn": meta.get("parentAgentId"),
                      "rol": rol_bul(meta.get("agentType"), meta.get("workflowPhase"), meta.get("description"), istem),
                      "durum": durum, "zaman": t0})
    rol_of = {k["id"]: k["rol"] for k in kayit}
    for k in kayit:
        tur, robot = oturum_turu.get(k["oturum"], ("bilinmiyor", None))
        k["sahip"] = "reader" if tur == "sef" else "isci" if tur == "isci" else (robot or "robot_bilinmiyor") if tur == "robot" else "bilinmiyor"
        k["ebeveyn_rol"] = rol_of.get(k["ebeveyn"]) if k["ebeveyn"] else None
    return kayit


def rol_ozeti(kosular):
    """Aynı sahibin koşuları → rol başına {kosu, bitti, durduruldu, suruyor, ilk, son, alt:[{rol, kosu, ...}]}. Derinlik 2
    (bir ajanın açtığı ajan) üst rolünün altında sayılır: '<üst rol>'ün asistan robotu'."""
    ust = collections.OrderedDict()
    def ekle(hedef, k):
        h = hedef.setdefault(k["rol"], {"rol": k["rol"], "kosu": 0, "bitti": 0, "durduruldu": 0, "suruyor": 0,
                                        "ilk": None, "son": None})
        h["kosu"] += 1
        h[k["durum"]] += 1
        if k["zaman"]:
            h["ilk"] = min(filter(None, [h["ilk"], k["zaman"]]))
            h["son"] = max(filter(None, [h["son"], k["zaman"]]))
    alt = collections.defaultdict(collections.OrderedDict)
    for k in sorted(kosular, key=lambda x: (x["zaman"] or datetime.datetime.min)):
        if k["derinlik"] >= 2 and k["ebeveyn_rol"]:
            ekle(alt[k["ebeveyn_rol"]], k)
        else:
            ekle(ust, k)
    sonuc = []
    for r, v in ust.items():
        v["alt"] = [dict(x, ilk=iso(x["ilk"]), son=iso(x["son"])) for x in alt.pop(r, {}).values()]
        sonuc.append(dict(v, ilk=iso(v["ilk"]), son=iso(v["son"])))
    for r, a in alt.items():                       # üst rolü bu sahipte hiç tek başına koşmamış alt koşu: üstü sıfır koşuyla açılır
        sonuc.append({"rol": r, "kosu": 0, "bitti": 0, "durduruldu": 0, "suruyor": 0, "ilk": None, "son": None,
                      "alt": [dict(x, ilk=iso(x["ilk"]), son=iso(x["son"])) for x in a.values()]})
    sonuc.sort(key=lambda x: (-(x["kosu"] + sum(y["kosu"] for y in x["alt"])), x["rol"]))
    return sonuc


# ——— 2 · adlı robotlar ——————————————————————————————————————————————————————————————————————————
# Robot = tanım dosyası (KIMLIK.md · <AD>-ROBOTU.md · <AD>-BEKCISI.md · şefin robot bedeni haritası · akış/skill tanımı) YA DA çalışan
# betiği olan adlı işçi. `Robotlar/<ad>/` klasöründe KIMLIK.md yoksa o klasör robot SAYILMAZ (diskten bulunur, sabit liste değil).
# Metin sözlüğü: (TR ad, EN ad, TR ne yapar, EN ne yapar). Cümle tanım dosyasının kendi tanımından (dosya:satır `tanim` alanında);
# sözlükte olmayan yeni robot basılır ama "ne yaptığı bu sözlükte henüz yazılı değil" der (uydurma cümle yok).
ROBOT_METIN = {
  "reader-claude": ("Recla · lider robot", "Recla · lead robot",
      "Recla’nın lider robotu; PCS Yazılım’ın ve Recla.app’in yönetici asistan robotu: işi tek sonuçlu görevlere böler, asistan robotlarını koşturur, çıkan işi ayrı bir denetçiye kontrol ettirir.",
      "Recla’s lead robot; PCS Yazılım’s and Recla.app’s executive assistant robot: it splits work into single-outcome tasks, runs its assistant robots and has a separate auditor check the result."),
  "organizasyon": ("Organizasyon robotu · denetçi", "Organisation robot · auditor",
      "Görev fişini, denetimi ve insan onayı kapısını tutar; her değişikliği fişiyle karşılaştırıp hükmünü yazar.",
      "Keeps the task brief, the audit and the human approval gate; it checks every change against its brief and writes a verdict."),
  "site": ("Site robotu", "Site robot",
      "Web prototiplerini ve site sistemlerini kurar, yayına alır ve ölçer.",
      "Builds web prototypes and site systems, publishes them and measures them."),
  "kurulum": ("Kurulum robotu", "Setup robot",
      "Satışı kapanmış işi çalışan sisteme çevirir: sayfa, akış, ölçüm ve yayın kurulumu.",
      "Turns a closed sale into a working system: page, flow, measurement and launch setup."),
  "musteri-bulma": ("Müşteri bulma robotu", "Customer-finding robot",
      "Niş ve şehirden işletmeye, oradan karar vericiye giden listeyi çıkarır ve adreslerin geçerliliğini sınar; sınamayı geçen adres henüz çıkmadı.",
      "Goes from a niche and a city to businesses, then to decision makers, and checks whether their addresses are valid; no address has passed the check yet."),
  "satis": ("Satış robotu", "Sales robot",
      "Teklifi kurar, görüşmeyi hazırlar ve karnesini tutar; göndermeyi insan onaylar.",
      "Builds the offer, prepares the call and keeps its scorecard; a human approves any sending."),
  "github": ("GitHub robotu", "GitHub robot",
      "Değişikliği açar, testleri ve denetçiyi koşturur; kapı yeşilse birleştirir.",
      "Opens the change, runs the tests and the auditor, and merges when the gate is green."),
  "yayin-bekcisi": ("Yayın bekçisi", "Release watcher",
      "Canlı siteyi ana daldaki son sürümle karşılaştırır, geride kalmışsa kapılı yayınlar ve canlıyı ölçer.",
      "Compares the live site with the latest version on the main branch, publishes through the gate if it lags and measures the live site."),
  "supabase": ("Veritabanı robotu", "Database robot",
      "Veritabanı göçünü uygular ve sonucunu doğrular.", "Applies database migrations and verifies the result."),
  "n8n": ("Akış robotu", "Flow robot",
      "Otomasyon akışlarını içe aktarır, bağlar ve açar; her içe aktarmadan önce yedek alır.",
      "Imports, connects and switches on automation flows, taking a backup before every import."),
  "calcom": ("Randevu robotu", "Booking robot",
      "Takvimde on beş dakikalık teşhis görüşmesinin etkinlik tipini ve müsaitliğini kurar.",
      "Sets up the fifteen-minute diagnosis call's event type and availability in the calendar."),
  "giris": ("Giriş robotu", "Sign-in robot",
      "Araçların cihaz akışı girişini başlatır; insan yalnız onay düğmesine basar, anahtar robota görünmez.",
      "Starts the tools' device-flow sign-ins; a human only presses approve, and the key stays hidden from the robot."),
  "kasa": ("Kasa yardımcısı", "Vault helper",
      "Sırrı kasadan yalnız o komutun ortamına verir; değeri hiçbir yere yazmaz.",
      "Hands a secret from the vault to a single command's environment only; it writes the value nowhere."),
  "hareket-toplayici": ("Hareket toplayıcısı", "Activity collector",
      "Robot kayıtlarını, birleşmeleri ve akış çalışmalarını on beş dakikada bir toplar ve canlı hareket listesine yazar.",
      "Every fifteen minutes it collects robot records, merges and flow runs and writes them to the live activity list."),
  "teslim-bekcisi": ("Teslim bekçisi", "Delivery watcher",
      "İki saatte bir e-posta teslim sorunlarını arar, sorun varsa uyarır, her sabah özet gönderir.",
      "Every two hours it looks for email delivery problems, warns if it finds one and sends a summary every morning."),
  "eposta-botu": ("E-posta botu", "Email bot",
      "Uyum kapısından geçen e-postayı gönderir; teslim ve geri dönüş olaylarını kaydeder.",
      "Sends the emails that pass the compliance gate and records delivery and bounce events."),
  "sesli-asistan": ("Sesli teşhis asistanı", "Voice diagnosis assistant",
      "Türkçe konuşur, ilk cümlede yapay zekâ olduğunu söyler, takvimden on beş dakikalık teşhis görüşmesi yazar, özetini bırakır.",
      "Speaks Turkish, says in its first sentence that it is an AI, books a fifteen-minute diagnosis call and leaves a summary."),
  "instagram": ("Instagram mesaj asistanı", "Instagram message assistant",
      "Gelen Instagram mesajını imza kapısından geçirip kaydeder; cevap gönderme akışı ayrı.",
      "Records incoming Instagram messages after a signature check; replying is a separate flow."),
  "whatsapp": ("WhatsApp asistanları", "WhatsApp assistants",
      "WhatsApp'tan gelen mesajı işleyip cevaplayacak akışlar ve bağlantı süreci.",
      "The flows and the connection process that would handle and answer WhatsApp messages."),
  "uygulama-asistani": ("Uygulama asistanı", "App assistant",
      "Recla uygulamasının içindeki sohbet asistanı; işletme sahibinin sorusunu cevaplar, taslağı onaya düşürür.",
      "The chat assistant inside the Recla app; it answers the owner's questions and puts drafts up for approval."),
  "kaynak-izi": ("Kaynak izi robotu", "Source Trail robot",      # öz-denetim 11-C1: "Site robotu" kalıbı; terim "kaynak izi"
      "Yeni kaynak izlerini bulur ve her birine bilgisayarda doğru klasörü açar. İki asistan robotu var: biri bulunanları belgeye çevirir, öteki belgeyi o klasöre yerleştirir.",
      "Finds new Source Trails and opens the right folder for each on the computer. It has two assistant robots: one turns what is found into documents, the other places each document in its folder."),
  "okuma-bekcisi": ("Okuma hattı bekçisi", "Reading pipeline watcher",
      "Ham kaynağın metne çevrilmesini parça parça koşturur, donan parçayı yeniden başlatır.",
      "Runs the conversion of raw source into text piece by piece and restarts any piece that freezes."),
}
ROBOT_METIN_YOK = ("Tanım dosyası var; ne yaptığı bu sözlükte henüz yazılı değil.",
                   "It has a definition file; what it does is not written in this list yet.")
# Durum (sabit): çalışıyor = son 7 günde saatli koşu kaydı ya da canlı listede açık akış · kurulu = tanım + çalıştırılabilir parça var,
# son 7 günde saatli koşu yok ya da koşu kaydı okunamıyor · kısmen = bir parçası açık, gerekli kanalı bağlı değil · kurulmadı =
# çalışacak parçası yok (XJUqWH34:15: kurulmamış olan 0 değil "kurulmadı" yazar).
# İ09 (fiş 20260929-1836): durum envanterin ÖLÇÜM ANINDA hesaplanır ve basılı kalır; şimdiki kip ("çalışıyor") yalnız ölçülene
# (hafıza abonelik-dili: "7/24 şimdiki kip yalnız ölçülene"). Etiket geçmiş kipte ve penceresiyle: "son 7 günde çalıştı".
DURUM = {"calisiyor": ("son 7 günde çalıştı", "ran in the last 7 days"), "kurulu": ("kurulu", "installed"), "kismen": ("kısmen", "partly"),
         "kurulmadi": ("kurulmadı", "not installed")}
YOK = ("kayıtta yok", "not in the record")
SERBEST = ("kayıtta var; serbest metin olduğu için buraya basılmaz", "in the record; free text, so it is not printed here")
CALISIYOR_GUN = 7

_IZ = re.compile(r"`([0-9A-Za-z]{8}|[0-9A-Z]{10}|[0-9A-Z]{26})`")
_CIPLAK = re.compile(r"(?<![0-9A-Za-z])([0-9A-Za-z]{8}|[0-9A-Z]{10}|[0-9A-Z]{26})(?![0-9A-Za-z])")
_BILINEN = None
def bilinen_izler():
    """Sitenin kaynak izi sözlüğündeki kimlikler (kimlikler3.js RC_KIMLIK + kur_r.py KIMLIK_JSON/KIMLIK_EK anahtarları)."""
    global _BILINEN
    if _BILINEN is None:
        s = set()
        for f in ("kimlikler3.js", "kur_r.py"):
            t = (KUR/f).read_text(encoding="utf-8")
            s |= set(re.findall(r'"([0-9A-Za-z]{8}|[0-9A-Z]{10}|[0-9A-Z]{26})":\s*"', t))
        _BILINEN = s
    return _BILINEN

def izler(yol, n=12):
    """Tanım dosyasındaki kaynak izi kimlikleri, dosyadaki sırayla: ters tırnaklı kod ya da sitenin sözlüğünde bulunan çıplak kod
    (betik ve akış dosyaları kimliği tırnaksız yazıyor). Uydurma yok: dosyada ne varsa o."""
    try:
        s = pathlib.Path(yol).read_text(encoding="utf-8", errors="replace")
    except OSError:
        return []
    bil = bilinen_izler()
    adaylar = sorted([(m.start(), m.group(1), True) for m in _IZ.finditer(s)] +
                     [(m.start(), m.group(1), False) for m in _CIPLAK.finditer(s) if m.group(1) in bil])
    gor, sira = set(), []
    for _, i, tirnakli in adaylar:
        if i not in gor and re.search(r"[0-9]", i) and re.search(r"[A-Za-z]", i):
            gor.add(i)
            sira.append(i)
    return sira[:n]

def izler_satir(yol, n, m=None):
    """Yalnız n. satırdaki (m verilirse n..m) kaynak izi kimlikleri, satırdaki sırayla: ters tırnaklı kod ya da sitenin
    sözlüğünde bulunan çıplak kod."""
    m = m or n
    bil, sira = bilinen_izler(), []
    try:
        with open(yol, encoding="utf-8", errors="replace") as fh:
            for i, s in enumerate(fh, 1):
                if n <= i <= m:
                    aday = sorted([(x.start(), x.group(1)) for x in _IZ.finditer(s)] +
                                  [(x.start(), x.group(1)) for x in _CIPLAK.finditer(s) if x.group(1) in bil])
                    for _, z in aday:
                        if z not in sira and re.search(r"[0-9]", z) and re.search(r"[A-Za-z]", z):
                            sira.append(z)
                if i > m:
                    break
    except OSError:
        pass
    return sira

def satir_no(yol, desen):
    """Dosyada desenin geçtiği ilk satır (1'den). Yoksa None."""
    try:
        with open(yol, encoding="utf-8", errors="replace") as fh:
            for i, s in enumerate(fh, 1):
                if re.search(desen, s):
                    return i
    except OSError:
        return None
    return None

def _rel(yol):
    yol = pathlib.Path(yol)
    for kok, ad in ((DEPO, ""), (KOK, "$/")):
        try:
            return ad + str(yol.relative_to(kok))
        except ValueError:
            continue
    ev = pathlib.Path.home()
    try:
        return "~/" + str(yol.relative_to(ev))
    except ValueError:
        return yol.name

def _mtime(p):
    return datetime.datetime.fromtimestamp(p.stat().st_mtime).replace(microsecond=0)

def n8n_liste(kok=KOK):
    """En yeni kayıtlı canlı n8n listesi (n8n.sh liste çıktısı: '●aktif' / '○kapalı' satırları). Canlıya bağlanılmaz."""
    adaylar = []
    for f in (kok/"Robotlar").glob("*/kayit/*/*liste*.txt"):
        try:
            s = f.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        if s.startswith("n8n: https://n8n.recla.app") and len(re.findall(r"●aktif|○kapalı", s)) >= 20:
            adaylar.append((f.stat().st_mtime, str(f), s))
    if not adaylar:
        return None, []
    _, f, s = max(adaylar)
    # Liste satırında ad ~64 harfte kesilir: aynı akışın eski sürümleri ("-eski …" kuyruğu kesilmiş) aynı adla görünür. Sözlük
    # değil liste: aynı adın hiçbir satırı ezilmez (sözlükte son satır kazanıyordu, açık sürüm kapalı eskisinin altında kaldı).
    akis = [(m.group(2).strip(), m.group(1) == "●aktif")
            for m in re.finditer(r"^\s*(●aktif|○kapalı)\s+(.+?)\s+düğüm\s+\d+", s, re.M)]
    return pathlib.Path(f), akis

def _taban(ad):
    """Akış adının tabanı: 'Recla - ' öneki, köşeli sürüm eki, '-eski …' kuyruğu düşer; liste satırında kesilmiş ad da tutar."""
    a = re.sub(r"^Recla\s*[-—]\s*", "", ad or "")
    a = re.sub(r"\s*-eski.*$", "", a)
    a = re.sub(r"\s*\[[^\]]*\]?\s*$", "", a)
    return katla(a).strip()

def akis_acik(ad, liste):
    """Aynı tabandan en az bir sürüm açıksa True; hepsi kapalıysa False; listede hiç yoksa None. Sınama sürümü sayılmaz."""
    t = _taban(ad)
    sonuc = None
    for n, acik in liste:
        if "sinama" in katla(n):
            continue
        nt = _taban(n)
        if nt and t and (nt == t or (len(nt) >= 30 and t.startswith(nt)) or (len(t) >= 30 and nt.startswith(t))):
            sonuc = bool(sonuc) or acik
    return sonuc

def n8n_kopru(liste):
    """Canlı listenin satırları ↔ durumu ölçülen akışlar (öz-denetim 12 4. koşu D3: 93 satır ile 23 akış sayfada bağlanmıyordu).
    Satır bir ölçülen akışa denk gelir: depodaki akış dosyasının adıyla aynı tabandan (akis_acik'in kuralı; aynı akışın eski
    sürümleri dahil) ya da depoda dosyası olmayan canlı akışın desenine (CANLI_AKIS) uyuyorsa. Sınama kopyası ayrı sayılır."""
    adlar = []
    for f in sorted((DEPO/"n8n-workflows").glob("*.json")):
        try:
            adlar.append(_taban(json.loads(f.read_text(encoding="utf-8")).get("name", "")))
        except ValueError:
            raise EnvanterDurdu("okunamayan akış: %s" % f.name)
    def denk(n):
        nt = _taban(n)
        return any(t and nt and (nt == t or (len(nt) >= 30 and t.startswith(nt)) or (len(t) >= 30 and nt.startswith(t))) for t in adlar) \
            or any(re.search(d, n) for d in CANLI_AKIS.values())
    sinama = [(n, a) for n, a in liste if "sinama" in katla(n)]
    esli = [(n, a) for n, a in liste if "sinama" not in katla(n) and denk(n)]
    return {"canli": len(liste), "esli": len(esli), "esli_acik": sum(1 for _, a in esli if a), "esli_kapali": sum(1 for _, a in esli if not a),
            "sinama": len(sinama), "essiz": len(liste) - len(esli) - len(sinama),
            "essiz_acik": sum(1 for n, a in liste if a and "sinama" not in katla(n) and not denk(n))}

def _son_kayit(desen, kok=KOK):
    """Kayıt klasörlerinde desene uyan dosya/dizinler: (sayı, en yeni an)."""
    ogeler = list((kok/"Robotlar").glob(desen))
    if not ogeler:
        return 0, None
    return len(ogeler), max(_mtime(p) for p in ogeler)

def _dizin_ani(ad):
    z = re.match(r"^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)?", ad)
    return datetime.datetime(*[int(z.group(i)) for i in (1, 2, 3, 4, 5)], int(z.group(6) or 0)) if z else None


def _kosu_kayitlari(kok=KOK, robot="*"):
    """Robotların koşu kaydı klasörleri: Robotlar/<robot>/kayit/<klasör>, "_" ya da "." önekli olmayanlar (arşiv, fiş, sınama değil)."""
    return [d for d in (kok/"Robotlar").glob("%s/kayit/*" % robot) if d.is_dir() and not d.name.startswith(("_", "."))]

def kimlik_robotlari(kok=KOK):
    """Robotlar/<ad>/KIMLIK.md taşıyan klasörler. KIMLIK.md'siz klasör robot değildir."""
    r = kok/"Robotlar"
    if not r.is_dir():
        raise EnvanterDurdu("robot kökü yok: %s" % r)
    return sorted(d.name for d in r.iterdir() if d.is_dir() and (d/"KIMLIK.md").is_file())

def _kur_log(kok):
    """Günlük sayfalarının okuyucuları (kur_log.OKU): satır = gün · saat · iş türü · hüküm, hepsi sabit sözlükten. Ölçüm kökü
    envanterinkiyle aynı olsun diye ortam ayarlanır; içe aktarma kur_ortak'ın kapılarını da koşturur (durursa envanter de durur)."""
    os.environ["RECLA_OLCUM_KOK"] = str(kok)
    os.environ["RECLA_ENVANTER_OLCUYOR"] = "1"   # kur_ortak KAPI 1 (kart ↔ envanter kaydı) envanterin kendisini kilitlemesin (#138)
    sys.path.insert(0, str(KUR))
    import kur_log
    return kur_log

def _sonraki(hukum):
    """Hükümden sonraki adım, kaynağın kuralıyla: ormd8kWA "The auditor flags. The builder fixes. The auditor re-checks." ·
    GITHUB-ROBOTU.md kapı kuralı (denetçi aligned + testler yeşil → birleştirme)."""
    if hukum in ("aligned", "gecti"):
        return ("kapıya: testler yeşilse birleştirme sırasına girer", "to the gate: if the tests are green it joins the merge queue")
    if hukum in ("drifted", "incomplete", "kaldi"):
        return ("işi yapan robot düzeltir, denetçi yeniden bakar", "the robot that did the work fixes it, the auditor checks again")
    return YOK

def _acik_notu(acik):
    return ("canlı akış listesinde açık", "switched on in the live flow list") if acik else \
           ("canlı akış listesinde kapalı", "switched off in the live flow list")

def robot_birlesmeleri(depo=DEPO):
    """Ana dala robotun birleştirdiği değişiklikler: birleşme iletisinde "(robot:" imzası. [(an, değişiklik no)]."""
    cik = subprocess.run(["git", "-C", str(depo), "log", "origin/main", "--merges", "--format=%cI%x09%s"],
                         capture_output=True, text=True, timeout=60)
    if cik.returncode != 0:
        raise EnvanterDurdu("birleşme geçmişi okunamadı: %s" % cik.stderr.strip()[:120])
    bir = []
    for sat in cik.stdout.splitlines():
        t, _, s = sat.partition("\t")
        if "(robot:" in s:
            m = re.search(r"#(\d+)", s)
            bir.append((datetime.datetime.fromisoformat(t).astimezone().replace(tzinfo=None), int(m.group(1)) if m else None))
    return bir

def robotlar(kok=KOK, oturum_listesi=(), ajan_listesi=(), an=None, gunluk=True, birlesmeler=None):
    """Adlı robotların listesi. Satır: kimlik · tanım (dosya:satır) · iz · durum · koşu · son koşu (ölçtü · öğrendi · sonraki) · log."""
    an = an or datetime.datetime.now().replace(microsecond=0)
    yakin = lambda t: bool(t) and (an - t).total_seconds() < CALISIYOR_GUN * 86400
    liste_dosya, liste = n8n_liste(kok)
    sonuc = []

    def ekle(rid, tanim, desen, durum, kosu=None, birim=("koşu", "runs"), son=None, olctu=YOK, ogrendi=YOK, sonraki=YOK,
             log=None, not_=None):
        tanim = pathlib.Path(tanim)
        if not tanim.is_file():
            return                                   # tanım dosyası yoksa robot sayılmaz
        n = satir_no(tanim, desen) if desen else 1
        # Ortak harita dosyasında (şefin robot bedeni tablosu) iz yalnız robotun KENDİ satırından: dosyanın başındaki kimlik
        # başka robotun satırına aittir. Kendi dosyası olan robotta (KIMLIK.md, akış JSON'u, skill) dosyanın tamamı tanımdır.
        iz = izler_satir(tanim, n) if tanim.name == "06-ROBOT-BEDENI.md" else izler(tanim)
        sonuc.append({"id": rid, "tanim": "%s:%s" % (_rel(tanim), n or 1), "iz": iz, "durum": durum,
                      "kosu": kosu, "birim": list(birim), "son": iso(son), "olctu": list(olctu), "ogrendi": list(ogrendi),
                      "sonraki": list(sonraki), "log": log, "not": list(not_) if not_ else None})

    # Recla (şef): şef oturumları (döküm) · son hareket = şef oturumundaki son satır
    sef = [o for o in oturum_listesi if o["tur"] == "sef"]
    son_sef = max((o["son"] for o in sef if o["son"]), default=None)
    son24 = sum(1 for a in ajan_listesi if a["sahip"] == "reader" and a["zaman"] and (an - a["zaman"]).total_seconds() < 86400)
    ekle("reader-claude", kok/"Bilinc/orkestra/00-SEF.md", r"Orkestra Şefi", "calisiyor" if yakin(son_sef) else "kurulu",
         kosu=len(sef), birim=("Recla oturumu", "Recla sessions"), son=son_sef,
         olctu=("son 24 saatte %d asistan robot koşusu başlattı" % son24, "started %d assistant robot runs in the last 24 hours" % son24),
         ogrendi=SERBEST, sonraki=SERBEST)

    # KIMLIK.md robotları: günlük sayfasının okuyucusu (sabit sözlük) + koşu sayısı günlükle aynı tanımdan (kayit_sayisi)
    kl = _kur_log(kok) if gunluk else None
    for r in kimlik_robotlari(kok):
        son, olctu, ogrendi, sonraki = None, YOK, YOK, YOK
        kosu, birim = None, ("koşu", "runs")
        # Aynı kayıt klasöründe duran yayın bekçisi kontrolleri bu robotun "son kaydı" sayılmaz (yayın bekçisi ayrı robot);
        # günlüğün koşu sayısı günlük sayfasının tanımıyla aynı kalır, farkı not söyler.
        yay_damga = {m_.group(0) for d in (kok/"Robotlar"/r/"kayit").glob("*yayin*") if d.is_dir()
                     for m_ in [re.match(r"^\d{8}(?:-\d{4,6})?", d.name)] if m_}
        if kl and r in kl.OKU:
            v = kl.OKU[r]()
            kosu, birim = kl.O.kayit_sayisi(r), kl.O.kayit_birimi(r)
            satirlar = [s for s in v["satirlar"] if s.get("gun") and s.get("_sira") not in yay_damga]
            if satirlar:
                s = max(satirlar, key=lambda x: (x["gun"], x["saat"] or ""))
                son = datetime.datetime.fromisoformat("%sT%s:00" % (s["gun"], s["saat"] or "00:00"))
                olctu = s["tur"]
                h = s.get("hukum")
                if h in kl.HUKUM_ETIKET:
                    ogrendi = ("hüküm: " + kl.HUKUM_ETIKET[h][0], "verdict: " + kl.HUKUM_ETIKET[h][1])
                elif s.get("notlar"):
                    ogrendi = s["notlar"][0]
                else:
                    ogrendi = ("hüküm yok", "no verdict")
                sonraki = _sonraki(h)
        # Aynı kayıt klasöründe başka robotun kaydı da duruyorsa (kurulum/kayit: yayın bekçisinin kontrolleri) ayrıca söylenir;
        # günlüğün sayısı günlük sayfasının tanımıyla aynı kalır.
        n_yay = sum(1 for d in (kok/"Robotlar"/r/"kayit").glob("*yayin*") if d.is_dir())
        ekle(r, kok/"Robotlar"/r/"KIMLIK.md", None, "calisiyor" if yakin(son) else "kurulu", kosu=kosu, birim=birim, son=son,
             olctu=olctu, ogrendi=ogrendi, sonraki=sonraki, log="/robots/%s/log" % r,
             not_=("Kayıtlarından %d tanesi yayın bekçisinin kontrolü (aynı klasörde tutulur); son kayıt onlar dışında" % n_yay,
                   "%d of its records are the release watcher's checks (kept in the same folder); the last record excludes them" % n_yay) if n_yay else None)

    # GitHub robotu: ana dala robotun birleştirdiği değişiklikler (git)
    bir = robot_birlesmeleri() if birlesmeler is None else birlesmeler
    son_b = max(bir, default=(None, None))
    ekle("github", kok/"Robotlar/motor/GITHUB-ROBOTU.md", None, "calisiyor" if yakin(son_b[0]) else "kurulu",
         kosu=len(bir), birim=("birleştirme", "merges"), son=son_b[0],
         olctu=("testler, çakışma ve denetçi hükmü: kapı", "tests, conflicts and the auditor's verdict: the gate"),
         ogrendi=("%d numaralı değişiklik birleşti" % son_b[1], "change %d merged" % son_b[1]) if son_b[1] else YOK,   # öz-denetim 7-b
         sonraki=("yayın bekçisi canlıyı ölçer", "the release watcher measures the live site") if son_b[0] else YOK,
         log="/robots/hareket")

    # Yayın bekçisi: kayıtlardaki yayın raporları ("## Sonuç" satırı: kod · durum)
    yay = sorted((d for d in (kok/"Robotlar").glob("*/kayit/*yayin*") if d.is_dir() and _dizin_ani(d.name)),
                 key=lambda d: _dizin_ani(d.name))
    son_y = _dizin_ani(yay[-1].name) if yay else None
    ol_y = og_y = YOK
    if yay:
        rap = yay[-1]/"rapor.md"
        s = rap.read_text(encoding="utf-8", errors="replace") if rap.is_file() else ""
        m = re.search(r"^## Sonuç\s*\n+\*\*(\d) · ([^*]+)\*\*", s, re.M)
        if m:
            ol_y = ("canlı sürümü ana daldaki son sürümle karşılaştırdı ve canlıyı ölçtü",
                    "compared the live version with the latest on the main branch and measured the live site")
            og_y = {"esit": ("canlı sürüm ana dalla eşit", "the live version matches the main branch"),
                    "canli olcum kirmizi": ("canlı ölçüm kırmızı", "the live measurement is red")}.get(
                        katla(m.group(2)).strip(), ("sonuç kodu %s" % m.group(1), "result code %s" % m.group(1)))
    ekle("yayin-bekcisi", kok/"Robotlar/motor/YAYIN-BEKCISI.md", None, "calisiyor" if yakin(son_y) else "kurulu",
         kosu=len(yay), birim=("yayın kontrolü", "release checks"), son=son_y, olctu=ol_y, ogrendi=og_y,
         sonraki=("bir sonraki birleşmeden sonra yeniden bakar", "checks again after the next merge") if yay else YOK,
         log="/robots/hareket")

    # Robot bedeni (Bilinc/orkestra/06-ROBOT-BEDENI.md): veritabanı · akış · randevu · giriş · kasa
    bed = kok/"Bilinc/orkestra/06-ROBOT-BEDENI.md"
    motor = kok/"Robotlar/motor"
    n_goc, t_goc = _son_kayit("*/kayit/*/goc-*-uygula*.txt", kok)
    ekle("supabase", bed, r"\| Supabase robotu", "calisiyor" if yakin(t_goc) else ("kurulu" if (motor/"supabase.sh").is_file() else "kurulmadi"),
         kosu=n_goc, birim=("göç uygulama kaydı", "migration records"), son=t_goc,
         olctu=("veritabanı göçünü uyguladı", "applied a database migration") if n_goc else YOK)
    yed = sorted((d for d in (motor/"n8n-yedek").glob("*-import-oncesi") if d.is_dir() and _dizin_ani(d.name)),
                 key=lambda d: _dizin_ani(d.name))
    t_yed = _dizin_ani(yed[-1].name) if yed else None
    ekle("n8n", bed, r"\| n8n robotu", "calisiyor" if yakin(t_yed) else ("kurulu" if (motor/"n8n.sh").is_file() else "kurulmadi"),
         kosu=len(yed), birim=("içe aktarma", "imports"), son=t_yed,
         olctu=("içe aktarmadan önce canlı akışın yedeğini aldı", "backed up the live flow before importing") if yed else YOK)
    ck = motor/"calcom-kesif.json"
    ekle("calcom", bed, r"Cal\.com robotu", "calisiyor" if ck.is_file() and yakin(_mtime(ck)) else ("kurulu" if (motor/"calcom.sh").is_file() else "kurulmadi"),
         kosu=1 if ck.is_file() else 0, birim=("keşif kaydı", "discovery records"), son=_mtime(ck) if ck.is_file() else None)
    gd = motor/"giris-durum.json"
    ekle("giris", bed, r"Hesap açma / giriş", "calisiyor" if gd.is_file() and yakin(_mtime(gd)) else ("kurulu" if (motor/"giris.sh").is_file() else "kurulmadi"),
         kosu=1 if gd.is_file() else 0, birim=("giriş durumu kaydı", "sign-in status records"), son=_mtime(gd) if gd.is_file() else None)
    ekle("kasa", bed, r"R-B1 kasa", "kurulu" if (motor/"kasa.sh").is_file() else "kurulmadi",
         olctu=("koşu günlüğü tutmuyor", "keeps no run log"))

    # Hareket toplayıcısı: launchd günlüğü (her satır bir toplama; "gönderildi: N satır → 200")
    hg = pathlib.Path(os.environ.get("RECLA_HAREKET_GUNLUK", str(pathlib.Path.home()/"Library/Logs/recla-hareket.log")))
    top, son_h, ol_h, og_h = 0, None, YOK, YOK
    if hg.is_file():
        sat = [x for x in hg.read_text(encoding="utf-8", errors="replace").splitlines()
               if re.match(r"^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d ", x)]
        top = len(sat)
        if sat:
            son_h = datetime.datetime.strptime(sat[-1][:19], "%Y-%m-%d %H:%M:%S")
            m = re.search(r"gönderildi: (\d+) satır → (\d{3})", sat[-1])
            if m:
                ol_h = ("%s hareket satırı topladı" % m.group(1), "collected %s activity rows" % m.group(1))
                og_h = ("yazıldı (sunucu cevabı %s)" % m.group(2), "written (server reply %s)" % m.group(2))
    ekle("hareket-toplayici", DEPO/"tools/kur/hareket.py", None, "calisiyor" if yakin(son_h) else "kurulu",
         kosu=top, birim=("toplama", "collections"), son=son_h, olctu=ol_h, ogrendi=og_h,
         sonraki=("on beş dakika sonra yeniden toplar", "collects again in fifteen minutes") if son_h else YOK, log="/robots/hareket")

    # Akış robotları: canlı n8n listesi (açık/kapalı) + koşu kanıtı olan kayıt
    ac = akis_acik("Recla - Teslim Bekçisi (2 saatte bir kontrol + günlük özet)", liste)
    n_b, t_b = _son_kayit("*/kayit/*/bekci_*cikti*.txt", kok)
    ekle("teslim-bekcisi", DEPO/"n8n-workflows/resend-bekci.json", r'"name"', "calisiyor" if ac else ("kurulu" if ac is not None else "kurulmadi"),
         son=t_b, olctu=("çalışmalarını doğrulayan kayıt var" , "a record verifying its executions exists") if n_b else YOK,
         not_=_acik_notu(ac))
    ac = akis_acik("Recla - Mail Outbound (BYO + trial fallback)", liste)
    n_e, t_e = _son_kayit("*/kayit/*resend-deneme*/cikti.txt", kok)
    ekle("eposta-botu", DEPO/"n8n-workflows/mail-outbound.json", r'"name"', "calisiyor" if ac else ("kurulu" if ac is not None else "kurulmadi"),
         son=t_e, olctu=("gönderim denemesi kayıtlı", "a sending test is on record") if n_e else YOK, not_=_acik_notu(ac))
    vapi_acik = sum(1 for sid, desen in CANLI_AKIS.items()
                    if any(a for n, a in liste if re.search(desen, n) and "sinama" not in katla(n) and "-eski" not in n))
    n_s, t_s = _son_kayit("satis/kayit/*sesli-ajan*", kok)
    ekle("sesli-asistan", kok/"Robotlar/satis/skills/sesli-ajan/SKILL.md", r"^name:", "kismen" if vapi_acik else "kurulu",
         kosu=n_s, birim=("sınama kaydı", "test records"), son=t_s,
         not_=("dosyası kurulu, %d akışı açık; telefonla arama ve sitedeki konuşma düğmesi açık değil" % vapi_acik,
               "its file is installed and %d of its flows are on; phone calling and the talk button on the site are not open" % vapi_acik))
    ig_gelen = akis_acik("Recla - Instagram DM Inbound (Meta webhook)", liste)
    ig_giden = akis_acik("Recla - Instagram DM Outbound (Meta Graph)", liste)
    ekle("instagram", DEPO/"n8n-workflows/ig-inbound.json", r'"name"',
         "kismen" if ig_gelen and not ig_giden else ("calisiyor" if ig_gelen else "kurulmadi"),
         not_=("gelen mesaj akışı %s, cevap akışı %s" % ("açık" if ig_gelen else "kapalı", "açık" if ig_giden else "kapalı"),
               "incoming flow %s, reply flow %s" % ("on" if ig_gelen else "off", "on" if ig_giden else "off")))
    wa_gelen = akis_acik("Recla - WhatsApp Inbound (Baileys webhook)", liste)
    wa_giden = akis_acik("Recla - WhatsApp Outbound (Baileys)", liste)
    # 26 Eyl (şef, denetçi 20260926-013348-pr73): sayfanın kendi "kısmen" tanımı ("bir parçası açık, gerekli kanalı bağlı değil") ve
    # Instagram satırıyla aynı kural: bir akışı canlı listede açıksa "kısmen"; hat bağlı olmadığı için "çalışıyor" basılmaz.
    ekle("whatsapp", DEPO/"wa-worker/README.md", None, "kismen" if (wa_gelen or wa_giden) else "kurulmadi",
         not_=("hat bağlı değil: bağlantı süreci dağıtılmadı; gelen akış %s, giden akış %s" % ("açık" if wa_gelen else "kapalı", "açık" if wa_giden else "kapalı"),
               "no line is connected: the connection process is not deployed; incoming flow %s, outgoing flow %s" % ("on" if wa_gelen else "off", "on" if wa_giden else "off")))
    ekle("uygulama-asistani", DEPO/"supabase/functions/claude-proxy/index.ts", None, "kurulu",
         not_=("koşu kaydı bu ölçümde okunmadı", "its run records were not read in this measurement"))
    # Kaynak İzi Robotu (kullanıcı 25 Eyl 23:2x, birebir: "kaynak izlerini 7/24 guncellemeye calisiyor dogru klasörleri bilgisayara
    # koymak icin bulan kaynak izi robotu bir de bunun asistani var bulunanlari dokumana ceviriyor bir de bunun bir asistani daha var o
    # da localde yerlestiriyor"). Eşleme [TÜRETİLDİ, betiklerin kendi başlığından]: bulucu = 00-YENI-DERS-KUR.py ("canlıda olup diskte
    # klasörü olmayan dersleri kurar"; girdisi 00-CANLI-EKSIK.json) · belgeye çeviren = 00-DERS/ALTYAZI/EKRAN-BELGE.py · yerleştiren =
    # 00-ALTYAZI-DAGIT.py + 00-AKTARIM-KUR.py. Okuma bekçisi (00-OCR-BEKCI.command) ayrı iş: ekran karelerinin metne çevrilmesini
    # bekler; çift sayılmaz. Son koşu = bulucunun girdisi olan eksik listesinin yazıldığı an ("7/24" yazılmaz, XJUqWH34:15).
    mas = kok/"Masters"
    eksik = mas/"00-CANLI-EKSIK.json"
    t_ki, n_eksik = (_mtime(eksik), None) if eksik.is_file() else (None, None)
    if t_ki:
        try:
            n_eksik = len(json.loads(eksik.read_text(encoding="utf-8")))
        except (OSError, ValueError):
            n_eksik = None
    ki_asistan = [sum(1 for f in fs if (mas/f).is_file()) for fs in (("00-DERS-BELGE.py", "00-ALTYAZI-BELGE.py", "00-EKRAN-BELGE.py"),
                                                                       ("00-ALTYAZI-DAGIT.py", "00-AKTARIM-KUR.py"))]
    ekle("kaynak-izi", mas/"00-YENI-DERS-KUR.py", None, "calisiyor" if yakin(t_ki) else "kurulu", son=t_ki,
         olctu=("canlıda olup diskte klasörü olmayan kayıt: %d" % n_eksik, "records live but with no folder on disk: %d" % n_eksik)
               if n_eksik is not None else YOK,
         not_=("asistan robotlarının betikleri: belgeye çeviren %d · yerleştiren %d; aşağıdaki okuma hattı bekçisi ayrı robottur, çift sayılmaz" % tuple(ki_asistan),
               "its assistant robots' scripts: %d that turn finds into documents · %d that place them; the reading pipeline watcher below is a separate robot, not counted twice" % tuple(ki_asistan)))
    lg = sorted((kok/"Masters/00-LOG").glob("bekci-*.log")) if (kok/"Masters/00-LOG").is_dir() else []
    t_ob = max((_mtime(x) for x in lg), default=None)
    ekle("okuma-bekcisi", kok/"Masters/00-OCR-BEKCI.command", None, "calisiyor" if yakin(t_ob) else "kurulu",
         kosu=len(lg), birim=("bekçi günlüğü", "watch logs"), son=t_ob)
    return sonuc, ((_rel(liste_dosya), iso(_mtime(liste_dosya))) if liste_dosya else (None, None)), liste


# ——— 4 · sistemler ———————————————————————————————————————————————————————————————————————————————
# Akış metni dosya adına bağlı (akışın kendi adı basılmaz: "ders kimlikli" gibi iç sözcük taşıyabiliyor). Canlı durum: en yeni
# kayıtlı canlı n8n listesi (●aktif / ○kapalı); canlıya bağlanılmaz. Listede yoksa "yalnız depoda".
# Akışların ekran metni (AKIS_METIN) kur_kadro.py'de: bu ölçüm betiği akış adını yazmaz, yalnız dosya adını kimlik yapar.
CANLI_AKIS = {"canli:vapi-arama-ozeti": r"^Recla - Vapi Arama Özeti", "canli:vapi-randevu": r"^Recla - Vapi Randevu",
              "canli:vapi-web": r"^Recla - Vapi Web Görüşmesi \("}
URETICI = {   # dosya → (TR, EN, basılan): hepsi tools/kur altında; dosya yoksa satır basılmaz
  "bas.py": ("Ana sayfa ve yatırımcı sayfası üreticisi", "Home and investor page generator", "/ · /yatirimci"),
  "kur_r.py": ("Kadro sayfası üreticisi", "Crew page generator", "/robots"),
  "kur_log.py": ("Günlük sayfaları üreticisi", "Log page generator", "/robots/<robot>/log"),
  "kur_hareket.py": ("Canlı hareket sayfası üreticisi", "Live activity page generator", "/robots/hareket"),
  "kur_vaka.py": ("Vaka sayfası üreticisi", "Case page generator", "/vaka/<vaka>"),
  "kur_musteri.py": ("İş ortağı portalı üreticisi", "Client portal generator", "/<iş ortağı>"),
  "kur_insider.py": ("İçeriden görüşme sayfası üreticisi", "Insider interview page generator", "/insider-test"),
  "kur_cerceve.py": ("Ortak çerçeve ve hukuk sayfaları üreticisi", "Shared frame and legal page generator", "hukuk ve bilgi sayfaları"),
  "envanter.py": ("Kadro envanteri (bu sayfanın sayıları)", "Crew inventory (this page's numbers)", "/robots sayıları"),
}
SISTEM_METIN = {   # akış ve üretici dışındaki sistemler: kimlik (ya da öneki) → (TR ad, EN ad, TR ne yapar, EN ne yapar)
  "islev:claude-proxy": ("Uygulamanın arka uç işlevi", "The app's back-end function",
                         "Uygulama sohbetini, kanal bağlantılarını ve zamanlanmış uçları çalıştırır.", "Runs the app chat, channel connections and scheduled endpoints."),
  "veritabani:goc": ("Veritabanı", "Database", "Uygulamanın ve robotların verisi; göçlerle kurulur.", "The app's and the robots' data, built through migrations."),
  "launchd:app.recla.hareket": ("Hareket toplayıcısının zamanlayıcısı", "The activity collector's schedule",
                                "Toplayıcıyı on beş dakikada bir çalıştırır.", "Runs the collector every fifteen minutes."),
  "kanca:sessionstart:gundogumu": ("Gündoğumu kancası", "Sunrise hook", "Lider robot oturumu açılınca durumu ve kuralları oturuma basar.",
                                   "When a lead robot session opens, it prints the state and the rules into it."),
  "kanca:userpromptsubmit:reader-move": ("Recla Move kancası", "Recla Move hook", "“Recla Move” yazılınca, hangi klasörde olursa olsun, gündoğumunu basar.",
                                         "When “Recla Move” is typed, it prints the sunrise briefing in any folder."),
  "actions:followup-cron": ("Takip tetiği", "Follow-up trigger", "Takip ucunu zamanla tetiklerdi; işini akış devraldı.", "Used to trigger follow-ups on a schedule; a flow took over."),
  "actions:gmail-poll": ("Gelen kutusu yoklaması", "Inbox poll", "Gelen kutusunu zamanla yoklardı; işini akış devraldı.", "Used to poll the inbox on a schedule; a flow took over."),
  "actions:queued-retry-cron": ("Bekleyen mesaj tetiği", "Queued message trigger", "Bekleyen mesajları zamanla denerdi; işini akış devraldı.", "Used to retry queued messages on a schedule; a flow took over."),
  "actions:wa-brief-cron": ("Sabah özeti tetiği", "Morning brief trigger", "Sabah özetini zamanla tetiklerdi.", "Used to trigger the morning brief on a schedule."),
  "actions:wa-inbound-ping-cron": ("Mesaj hattı nabzı", "Messaging line ping", "Mesaj hattını zamanla yoklardı.", "Used to ping the messaging line on a schedule."),
}
SISTEM_METIN_YOK = ("Adı bu sözlükte henüz yazılı değil.", "Its name is not written in this list yet.")
SISTEM_GRUP = {"n8n": ("Otomasyon akışları", "Automation flows"), "veritabani": ("Veritabanı ve arka uç", "Database and back end"),
               "uretici": ("Site üreticileri", "Site generators"), "zamanli": ("Zamanlı işler ve kancalar", "Scheduled jobs and hooks"),
               "skill": ("Hizmet dosyaları", "Service files")}
SISTEM_DURUM = {"acik": ("açık", "on"), "kapali": ("kapalı", "off"), "depoda": ("yalnız depoda, canlı listede yok", "in the repository only, not in the live list"),
                "kurulu": ("kurulu", "installed"), "onay": ("kurulu, sayıya girmesi lider robot onayı bekliyor", "installed; counting it awaits the lead robot's approval"),
                "yuklu": ("zamanlanmış, yüklü", "scheduled and loaded"), "yuklenmedi": ("depoda, yüklenmedi", "in the repository, not loaded"),
                "zamanlayici_kapali": ("kurulu, zamanlayıcısı kapalı", "installed, its schedule is off"),
                "emekli": ("emekli", "retired"), "eski": ("eski sürüm, canlıda yok", "old version, not live")}

def sistemler(kok=KOK, liste=None, ev=None):
    """Sistem listesi, gruplu: n8n · veritabanı · üretici · zamanlı iş ve kanca · skill. Emekli ve eski olan listede durur, sayıya girmez."""
    liste = liste if liste is not None else n8n_liste(kok)[1]
    ev = pathlib.Path(ev or pathlib.Path.home())
    s = []
    def ekle(grup, sid, durum, kaynak, sayilir=True, ek=None, iz=None):
        s.append({"grup": grup, "id": sid, "durum": durum, "kaynak": kaynak, "sayilir": sayilir, "ek": ek, "iz": iz or []})
    for f in sorted((DEPO/"n8n-workflows").glob("*.json")):
        try:
            ad = json.loads(f.read_text(encoding="utf-8")).get("name", "")
        except ValueError:
            raise EnvanterDurdu("okunamayan akış: %s" % f.name)
        a = akis_acik(ad, liste)
        ekle("n8n", "n8n:" + f.stem, "acik" if a else ("kapali" if a is False else "depoda"), _rel(f), iz=izler(f, 6))
    for f in sorted((DEPO/"n8n-workflows/_eski").glob("*.json")):
        ekle("n8n", "n8n:" + f.stem, "emekli", _rel(f), sayilir=False)
    for f in sorted((DEPO/"n8n/workflows").glob("*.json")):
        ekle("n8n", "n8n:" + f.stem, "eski", _rel(f), sayilir=False)
    for sid, desen in CANLI_AKIS.items():
        ac = [a for n, a in liste if re.search(desen, n) and "sinama" not in katla(n) and "-eski" not in n]
        if ac:
            ekle("n8n", sid, "acik" if any(ac) else "kapali", "canlı n8n listesi (depoda dosyası yok)")
    # veritabanı: uç işlevleri (dizin) + göç ve tablo sayısı (göç dosyalarındaki CREATE TABLE adları, tekil)
    for d in sorted((DEPO/"supabase/functions").glob("*/")):
        if (d/"index.ts").is_file():
            ekle("veritabani", "islev:" + d.name, "kurulu", _rel(d/"index.ts"))
    goc = sorted((DEPO/"supabase/migrations").glob("*.sql"))
    tablo = set()
    for g in goc:
        for m in re.finditer(r"(?i)create\s+table\s+(?:if\s+not\s+exists\s+)?([\w.\"]+)", g.read_text(encoding="utf-8", errors="replace")):
            tablo.add(m.group(1).replace('"', "").split(".")[-1].lower())
    ekle("veritabani", "veritabani:goc", "kurulu", "supabase/migrations", ek={"goc": len(goc), "tablo": len(tablo)})
    for ad in URETICI:
        if (KUR/ad).is_file():
            ekle("uretici", "uretici:" + ad, "kurulu", "tools/kur/" + ad)
    # zamanlı işler ve kancalar: launchd (depodaki plist, ~/Library/LaunchAgents'ta aynı adla varsa yüklü) · Claude Code kancaları
    # (~/.claude/settings.json yalnız hooks anahtarı okunur) · GitHub Actions (schedule satırı yorumdaysa zamanlayıcı kapalı)
    for p in sorted((DEPO/"tools/launchd").glob("*.plist")):
        ekle("zamanli", "launchd:" + p.stem, "yuklu" if (ev/"Library/LaunchAgents"/p.name).is_file() else "yuklenmedi", _rel(p))
    try:
        hooks = json.loads((ev/".claude/settings.json").read_text(encoding="utf-8")).get("hooks", {})
    except (OSError, ValueError):
        hooks = {}
    for olay in sorted(hooks):
        for g in hooks[olay]:
            for h in g.get("hooks", []):
                komut = h.get("command") or ""
                ad = pathlib.Path(komut.split()[-1]).stem if komut.strip() else "bilinmiyor"
                ekle("zamanli", "kanca:%s:%s" % (olay.lower(), katla(ad)), "kurulu", "~/.claude/settings.json (hooks)")
    for y in sorted((DEPO/".github/workflows").glob("*.yml")):
        t = y.read_text(encoding="utf-8", errors="replace")
        acik = re.search(r"^\s*schedule\s*:", t, re.M) is not None
        ekle("zamanli", "actions:" + y.stem, "acik" if acik else "zamanlayici_kapali", _rel(y))
    # skill: Robotlar/*/skills/*/SKILL.md; kurulu sayısına şef kararıyla girenler (kur_ortak.BEKLEYEN_SKILL dışındakiler)
    bekleyen = _bekleyen_skill(kok)
    for f in sorted((kok/"Robotlar").glob("*/skills/*/SKILL.md")):
        yol = str(f.parent.relative_to(kok/"Robotlar"))
        ekle("skill", "skill:" + yol, "onay" if yol in bekleyen else "kurulu", "$/Robotlar/" + yol + "/SKILL.md")
    return s

def _bekleyen_skill(kok=KOK):
    """Bekleyen beceriler: kur_ortak.BEKLEYEN_SKILL ile AYNI kural, tek kaynaktan (disk_sayim: SKILL.md başlığı taslak diyor; 4 Eki
    #138 · şef: "BEKLEYEN listesi de diskten/tek kaynaktan türesin"). disk_sayim kapısızdır; kur_ortak içe aktarılmaz."""
    sys.path.insert(0, str(KUR))
    import disk_sayim
    return set(disk_sayim.bekleyen_skill(pathlib.Path(kok)/"Robotlar"))


# ——— 5 · araçlar ve sahipleri ———————————————————————————————————————————————————————————————————————
# (kimlik, araç, sahibi, TR ne için, EN, [(kanıt dosyası KOK/DEPO'ya göre, desen)], durum). Kanıt dosyası okunur ve desen aranır:
# bulunamayan kanıt düşer; hiç kanıtı bulunamayan araç BASILMAZ. Kanıt türü: dosya bir robot kayıt klasöründeyse "koşu kaydı",
# değilse "kod/yapılandırma". Kaynak: 25 Eyl ölçümü (araç ve sahip taraması), satırlar yeniden okunur.
ARAC = [
  ("claude-api", "Claude API", "Anthropic", "takip mesajı, işletme teşhisi, uygulama sohbeti, görünürlük ölçümü", "follow-ups, business diagnosis, app chat, visibility measurement",
   [("DEPO/n8n-workflows/cron-followup.json", r"api\.anthropic\.com"), ("KOK/Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/olcum-kosu.txt", r"(?i)claude|anthropic")], "kullanildi"),
  ("claude-code", "Claude Code", "Anthropic", "robotların başsız koşuları ve denetçi", "the robots' headless runs and the auditor",
   [("KOK/Robotlar/motor/robot.sh", r"claude -p"), ("KOK/Robotlar/organizasyon/kayit/20260925-130249-pr70/hukum.json", r'"model"')], "kullanildi"),
  ("claude-chrome", "Claude in Chrome", "Anthropic", "arayüzü olan yapay zekâ motorlarının cevabını tarayıcıdan almak", "reading AI engines' answers through the browser",
   [("KOK/Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/kosu-perplexity.txt", r"(?i)chrome")], "kullanildi"),
  ("chatgpt", "ChatGPT", "OpenAI", "görünürlük ölçümü (tarayıcıdan)", "visibility measurement (in the browser)",
   [("KOK/Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/kosu.txt", r"(?i)chatgpt")], "kullanildi"),
  ("perplexity", "Perplexity", "Perplexity AI", "görünürlük ölçümü (tarayıcıdan)", "visibility measurement (in the browser)",
   [("KOK/Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/kosu-perplexity.txt", r"(?i)perplexity")], "kullanildi"),
  ("grok", "Grok", "xAI", "görünürlük ölçümü", "visibility measurement",
   [("KOK/Robotlar/kurulum/kayit/20260922-geo-supervise-motorlar/grok.md", r"(?i)grok")], "denendi"),
  ("gemini", "Gemini API", "Google", "görünürlük ölçümü", "visibility measurement",
   [("KOK/Robotlar/kurulum/skills/geo/olcum.py", r"(?i)gemini")], "denendi"),
  ("places", "Places API", "Google", "harita üzerinde işletme arama", "business search on the map",
   [("DEPO/n8n-workflows/lead-search.json", r"places\.googleapis\.com")], "kullanildi"),
  ("gmail", "Gmail API", "Google", "işletmenin kendi posta kutusuyla gönderme ve okuma", "sending and reading with the business's own mailbox",
   [("DEPO/n8n-workflows/channel-connect.json", r"(?i)gmail|googleapis")], "kod"),
  ("trends", "Trends ve otomatik tamamlama", "Google", "arama talebini ölçmek", "measuring search demand",
   [("KOK/Robotlar/kurulum/skills/geo/sorgu.py", r"(?i)trends|suggest")], "kullanildi"),
  ("lighthouse", "Lighthouse", "Google", "hız ve erişilebilirlik ölçümü", "speed and accessibility measurement",
   [("KOK/Robotlar/kurulum/skills/geo/kontrol.py", r"(?i)lighthouse")], "kullanildi"),
  ("playwright", "Playwright", "Microsoft", "başsız tarayıcıyla ölçüm ve sınama", "measurement and testing in a headless browser",
   [("KOK/Robotlar/motor/tarayici.js", r"(?i)playwright")], "kullanildi"),
  ("github", "GitHub", "GitHub (Microsoft)", "değişiklik, test, birleştirme", "changes, tests, merges",
   [("KOK/Robotlar/motor/github_araci.py", r"api\.github\.com|gh ")], "kullanildi"),
  ("vercel", "Vercel", "Vercel", "sitenin yayını ve yayın bekçisi", "hosting the site and the release watcher",
   [("KOK/Robotlar/motor/vercel_araci.py", r"(?i)vercel"), ("KOK/Robotlar/kurulum/kayit/20260925-115723-yayin-recla/rapor.md", r"(?i)canlı")], "kullanildi"),
  ("supabase", "Supabase", "Supabase", "veritabanı ve uygulamanın arka ucu", "the database and the app's back end",
   [("DEPO/supabase/functions/claude-proxy/index.ts", r"(?i)supabase")], "kullanildi"),
  ("n8n", "n8n", "n8n GmbH", "otomasyon akışları (kendi sunucumuzda)", "automation flows (on our own server)",
   [("KOK/Robotlar/motor/n8n_araci.py", r"n8n\.recla\.app|N8N")], "kullanildi"),
  ("resend", "Resend", "Resend", "e-posta gönderimi ve teslim olayları", "sending email and delivery events",
   [("DEPO/n8n-workflows/mail-outbound.json", r"api\.resend\.com")], "kullanildi"),
  ("calcom", "Cal.com", "Cal.com", "on beş dakikalık teşhis randevusu", "the fifteen-minute diagnosis booking",
   [("DEPO/vercel.json", r"(?i)cal\.com")], "kullanildi"),
  ("vapi", "Vapi", "Vapi", "sesli asistan", "the voice assistant",
   [("KOK/Robotlar/satis/skills/sesli-ajan/vapi_araci.py", r"(?i)vapi")], "kullanildi"),
  ("hunter", "Hunter", "Hunter", "alan adından iletişim adresi bulma", "finding contact addresses from a domain",
   [("DEPO/n8n-workflows/enrich-lead.json", r"(?i)hunter")], "kullanildi"),
  ("instagram", "Instagram (mesaj)", "Meta", "Instagram mesajı alma ve gönderme", "receiving and sending Instagram messages",
   [("DEPO/n8n-workflows/ig-outbound.json", r"graph\.facebook\.com|graph\.instagram\.com")], "kullanildi"),
  ("d360", "360dialog", "360dialog", "WhatsApp gönderimi (kodda; hat bağlı değil)", "WhatsApp sending (in code; no line connected)",
   [("DEPO/supabase/functions/claude-proxy/index.ts", r"(?i)360dialog|D360")], "kod"),
  ("baileys", "Baileys", "açık kaynak topluluk", "WhatsApp bağlantı süreci (dağıtılmadı)", "WhatsApp connection process (not deployed)",
   [("DEPO/wa-worker/package.json", r"(?i)baileys")], "kod"),
  ("fly", "Fly.io", "Fly.io", "WhatsApp bağlantı sürecinin barındırması (yapılandırmada)", "hosting for the WhatsApp connection process (configured only)",
   [("DEPO/wa-worker/fly.toml", r"(?i)app\s*=")], "kod"),
  ("stripe", "Stripe", "Stripe", "iş ortağı hesabı olaylarını dinleyen uç (kodda; anahtarı yok)", "an endpoint for customer account events (in code; no key)",
   [("DEPO/supabase/functions/claude-proxy/index.ts", r"(?i)stripe")], "kod"),
  ("brave", "Brave Search API", "Brave", "uygulama içi web araması (kodda; anahtarı yok)", "in-app web search (in code; no key)",
   [("DEPO/supabase/functions/claude-proxy/index.ts", r"(?i)brave")], "kod"),
  ("godaddy", "GoDaddy", "GoDaddy", "alan adı ve DNS", "domain name and DNS",
   [("KOK/Robotlar/kurulum/kayit/20260923-071326-onayli-www-recla/02-oncesi-dns-http.txt", r"(?i)godaddy|domaincontrol")], "kullanildi"),
  ("jsdelivr", "jsDelivr", "jsDelivr", "sayfaların kullandığı kütüphaneleri dağıtmak", "serving the libraries the pages use",
   [("DEPO/ret.html", r"cdn\.jsdelivr\.net")], "kullanildi"),
  ("esmsh", "esm.sh", "esm.sh", "arka uç modüllerini yüklemek", "loading back-end modules",
   [("DEPO/supabase/functions/claude-proxy/index.ts", r"esm\.sh")], "kod"),
  ("actions", "GitHub Actions", "GitHub (Microsoft)", "zamanlanmış tetikler (zamanlayıcıları kapalı)", "scheduled triggers (schedules off)",
   [("DEPO/.github/workflows/gmail-poll.yml", r"(?i)schedule")], "kod"),
  ("workspace", "Google Workspace (robot kimliği)", "Google", "robotun kendi posta ve takvimi (hesap bekleniyor)", "the robot's own mail and calendar (account pending)",
   [("KOK/Robotlar/motor/gws_araci.py", r"(?i)google|workspace")], "kod"),
]
ARAC_DURUM = {"kullanildi": ("kullanıldı", "used"), "denendi": ("denendi, çalışmadı", "tried, did not work"),
              "kod": ("yalnız kodda ya da yapılandırmada", "in code or configuration only")}

def araclar(kok=KOK):
    """Her aracın kanıtı okunur; satır numarası dosyadan bulunur. Kanıtı bulunamayan araç düşer."""
    sonuc = []
    for aid, ad, sahip, tr, en, kanitlar, durum in ARAC:
        bul = []
        for yol, desen in kanitlar:
            p = (DEPO if yol.startswith("DEPO/") else kok)/yol.split("/", 1)[1]
            n = satir_no(p, desen) if p.is_file() else None
            if n:
                bul.append({"dosya": "%s:%d" % (_rel(p), n), "tur": "kosu" if "/kayit/" in str(p) else "kod"})
        if bul:
            sonuc.append({"id": aid, "durum": durum, "kanit": bul})
    return sonuc


# ——— 6 · kaynak alanları ————————————————————————————————————————————————————————————————————————————
KAYNAK_ALAN = {"strategic-marketing": "Strategic Marketing", "ai-automation": "AI Automation",
               "business-mastery": "Business Mastery", "profit-systems": "Profit Systems"}
def kaynak_alanlari(kok=KOK):
    k = kok/"Bilinc/kartlar"
    if not k.is_dir():
        raise EnvanterDurdu("kaynak kayıtları okunamadı: %s" % k)
    sonuc = []
    for d in sorted(k.iterdir()):
        n = sum(1 for _ in d.glob("*.md")) if d.is_dir() else 0
        if n and d.name in KAYNAK_ALAN:
            sonuc.append({"id": d.name, "kayit": n})
    return sonuc


# ——— tepe · numaralı robotlar · katman sırası ————————————————————————————————————————————————————————————————
# TEPE (değişmez, bitişik; kullanıcı 25 Eyl 23:0x-23:2x, birebir): "hiyerarsi de The Reader - The Run Keyboard - Reader Robot - One Key -
# Reader Asistanlari bunlardan once hicbir zaman bir baska robot once gelemez" · "The Run Keyboard bundan once gelir direkt The Reader
# dan hemen sonra ... ikisinin birlesimi 1 adet robot ediyor ikisi de tek basina bir robot degil." · "The Run Keyboard ile Recla
# ic icedir, iksinin arasina bir sey girmez" · "Reader Robot dan hemen sonra One Key Robotu gelir bunlarin arasina da hic bir sey
# giremez." Kayıt: Bilinc/orkestra/01-DURUM.md (23:13 satırı). "Her şey GEO Robotu'na hizmet ediyor" AMAÇ cümlesidir, sıra değil;
# sayfaya yazılmaz (kullanıcı: "yazilmaz"). One Key Robotu'nun işi (kullanıcı 26 Eyl 23:10 "robotlari senin organize sistemize ve
# optimize etmen gerekiyor" · "bunu saglayan sistemin adi One Key System." · 26-ONE-KEY-SYSTEM.md:26) ölçülen kısmıyla yazılır: iş fişi
# kapısı (Robotlar/motor/cip_ac.py · fis_denetle.py:33). tek_tus sayısıyla bağ yine KURULMAZ.
KATMAN = ["the-reader", "run-keyboard", "reader-robot", "one-key", "reader-asistan",
          "adli-robot", "isci-asistan", "sistem", "arac", "numarali", "kaynak"]
TEPE = KATMAN[:5]
# Tepede robot olanlar ve sayıldıkları kimlik (şef 25 Eyl 23:4x, kullanıcının sözüyle: tepe kartları sayıya girer). The Reader + The Run
# Keyboard TEK robot ("ikisinin birlesimi 1 adet robot"; tanımı run-keyboard satırı); Recla adlı robotlarda `reader-claude`
# olarak zaten sayılır, İKİ KEZ sayılmaz; One Key Robotu tanım satırı kayıttaysa sayılır. Recla'nın asistanları rol/koşu, robot değil.
TEPE_ROBOT = {"run-keyboard": "the-reader", "reader-robot": "reader-claude", "one-key": "one-key"}
# İnsan olan yalnız The Reader (6. Robot ve 1-5. Robot, kullanıcı 25 Eyl 23:0x: "bunlar insan degil").
INSAN_METIN = {
  "the-reader": ("The Reader · The Run Keyboard", "The Reader · The Run Keyboard",
      "İkisi birlikte tek robottur; ikisi de tek başına robot değildir. The Reader, Run Keyboard'un başındaki insan ve sistemin kök anahtarıdır: hesabı o açar, “evet”i o verir; gerisini robotlar yapar. The Run Keyboard, Recla ile iç içedir. The Run Keyboard'un kendi işi: The Reader'ın yazıp Enter'a bastığı her mesajı Recla'ya iletir. Tuşun arkasındaki robot hareketi kayda geçer; bugünkü Enter sayısı aşağıda.",
      "The two together are one robot; neither is a robot on its own. The Reader is the person at the Run Keyboard and the system's root key: they open the accounts and give the “yes”; the robots do the rest. The Run Keyboard is interlocked with Recla. What The Run Keyboard itself does: it carries every message The Reader types and sends with Enter to Recla. The robot activity behind the key goes on the record; today's Enter count is below."),
}
TEPE_METIN = {
  "one-key": ("One Key Robotu", "One Key Robot", "Recla'nın hemen ardından gelir. Ne yaptığı: robotlara verilen iş fişlerini açılmadan önce denetler; hedefi, deneme sınırı ya da para satırı eksik fişi geri çevirir. Bu düzenin adı One Key System.",
              "Comes right after Recla. What it does: it checks each brief given to a robot before the work opens, and turns back any brief that lacks a target, a retry limit or a money line. This order is called One Key System."),
}
# The Reader'ın tepe cümlesi (kullanıcı 25 Eyl 23:28, 01-DURUM; İngilizce, DÜZELTİLMEDEN birebir). One Key Robotu'nun tanımı
# TEPE_METIN'de (dayanak KATMAN üstündeki yorum); bu cümle tanım değil, The Reader'ın sözüdür. Sayfaya yalnız kayıttaki satırı bulunursa basılır (tepe()["kaynak"]).
TEPE_SOZ = "I am The Reader who runs The Run Keyboard is read by Reader Robot 's Story of how One Key Robot built an empire."
# Numaralı robotlar: araçlardan SONRA, kaynak alanlarından ÖNCE. Bilinen üye robot sayısına GİRER; açıklanmamış yer girmez.
# · 6. Robot: kullanıcı (25 Eyl 19:42, birebir, kullanıcı adı çıkarıldı): "Tamam bu whats'app taki … un ismi de 6. Robot". Dış göz:
#   markayı bilmeyen sınayıcı; ana logonun rengini ve şimşek yönünü seçti (marka/KARAR-logo-pil.md). Gerçek ad ve kullanıcı adı JSON'a ve
#   sayfaya girmez (kayıttaki satır okunur, yalnız satır numarası ve zamanı alınır). 1-5. Robot kimler: kayıtta yok, uydurulmaz.
NUMARALI_METIN = {
  "robot-6": ("6. Robot", "Robot No. 6",
      "Dış göz: markayı bilmeyen sınayıcı. Adı ve kullanıcı adı yayında yok.",
      "Outside eye: a tester who does not know the brand. Its name and handle are not published."),
}
NUMARALI_KATKI = {"robot-6": ("ana logonun rengi ve şimşek yönü; logo bu dış göz sınamasıyla kesinleşti",
                              "the main logo's colour and the direction of its bolt; the logo was settled by this outside-eye test")}
_KAYIT_ANI = re.compile(r"\((\d{1,2}) (Sep|Eyl) (\d{4}) (\d\d):(\d\d)\)")

def insanlar(kok=KOK):
    """Katman 0'daki insan: yalnız The Reader (The Run Keyboard ile tek robot). Tanım satırı kayıttan."""
    okuma = kok/"Bilinc/recla/gorsel-plan-24eyl/00-OKUMA.md"
    n = satir_no(okuma, r"KEY / KEYBOARD")
    return [{"id": "the-reader", "tanim": "%s:%d" % (_rel(okuma), n), "iz": izler_satir(okuma, n, n + 2)}] if n else []

def tepe(kok=KOK):
    """Tepe sırası (TEPE) + her birinin kayıttaki tanım satırı (yoksa tanim: None; uydurma yok)."""
    durum = kok/"Bilinc/orkestra/01-DURUM.md"
    tanim = {"run-keyboard": satir_no(durum, r"ikisinin birlesimi 1 adet robot"),
             "one-key": satir_no(durum, r"Reader Robot dan hemen sonra One Key Robotu")}
    soz = satir_no(durum, re.escape(TEPE_SOZ))
    return [dict({"id": t, "tanim": ("%s:%d" % (_rel(durum), tanim[t])) if tanim.get(t) else None},
                 **({"kaynak": "%s:%d" % (_rel(durum), soz)} if t == "one-key" and soz else {})) for t in TEPE]

def numarali(kok=KOK, isaretler=None):
    """Numaralı robotlar. isaretler: {kimlik: The Reader'ın o robotu andığı ilk mesajın anı} (oturumlar()'dan; içerik yok)."""
    isaretler = isaretler or {}
    uye = []
    logo = kok/"Bilinc/recla/marka/KARAR-logo-pil.md"
    n = satir_no(logo, r"Dış göz = 6\. Robot")
    if n:
        with open(logo, encoding="utf-8", errors="replace") as fh:
            satir = fh.read().splitlines()[n - 1]
        z = _KAYIT_ANI.search(satir)
        an = datetime.datetime(int(z.group(3)), 9, int(z.group(1)), int(z.group(4)), int(z.group(5))) if z else None
        karar = satir_no(logo, r"Karar dış gözle verildi")
        uye.append({"id": "robot-6", "tanim": "%s:%d" % (_rel(logo), n), "katki": iso(an), "mesaj": iso(isaretler.get("robot-6")),
                    "iz": izler_satir(logo, karar) if karar else []})
    return uye

INSAN_ISARET = {"robot-6": re.compile(r"(?<![0-9])6\.\s*Robot")}
# Açıklanmamış yer (elle tanımlı, kullanıcının sözüne dayanır): 1-5. Robot. Robot sayısına KATILMAZ (XJUqWH34:15 "pretend" yasağı:
# bilinmeyen biri biliniyormuş gibi gösterilmez). Bir üye açıklanınca bu kayıt o üyeyle değiştirilir (NUMARALI_METIN + numarali()).
ACIKLANMAMIS = [{"id": "robot-1-5", "kaynak": "kullanici-25eyl"}]
ACIKLANMAMIS_METIN = {"robot-1-5": ("1–5. Robot · zamanla açıklanacak", "Robots No. 1–5 · to be revealed in time")}
ACIKLANMAMIS_KAYNAK = {"kullanici-25eyl": 'kullanıcı, 25 Eyl 2026 (birebir, 1-5. Robot için): "olmalı, zamanla açığa çıkabilir."'}

def sira_kapisi(veri):
    """SIRA KAPISI: katman 0'da yalnız The Reader; tepe dörtlü + Recla'nın asistanları KATMAN'ın başında, bitişik ve bu sırayla;
    numaralı robotlar araçlardan sonra, kaynak alanlarından önce; numaralı robot katman 0'da değil. Bozuksa EnvanterDurdu."""
    ins = [x.get("id") for x in veri.get("insanlar", [])]
    if ins != ["the-reader"]:
        raise EnvanterDurdu("sıra: katman 0'da yalnız The Reader durur, bulunan %r. YAZILMADI" % ins)
    k = veri.get("katman") or []
    if k[:len(TEPE)] != TEPE or [x.get("id") for x in veri.get("tepe", [])] != TEPE:
        raise EnvanterDurdu("sıra: tepe The Reader · The Run Keyboard · Recla · lider robot · One Key · Recla'nın asistanları olmalı, bulunan %r. YAZILMADI" % k[:len(TEPE)])
    if sorted(k) != sorted(KATMAN) or not (k.index("arac") < k.index("numarali") < k.index("kaynak")):
        raise EnvanterDurdu("sıra: numaralı robotlar araçlardan sonra, kaynak alanlarından önce olmalı: %r. YAZILMADI" % k)
    cakisan = set(ins) & {x.get("id") for x in veri.get("numarali", [])}
    if cakisan:
        raise EnvanterDurdu("sıra: numaralı robot katman 0'da: %r. YAZILMADI" % sorted(cakisan))
    robot_sayimi_kapisi(veri)
    return True

def robot_sayimi_kapisi(veri):
    """Robot sayısı = sayilan_robot'un boyu; listede aynı kimlik iki kez (ör. Recla hem tepede hem adlı robotlarda) DURUR."""
    sl = veri.get("sayilan_robot") or []
    cift = sorted({x for x in sl if sl.count(x) > 1})
    if cift:
        raise EnvanterDurdu("sayım: aynı robot iki kez sayıldı: %r. YAZILMADI" % cift)
    s = veri.get("sayilar", {})
    if s.get("robot") != len(sl) or s.get("robot") != s.get("adli_robot", 0) + s.get("tepe_robot", 0) + s.get("numarali_robot", 0) + \
            s.get("ordu_robot", 0) + s.get("gorev_robot", 0):
        raise EnvanterDurdu("sayım: robot %r ≠ sayılan liste %d / adlı + tepe + numaralı + ordu + görev. YAZILMADI" % (s.get("robot"), len(sl)))
    if s.get("gorev_robot", 0) != len(veri.get("gorev_robotlari") or []) or s.get("ordu_robot", 0) != len(veri.get("ordu") or []):
        raise EnvanterDurdu("sayım: görev/ordu robot sayısı listeden sapıyor (elle yazılmış sayı?). YAZILMADI")
    return True


# ——— 0 · The Reader ——————————————————————————————————————————————————————————————————————————————
def reader(oturum_listesi, an, gun=7):
    """Run Keyboard başındaki insanın ölçülebilen izi: gönderdiği mesaj (tek tuşla başlatılan oturum dahil), açtığı oturum,
    etkin gün ve saat dilimi. Mesajın içeriği okunmaz, yalnız zamanı."""
    tum = sorted(t for o in oturum_listesi for t in o["insan"])
    bas = an - datetime.timedelta(days=gun)
    hafta = [t for t in tum if bas <= t <= an]
    return {"toplam": {"mesaj": len(tum), "oturum": sum(1 for o in oturum_listesi if o["insan"]), "ilk": iso(tum[0]) if tum else None},
            "hafta": {"gun": gun, "bas": iso(bas), "mesaj": len(hafta),
                      "oturum": sum(1 for o in oturum_listesi if any(bas <= t <= an for t in o["insan"])),
                      "etkin_gun": len({t.date() for t in hafta}), "etkin_saat": len({(t.date(), t.hour) for t in hafta}),
                      "ilk": iso(hafta[0]) if hafta else None, "son": iso(hafta[-1]) if hafta else None},
            "tek_tus": sum(1 for o in oturum_listesi if o["tek_tus"])}


# ——— 7 · TAM SAYIM: robotlar ad ad (görev adıyla) · araçlar ad ad · sistemler sınıf sınıf · ek kategoriler ———————————————————
# Kadro tam sayım robotu (Site robotunun asistanı), şefin S10 fişi, 26 Eyl 2026. Kullanıcı (birebir): "KAC robot tek tek ozel goreviyle
# isimlendir ... paraleller varsa asistan olarak gorevlendir ayni gorev isimli robota ... gecmisten gelecege tum robotlari tespit et,
# ayni sekilde sistemleri, toollari" · (26 Eyl, hafıza her-sey-kayda-deger): "25 den fazla robot 100 den fazla sistem 1000 den fazla
# tool aktif olmasi gerekiyor ... her sey kayda deger her sey". Ders: a0GjG6td "Log everything - every action auditable".
# Adlandırma: tekil görev = "<görev> robotu" · aynı görevle paralel koşu (başlangıcı, aynı adlı önceki koşunun bitişinden önce) =
# o robotun asistan robotu · iç içe (parentAgentId) = açanın asistanı · planlı ama koşmamış = "planlı · 0 koşu" · okunamayan hesap
# = "████ okunamadı". Aynı ad iki ayrı robot olmaz: koşular ADLA gruplanır (gorev_kapisi, kırmızı örnek --sina).
# GÖREV ADI SÜZGECİ (K1: adlar yayında): yol · sır · e-posta · adres · müşteri adı · kaynağın özel adı · yayına çıkmayan sözcük taşıyan
# her sözcük "████" olur. Desenler TEK KAYNAKTAN okunur: tools/kur/hareket.py YASAK (birebir; yalnız araç adı öbeği serbest, çünkü
# araçlar Araçlar listesinde zaten ad ad yayında) · kur_insider.py YASAK_AD (kaynağın özel adları) · kur_ortak.py TERIM_TR · bu
# dosyadaki YASAK_YENI (kur_kadro kapısıyla aynı nesne) · müşteri kayıtlarındaki adlar (Bilinc/recla/musteriler, git dışı; ad koda
# yazılmaz). Kapı: yayındaki her ad süzgecin sabit noktasıdır (süzgeçten değişmeden geçer); geçmezse EnvanterDurdu.
GIZLI = "████"
ARAC_ADI_SERBEST = {"cal.com", "claude.ai", "fly.io", "claude", "opus", "sonnet", "haiku", "gpt", "gemini", "n8n", "vercel", "github", "supabase", "playwright",
                    "chromium", "lighthouse", "vapi", "resend", "hunter", "recla.app"}
# Yeni metinde yayına çıkmayanlar (kur_kadro.YASAK_YENI bunu kullanır; HAREKET-KAYNAKLARI süzgeci + kur_ortak.TERIM_TR):
# katlanmış metinde gövde araması.
YASAK_YENI = re.compile(r"(?<![a-z])ders|kampus|\$|(?<![a-z])usd(?![a-z])|(?<![a-z])tl(?![a-z])|dolar|lira|fiyat|ucret|bedava|indirim"
                        r"|odeme|(?<![a-z])(?:euro|avro|sterlin)|bedel|tarife|taksit|fatura|(?<![a-z])kurus|maliyet|butce|abonelik"
                        r"|(?<![a-z])(?:pric(?:e|es|ed|ing)|fees?|costs?|payments?|discounts?|subscriptions?|lessons?|professor|campus)(?![a-z])")
_TANITICI = re.compile(r"(?i)session|token|secret")          # tanıtıcıda (araç, dosya adı) sözcük; sır DEĞERİ jeton desenlerinde
# Yol: kökle başlayan ya da uzantılı dosyaya giden ya da bilinen bir iç köke giren eğik çizgili sözcük. "Google/Bing/Apple",
# "site/kurulum" gibi seçenek listeleri yol değildir (ilk sürüm 150 sözcüğü yol sanıp gizledi, 26 Eyl ölçümü).
_YOL = re.compile(r"^[~$.]*/|/[^/\s]*\.[A-Za-z0-9]{1,6}(?::\d+)?$|(?:^|/)(?:Bilinc|Robotlar|Masters|Recla|Reader|tools|kur|kayit|supabase|"
                  r"n8n-workflows|test|robots|scratchpad|worktrees|projects|memory|orkestra|kartlar|skills|motor)/")
_DOSYA_ADI = re.compile(r"[\w.-]+\.(?:md|py|js|mjs|cjs|sh|json|jsonl|txt|html|css|ts|sql|ya?ml|command|plist|csv|log|toml|vtt)(?![\w])", re.I)
_SITE_YOLU = re.compile(r"^/[a-z0-9._-]+(?:/(?:[a-z0-9._-]+|…))*/?$")   # "…" = yönlendirmenin yol parametresi (K22)
# Aksanlı yazılmış iç yol ("Bilinç/devir") _YOL'dan kaçıyordu (30 Eyl envanteri: görev adı yayına çıktı, robots-envanter kırmızı):
# aynı kalıp katlanmış sözcükte büyük-küçük harf duyarsız da aranır.
_YOL_KATLI = re.compile(_YOL.pattern, re.I)
_DESEN = {}
# Uzantısız iç dosya adı (öz-denetim 12 2. koşu, Robotlar/site/kayit/20260926-183336 HATA 3: "12-MAGICIAN-STANDARDI §2 satır 12"
# yayındaydı; _DOSYA_ADI uzantı ister). Gövde listesi diskten: Bilinc ve Robotlar altındaki dosyaların (kayıt klasörü hariç) tireli
# ve büyük harf öbeği ya da numara öneki taşıyan adları. Adda sözcüğün tamamı ya da tire sınırında başı böyle bir ada denkse ████.
# "ÖZ-DENETİM" görev türünün adıdır, aynı adlı dosya olsa da serbest.
_IC_GOVDE_SERBEST = {"oz-denetim", "recla-geo"}   # recla-geo: herkese açık site yolu (/vaka/recla-geo); 12 Eki bir iç dosya adı (RECLA-GEO-SONUC) onu iç ad yaptı
_IC_GOVDE = {}

def ic_govdeler(kok=KOK):
    """Katlanmış iç dosya gövdeleri (uzantısız ad). Yalnız tireli ve BÜYÜK harf öbeği (≥3) ya da "12-" gibi numara öneki taşıyanlar:
    sıradan sözcük gövde sayılmaz."""
    anahtar = str(kok)
    if anahtar not in _IC_GOVDE:
        g = set()
        for alt in ("Bilinc", "Robotlar"):
            for kokd, dizin, dosya in os.walk(kok/alt):
                dizin[:] = [d for d in dizin if d not in ("kayit", ".git", "node_modules")]
                for f in dosya:
                    st = f.split(".")[0]
                    if "-" in st and (re.search(r"[A-Z]{3}", st) or re.match(r"\d{2}-[A-Za-z]", st)):
                        k = katla(st)
                        if len(k) >= 6 and k not in _IC_GOVDE_SERBEST:
                            g.add(k)
        _IC_GOVDE[anahtar] = frozenset(g)
    return _IC_GOVDE[anahtar]

def _ic_govde_mi(parca, govde):
    """parca (katlanmış, tireli) bir iç dosya adının tamamı ya da tire sınırında başı mı; "…" ile kesilmişse düz başı da yeter."""
    kesik = parca.endswith("…")
    p = parca.rstrip("…").strip("-")
    if len(p) < 6 or "-" not in p or p in _IC_GOVDE_SERBEST:
        return False
    return any(x == p or x.startswith(p + "-") or (kesik and x.startswith(p)) for x in govde)

def _kaynaktan_desen(dosya, ad):
    """`AD = re.compile(r"...")` tek satırlık desenini kaynağından okur (içe aktarma yok: kur_ortak/kur_insider kapı koşturur)."""
    t = (KUR/dosya).read_text(encoding="utf-8")
    m = re.search(r'^%s = re\.compile\(r"(.*)"\)\s*$' % re.escape(ad), t, re.M)
    if not m:
        raise EnvanterDurdu("süzgeç deseni okunamadı: %s %s" % (dosya, ad))
    return re.compile(m.group(1))

def _desenler():
    if not _DESEN:
        if str(KUR) not in sys.path:
            sys.path.insert(0, str(KUR))
        import hareket
        _DESEN.update(hareket=hareket.YASAK, kaynak=_kaynaktan_desen("kur_insider.py", "YASAK_AD"),
                      terim=_kaynaktan_desen("kur_ortak.py", "TERIM_TR"))
    return _DESEN

_UNVANLI_AD2 = re.compile(r"(?:[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}\s+){1,2}(?:Hanım|Hanim|Bey|Hoca)(?![a-zçğıöşüA-ZÇĞİÖŞÜ])")   # "Recla Beyni" unvan değil (5 Eki)
# 28 Eyl (#99): "pcssoft" eklendi. Bilinc/recla/musteriler/pcssoft.md (28 Eyl 01:01, "kendi-işi" defteri) Recla'nın sahibi
# şirketi müşteri adı listesine soktu; ad künyede, JSON-LD parentOrganization'da (pcssoft.org) ve OLGULAR'da herkese açık,
# sır değil ("recla" ile aynı gerekçe). Envanterdeki "yap:pcssoft" görev adı bütün basımları durduruyordu (ad kapısı).
_AD_DIS = {"recla", "reader", "claude", "hoca", "hanim", "bey", "github", "google", "whatsapp", "gmail", "teknopark", "istanbul",
           "pcssoft"}
def musteri_adlari(kok=KOK):
    """Müşteri kayıtlarından (Bilinc/recla/musteriler/*.md; git dışı, yayınlanmaz) katlanmış adlar: dosya adı (şirket), unvanlı ad
    ("<Ad> Hanım/Bey/Hoca"), alan adı "kişi" olan satırdaki tırnaklı tek sözcük. Adlar koda yazılmaz, her ölçümde diskten. İlk
    sürüm kişi/şirket satırının bütün büyük harfli sözcüklerini alıyordu: "kart" gibi sıradan sözcükler 476 kez gizlendi (26 Eyl ölçümü)."""
    d = kok/"Bilinc/recla/musteriler"
    ad = set()
    for f in sorted(d.glob("*.md")) if d.is_dir() else []:
        t = f.read_text(encoding="utf-8", errors="replace")
        ad.add(f.stem)
        ad |= {m.group(1) for m in _UNVANLI_AD.finditer(t)}
        for sat in t.splitlines():
            h = [x.strip() for x in sat.split("|")]
            if len(h) > 3 and re.search(r"(?i)kişi", h[1]):
                ad |= set(re.findall(r'"([a-zçğıöşü]{4,})"', h[2]))
    return frozenset(k for k in (katla(x).split("'")[0] for x in ad) if len(k) >= 4 and k not in _AD_DIS)

_TARIH_SOZCUK = re.compile(r"(?i)#\d|@?(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}(?![0-9a-z])|\d{4}-\d\d-\d\d|\d{7}|(?<!\d)\d\d:\d[\dx]")
def kirp(ad):
    """robot.sh görev satırı: parantez içi ayrıntı, tarih, sha ve PR numarası düşer (aynı işin koşuları aynı ada iner). Öz-denetim 12
    (Robotlar/site/kayit/20260926-180828, C1): ilk sürüm yalnız eşleşen parçayı siliyordu; 66 adda kapanmayan parantez ve yalnız eki
    kalmış sözcük ("#70'de" → "'de") kalıyordu. Şimdi parantez bütün olarak, tarih/sha/PR taşıyan sözcük ekiyle birlikte düşer.
    Öz-denetim 12 2. koşu (Robotlar/site/kayit/20260926-183336): salt rakamlı sha ("head 9025994") ve boşluksuz PR ("PR60-oz-denetim-4",
    "pr59-…") kalıyordu; sha 7 rakamla, PR boşluksuz da düşer (kırmızı örnek --sina K20)."""
    s = ad or ""
    while re.search(r"\([^()]*\)", s):
        s = re.sub(r"\([^()]*\)", " ", s)
    s = s.split("(")[0].replace(")", " ")
    s = re.sub(r"(?i)\b\d{1,2}\s+(?:Eyl|Eylül|Sep|Sept)\w*(?:\s+\d{4})?", " ", s)
    s = re.sub(r"(?i)(?<!\w)(?:bu\s+)?koşu(?:nun)?\s+adı\s+(?=(?:PR|değişiklik)\s*#?\d)", " ", s)   # "koşunun adı PR60-…" bütün düşer
    s = re.sub(r"(?i)\b(?:PR|değişiklik)\s*#?\d+\S*", " ", s)
    s = " ".join(w for w in s.split() if not _TARIH_SOZCUK.search(w) and w.lower() != "head")
    s = re.sub(r"\s+([,.;:!?])", r"\1", s)
    s = re.sub(r"([,;:])(?:\s*[,;:·])+", r"\1", s)
    s = re.sub(r"[,;:]+\.", ".", s)
    s = re.sub(r"(?<!\S)=\s+\+(?=\s)", "+", s)          # "dal X = <sha> + merge": sha düşünce "= +" kalıyordu (öz-denetim 12 3. koşu C1: 4 ad)                   # parantez düşünce "bulgu (…):." → "bulgu." (öz-denetim 12, 3. koşu öncesi ölçüm: 2 ad)
    s = re.sub(r"(\s*·\s*)+", " · ", s)
    s = re.sub(r"(?:\s*·\s*)?[,;:]\s*·", " ·", s)
    return re.sub(r"\s+", " ", s).strip(" ·,;:-")

# Kimlik parçaları (öz-denetim 12 4. koşu, Robotlar/site/kayit/20260927-000719 D4-D5): bağlı araç sunucusunun UUID'si 3 satırda,
# oturum dökümü kimliği ("Konuşma okuyucu 58ef019e-1") 7 adda yayındaydı. UUID her adda yalnız kendi yeri ████ olur
# ("mcp__████__send_message": aracın geri kalanı ad olarak kalır). Görev adında (tanıtıcı değil) harf+rakamlı 7-40 haneli onaltılık
# parça bir kayıt/oturum kimliği ya da sha'dır: taşıdığı sözcük bütün olarak ████ olur (kirp başsız koşuda aynı parçayı düşürür).
_UUID = re.compile(r"(?<![0-9A-Za-z])[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}(?![0-9A-Za-z])")
_HEX_KIMLIK = re.compile(r"\S*(?<![0-9A-Za-z])(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}(?![0-9A-Za-z])\S*")

_IZ_SOZCUK = re.compile(r"[@/\\:]|\.[A-Za-z]{2,}(?![\w-])")
def _sozcuk(s, a, b):
    """s[a:b]'yi taşıyan boşlukla ayrılmış sözcük."""
    return s[s.rfind(" ", 0, a) + 1:(s.find(" ", b) + 1 or len(s) + 1) - 1]

_KAYNAK_AD = []
def _kaynak_ad():
    if not _KAYNAK_AD:
        _desenler()
        import hareket
        _KAYNAK_AD.append(re.compile(hareket.KAYNAK_AD.pattern, re.I))
    return _KAYNAK_AD[0]

def kaynaksiz(ad):
    """Kaynak/referans tarafının şahıs/kurum adı (hareket.KAYNAK_AD) görünür addan KALKAR, ████ olmaz (kullanıcı 8-9 Eki: "yok et cobrate
    gibi özel isim şahıs ve kurum kalıntılarını"; hafıza gorunur-ad-kurali). Ad cümlesi adsız okunur. → (ad, kaldırılan sözcük sayısı)."""
    s = str(ad or "")
    ar = []
    for m in _kaynak_ad().finditer(s):
        a, b = m.start(), m.end()
        if _IZ_SOZCUK.search(_sozcuk(s, a, b)):
            continue                                   # denetçi #156 2. tur: adresin/e-postanın içindeki ad silinirse kalan parça
                                                       # maskesiz çıkıyordu ("u:pass@/x"); bu sözcüğü suz() bütün olarak ████ yapar
        while a > 0 and s[a - 1].isalnum():
            a -= 1
        while b < len(s) and (s[b].isalnum() or (s[b] in "-_." and b + 1 < len(s) and s[b + 1].isalnum())):
            b += 1
        ar.append((a, b))
    if not ar:
        return s, 0
    t, i = [], 0
    for a, b in ar:
        t.append(s[i:a])
        i = b
    t = re.sub(r"\s+", " ", "".join(t + [s[i:]]))
    t = re.sub(r"(?<!\S)([+·,;/&])(?:\s+[+·,;/&](?!\S))+", r"\1", t)   # yalnız boşlukla ayrılmış ayraç (bitişik "+90" · "//" kalır)
    t = re.sub(r"\(\s*\)", "", t)
    t = re.sub(r"\s+([.,;:!?)])", r"\1", t)
    t = re.sub(r"(?<=\w)[-_](?=\s|$)", "", t)
    t = re.sub(r"^\s*[+·,;:/&-](?=\s|$)|(?<=\s)[+·,;:/&-]\s*$", "", t).strip()
    if s[:1].isupper() and t[:1].islower():
        t = t[0].upper() + t[1:]
    return t, len(ar)

def suz(ad, musteri=frozenset(), tanitici=False, govde=None):
    """Yayın adı süzgeci → (ad, gizlenen sözcük sayısı). Yasak aralığa değen her sözcük (boşlukla ayrılmış) GIZLI olur; "/" taşıyan
    sözcük yoldur (sitenin kendi yolu ve "TR/EN" gibi kısa çift hariç). tanitici: araç/dosya adında "session/token" sözcüğü serbest."""
    D = _desenler()
    s = re.sub(r"\s+", " ", str(ad or "")).strip()
    s, n0 = _UUID.subn(GIZLI, s)
    if not tanitici:                                   # görev adında kaynak adı kalkar (kaynaksiz); araç/dosya adında satır gizliye düşer
        s, n_ = kaynaksiz(s)
        n0 += n_
    if not tanitici:
        s, n_ = _HEX_KIMLIK.subn(GIZLI, s)
        n0 += n_
    if not tanitici:                                   # uzantısız iç ad ("12-MAGICIAN-STANDARDI", "kur:ILK-MUSTERI"): parça bütün olarak ████
        govde = ic_govdeler() if govde is None else govde
        def _ic(m):                                    # uzantılı ad _DOSYA_ADI'nın; sondaki nokta cümlenin
            nonlocal n0
            w = m.group(0)
            g = w.rstrip(".")
            if not _DOSYA_ADI.fullmatch(g) and _ic_govde_mi(katla(g), govde):
                n0 += 1
                return GIZLI + w[len(g):]
            return w
        s = re.sub(r"[^\s:()\[\],;'’\"`]+", _ic, s)
    tam, ar = [], []                                   # tam: sözcüğün tamamı gizlenir (jeton · e-posta · adres · yol · sır sözcüğü)
    for m in D["hareket"].finditer(s):
        g = m.group(0).lower()
        if g in ARAC_ADI_SERBEST or (tanitici and _TANITICI.fullmatch(g)):
            continue
        tam.append(m.span())
    tam += [m.span() for m in _YASAK.finditer(s)]
    for rx in (D["kaynak"], D["terim"]):
        ar += [m.span() for m in rx.finditer(s)]
    ar += [m.span() for m in _UNVANLI_AD2.finditer(s)]
    if not tanitici:                                   # öz-denetim 12 C2: görev adında iç dosya adı ("SKILL.md", "hazirlik.py") gizlenir
        ar += [m.span() for m in _DOSYA_ADI.finditer(s)]
    k = katla(s)
    if len(k) == len(s):
        ar += [m.span() for m in YASAK_YENI.finditer(k)]
        for c in musteri:
            ar += [m.span() for m in re.finditer(r"(?<![a-z0-9])" + re.escape(c), k)]
    cikti, n = [], n0
    for m in re.finditer(r"\S+", s):
        a, b, w = m.start(), m.end(), m.group(0)
        ws = w.strip(".,;:()[]\"'’")
        yol = "/" in ws and w != GIZLI and bool(_YOL.search(ws) or _YOL_KATLI.search(katla(ws))) and not _SITE_YOLU.match(ws)
        kw = katla(w)
        if len(k) != len(s):                              # katlama boyu değiştirdiyse sözcük sözcük
            yol = yol or bool(YASAK_YENI.search(kw)) or any(re.search(r"(?<![a-z0-9])" + re.escape(c), kw) for c in musteri)
        if w != GIZLI and (yol or any(x < b and y > a for x, y in tam)):
            n += 1
            w = GIZLI
        elif w != GIZLI and any(x < b and y > a for x, y in ar):
            # etiket biçimi ("çürüt:supervise-teklif"): yalnız yasak aralığa değen alt parça gizlenir → "çürüt:████-teklif"
            p = []
            for q in re.finditer(r"[^:\-_,;()\[\]]+|[:\-_,;()\[\]]+", w):
                qa, qb = a + q.start(), a + q.end()
                if q.group(0) != GIZLI and re.search(r"\w", q.group(0)) and any(x < qb and y > qa for x, y in ar):
                    n += 1
                    p.append(GIZLI)
                else:
                    p.append(q.group(0))
            w = "".join(p)
        if not (w == GIZLI and cikti and cikti[-1] == GIZLI):
            cikti.append(w)
    return " ".join(cikti), n

def _uclar(yol):
    """Dökümün ilk ve son zamanı (ajan dökümü)."""
    try:
        ilk, son = ilk_son_satir(yol)
    except OSError:
        return None, None
    return zaman((ilk or {}).get("timestamp")), zaman((son or {}).get("timestamp"))

def _sahip(oturum_turu, oturum):
    tur, robot = oturum_turu.get(oturum, ("bilinmiyor", None))
    return "reader" if tur == "sef" else "isci" if tur == "isci" else (robot or "robot_bilinmiyor") if tur == "robot" else "bilinmiyor"

def gorev_kosulari(dokum=DOKUM, kok=KOK, oturum_turu=None):
    """Adı olan her koşu: alt ajan (subagents/*.meta.json description) · iş akışı ajanı (journal.jsonl label; etiketsizde adım adı)
    · robot.sh başsız koşusu (kayit/*/gorev.txt ilk satırı, tarih/sha/PR düşer). Ad burada ham; yayına suz() ile çıkar."""
    oturum_turu = oturum_turu or {}
    k = []
    for m in sorted(dokum.glob("*/*/subagents/*.meta.json")):
        try:
            meta = json.loads(m.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            raise EnvanterDurdu("okunamayan ajan kaydı: %s" % m.name)
        aid = m.name[len("agent-"):-len(".meta.json")] if m.name.startswith("agent-") else m.stem
        bas, son = _uclar(m.with_name(m.name[:-len(".meta.json")] + ".jsonl"))
        k.append({"id": aid, "ad": meta.get("description") or "", "kaynak": "alt_ajan", "sahip": _sahip(oturum_turu, m.relative_to(dokum).parts[1]),
                  "bas": bas, "son": son, "ebeveyn": meta.get("parentAgentId")})
    for j in sorted(dokum.glob("*/*/subagents/workflows/*/journal.jsonl")):
        oturum, etiket = j.relative_to(dokum).parts[1], collections.OrderedDict()
        with open(j, encoding="utf-8", errors="replace") as fh:
            for satir in fh:
                try:
                    d = json.loads(satir)
                except ValueError:
                    continue
                if d.get("agentId") and d.get("type") == "started" and d["agentId"] not in etiket:
                    etiket[d["agentId"]] = d.get("label") or ""
                elif d.get("agentId") and d.get("label") and not etiket.get(d["agentId"]):
                    etiket[d["agentId"]] = d["label"]
        for aid, ad in etiket.items():
            mf = j.parent/("agent-%s.meta.json" % aid)
            meta = {}
            if mf.is_file():
                try:
                    meta = json.loads(mf.read_text(encoding="utf-8"))
                except ValueError:
                    meta = {}
            bas, son = _uclar(j.parent/("agent-%s.jsonl" % aid))
            k.append({"id": aid, "ad": ad or meta.get("description") or meta.get("workflowPhase") or "", "kaynak": "is_akisi",
                      "sahip": _sahip(oturum_turu, oturum), "bas": bas, "son": son, "ebeveyn": meta.get("parentAgentId")})
    for g in sorted((kok/"Robotlar").glob("*/kayit/*/gorev.txt")):
        try:
            with open(g, encoding="utf-8", errors="replace") as fh:
                ilk = fh.readline()
        except OSError:
            continue
        d = g.parent
        dosyalar = [p for p in d.iterdir() if p.is_file()]
        k.append({"id": "kayit:" + d.name, "ad": kirp(ilk), "kaynak": "robot_sh", "sahip": d.parent.parent.name,
                  "bas": _dizin_ani(d.name) or _mtime(g), "son": max((_mtime(p) for p in dosyalar), default=_mtime(g)), "ebeveyn": None})
    return k

# GEO ordusu (kullanıcı 25 Eyl 20:18, birebir: "olcum robotu baska geo robotu baska geo robotunun robot ordusundan bir tanesi olcum
# robotu, geo robotu ordu kumandani gibi calismali"; plan Bilinc/recla/kararlar-25eyl/GEO-ORDUSU.md). Koşusu, adı bu robotla başlayan
# görev koşularıdır (ör. "Cevap robotu · inşa birimi"); o koşular ayrı görev robotu sayılmaz, çift sayım yok. Koşusu yoksa "planlı · 0 koşu".
ORDU = [("geo", "GEO Robotu", "GEO Robot", r"^geo robotu", r"GEO Robotu"),
        ("olcum", "Ölçüm robotu", "Measurement robot", r"^olcum robotu", r"Ölçüm robotu"),
        ("cevap", "Cevap robotu", "Answer robot", r"^cevap robotu", r"Cevap robotu"),
        ("teknik", "Teknik robotu", "Technical robot", r"^teknik robotu", r"Teknik robotu"),
        ("otorite", "Otorite robotu", "Authority robot", r"^otorite robotu", r"Otorite robotu")]

def kes(ad, n):
    """ad n harfe sığmıyorsa son tam sözcükte kesilir, sonuna "…" konur (kesildiği görünür; yarım sözcük kalmaz)."""
    if len(ad) <= n:
        return ad
    a = ad[:n + 1]
    a = a.rsplit(" ", 1)[0] if " " in a.strip() else a[:n]
    return a.rstrip(" ,;:·-—→(") + "…"

def _robot_adi_mi(ad):
    return bool(re.search(r"robot", katla(ad)))

def gorev_robotlari(kosular, musteri=frozenset(), kok=KOK):
    """Koşular → robot satırları (ADLA gruplanır: aynı ad = aynı robot) + GEO ordusu satırları + sayaçlar."""
    ordu_desen = [(o[0], re.compile(o[3])) for o in ORDU]
    grup, ic, ordu_k, adsiz = collections.OrderedDict(), [], collections.defaultdict(list), 0
    for x in kosular:
        ad = re.sub(r"\s+", " ", x["ad"] or "").strip()
        if len(ad) > 140:                              # sözcük sınırında kesilir: yarım sözcük ("SUNUM-yatirim…") süzgeçten kaçıyordu
            ad = kes(ad, 139)
        if not ad:
            adsiz += 1
            continue
        x["ad_n"] = ad
        if x.get("ebeveyn"):
            ic.append(x)
            continue
        ka = katla(ad)
        oid = next((o for o, d in ordu_desen if d.match(ka)), None)
        if oid:
            ordu_k[oid].append(x)
            continue
        grup.setdefault(ka, []).append(x)

    def ozet(xs):
        xs = sorted(xs, key=lambda y: y["bas"] or datetime.datetime.max)
        asistan, bitis = 0, None
        for y in xs:                                   # paralel: aynı adlı önceki koşu bitmeden başlayan koşu = asistan robotu
            if bitis and y["bas"] and y["bas"] < bitis:
                asistan += 1
            if y["son"]:
                bitis = max(bitis, y["son"]) if bitis else y["son"]
        return {"kosu": len(xs), "asistan": asistan, "kaynak": sorted({y["kaynak"] for y in xs}), "sahip": sorted({y["sahip"] for y in xs}),
                "ilk": iso(min((y["bas"] for y in xs if y["bas"]), default=None)), "son": iso(max((y["son"] for y in xs if y["son"]), default=None))}

    satir, kimin = [], {}
    for ka, xs in grup.items():
        ad, n = suz(xs[0]["ad_n"], musteri)
        s = dict(ozet(xs), ad=ad, gizli=n, alt=[])
        satir.append(s)
        for y in xs:
            kimin[y["id"]] = s
    ordu = []
    for oid, tr, en, _, desen in ORDU:
        plan = kok/"Bilinc/recla/kararlar-25eyl/GEO-ORDUSU.md"
        n = satir_no(plan, desen)
        if not n:
            continue
        xs = ordu_k.get(oid, [])
        s = dict(ozet(xs), id=oid, tanim="%s:%d" % (_rel(plan), n), durum="kosuldu" if xs else "planli", alt=[])
        ordu.append(s)
        for y in xs:
            kimin[y["id"]] = s
    # iç içe: açanın satırında asistan olarak (adıyla); açan bulunamazsa kendi adıyla robot satırı olur (kayıp yok)
    bagsiz = collections.OrderedDict()
    for y in sorted(ic, key=lambda z: z["bas"] or datetime.datetime.max):
        ust = kimin.get(y["ebeveyn"])
        if ust is None:
            bagsiz.setdefault(katla(y["ad_n"]), []).append(y)
            continue
        ad, _ = suz(y["ad_n"], musteri)
        a = next((z for z in ust["alt"] if z["ad"] == ad), None)
        if a:
            a["kosu"] += 1
        else:
            ust["alt"].append({"ad": ad, "kosu": 1})
    for ka, xs in bagsiz.items():
        ad, n = suz(xs[0]["ad_n"], musteri)
        satir.append(dict(ozet(xs), ad=ad, gizli=n, alt=[]))
    # süzgeç iki ayrı görevi aynı görünür ada indirdiyse: ayrı robotlar, ad " · sıra/toplam" ile ayrılır (birleştirilmez; görev ayrı).
    # Öz-denetim 12 4. koşu D2: önce "#2" basılıyordu; kaynağın kendi "#63" numarasıyla aynı yazımdı (64 satır, iki anlam). Biçim
    # otomasyon akışlarıyla aynı (sistem_tam, "k/n"); sayfa ikisini tek cümlede açıklar.
    top, say = collections.Counter(katla(z["ad"]) for z in satir), collections.Counter()
    for s in sorted(satir, key=lambda z: (z["ilk"] or "9999", z["ad"])):
        ka = katla(s["ad"])
        if top[ka] > 1:
            say[ka] += 1
            s["ad"] = "%s · %d/%d" % (s["ad"], say[ka], top[ka])
    satir.sort(key=lambda z: (z["ilk"] or "9999", katla(z["ad"])))   # geçmişten geleceğe
    return satir, ordu, adsiz

# ——— TEKRAR BİRLEŞTİRME (27 Eyl, K50 · ders kararları 8) ————————————————————————————————————————————————————————
# Dersler: "Dont downplay your stuff, but also dont inflate" · "Lying is never allowed." · "whether they are true duplicates".
# Bir denetimin on turunu on robot saymak sayıyı şişiriyordu (öz-denetim 1 @fbc740a, A3). YALNIZ iki GERÇEK tekrar birleşir:
#  ① "N. TUR": aynı fiş/istem gövdesi, yalnız "N. TUR" eki farklı (en az biri ekli; eki çıkarınca katlanmış ad birebir aynı);
#  ② sıra numaralı etiket serisi: "<etiket>:<sayı>" biçiminde, yalnız sayısı farklı; aynı kaynak ve sahip; sayılar 0/1'den başlayan
#     yoğun bir sıra (en büyük − en küçük + 1 ≤ üye sayısı × 1,1) ve ilk koşular 12 saat içinde (tek toplu iş). kart:001 … kart:110.
# BİRLEŞMEZ (aşırı birleştirme = küçümseme): başka hedefe işaret eden numara (onar:42 · onar:51 → iki ayrı değişikliğin onarımı),
# "55-3" gibi aralıklı sonek, adı süzgeçte aynı görünen ayrı görevler (" · sıra/toplam" taşıyan ad), benzer ama ayrı işler.
# Birleşen robotun koşusu üyelerin toplamı (koşu sayısı değişmez). Şef kararı (27 Eyl, K50): aynı işin paralel ya da sıralı koşuları TEK
# robottur, koşu sütununa yazılır; üyeler arası paralellik ayrı asistan SAYILMAZ (asistan = üyelerin kendi aynı-ad asistanı); iç içe asistanlar
# adla toplanır. Salt okur: yalnız verilen satırları gruplar. Kırmızı/yeşil örnekler: test/tekrar-birlestirme.test.mjs.
_TUR_EKI = re.compile(r"(?<![^\W_])(\d+)\.\s*(TUR|Tur|tur)(?![^\W_])")
# Numara isteğe bağlı tek BÜYÜK harf önek taşıyabilir (kart:E001 · kart:M001 · denet:D001; denetçi 27 Eyl @016dec2: önek görülmediği
# için 179 satır birleşmiyordu). Seri anahtarı = etiket + önek: aynı etiketin farklı önekleri AYRI seridir (kart:E ≠ kart:M ≠ kart:).
_SERI = re.compile(r"^([^\s:]+):([A-Z]?)(\d+)$")
_SAYAC_EKI = re.compile(r" · \d+/\d+$")
SERI_YOGUNLUK, SERI_PENCERE_SAAT = 1.1, 12

def _aralik_metni(sayilar):
    n = sorted(set(sayilar))
    if len(n) > 1 and n == list(range(n[0], n[-1] + 1)):
        return "%d.–%d." % (n[0], n[-1])
    return ", ".join("%d." % x for x in n)

def _birlesik(xs, ad, kural):
    xs = sorted(xs, key=lambda z: (z.get("ilk") or "9999", katla(z["ad"])))
    alt = collections.OrderedDict()
    for x in xs:
        for a in x.get("alt") or []:
            alt[a["ad"]] = alt.get(a["ad"], 0) + a["kosu"]
    ilk = [x["ilk"] for x in xs if x.get("ilk")]
    son = [x["son"] for x in xs if x.get("son")]
    return {"kosu": sum(x["kosu"] for x in xs), "asistan": sum(x["asistan"] for x in xs),
            "kaynak": sorted({k for x in xs for k in x["kaynak"]}), "sahip": sorted({k for x in xs for k in x["sahip"]}),
            "ilk": min(ilk) if ilk else None, "son": max(son) if son else None, "ad": ad, "gizli": max(x.get("gizli", 0) for x in xs),
            "alt": [{"ad": a, "kosu": n} for a, n in alt.items()], "birlesen": len(xs), "kural": kural}

def tekrar_birlestir(satir):
    """Görev robotu satırları → (birleşmiş satırlar, özet). Kural yukarıda; birleşmeyen satır aynen döner."""
    tur, seri, kalan = collections.OrderedDict(), collections.OrderedDict(), []
    for x in satir:
        ad = x["ad"]
        if x.get("birlesen") or _SAYAC_EKI.search(ad):
            kalan.append(x)
            continue
        if _TUR_EKI.search(ad):
            tur.setdefault(katla(_TUR_EKI.sub("\x00", ad)), []).append(x)
            continue
        m = _SERI.match(ad)
        if m:
            seri.setdefault((m.group(1), m.group(2), tuple(x["kaynak"]), tuple(x["sahip"])), []).append(x)
            continue
        kalan.append(x)
    # ① N. TUR: yalnız eki TAŞIYAN adlar birleşir. Eksiz ikiz ("ÖZ-DENETİM · magician standardı 12. satır.") katılmaz: genel bir ad
    # başka bir fişin denetimi olabilir; belirsiz kayıt birleşmez (ders kararları 8, [TÜRETİLDİ] 2).
    out, ozet = [], {"tur_grup": 0, "tur_uye": 0, "seri_grup": 0, "seri_uye": 0}
    for key, xs in tur.items():
        if len(xs) < 2:
            out.extend(xs)
            continue
        ilk = sorted(xs, key=lambda z: z.get("ilk") or "9999")[0]
        eksler = [[int(t.group(1)) for t in _TUR_EKI.finditer(x["ad"])] for x in xs]
        sira = iter(range(len(eksler[0])))
        def _ek(t):
            i = next(sira)                           # eşleşme başına bir kez (üye başına değil)
            return "%s %s" % (_aralik_metni([e[i] for e in eksler]), t.group(2))
        ad = _TUR_EKI.sub(_ek, ilk["ad"])
        out.append(_birlesik(xs, ad, "tur"))
        ozet["tur_grup"] += 1; ozet["tur_uye"] += len(xs)
    for (et, on, _, _), xs in seri.items():
        n = [int(_SERI.match(x["ad"]).group(3)) for x in xs]
        ilkler = sorted(datetime.datetime.fromisoformat(x["ilk"]) for x in xs if x.get("ilk"))
        pencere = (ilkler[-1] - ilkler[0]).total_seconds() / 3600 if len(ilkler) == len(xs) else None
        if len(xs) < 2 or min(n) > 1 or (max(n) - min(n) + 1) > len(xs) * SERI_YOGUNLUK or pencere is None or pencere > SERI_PENCERE_SAAT:
            out.extend(xs)
            continue
        sx = sorted(xs, key=lambda x: int(_SERI.match(x["ad"]).group(3)))
        ad = "%s:%s%s–%s%s" % (et, on, _SERI.match(sx[0]["ad"]).group(3), on, _SERI.match(sx[-1]["ad"]).group(3))
        out.append(_birlesik(xs, ad, "seri"))
        ozet["seri_grup"] += 1; ozet["seri_uye"] += len(xs)
    out.extend(kalan)
    out.sort(key=lambda z: (z["ilk"] or "9999", katla(z["ad"])))
    ozet["once"], ozet["sonra"] = len(satir), len(out)
    return out, ozet

def tekillestir_veri(veri):
    """Kayıtlı envantere (JSON) birleştirmeyi uygular: yalnız görev robotu satırları, robot sayısı ve sayılan liste değişir; an, öteki
    sayılar ve koşu toplamı aynen. İkinci kez uygulanırsa değişiklik 0 (birleşmiş satır yeniden gruplanmaz)."""
    s = veri["sayilar"]
    gr, oz = tekrar_birlestir(veri["gorev_robotlari"])
    if sum(x["kosu"] for x in gr) != s["gorev_kosu"]:
        raise EnvanterDurdu("birleştirme: koşu toplamı değişti (%d ≠ %d). YAZILMADI" % (sum(x["kosu"] for x in gr), s["gorev_kosu"]))
    veri["gorev_robotlari"] = gr
    s.setdefault("gorev_ad", oz["once"])
    s["gorev_robot"] = len(gr)
    s["gorev_asistan"] = sum(x["asistan"] for x in gr) + sum(x["asistan"] for x in veri.get("ordu") or [])
    s["gorev_gizli_ad"] = sum(1 for x in gr if x["gizli"])
    s["birlesen_grup"] = sum(1 for x in gr if x.get("birlesen"))
    s["birlesen_tur"] = sum(1 for x in gr if x.get("kural") == "tur")
    s["birlesen_seri"] = sum(1 for x in gr if x.get("kural") == "seri")
    sl = [x for x in veri["sayilan_robot"] if not x.startswith("gorev:")] + ["gorev:%04d" % i for i in range(1, len(gr) + 1)]
    veri["sayilan_robot"] = sl
    s["robot"] = len(sl)
    s["robot_ham"] = s["robot"] + s["gorev_ad"] - s["gorev_robot"]
    return veri, oz

def okunamayan_hesaplar(ev=None):
    """Bu makinedeki öteki macOS kullanıcılarının Claude dökümleri: okunabiliyor mu. Kullanıcı adı JSON'a girmez, yalnız sayı."""
    ev = pathlib.Path(ev or pathlib.Path.home())
    kok_ = ev.parent
    n = okunamaz = 0
    for d in sorted(kok_.iterdir()) if kok_.is_dir() else []:
        if d == ev or d.name in ("Shared", "Guest") or d.name.startswith("."):
            continue
        n += 1
        try:
            list((d/".claude"/"projects").iterdir())
        except OSError:
            okunamaz += 1
    return {"hesap": n, "okunamadi": okunamaz}

# ——— araçlar ad ad: dökümdeki araç çağrıları + Bash'in çalıştırdığı program ve betikler ———————————————————————————————————
# Fiş "Bash komutunun ilk kelimesi (~1.9-2.0 bin; yol parçalarını süz)". Ölçüldü (26 Eyl 17:2x): ilk kelimenin 2.360 tekil ham
# biçiminin 2.180'i yol ya da değişken ataması (D="/Users/…") taşıyor; bunlar araç değil, "araç" diye basmak XJUqWH34:15'in
# "pretend" yasağına girer. Tanım: bir Bash çağrısının her basit komutunun (boru, &&, ;, $( ) ile ayrılan) ÇALIŞTIRDIĞI ad —
# makinede PATH'te duran program ya da kabuk yerleşiği — ve yorumlayıcıyla (python3, node, bash …) ya da yoluyla çalıştırılan
# betik dosyası. Yol parçası düşer (yalnız dosya adı). Heredoc gövdesi ve tırnaklı metin komut sayılmaz.
_HEREDOC = re.compile(r"<<-?\s*['\"]?([A-Za-z_][A-Za-z0-9_]*)['\"]?")
_AYRAC = re.compile(r"\|\||&&|;;|[;|&\n`]|\$\(|\(|\)|(?<=\s)\{\s|\s\}|(?<![\w-])(?:then|do|else)(?![\w-])")
_ATLA = {"if", "then", "for", "while", "do", "done", "fi", "else", "elif", "case", "esac", "function", "until", "in", "time", "!",
         "[[", "{", "}", "]]", "sudo", "nohup", "command", "builtin", "xargs", "env", "select", "return", "local", "declare", "readonly",
         "export", "unset", "shift", "break", "continue", "eval", "exec", "timeout", "caffeinate", "nice"}
YERLESIK = {"cd", "echo", "printf", "test", "[", "source", ".", "read", "wait", "kill", "trap", "pwd", "true", "false", "type", "set",
            "alias", "let", "umask", "ulimit", "hash", "jobs", "pushd", "popd", "history", "typeset", "getopts", "disown", "fg", "bg",
            "mapfile", "readarray", "shopt", "complete", "compgen", "exit", "print", "whence", "setopt", "autoload", "unalias"}
YORUMLAYICI = {"python3", "python", "node", "bash", "sh", "zsh", "osascript", "ruby", "perl", "deno", "bun", "tsx", "ts-node"}
_BETIK = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9_.+-]*\.(?:py|js|mjs|cjs|sh|command|ts|rb|pl|scpt|applescript)$")
_KOMUT_AD = re.compile(r"^[A-Za-z0-9_][A-Za-z0-9_.+-]*$|^\[$|^\.$")

def _heredoc_sil(c):
    cikti, sat, i = [], c.split("\n"), 0
    while i < len(sat):
        s = sat[i]
        cikti.append(s)
        m = _HEREDOC.search(s)
        i += 1
        if m:
            while i < len(sat) and sat[i].strip() != m.group(1):
                i += 1
            i += 1
    return "\n".join(cikti)

def bash_komutlari(c):
    """Bir Bash komut metninin çalıştırdığı adlar: (ad, tür) tür ∈ {komut, betik}. Tırnaklı metin tek sembole iner (içindeki kod sayılmaz)."""
    c = _heredoc_sil(c or "")
    c = re.sub(r"'[^']*'|\"(?:[^\"\\]|\\.)*\"", " Q ", c, flags=re.S)
    for seg in _AYRAC.split(c):
        w = seg.strip().split()
        i = 0
        while i < len(w) and (re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", w[i]) or w[i] in _ATLA or w[i].startswith("-")):
            i += 1
        if i >= len(w) or w[i] == "Q":
            continue
        t = w[i].rstrip("/").split("/")[-1]
        if _BETIK.match(t):
            yield t, "betik"
            continue
        if not _KOMUT_AD.match(t) or t.isdigit():
            continue
        yield t, "komut"
        if t in YORUMLAYICI:
            j = i + 1
            while j < len(w) and w[j].startswith("-"):
                j += 1
            if j < len(w):
                b = w[j].rstrip("/").split("/")[-1]
                if _BETIK.match(b):
                    yield b, "betik"

def _path_dizinleri():
    d = [x for x in os.environ.get("PATH", "").split(":") if x]
    ev = pathlib.Path.home()
    d += ["/usr/bin", "/bin", "/usr/sbin", "/sbin", "/usr/local/bin", "/opt/homebrew/bin", "/opt/homebrew/sbin", str(ev/".local/bin"),
          str(ev/".bun/bin"), str(ev/".npm-global/bin"), str(ev/".cargo/bin"), "/Library/Apple/usr/bin"]
    return [pathlib.Path(x) for x in dict.fromkeys(d) if pathlib.Path(x).is_dir()]

_TU = re.compile(r'"type":"tool_use","id":"[^"]*","name":"([^"]+)"')
_ZD = re.compile(r'"timestamp":"([^"]+)"')
def arac_tam(dokum=DOKUM, musteri=frozenset(), an=None, dizinler=None):
    """Döküm taraması (üst oturum + alt ajan dökümleri): araç çağrısı adı (tool_use) · Bash'in çalıştırdığı program ve betik.
    Ayrıca bugünkü (an'ın günü) araç çağrısı sayısı (The Run Keyboard, Enter sayımı). Ad süzgeçten geçer; gizlenen sayılır."""
    an = an or datetime.datetime.now()
    dizinler = _path_dizinleri() if dizinler is None else dizinler
    tu, komut, betik, bugun = collections.Counter(), collections.Counter(), collections.Counter(), 0
    for f in sorted(dokum.glob("**/*.jsonl")):
        try:
            fh = open(f, "rb")
        except OSError:
            continue
        with fh:
            for ham in fh:
                if b'"tool_use"' not in ham:
                    continue
                s = ham.decode("utf-8", "replace")
                adlar = _TU.findall(s)
                if not adlar:
                    continue
                tu.update(adlar)
                z = _ZD.search(s)
                t = zaman(z.group(1)) if z else None
                if t and t.date() == an.date() and t <= an:
                    bugun += len(adlar)
                if "Bash" not in adlar:
                    continue
                try:
                    d = json.loads(s)
                except ValueError:
                    continue
                for x in (d.get("message") or {}).get("content") or []:
                    if isinstance(x, dict) and x.get("type") == "tool_use" and x.get("name") == "Bash":
                        for ad, tur in bash_komutlari((x.get("input") or {}).get("command")):
                            (betik if tur == "betik" else komut)[ad] += 1
    var = lambda a: a in YERLESIK or any((d/a).exists() for d in dizinler)
    satir, gizli = [], 0
    for tur, sayac, tanitici in (("arac_cagrisi", tu, True), ("komut", {a: n for a, n in komut.items() if var(a)}, True), ("betik", betik, True)):
        gor = set()
        for ad, n in sorted(sayac.items(), key=lambda x: (-x[1], x[0])):
            y, g = suz(ad, musteri, tanitici=tanitici)
            if g:
                gizli += 1
                continue
            if y in gor:
                continue
            gor.add(y)
            satir.append({"ad": y, "tur": tur, "cagri": n})
    # Sunucu listesi HAM adlardan: adı gizli araç (ör. UUID'li sunucunun araçları, öz-denetim 12 4. koşu D5) listeden düşer ama
    # sunucusu sayıdan düşmez; sunucu adı sistem_tam'da süzgeçten geçer (UUID → ████).
    mcp = sorted({a.split("__")[1] for a in tu if a.startswith("mcp__") and a.count("__") >= 2})
    return satir, gizli, bugun, sum(tu.values()), mcp

# ——— sistemler sınıf sınıf (ölçüm tanımları: Bilinc/orkestra/25-CANLI-PLAN.md:57 ve :197-217; 26 Eyl yardımcı ölçüm) ————————————
# Her sınıf diskten ya da kayıttan sayılır; satır = sistemin adı (dosya adı, akış adı, uç yolu, sunucu kimliği, servis sahibi), süzgeçten.
SISTEM_SINIF = [("n8n", "Otomasyon akışları (canlı liste)", "Automation flows (live list)"),
                ("uretici", "Site üreticileri ve ölçüm betikleri", "Site generators and measurement scripts"),
                ("motor", "Robot motoru betikleri", "Robot engine scripts"),
                ("masters", "Kaynak okuma hattı betikleri", "Source reading pipeline scripts"),
                ("skill", "Hizmet dosyaları", "Service files"),
                ("goc", "Veritabanı göçleri", "Database migrations"),
                ("rewrite", "Site yönlendirmeleri", "Site rewrites"),
                ("actions", "GitHub Actions iş akışları", "GitHub Actions workflows"),
                ("launchd", "Zamanlanmış işler", "Scheduled jobs"),
                ("kanca", "Oturum kancaları", "Session hooks"),
                ("mcp", "Bağlı araç sunucuları", "Connected tool servers"),
                ("dis_servis", "Dış servisler", "External services")]
SISTEM_SINIF_METIN = {k: (tr, en) for k, tr, en in SISTEM_SINIF}
N8N_AD_KESIM = 64                                       # Robotlar/motor/n8n_araci.py:122 liste satırındaki ad genişliği

def sistem_tam(kok=KOK, liste=None, ev=None, mcp=(), musteri=frozenset(), arac_sahipleri=()):
    ev = pathlib.Path(ev or pathlib.Path.home())
    sinif = collections.OrderedDict((k, []) for k, _, _ in SISTEM_SINIF)
    def ekle(k, ad, durum=None):
        y, g = suz(ad, musteri, tanitici=True)
        if y == GIZLI:
            # Öz-denetim 12 4. koşu (HATA 5'in 5'incisi): "00-KAMPUS-KUR.py" kaynağın özel sözcüğüyle BÜTÜN olarak ████ oluyordu,
            # satır yalnız ████ kalıyordu. Yönlendirmedeki yer tutucu gibi: ad tire/alt çizgi/nokta parçalarına bölünür, süzgeçten
            # değişmeden geçmeyen parça ████ olur, geçen kalır ("00-████-KUR.py"). Görünür parça kalmazsa ya da birleşik ad süzgecin
            # sabit noktası değilse eskisi gibi ████.
            pr = re.split(r"([-_.])", ad)
            aday = "".join(q if (q in "-_." or suz(q, musteri, tanitici=True)[0] == q) else GIZLI for q in pr)
            if re.search(r"[0-9A-Za-zÇĞİÖŞÜçğıöşü]", aday.replace(GIZLI, "")) and suz(aday, musteri, tanitici=True)[0] == aday:
                y = aday
        sinif[k].append({"ad": y, "durum": durum} if durum else {"ad": y})
    # Canlı liste satırında ad N8N_AD_KESIM harfte kesili (Robotlar/motor/n8n_araci.py:122 `w['name'][:64]`); tam ad listede yok.
    # Kesik ad sözcük sınırında "…" ile biter; aynı görünen satırlar "k/n" ile ayrılır (öz-denetim 12 2. koşu HATA 4: 93 satırın
    # 60'ı birebir aynıydı). Satır sayısı değişmez: her satır canlı listede ayrı bir akış.
    # "…" süzgeçten SONRA eklenir: kesik son sözcük gizlenirse işaret de ████'ın içinde kayboluyordu.
    ns = []
    for n, acik in (liste or []):
        c = kes(n, N8N_AD_KESIM - 1)[:-1] if len(n) >= N8N_AD_KESIM else n
        ns.append((suz(c, musteri, tanitici=True)[0] + ("…" if c != n else ""), acik))
    top, sira = collections.Counter(katla(n) for n, _ in ns), collections.Counter()
    for n, acik in ns:
        k = katla(n)
        if top[k] > 1:
            sira[k] += 1
            n = "%s · %d/%d" % (n, sira[k], top[k])
        sinif["n8n"].append({"ad": n, "durum": "acik" if acik else "kapali"})
    for f in sorted(KUR.glob("*.py")):
        ekle("uretici", f.name)
    for f in sorted((kok/"Robotlar/motor").glob("*")):
        if f.is_file() and f.suffix in (".sh", ".py"):
            ekle("motor", f.name)
    for f in sorted(list((kok/"Masters").glob("00-*.py")) + list((kok/"Masters").glob("*.command"))):
        ekle("masters", f.name)
    bekleyen = _bekleyen_skill(kok)
    for f in sorted((kok/"Robotlar").glob("*/skills/*/SKILL.md")):
        r, sk = f.parent.parent.parent.name, f.parent.name
        ekle("skill", "%s (%s)" % (sk, r), "onay" if "%s/skills/%s" % (r, sk) in bekleyen else "kurulu")
    for f in sorted((DEPO/"supabase/migrations").glob("*.sql")):
        ekle("goc", f.name)
    try:
        rw = json.loads((DEPO/"vercel.json").read_text(encoding="utf-8")).get("rewrites", [])
    except (OSError, ValueError):
        raise EnvanterDurdu("vercel.json okunamadı")
    # Yol parametresi (":token", ":slug") bir yer tutucudur, sır değil: süzgeç "token" sözcüğüyle bütün yolu ████ yapıyordu
    # (öz-denetim 12 2. koşu HATA 5: 10 satırın 4'ü yalnız ████). Parametre "…" basılır; kalan sabit yol süzgeçten geçmezse eskisi gibi ████.
    # Kısıtlı parametre (":sayfa(\\d{1,5})", ":kosu([0-9a-f]{12})") kısıtıyla birlikte tek yer tutucudur (27 Eyl: kısıt ayrı kalıyor,
    # satır yalnız ████ basılıyordu).
    par = re.compile(r"(?<=/):[A-Za-z_]\w*(?:\([^)]*\))?[*+?]?")
    for r in rw:
        if str(r.get("destination", "")).startswith("/_yayin/"):
            continue                                     # KİKS §EM: kamu çıktı süzgecinin bire bir adres satırları ayrı yönlendirme sistemi değil
        src = r.get("source", "")                        # yalnız kaynak yolu: hedef adres ve anahtar basılmaz
        duz = par.sub("x", src)
        if duz != src and suz(duz, musteri, tanitici=True)[0] == duz:
            sinif["rewrite"].append({"ad": par.sub("…", src)})
        else:
            ekle("rewrite", src)
    for y in sorted((DEPO/".github/workflows").glob("*.yml")):
        t = y.read_text(encoding="utf-8", errors="replace")
        ekle("actions", y.name, "acik" if re.search(r"^\s*schedule\s*:", t, re.M) else "zamanlayici_kapali")
    try:
        cik = subprocess.run(["launchctl", "list"], capture_output=True, text=True, timeout=20).stdout
    except (OSError, subprocess.SubprocessError):
        cik = ""
    for s in sorted({x.split()[-1] for x in cik.splitlines() if "recla" in x.lower() and x.split()}):
        ekle("launchd", s, "yuklu")
    try:
        hooks = json.loads((ev/".claude/settings.json").read_text(encoding="utf-8")).get("hooks", {})
    except (OSError, ValueError):
        hooks = {}
    for olay in sorted(hooks):
        for g in hooks[olay]:
            for h in g.get("hooks", []):
                komut = (h.get("command") or "").split()
                ekle("kanca", "%s: %s" % (olay, pathlib.Path(komut[-1].strip("'\"")).name if komut else "?"))
    for s in sorted(mcp):
        ekle("mcp", s)
    for s in arac_sahipleri:
        ekle("dis_servis", s)
    return [{"sinif": k, "satir": v} for k, v in sinif.items()]

# ——— ek kategoriler: talimat · referans · karar · kanıt · tablo · sayfa · uç · hesap (yalnız ad) · sır (yalnız sayı) · oturum ·
# müşteri/portal (yalnız sayı) · tuzak. Tanım 25-CANLI-PLAN.md:266 ve 26 Eyl yardımcı ölçümü; sayı her ölçümde diskten.
# Müşteri sayıları (müşteri sayısı robotu 28 Eyl 00:5x, 20260928-MUSTERI-SAYISI-SONUC §5 D1): /robots "4 müşteri portalı" diyordu;
# p/ altındaki 4 dizinin 3'ü örnek işletme (sayfanın kendi data-demo="1" işareti), 1'i Recla'nın kendi portalı (data-demo="0"); tek
# gerçek müşteri portalı kökteki /supervise'dı ve sayılmıyordu. Müşteri portalı = adı müşteri kaydıyla (Bilinc/recla/musteriler/<ad>.md)
# eşleşen, örnek olmayan portal (kökte /<ad> ya da p/<ad>). Ödeyen müşteri: /supervise'ın okuduğu teklif satırı (kur_musteri.py
# "Recla'nın kanıtı | ödeyen müşteri N"); okunamazsa sayı yok (████), 0 uydurulmaz.
# Şef 28 Eyl 01:1x-01:2x: tek kaynak Müşteri defteri (Robotlar/motor/musteri_defteri.py --json; kart dosyası sayılmaz). Kullanıcı 28 Eyl
# 01:2x (birebir): "hepsi musteri bu arada · sonsuza kadar herkesi musteri olarak yap." → defterdeki her "müşteri" türlü kart müşteridir
# (kendi-isi/ dahil); "örnek-demo" müşteri değildir. Ödeyen müşteri ayrı sayaç, defterin "odeme" alanından. Müşteri portalı = müşteri
# kartının adı ya da takma adıyla eşleşen, örnek olmayan portal. Defter koşmazsa, çıktısı okunmazsa ya da bir kartın türü/ödemesi
# küme dışıysa envanter DURUR (sayı uydurulmaz).
MUSTERI_DEFTER = "Robotlar/motor/musteri_defteri.py"
DEFTER_TUR = ("müşteri", "örnek-demo")
DEFTER_ODEME = ("ödeyen", "ödemeyen")

def musteri_defteri(kok=KOK):
    """Defterin --json çıktısındaki kartlar. Çıkış 0 (kayıp yok) ya da 3 (⚠ uyarı) okunur; öteki DURUR."""
    arac = kok/MUSTERI_DEFTER
    if not arac.is_file():
        raise EnvanterDurdu("iş ortağı defteri yok: %s. YAZILMADI" % MUSTERI_DEFTER)
    try:
        r = subprocess.run([sys.executable, str(arac), "--json"], capture_output=True, text=True, timeout=300,
                           env=dict(os.environ, MUSTERI_KOK=str(kok)), cwd=str(kok))
        v = json.loads(r.stdout) if r.returncode in (0, 3) else None
    except (OSError, ValueError, subprocess.SubprocessError):
        v = None
    if not isinstance(v, dict) or not isinstance(v.get("kart"), list):
        raise EnvanterDurdu("iş ortağı defteri okunamadı (çıkış %s). YAZILMADI" % getattr(locals().get("r"), "returncode", "?"))
    for k in v["kart"]:
        if k.get("tur") not in DEFTER_TUR or k.get("odeme") not in DEFTER_ODEME or not isinstance(k.get("ad"), str):
            raise EnvanterDurdu("müşteri kartının türü ya da ödemesi okunamadı ya da küme dışı (%s · %s): %s. YAZILMADI"
                                % (str(k.get("tur"))[:16], str(k.get("odeme"))[:16], str(k.get("ad"))[:24]))
    return v["kart"]

def _demo(sayfa):
    try:
        m = re.search(r'data-demo="([01])"', sayfa.read_text(encoding="utf-8", errors="replace"))
    except OSError:
        return None
    return m.group(1) if m else None

def musteri_parcalari(kok=KOK, depo=DEPO, kartlar=None):
    kartlar = musteri_defteri(kok) if kartlar is None else kartlar
    mus = [k for k in kartlar if k["tur"] == "müşteri"]
    ornek = sum(1 for d in (depo/"p").glob("*/") if _demo(d/"index.html") == "1")
    def portali(k):
        adlar = {katla(k["ad"])} | {katla(t) for t in (k.get("takma") or []) if isinstance(t, str) and re.fullmatch(r"[a-z0-9-]+", katla(t))}
        return any((depo/a/"index.html").is_file() or ((depo/"p"/a/"index.html").is_file() and _demo(depo/"p"/a/"index.html") != "1")
                   for a in adlar)
    # Vaka = yayındaki vaka sayfası: askıdaki (noindex, yönlendirilen /vaka/supervise-geo) sayılmaz.
    vaka = sum(1 for d in (depo/"vaka").glob("*/") if (d/"index.html").is_file()
               and "noindex" not in (d/"index.html").read_text(encoding="utf-8", errors="replace")[:3000])
    return [("musteri_kaydi", len(mus)), ("portal", sum(1 for k in mus if portali(k))), ("ornek_portal", ornek), ("vaka", vaka),
            ("odeyen", sum(1 for k in mus if k["odeme"] == "ödeyen"))]

EK_METIN = {
  "talimat": ("Talimatlar", "Instructions"), "referans": ("Referanslar", "References"), "karar": ("Kararlar", "Decisions"),
  "kanit": ("Kanıtlar", "Evidence"), "tablo": ("Veritabanı tabloları", "Database tables"), "sayfa": ("Yayındaki sayfalar", "Published pages"),
  "uc": ("Uçlar", "Endpoints"), "hesap": ("Hesaplar (yalnız ad)", "Accounts (names only)"), "sir": ("Sırlar (yalnız sayı)", "Secrets (count only)"),
  "oturum": ("Oturumlar", "Sessions"), "musteri": ("İş ortakları ve portallar (yalnız sayı)", "Business partners and portals (count only)"),
  "tuzak": ("Tuzaklar", "Pitfalls"),
}
# Kartın büyük sayısı parçaların toplamıdır; birimleri ayrı olan kartta o kartın ana parçası (müşteri kartında "8" müşteri sanılıyordu:
# 2 kayıt + 1 portal + 3 örnek + 2 vaka). EK_PARCA'nın 3. öğesi İngilizce tekil (sayı 1 ise).
EK_BUYUK = {"musteri": ("musteri_kaydi",)}
EK_PARCA = {  # parça kimliği → (TR, EN[, EN tekil])
  "fis": ("fiş", "briefs"), "etiket": ("iş akışı etiketi", "workflow labels"), "gorev_txt": ("başsız koşu görev dosyası", "headless run task files"),
  "kart": ("kaynak kaydı (kart)", "source records (cards)"), "kaynak_klasoru": ("kaynak içeriği klasörü", "source content folders"),
  "hafiza": ("hafıza kaydı", "memory records"), "karar_dosyasi": ("karar dosyası", "decision files"),
  "kayit": ("robot kayıt klasörü", "robot record folders"), "rapor": ("rapor", "reports"), "hukum": ("denetçi hükmü", "auditor verdicts"),
  "tablo": ("tablo", "tables"), "sitemap": ("site haritasındaki adres", "addresses in the sitemap"), "rewrite": ("yönlendirme", "rewrites"),
  "webhook": ("akış giriş ucu", "flow webhooks"), "api": ("sunucu işlevi", "server functions"), "cli": ("komut satırı hesabı", "command-line accounts"),
  "kasa": ("kasadaki sır adı", "secret names in the vault"), "sef": ("Recla oturumu", "Recla sessions"), "isci": ("işçi oturumu", "worker sessions"),
  "robot": ("başsız robot oturumu", "headless robot sessions"), "musteri_kaydi": ("iş ortağı kaydı", "business partner records", "business partner record"),

  "portal": ("iş ortağı portalı", "business partner portals", "business partner portal"), "ornek_portal": ("örnek portal", "sample portals", "sample portal"),
  "odeyen": ("ödeyen iş ortağı", "paying business partners", "paying business partner"), "vaka": ("vaka sayfası", "case pages", "case page"), "konusma": ("konuşma dökümünden çıkan tuzak", "pitfalls from conversation transcripts"),
  "hafiza_tuzak": ("hafızadaki tuzak maddesi", "pitfall items in memory"),
}

def _kaynak_klasoru(kok_):
    """00-DERS.md taşıyan klasör; "_" ile başlayan klasör (arşiv, üretici çıktısı) ve bağlantı izlenmez (find -not -path '*/_*')."""
    n = 0
    for d, alt, dosya in os.walk(kok_, followlinks=False):
        alt[:] = [x for x in alt if not x.startswith("_")]
        n += "00-DERS.md" in dosya
    return n

def ek_kategoriler(kok=KOK, dokum=DOKUM, oturum_listesi=(), etiket_sayisi=0, musteri=frozenset()):
    ev = pathlib.Path.home()
    say = lambda it: sum(1 for _ in it)
    hafiza = [f for f in (ev/".claude/projects/-Users-thereader-Documents---Recla/memory").glob("*.md") if f.name != "MEMORY.md"]
    tablo = set()
    for g in (DEPO/"supabase/migrations").glob("*.sql"):
        for m in re.finditer(r"(?i)create\s+table\s+(?:if\s+not\s+exists\s+)?([\w.\"]+)", g.read_text(encoding="utf-8", errors="replace")):
            tablo.add(m.group(1).replace('"', "").split(".")[-1].lower())
    sm = (DEPO/"sitemap.xml").read_text(encoding="utf-8") if (DEPO/"sitemap.xml").is_file() else ""
    rw = [r for r in json.loads((DEPO/"vercel.json").read_text(encoding="utf-8")).get("rewrites", [])
          if not str(r.get("destination", "")).startswith("/_yayin/")]   # KİKS §EM: kamu süzgecinin bire bir adres satırları uç değil
    wh = 0
    for f in (DEPO/"n8n-workflows").glob("*.json"):
        try:
            wh += sum(1 for n in json.loads(f.read_text(encoding="utf-8")).get("nodes", []) if n.get("type") == "n8n-nodes-base.webhook")
        except ValueError:
            raise EnvanterDurdu("okunamayan akış: %s" % f.name)
    gir = (kok/"Robotlar/motor/girisler.md").read_text(encoding="utf-8", errors="replace") if (kok/"Robotlar/motor/girisler.md").is_file() else ""
    cli = []
    for sat in gir.splitlines():
        h = [x.strip() for x in sat.split("|")]
        if len(h) > 3 and re.match(r"^`?(gh|supabase|gws|gcloud|vercel|flyctl)`?", h[1]) is None and re.search(r"(?i)\bCLI\b|giriş", sat):
            pass
    for m in re.finditer(r"^\|\s*(GitHub|Supabase|Google Workspace|Vercel|n8n|Cal\.com|Resend|Vapi|Fly\.io)\s*\|", gir, re.M):
        if m.group(1) not in cli:
            cli.append(m.group(1))
    kasa = (kok/"Robotlar/motor/kasa.sh").read_text(encoding="utf-8", errors="replace") if (kok/"Robotlar/motor/kasa.sh").is_file() else ""
    esl = re.search(r"ESLEME=\((.*?)\)", kasa, re.S)
    n_sir = len(re.findall(r"\S+", esl.group(1))) if esl else None
    tz = 0
    for f in (kok/"Bilinc/orkestra/konusma/cikti").glob("*.json"):
        try:
            tz += len(json.loads(f.read_text(encoding="utf-8")).get("tuzaklar") or [])
        except (ValueError, AttributeError):
            continue
    hz = sum(len(re.findall(r"^\s*(?:[-*]|\d+\.)\s+", f.read_text(encoding="utf-8", errors="replace"), re.M))
             for f in (ev/".claude/projects/-Users-thereader-Documents---Recla/memory").glob("*tuzak*.md"))
    ot = collections.Counter(o["tur"] for o in oturum_listesi)
    fis = say((kok/"Bilinc/orkestra/plan-anlik").glob("*")) + say((kok/"Robotlar/organizasyon/kayit/_fis").glob("*")) + \
          say((kok/"Robotlar/organizasyon/gorevler").glob("*.md")) + say((kok/"Robotlar").glob("*/kayit/*/fis.md"))
    ek = [
      ("talimat", [("fis", fis), ("etiket", etiket_sayisi), ("gorev_txt", say((kok/"Robotlar").glob("*/kayit/*/gorev.txt")))]),
      ("referans", [("kart", say((kok/"Bilinc/kartlar").glob("*/*.md"))),
                    ("kaynak_klasoru", _kaynak_klasoru(kok/"Masters")),
                    ("hafiza", len(hafiza))]),
      ("karar", [("karar_dosyasi", say((kok/"Bilinc/recla").glob("kararlar-*/**/*.md")))]),
      # Koşu kaydı klasörü = "_"/"." önekli olmayan (sayilar.robot_kayit ve kur_log ile aynı kural; "_fis", "_eski-…", "_kirmizi-…"
      # koşu değil). Öz-denetim 12 5. koşu (Robotlar/site/kayit/20260927-011234): kart 627, JSON robot_kayit 624 diyordu.
      ("kanit", [("kayit", len(_kosu_kayitlari(kok))), ("rapor", sum(1 for d in _kosu_kayitlari(kok) if (d/"rapor.md").is_file())),
                 ("hukum", sum(1 for d in _kosu_kayitlari(kok, "organizasyon") if (d/"hukum.json").is_file()))]),
      ("tablo", [("tablo", len(tablo))]),
      ("sayfa", [("sitemap", len(re.findall(r"<loc>", sm)))]),
      ("uc", [("rewrite", len(rw)), ("webhook", wh), ("api", say(p for p in (DEPO/"api").glob("*") if p.is_file()))]),
      ("hesap", [("cli", len(cli))]),
      ("sir", [("kasa", n_sir)]),
      ("oturum", [("sef", ot.get("sef", 0)), ("isci", ot.get("isci", 0)), ("robot", ot.get("robot", 0))]),
      ("musteri", musteri_parcalari(kok)),
      ("tuzak", [("konusma", tz), ("hafiza_tuzak", hz)]),
    ]
    return [{"id": k, "parca": [{"id": p, "sayi": n} for p, n in ps], "adlar": (cli if k == "hesap" else [])} for k, ps in ek]

# ——— The Run Keyboard: beş madde (21-IS-LISTESI-24eyl.md:66; kullanıcı 23-VIZYON-VE-TALEPLER.md:138 "the run keyboard önemli bir
# detay the run keyboard u netleştirmeliyiz") · tetik etiketi · canlı günlük · tek açıklama · Enter sayımı · büyük söz gizli.
RK_ACIKLAMA = ("Enter ya da klavyede atanmış bir aksiyon tuşu. The Reader bir kez basar; arkasındaki robot hareketi kayda geçer.",
               "Enter, or an action key assigned on the keyboard. The Reader presses it once; the robot activity behind it goes on the record.")
RK_SOZ = "sadece enter tusunun ya da klavyedeki bir atanmis aksiyon tusunun gucunu aksiyonun gucunu vurgulamak istedim"
def run_keyboard(kok, oturum_listesi, an, bugun_arac, toplama_hafta):
    vz = kok/"Bilinc/orkestra/23-VIZYON-VE-TALEPLER.md"
    n = satir_no(vz, re.escape(RK_SOZ))
    bas = an - datetime.timedelta(days=7)
    insan_bugun = sum(1 for o in oturum_listesi for t in o["insan"] if t.date() == an.date() and t <= an)
    insan_hafta = sum(1 for o in oturum_listesi for t in o["insan"] if bas <= t <= an)
    fis_hafta = sum(1 for g in (kok/"Robotlar").glob("*/kayit/*/gorev.txt") if (_dizin_ani(g.parent.name) or _mtime(g)) >= bas)
    return {"tanim": ("%s:%d" % (_rel(vz), n)) if n else None, "is_listesi": "$/Bilinc/orkestra/21-IS-LISTESI-24eyl.md:66",
            "tetik": {"kullanici": insan_hafta, "sef_fisi": fis_hafta, "zamanlayici": toplama_hafta, "webhook": None},
            "bugun": {"tus": insan_bugun, "arac_cagrisi": bugun_arac}}

# ——— ölçüm ——————————————————————————————————————————————————————————————————————————————————————
def olc(kok=KOK, dokum=DOKUM, an=None, gunluk=True, birlesmeler=None):
    an = an or datetime.datetime.now().replace(microsecond=0)
    ot = oturumlar(dokum, kok)
    tur = {o["id"]: (o["tur"], o["robot"]) for o in ot}
    aj = ajanlar(dokum, tur, an)
    rb, (liste_dosya, liste_an), liste = robotlar(kok, ot, aj, an, gunluk=gunluk, birlesmeler=birlesmeler)
    sis = sistemler(kok, liste)
    ar = araclar(kok)
    ka = kaynak_alanlari(kok)
    sahipler = collections.OrderedDict()
    for a in aj:
        sahipler.setdefault(a["sahip"], []).append(a)
    asistan = {s: rol_ozeti(v) for s, v in sahipler.items()}
    isaret = {}
    for o in ot:
        for uid, t in o["isaret"].items():
            isaret[uid] = min(isaret.get(uid, t), t)
    ins = insanlar(kok)
    nu = numarali(kok, isaret)
    tp = tepe(kok)
    adli = [r["id"] for r in rb if r["durum"] != "kurulmadi"]
    tanimli = {x["id"] for x in tp if x.get("tanim")} | {"reader-robot"}      # Recla'nın tanımı adlı satırında (00-SEF.md)
    tepe_ek = [TEPE_ROBOT[t] for t in TEPE if t in TEPE_ROBOT and t in tanimli and TEPE_ROBOT[t] not in adli]
    sayilan = adli + tepe_ek + [x["id"] for x in nu]
    wf = {p.parts[-1] + "@" + p.parts[-4] for p in dokum.glob("*/*/subagents/workflows/wf_*") if p.is_dir()}
    wf_sef = {w for w in wf if tur.get(w.split("@")[1], ("", None))[0] == "sef"}
    sef = [o for o in ot if o["tur"] == "sef"]
    # TAM SAYIM (26 Eyl, S10): görev robotları · GEO ordusu · araçlar ad ad · sistemler sınıf sınıf · ek kategoriler · The Run Keyboard
    mus = musteri_adlari(kok)
    gk = gorev_kosulari(dokum, kok, tur)
    gr, ordu, adsiz = gorev_robotlari(gk, mus, kok)
    gorev_ad = len(gr)
    gr, _ = tekrar_birlestir(gr)                     # K50: gerçek tekrarlar tek robot (N. TUR · sıra numaralı etiket serisi)
    at, at_gizli, bugun_arac, cagri, mcp_ham = arac_tam(dokum, mus, an)
    st = sistem_tam(kok, liste, mcp=mcp_ham, musteri=mus,
                    arac_sahipleri=list(dict.fromkeys(_arac_sahip(x["id"]) for x in ar)))
    ek = ek_kategoriler(kok, dokum, ot, sum(1 for x in gk if x["kaynak"] == "is_akisi" and x["ad"]), mus)
    hg = pathlib.Path(os.environ.get("RECLA_HAREKET_GUNLUK", str(pathlib.Path.home()/"Library/Logs/recla-hareket.log")))
    b7 = an - datetime.timedelta(days=7)
    toplama = sum(1 for x in (hg.read_text(encoding="utf-8", errors="replace").splitlines() if hg.is_file() else [])
                  if re.match(r"^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d ", x) and b7 <= datetime.datetime.strptime(x[:19], "%Y-%m-%d %H:%M:%S") <= an)
    rk = run_keyboard(kok, ot, an, bugun_arac, toplama)
    sayilan += ["ordu:" + x["id"] for x in ordu] + ["gorev:%04d" % i for i in range(1, len(gr) + 1)]
    say = {
        "insan": len(ins),
        # robot = sayilan_robot listesinin boyu: adlı robot (kurulu/kısmen/çalışıyor) + tepe robotu (adlılarda olmayan) + bilinen numaralı
        # robot; açıklanmamış yer (1-5) girmez. Aynı kimlik iki kez sayılırsa kapı DURUR (robot_sayimi_kapisi).
        "adli_robot": len(adli), "tepe_robot": len(tepe_ek), "numarali_robot": len(nu), "numarali_acik_yer": len(ACIKLANMAMIS),
        "ordu_robot": len(ordu), "gorev_robot": len(gr), "gorev_kosu": sum(x["kosu"] for x in gr), "gorev_ad": gorev_ad,
        "birlesen_grup": sum(1 for x in gr if x.get("birlesen")), "birlesen_tur": sum(1 for x in gr if x.get("kural") == "tur"),
        "birlesen_seri": sum(1 for x in gr if x.get("kural") == "seri"),
        "gorev_asistan": sum(x["asistan"] for x in gr) + sum(x["asistan"] for x in ordu),
        "ic_ice_asistan": sum(a["kosu"] for x in gr + ordu for a in x["alt"]), "adsiz_kosu": adsiz,
        "gorev_gizli_ad": sum(1 for x in gr if x["gizli"]),
        "robot": len(sayilan), "robot_ham": len(sayilan) + gorev_ad - len(gr), "robot_kurulmadi": sum(1 for r in rb if r["durum"] == "kurulmadi"),
        "robot_calisiyor": sum(1 for r in rb if r["durum"] == "calisiyor"),
        "asistan_rol": len({a["rol"] for a in aj}), "asistan_kosu": len(aj),
        "reader_rol": len({a["rol"] for a in aj if a["sahip"] == "reader"}), "reader_kosu": sum(1 for a in aj if a["sahip"] == "reader"),
        "is_akisi": len(wf), "is_akisi_sef": len(wf_sef),
        "oturum": len(ot), "sef_oturumu": len(sef), "isci_oturumu": sum(1 for o in ot if o["tur"] == "isci"),
        "robot_oturumu": sum(1 for o in ot if o["tur"] == "robot"),
        "robot_kayit": len(_kosu_kayitlari(kok)),
        "sistem": sum(len(x["satir"]) for x in st), "sistem_durumlu": sum(1 for x in sis if x["sayilir"]),
        "arac_tam": len(at) + at_gizli, "arac_gizli": at_gizli, "arac_cagrisi": cagri, "arac": len(ar), "arac_sahip": len({_arac_sahip(x["id"]) for x in ar}),
        "kaynak_kayit": sum(x["kayit"] for x in ka),
    }
    veri = {
        "surum": SURUM, "an": iso(an),
        "sayilar": say,
        "katman": list(KATMAN),
        "insanlar": ins,
        "tepe": tp,
        "sayilan_robot": sayilan,
        "numarali": nu,
        "numarali_acik_yer": [dict(x) for x in ACIKLANMAMIS],
        "reader": reader(ot, an),
        "reader_robot": {"sef_oturumu": len(sef), "ilk": iso(min((o["ilk"] for o in sef if o["ilk"]), default=None)),
                         "son": iso(max((o["son"] for o in sef if o["son"]), default=None)), "is_akisi": len(wf_sef)},
        "robotlar": rb,
        "asistan": asistan,
        "oturum": {"sef": len(sef), "isci": say["isci_oturumu"], "robot": say["robot_oturumu"],
                   "robot_sahibi": dict(collections.Counter(o["robot"] or "bilinmiyor" for o in ot if o["tur"] == "robot"))},
        "n8n_liste": {"dosya": liste_dosya, "an": liste_an},
        "n8n_kopru": n8n_kopru(liste),
        "sistemler": sis,
        "araclar": ar,
        "kaynak_alanlari": ka,
        "gorev_robotlari": gr, "ordu": ordu, "okunamayan": okunamayan_hesaplar(),
        "arac_tam": at, "sistem_tam": st, "ek": ek, "run_keyboard": rk,
    }
    kapi(veri, _gizli_metinler(dokum), mus)
    return veri

def kaynak_suz_veri(v, musteri=None):
    """Kayıtlı ölçüme kaynak adı kuralı (yerinde): görev/ordu adında ad kalkar (gizli sayacı artar) · adı kaynak taşıyan araç satırı
    listeden düşer, "adı gizli" sayısına girer (toplam araç aynı; sayfanın kendi kuralı) · sistem adında suz() ne yapıyorsa o."""
    rx, oz = _kaynak_ad(), {"gorev": 0, "arac": 0, "sistem": 0}
    musteri = musteri_adlari() if musteri is None else musteri
    for x in (v.get("gorev_robotlari") or []) + (v.get("ordu") or []):
        for a in [x] + list(x.get("alt") or []):
            if isinstance(a.get("ad"), str) and rx.search(a["ad"]):
                a["ad"], k = kaynaksiz(a["ad"])
                if isinstance(a.get("gizli"), int):
                    a["gizli"] += k
                oz["gorev"] += 1
    at = [x for x in v.get("arac_tam") or [] if not rx.search(x["ad"])]
    oz["arac"] = len(v.get("arac_tam") or []) - len(at)
    v["arac_tam"] = at
    for s in v.get("sistem_tam") or []:
        for x in s["satir"]:
            if rx.search(x["ad"]):
                x["ad"] = suz(x["ad"], musteri, tanitici=True)[0]
                oz["sistem"] += 1
    say = v["sayilar"]
    say["arac_gizli"] += oz["arac"]
    say["gorev_gizli_ad"] = sum(1 for x in v.get("gorev_robotlari") or [] if x.get("gizli"))
    if rx.search(json.dumps({k: v.get(k) for k in AD_BOLUMU}, ensure_ascii=False)):
        raise EnvanterDurdu("kaynak adı kapısı: süzgeçten sonra yayın bölümünde kaynak adı kaldı. YAZILMADI")
    return oz

def _arac_sahip(aid):
    return next(s for i, _, s, *_ in ARAC if i == aid)


# ——— kapı: JSON'a yalnız sayı, zaman, sabit sözlük kimliği ve sözlük metni girer ————————————————————————————
_ISO = re.compile(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$")
_KIMLIK = re.compile(r"^[a-z0-9][a-z0-9_:./@-]*$")
# Yasak biçimler: e-posta · kullanıcı adı (@tanıtıcı) · mutlak yol · adres · jeton izi.
_YASAK = re.compile(r"[\w.+-]+@[\w-]+\.[a-z]{2,}|(?<![\w.])@[A-Za-z0-9_.]{3,}|/Users/|/private/|https?://|www\.|eyJ[A-Za-z0-9_-]{20}"
                    r"|sk-[A-Za-z0-9]{8}", re.I)

def _sozluk_metinleri():
    s = set()
    for t in ROL.values():
        s |= {t[0], t[1], t[2], t[3]}
    for t in ROBOT_METIN.values():
        s |= set(t)
    for t in list(DURUM.values()) + [YOK, SERBEST, ROBOT_METIN_YOK]:
        s |= set(t)
    return s

_UNVANLI_AD = re.compile(r"([A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,})\s+(?:Hanım|Hanim|Bey|Hoca)(?![a-zçğıöşüA-ZÇĞİÖŞÜ])")   # "Recla Beyni" → ad "Recla" sanılıp her JSON duruyordu
def _gizli_metinler(dokum):
    """Ajan açıklamaları: JSON'da hiçbirinin geçmemesi gerekir (kişi/müşteri adı taşıyabilirler). İki biçimde aranır: açıklamanın
    tamamı (en az iki sözcük, 10 harf; tek sözcüklü iş akışı etiketi "kurulum" gibi sözlük kimliğiyle çakışır) ve açıklamadaki
    unvanlı ad ("<Ad> Hanım/Bey/Hoca" → "<Ad>")."""
    g = set()
    for m in dokum.glob("*/*/subagents/**/*.meta.json"):
        try:
            d = json.loads(m.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        a = d.get("description") or ""
        if len(a) >= 10 and len(a.split()) >= 2:
            g.add(a)
        g |= {x.group(1) for x in _UNVANLI_AD.finditer(a)}
    return g

AD_BOLUMU = ("gorev_robotlari", "ordu", "arac_tam", "sistem_tam", "ek", "run_keyboard", "okunamayan")

def ad_kapisi(veri, musteri=None):
    """GÖREV/ARAÇ/SİSTEM ADI KAPISI (K1: adlar yayında). Her ad süzgecin sabit noktası (yol, sır, e-posta, müşteri adı, kaynağın özel
    adı, yayına çıkmayan sözcük süzülmemişse DURUR) · aynı görev adı iki ayrı robot DURUR (aynı ad = tek robot + asistan) · sayılar
    tamsayı, zamanlar ISO."""
    musteri = musteri_adlari() if musteri is None else musteri
    gor = set()
    for x in (veri.get("gorev_robotlari") or []) + (veri.get("ordu") or []):
        for alan, tip in (("kosu", int), ("asistan", int)):
            if type(x.get(alan)) is not tip or x[alan] < 0:
                raise EnvanterDurdu("ad kapısı: %s sayı değil. YAZILMADI" % alan)
        for t in (x.get("ilk"), x.get("son")):
            if t is not None and not _ISO.match(str(t)):
                raise EnvanterDurdu("ad kapısı: zaman biçimi dışı. YAZILMADI")
        for a in [x] + list(x.get("alt") or []):
            if "ad" in a and suz(a["ad"], musteri)[0] != a["ad"]:
                raise EnvanterDurdu("ad kapısı: yayındaki ad süzülmemiş (yol · sır · e-posta · iş ortağı adı · yasak sözcük): %r. YAZILMADI" % a["ad"][:40])
        if "ad" in x:
            ka = katla(x["ad"])
            if ka in gor:
                raise EnvanterDurdu("ad kapısı: aynı görev adı iki ayrı robot (%r); aynı görevin koşusu asistan robot olmalı. YAZILMADI" % x["ad"][:40])
            gor.add(ka)
    for x in veri.get("arac_tam") or []:
        if suz(x["ad"], musteri, tanitici=True)[0] != x["ad"]:
            raise EnvanterDurdu("ad kapısı: araç adı süzülmemiş: %r. YAZILMADI" % x["ad"][:40])
    for s in veri.get("sistem_tam") or []:
        for x in s["satir"]:
            if suz(x["ad"], musteri, tanitici=True)[0] != x["ad"]:
                raise EnvanterDurdu("ad kapısı: sistem adı süzülmemiş: %r. YAZILMADI" % x["ad"][:40])
    y = _YASAK.search(json.dumps({k: veri.get(k) for k in AD_BOLUMU}, ensure_ascii=False))
    if y:
        raise EnvanterDurdu("ad kapısı: yasak biçim (e-posta · yol · adres · jeton): %r. YAZILMADI" % y.group(0)[:40])
    return True

def kapi(veri, gizli=(), musteri=None):
    """YAPI + METİN kapısı. Her dizge: ISO zaman · kimlik (küçük harf, boşluksuz) · dosya:satır kanıtı · sabit sözlük metni ·
    günlük okuyucusunun sabit sözlüğünden gelen iş türü. Yasak: e-posta, mutlak yol, adres, jeton biçimi; açıklama/başlık metni.
    Yayındaki adlar (AD_BOLUMU) ayrı kapıdan: ad_kapisi()."""
    sira_kapisi(veri)
    ad_kapisi(veri, musteri)
    veri = {k: v for k, v in veri.items() if k not in AD_BOLUMU}
    metin = json.dumps(veri, ensure_ascii=False)
    for g in gizli:
        if g in metin:
            raise EnvanterDurdu("ajan açıklaması JSON'a girecekti (%d harf). YAZILMADI" % len(g))
    y = _YASAK.search(metin)
    if y:
        raise EnvanterDurdu("JSON'da yasak biçim (e-posta · mutlak yol · adres · jeton): %r. YAZILMADI" % y.group(0)[:40])
    izinli = _sozluk_metinleri()
    def gez(x, anahtar=""):
        if isinstance(x, dict):
            for k, v in x.items():
                gez(v, k)
        elif isinstance(x, list):
            for v in x:
                gez(v, anahtar)
        elif isinstance(x, str):
            if _ISO.match(x) or _KIMLIK.match(x) or x in izinli:
                return
            if anahtar == "iz" and re.match(r"^[0-9A-Za-z]{8,26}$", x):
                return
            if anahtar == "log" and re.match(r"^/robots(?:/[a-z-]+)*$", x):
                return
            if anahtar in ("tanim", "dosya", "kaynak") and re.match(r"^[$~]?[\w$ ./()-]+(:\d+)?$|^canlı n8n listesi|^~/\.claude/settings\.json", x):
                return
            if anahtar in ("olctu", "ogrendi", "sonraki", "not", "birim"):
                if not re.search(r"[<>{}]", x) and len(x) <= 160:
                    return
            raise EnvanterDurdu("sözlük dışı dizge (%s): %r. YAZILMADI" % (anahtar, x[:60]))
    gez(veri)
    return True


# ——— sınama: kırmızı (DURMALI / SAYMAMALI) + yeşil (GEÇMELİ), geçici kopyada ——————————————————————————————————
def _sahte_dunya(kok, dokum, ad_aciklamasi):
    """Geçici ölçüm kökü: KIMLIK.md'li bir robot (alfa), KIMLIK.md'siz bir klasör (beta, kayıtları var), şefin tanım dosyası, bir kaynak
    alanı; döküm kökü: bir şef oturumu (bir insan mesajı), üç asistan koşusu (biri kişi adı taşıyan açıklamayla, biri onun açtığı
    derinlik 2 ajan, biri iş akışında denetim adımı)."""
    for yol, icerik in [("Robotlar/alfa/KIMLIK.md", "# Alfa\n`01M080C5`\n"), ("Robotlar/beta/notlar.md", "kimliksiz\n"),
                        (MUSTERI_DEFTER, 'print(\'{"kart": []}\')\n'),       # müşteri defteri: kartsız sahte dünya
                        ("Bilinc/orkestra/00-SEF.md", "# Orkestra Şefi\n`01M0YYWE`\n"),
                        ("Bilinc/orkestra/01-DURUM.md", "# durum\n- kullanıcı: \"ikisinin birlesimi 1 adet robot ediyor\" · "
                         "\"Reader Robot dan hemen sonra One Key Robotu gelir\"\n- kullanıcı: \"" + TEPE_SOZ + "\"\n"),
                        ("Bilinc/kartlar/strategic-marketing/a.md", "kart\n"),
                        ("Bilinc/recla/gorsel-plan-24eyl/00-OKUMA.md", "# okuma\n## Kullanıcının açıklaması · KEY / KEYBOARD\nsöz\n(SJ9l98kf · XJUqWH34)\n"),
                        ("Bilinc/recla/marka/KARAR-logo-pil.md",
                         "# logo\nKarar dış gözle verildi: OULS5Fpu:60-63.\n"
                         "**Dış göz = 6. Robot (25 Sep 2026 19:42):** kullanıcı: \"bu @deneme_kisi un ismi de 6. Robot\"\n")]:
        p = kok/yol
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(icerik, encoding="utf-8")
    for r in ("alfa", "beta"):
        (kok/"Robotlar"/r/"kayit"/"20260925-101010").mkdir(parents=True, exist_ok=True)
    o = dokum/"-proje"/"oturum-1"
    (o/"subagents"/"workflows"/"wf_1").mkdir(parents=True, exist_ok=True)
    zaman_ = "2026-09-25T07:00:00.000Z"
    (dokum/"-proje"/"oturum-1.jsonl").write_text("\n".join(json.dumps(x, ensure_ascii=False) for x in [
        {"type": "custom-title", "customTitle": "Recla - sınama"},
        {"type": "user", "timestamp": zaman_, "origin": {"kind": "human"}, "message": {"role": "user", "content": "Recla Move"}},
        {"type": "user", "timestamp": "2026-09-25T08:00:00.000Z", "origin": {"kind": "human"},
         "message": {"role": "user", "content": "bu @deneme_kisi un ismi de 6. Robot"}},
        {"type": "assistant", "timestamp": zaman_, "message": {"stop_reason": "end_turn", "content": [{"type": "text", "text": "tamam"}]}},
    ]) + "\n", encoding="utf-8")
    bitti = json.dumps({"type": "assistant", "timestamp": zaman_, "message": {"stop_reason": "end_turn", "content": [{"type": "text", "text": "."}]}})
    ilk = json.dumps({"type": "user", "timestamp": zaman_, "message": {"role": "user", "content": "görev"}})
    for aid, meta, yer in [("a1", {"agentType": "general-purpose", "description": ad_aciklamasi, "spawnDepth": 1}, o/"subagents"),
                           ("a2", {"agentType": "Explore", "description": "Kaynak arama", "spawnDepth": 2, "parentAgentId": "a1"}, o/"subagents"),
                           ("a3", {"agentType": "workflow-subagent", "description": "denetle", "workflowPhase": "Denetim", "spawnDepth": 1},
                            o/"subagents"/"workflows"/"wf_1")]:
        (yer/("agent-%s.meta.json" % aid)).write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
        (yer/("agent-%s.jsonl" % aid)).write_text(ilk + "\n" + bitti + "\n", encoding="utf-8")
    # paralel iki koşu, aynı görev adı: ikincisi birincisi bitmeden başlar → aynı robotun asistan robotu (iki robot DEĞİL)
    for aid, t0, t1 in (("a4", "2026-09-25T07:00:00.000Z", "2026-09-25T07:30:00.000Z"), ("a5", "2026-09-25T07:10:00.000Z", "2026-09-25T07:20:00.000Z")):
        (o/"subagents"/("agent-%s.meta.json" % aid)).write_text(json.dumps({"agentType": "general-purpose", "description": "Paralel iş", "spawnDepth": 1}), encoding="utf-8")
        (o/"subagents"/("agent-%s.jsonl" % aid)).write_text(json.dumps({"type": "user", "timestamp": t0, "message": {"role": "user", "content": "g"}}) + "\n" +
            json.dumps({"type": "assistant", "timestamp": t1, "message": {"stop_reason": "end_turn", "content": [{"type": "text", "text": "."}]}}) + "\n", encoding="utf-8")
    (o/"subagents"/"workflows"/"wf_1"/"journal.jsonl").write_text(
        json.dumps({"type": "started", "agentId": "a3"}) + "\n" + json.dumps({"type": "result", "agentId": "a3"}) + "\n", encoding="utf-8")

def sina():
    import tempfile
    kirmizi = yesil = 0
    # Sınama gerçek müşteri kaydını okumaz: sahte dünyanın müşterisi yok. 27 Eyl: diskteki müşteri kaydı (git dışı) kapıda depodaki
    # /<müşteri>/hareket.json yönlendirmesini gizletiyor, ölçüm gizlemiyordu → sınama gerçek hatadan önce duruyordu.
    _kapi = globals()["kapi"]
    def kapi(veri, gizli=(), musteri=None):
        return _kapi(veri, gizli, frozenset() if musteri is None else musteri)
    ad = "Deneme Kişisi Hanım mail taslağı"                    # kişi adı taşıyan açıklama (uydurma ad; gerçek kayıttan değil)
    an = datetime.datetime(2026, 9, 25, 12, 0, 0)
    with tempfile.TemporaryDirectory(prefix="recla-envanter-sina-") as g:
        kok, dokum = pathlib.Path(g)/"kok", pathlib.Path(g)/"dokum"
        _sahte_dunya(kok, dokum, ad)
        os.environ["RECLA_HAREKET_GUNLUK"] = str(pathlib.Path(g)/"yok.log")
        v = olc(kok=kok, dokum=dokum, an=an, gunluk=False, birlesmeler=[])
        metin = json.dumps(v, ensure_ascii=False)
        ids = [r["id"] for r in v["robotlar"]]
        # K1 · KIMLIK.md'siz klasör (beta) robot sayılmaz; KIMLIK.md'li (alfa) sayılır
        assert "beta" not in ids and "alfa" in ids, ids
        kirmizi += 1
        # K2 · kişi adı taşıyan açıklama JSON'a girmez; koşu rolüyle sayılır (yazım ajanı)
        assert "Deneme" not in metin and "Kişisi" not in metin and "Hanım" not in metin, "açıklama sızdı"
        roller = {x["rol"]: x for x in v["asistan"]["reader"]}
        assert roller["yazar"]["kosu"] == 1 and roller["denetci"]["kosu"] == 1, roller
        # görev robotu: kişi adlı açıklama süzgeçten "████ mail taslağı" olarak yayında; ad JSON'da, kişi adı değil
        gor = {x["ad"]: x for x in v["gorev_robotlari"]}
        assert "████ mail taslağı" in gor and "denetle" in gor, sorted(gor)
        kirmizi += 1
        # K3 · derinlik 2 ajan üst rolün altında: "yazım ajanının asistan robotu"
        assert [(y["rol"], y["kosu"]) for y in roller["yazar"]["alt"]] == [("olcucu", 1)], roller["yazar"]
        yesil += 1
        # K4 · kapı: açıklama bir yoldan JSON'a girerse DURUR (kırık sınıflayıcı benzetimi)
        bozuk = json.loads(metin)
        bozuk["robotlar"][0]["olctu"] = [ad, ad]
        try:
            kapi(bozuk, _gizli_metinler(dokum))
            raise AssertionError("kapı açıklamayı geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # K5 · kapı: yalnız unvanlı ad ("Kişisi Hanım" → "Kişisi") girerse de DURUR
        bozuk = json.loads(metin)
        bozuk["robotlar"][0]["olctu"] = ["Kişisi ile görüşüldü", "met Kişisi"]
        try:
            kapi(bozuk, _gizli_metinler(dokum))
            raise AssertionError("kapı unvanlı adı geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # K6 · kapı: e-posta ya da mutlak yol girerse DURUR
        for kotu in ("ornek@ornek.test", "/Users/biri/gizli.txt"):
            bozuk = json.loads(metin)
            bozuk["robotlar"][0]["olctu"] = [kotu, kotu]
            try:
                kapi(bozuk)
                raise AssertionError("kapı %r geçirdi" % kotu)
            except EnvanterDurdu:
                kirmizi += 1
        # K7 · kapı: sözlük dışı kimlik alanı (serbest metin) DURUR
        bozuk = json.loads(metin)
        bozuk["robotlar"][0]["durum"] = "Kendi kendine karar verdi"
        try:
            kapi(bozuk)
            raise AssertionError("kapı serbest metni geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # Y · temiz ölçüm kapıdan geçer; şef oturumu ve The Reader sayılır
        assert kapi(v, _gizli_metinler(dokum)) and v["sayilar"]["sef_oturumu"] == 1 and v["reader"]["toplam"]["mesaj"] == 2
        yesil += 1
        # K9 · katman 0'da yalnız The Reader (insan 1); 6. Robot numaralı robot, robot sayısına girer; 1-5 girmez; kullanıcı adı JSON'da 0
        s_ = v["sayilar"]
        assert s_["insan"] == 1 and s_["numarali_robot"] == 1 and s_["numarali_acik_yer"] == 1, s_
        assert s_["tepe_robot"] == 2 and s_["robot"] == s_["adli_robot"] + 2 + 1 + s_["ordu_robot"] + s_["gorev_robot"], s_
        assert v["sayilan_robot"].count("reader-claude") == 1 and "the-reader" in v["sayilan_robot"] and "one-key" in v["sayilan_robot"], v["sayilan_robot"]
        assert [x["id"] for x in v["tepe"]] == TEPE and all(x["tanim"] for x in v["tepe"] if x["id"] in ("run-keyboard", "one-key")), v["tepe"]
        r6 = [x for x in v["numarali"] if x["id"] == "robot-6"][0]
        assert r6["katki"] == "2026-09-25T19:42:00" and r6["mesaj"] and "OULS5Fpu" in r6["iz"], r6
        assert "deneme_kisi" not in metin, "kullanıcı adı JSON'a girdi"
        bozuk = json.loads(metin)
        bozuk["numarali"][-1]["tanim"] = "@deneme_kisi"
        try:
            kapi(bozuk)
            raise AssertionError("kapı @kullanıcı adını geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # K10 · SIRA: 6. Robot katman 0'a girerse DURUR
        bozuk = json.loads(metin)
        bozuk["insanlar"].append(dict(bozuk["numarali"][0]))
        try:
            kapi(bozuk)
            raise AssertionError("kapı 6. Robot'u katman 0'da geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # K13 · SAYIM: aynı kimlik iki kez sayılırsa (Recla hem tepede hem adlı robotlarda) DURUR; sayı listeden saparsa DURUR
        bozuk = json.loads(metin)
        bozuk["sayilan_robot"].append("reader-claude"); bozuk["sayilar"]["robot"] += 1; bozuk["sayilar"]["tepe_robot"] += 1
        try:
            kapi(bozuk)
            raise AssertionError("kapı çift sayımı geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        bozuk = json.loads(metin)
        bozuk["sayilar"]["robot"] += 1
        try:
            kapi(bozuk)
            raise AssertionError("kapı listeden sapan robot sayısını geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # K11 · SIRA: bir robot The Reader'ın önüne geçerse (tepe sırası bozulursa) ya da numaralı robotlar araçlardan önce durursa DURUR
        for bozuk_k in (["adli-robot"] + [x for x in KATMAN if x != "adli-robot"],
                        [x for x in KATMAN if x != "numarali"][:8] + ["numarali"] + [x for x in KATMAN if x != "numarali"][8:]):
            bozuk = json.loads(metin)
            bozuk["katman"] = bozuk_k
            try:
                kapi(bozuk)
                raise AssertionError("kapı bozuk sırayı geçirdi: %r" % bozuk_k)
            except EnvanterDurdu:
                kirmizi += 1
        # K8 · sayfa bölümü: aynı veriden basılan HTML'de açıklama yok, rol adı var
        sys.path.insert(0, str(KUR))
        import kur_kadro
        html = kur_kadro.sina_html(v)
        assert "Deneme" not in html and "Hanım" not in html and "deneme_kisi" not in html, "sayfaya açıklama ya da kullanıcı adı düştü"
        assert "Yazım ajanı" in html and "Recla'nın asistan robotu" in html, "rol adı basılmadı"
        assert "6. Robot" in html and "1–5. Robot · zamanla açıklanacak" in html and "The Reader · The Run Keyboard" in html, "tepe ya da numaralı robotlar basılmadı"
        assert "One Key Robotu" in html and "“%s”" % kur_kadro.TEPE_SOZ_GIZLI in html, "One Key Robotu basılmadı"
        assert ("tanım bekleniyor" not in html and "definition pending" not in html and "One Key System" in html
                and "yazıp Enter" in html), "One Key Robotu basılmadı ya da tepe tanımı boş"
        kirmizi += 1
        # Y · TAM SAYIM: tekil görev = "<görev> robotu"; paralel koşu = asistan robotu (aynı ad iki robot değil); iç içe = açanın asistanı
        par = gor["Paralel iş"]
        assert par["kosu"] == 2 and par["asistan"] == 1 and list(gor).count("Paralel iş") == 1, par
        assert gor["████ mail taslağı"]["alt"] == [{"ad": "Kaynak arama", "kosu": 1}] and "Kaynak arama" not in gor, gor["████ mail taslağı"]
        assert "Paralel iş robotu" in html and html.count('data-r="gorev"') == s_["gorev_robot"], "görev robotu satırı sayısı JSON'dan sapıyor"
        yesil += 1
        # K16 · ELLE YAZILMIŞ SAYI: görev robotu sayısı listeden saparsa DURUR
        bozuk = json.loads(metin)
        bozuk["sayilar"]["gorev_robot"] += 1; bozuk["sayilar"]["robot"] += 1; bozuk["sayilan_robot"].append("gorev:9999")
        try:
            kapi(bozuk)
            raise AssertionError("kapı elle yazılmış görev robotu sayısını geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # K17 · AYNI GÖREV ADI İKİ AYRI ROBOT DURUR (asistan olmalı)
        bozuk = json.loads(metin)
        bozuk["gorev_robotlari"].append(dict(bozuk["gorev_robotlari"][0]))
        bozuk["sayilar"]["gorev_robot"] += 1; bozuk["sayilar"]["robot"] += 1; bozuk["sayilan_robot"].append("gorev:9999")
        try:
            kapi(bozuk)
            raise AssertionError("kapı aynı adlı iki robotu geçirdi")
        except EnvanterDurdu:
            kirmizi += 1
        # K18 · GÖREV ADINDA YOL / E-POSTA / MÜŞTERİ ADI süzülmemişse DURUR (iç içe asistanın adı dahil)
        for alan, kotu, mus_ in (("ad", "tools/kur/gizli.py düzelt", None), ("ad", "/Users/biri/x.md oku", None),
                                 ("ad", "ornek@ornek.test taslak", None), ("ad", "Denememusteri portalı", frozenset({"denememusteri"})),
                                 ("alt", "tools/kur/gizli.py", None)):
            bozuk = json.loads(metin)
            if alan == "alt":
                bozuk["gorev_robotlari"][0]["alt"] = [{"ad": kotu, "kosu": 1}]
            else:
                bozuk["gorev_robotlari"][0]["ad"] = kotu
            try:
                kapi(bozuk, (), mus_)
                raise AssertionError("kapı süzülmemiş adı geçirdi: %r" % kotu)
            except EnvanterDurdu:
                kirmizi += 1
        # Y · süzgeç: aynı ad süzgeçten geçince yayına çıkar (sabit nokta), yol ve müşteri adı ████ olur
        assert suz("tools/kur/gizli.py düzelt")[0] == "████ düzelt" and suz("Denememusteri portalı", frozenset({"denememusteri"}))[0] == "████ portalı"
        assert suz("çürüt:denememusteri-teklif", frozenset({"denememusteri"}))[0] == "çürüt:████-teklif" and suz("ghp_ABCDEF123456 kur")[0] == "████ kur"
        yesil += 1
        # K20 · öz-denetim 12 2. koşu (Robotlar/site/kayit/20260926-183336): sayfa "sha ve PR numarası düşer, iç dosya adı ████" diyor;
        # salt rakamlı sha, boşluksuz PR ve uzantısız iç dosya adı yayındaydı. Kırmızı: üçü de düşer; yeşil: görev türü ve tur no kalır.
        for ham, yasak in (("ÖZ-DENETİM · head 9025994 · magician", "9025994"), ("origin/main 6346334 · a4a5090", "6346334"),
                           ("ÖZ-DENETİM 4. TUR. Bu koşunun adı PR60-oz-denetim-4; tek koşu", "PR60"),
                           ("koşu adı pr59-oz-denetim-5 · dal x", "pr59"), ("ÖZ-DENETİM · PR #36 · portal", "36")):
            k = kirp(ham)
            assert yasak not in k and "koşunun adı" not in k and "koşu adı" not in k, (ham, k)
            kirmizi += 1
        gv = frozenset({"12-magician-standardi", "ilk-musteri-yerlesim", "sunum-yatirimci-v2"})
        for ham, bek in (("12-MAGICIAN-STANDARDI §2 satır 12.", "████ §2 satır 12."), ("kur:ILK-MUSTERI", "kur:████"),
                         ("Dosyalar: SUNUM-yatirim…", "Dosyalar: ████")):
            assert suz(ham, govde=gv)[0] == bek, (ham, suz(ham, govde=gv))
            kirmizi += 1
        assert suz("ÖZ-DENETİM 3. TUR · dal robots-canli", govde=gv | {"oz-denetim"})[0] == "ÖZ-DENETİM 3. TUR · dal robots-canli"
        assert kirp("ÖZ-DENETİM 12. TUR · magician standardı 12. satır") == "ÖZ-DENETİM 12. TUR · magician standardı 12. satır"
        # öz-denetim 12 3. koşu C1-C2 (Robotlar/site/kayit/20260926-234859): sha düşünce "= +" artığı; "17:2x" saat biçimi düşmüyordu
        for ham, bek in (("dal x-7-24 · = a4a5090 + merge · son", "dal x-7-24 · + merge · son"), ("TEK MAİLDE · 17:2x", "TEK MAİLDE")):
            assert kirp(ham) == bek, (ham, kirp(ham))
            kirmizi += 1
        assert kirp("yazılı anlaşma + kurulum = tek mail") == "yazılı anlaşma + kurulum = tek mail"   # yerindeki + ve = kalır
        yesil += 1
        # asılı noktalama: parantez düşünce iki nokta ile nokta yan yana kalmaz (26 Eyl 23:18 ölçümü 2 ad: "bulgu:." · "uyguladı:.")
        for ham, bek in (("8 engel-değil bulgu (a · b):. Bu tur", "8 engel-değil bulgu. Bu tur"), ("İşçi altısını uyguladı (x):.", "İşçi altısını uyguladı.")):
            assert kirp(ham) == bek, (ham, kirp(ham))
            kirmizi += 1
        assert suz("12-MAGICIAN-STANDARDI.md oku", govde=gv)[0].endswith(" oku") and "MAGICIAN" not in suz("12-MAGICIAN-STANDARDI.md oku", govde=gv)[0]
        # yarım sözcük kalmaz: 140 kesmesi sözcük sınırında, "…" görünür
        assert kes("aaa bbb ccc", 6) == "aaa…" and kes("kısa", 10) == "kısa"
        yesil += 1
        # K21 · n8n canlı listesi ad 64'te keser (Robotlar/motor/n8n_araci.py:122): kesik ad "…" ile, aynı görünenler "k/n" ile ayrılır
        uzun = ("Recla - Deneme Akışı (recla.app/deneme → kayıt → bildirim → onay e-postası")[:N8N_AD_KESIM]
        st = sistem_tam(kok=kok, liste=[(uzun, True), (uzun, False), ("Recla - Kısa", False)], ev=pathlib.Path(g)/"ev")
        n8 = next(x["satir"] for x in st if x["sinif"] == "n8n")
        adlar = [x["ad"] for x in n8]
        assert len(adlar) == 3 and len(set(adlar)) == 3, adlar
        assert adlar[0].endswith("… · 1/2") and adlar[1].endswith("… · 2/2") and adlar[2] == "Recla - Kısa", adlar
        kirmizi += 1
        # K22 · yönlendirme satırı yalnız ████ olmaz: yol parametresi ("/ret/:token") "…" basılır (öz-denetim 12 2. koşu HATA 5)
        rw_ = [x["ad"] for x in next(x["satir"] for x in st if x["sinif"] == "rewrite")]
        assert all(a_.strip("█ ") for a_ in rw_) and "/ret/…" in rw_ and not any(":" in a_ for a_ in rw_), rw_
        kirmizi += 1
        # K24 · öz-denetim 12 4. koşu (Robotlar/site/kayit/20260927-000719): D5 UUID 3 satırda · D4 oturum kimliği 7 adda · HATA 5'in
        # 5'incisi "00-KAMPUS-KUR.py" bütün ████ · D1 "robotu" eki noktalamaya yapışık (136 satır) · D2 sayaç "#2" kaynağın "#63"üyle
        # aynı yazım · D3 93 canlı satır ↔ ölçülen akışlar köprüsü. Kırmızı: hepsi düzelmiş biçimde; yeşil: sıradan ad değişmez.
        uu = "87f2c476-33d3-4d36-b762-c5aac20c7db6"
        for ham, tan, bek in (("mcp__%s__send_message" % uu, True, "mcp__████__send_message"), (uu, True, "████"),
                              ("Konuşma okuyucu 58ef019e-1", False, "Konuşma okuyucu ████"), ("denetçi head=2bb3e49,", False, "denetçi ████")):
            assert suz(ham, tanitici=tan)[0] == bek, (ham, suz(ham, tanitici=tan))
            kirmizi += 1
        for ham in ("ÖZ-DENETİM 4. TUR · dal robots-canli", "deadbeef kur", "denetçi:#63", "mcp__claude_ai_Gmail__search_threads"):
            assert suz(ham, tanitici=ham.startswith("mcp__"))[0] == ham, (ham, suz(ham))
        (kok/"Masters").mkdir(exist_ok=True)
        (kok/"Masters"/"00-KAMPUS-KUR.py").write_text("#\n", encoding="utf-8")
        st2 = sistem_tam(kok=kok, liste=[], ev=pathlib.Path(g)/"ev")
        ma = [x["ad"] for x in next(x["satir"] for x in st2 if x["sinif"] == "masters")]
        assert "00-████-KUR.py" in ma and GIZLI not in ma, ma
        kirmizi += 1
        st3 = sistem_tam(kok=kok, liste=[], ev=pathlib.Path(g)/"ev", mcp=[uu, "terminal"])
        mc = [x["ad"] for x in next(x["satir"] for x in st3 if x["sinif"] == "mcp")]
        assert mc == [GIZLI, "terminal"], mc                  # UUID'li sunucu sayıdan düşmez, adı ████
        kirmizi += 1
        for ham, bek in (("ÖZ-DENETİM · /robots · 14. koşu.", "ÖZ-DENETİM · /robots · 14. koşu robotu"), ("uzun ad burada…", "uzun ad burada (…) robotu"),
                         ("inşa:robot", "inşa:robot robotu"), ("Konuşma okuyucu ████ · 2/7", "Konuşma okuyucu ████ robotu · 2/7")):
            assert kur_kadro._robot_ad(ham) == bek, (ham, kur_kadro._robot_ad(ham))
            kirmizi += 1
        assert kur_kadro._robot_ad("Kaynak izi robotu") == "Kaynak izi robotu" and kur_kadro._robot_ad("Site robotu · 1/2") == "Site robotu · 1/2"
        kp_ = n8n_kopru([("Recla - Tamamen Uydurma Deneme Akışı", True), ("Recla - Uydurma sinama", False)])
        assert (kp_["canli"], kp_["esli"], kp_["sinama"], kp_["essiz"], kp_["essiz_acik"]) == (2, 0, 1, 1, 1), kp_
        kirmizi += 1
        yesil += 1
        # K19 · BÜYÜK SÖZ: "empire" sayfaya düşerse DURUR (The Run Keyboard madde 5)
        try:
            kur_kadro.kadro_kapisi("<p>One Key Robot built an empire</p>", [], [])
            raise AssertionError("kadro_kapisi büyük sözü geçirdi")
        except kur_kadro.KadroDurdu:
            kirmizi += 1
        # K12 · basılı sayfada SIRA: temiz basım geçer; bir robot The Reader'ın önüne konursa, tepe kartlarının arasına bir satır girerse
        # ya da 6. Robot araçlardan önce basılırsa hiyerarsi_kapisi DURUR
        h = kur_kadro.sina_html(v, ham=True)
        assert kur_kadro.hiyerarsi_kapisi(h)
        yesil += 1
        ilk = h.index('data-tepe="1"')
        bas_ = h.rindex("<div", 0, ilk)
        araya = h.index('data-tepe="3"')
        araya = h.rindex("<div", 0, araya)
        r6_bas = h.index('data-numarali="robot-6"')
        r6_bas = h.rindex("<div", 0, r6_bas)
        r6_son = h.index("</div>", h.index("</p>", r6_bas)) + len("</div>")
        # K15 · ROZET: 375 px'te taşan uzun rozet DURUR (26 Eyl: "23 · 16 açık · 4 kapalı · 3 yalnız depoda, canlı listede yok")
        assert kur_kadro.rozet_kapisi(h, {})
        yesil += 1
        try:
            kur_kadro.rozet_kapisi('<span class="rozet"><span data-i18n="k1">23 · 16 açık · 4 kapalı · 3 yalnız depoda</span></span>', {})
            raise AssertionError("rozet_kapisi uzun rozeti geçirdi")
        except kur_kadro.KadroDurdu:
            kirmizi += 1
        # K14 · SAYFA düzeyi (hero dahil): tepeden önce kaynak alanı ya da robot adı DURUR; adsız hero geçer
        assert kur_kadro.sayfa_sira_kapisi('<section class="hero"><p>9 robot · 9 kaynak kaydı</p></section>' + h)
        yesil += 1
        for hero_ in ('<section class="hero"><p>kaynak kaydı: Strategic Marketing 191</p></section>',
                      '<section class="hero"><p>Kaynak izi robotu</p></section>'):
            try:
                kur_kadro.sayfa_sira_kapisi(hero_ + h)
                raise AssertionError("sayfa_sira_kapisi geçirdi: %s" % hero_)
            except kur_kadro.KadroDurdu:
                kirmizi += 1
        for ad_, bozuk_h in (("robot The Reader'dan önce", h[:bas_] + '<div class="rol"><h3>Site robotu</h3></div>' + h[bas_:]),
                             ("tepe kartları arasında satır", h[:araya] + '<p class="aciklama">ara</p>' + h[araya:]),
                             ("6. Robot araçlardan önce", (h[:r6_bas] + h[r6_son:]).replace('<section class="bolum" id="araclar"',
                                                                                          h[r6_bas:r6_son] + '<section class="bolum" id="araclar"', 1))):
            try:
                kur_kadro.hiyerarsi_kapisi(bozuk_h)
                raise AssertionError("hiyerarsi_kapisi geçirdi: %s" % ad_)
            except kur_kadro.KadroDurdu:
                kirmizi += 1
        # Y · K1'in karşılığı: aynı klasöre (beta) KIMLIK.md konunca robot sayılır; sayım tanım dosyasına bağlı, klasöre değil
        (kok/"Robotlar"/"beta"/"KIMLIK.md").write_text("# Beta\n", encoding="utf-8")
        ars = next((kok/"Robotlar").glob("*/kayit")) / "_arsiv-sinama"          # K25: arşiv klasörü koşu kaydı sayılmaz (iki sayı tek kural)
        ars.mkdir()
        v2 = olc(kok=kok, dokum=dokum, an=an, gunluk=False, birlesmeler=[])
        kk_ = lambda vv: next(p_["sayi"] for e_ in vv["ek"] if e_["id"] == "kanit" for p_ in e_["parca"] if p_["id"] == "kayit")
        assert kk_(v2) == v2["sayilar"]["robot_kayit"] == v["sayilar"]["robot_kayit"] == kk_(v), (kk_(v2), v2["sayilar"]["robot_kayit"])
        kirmizi += 1
        assert "beta" in [r["id"] for r in v2["robotlar"]] and v2["sayilar"]["robot"] == v["sayilar"]["robot"] + 1
        yesil += 1
    # K23 · kurulum günlüğünün vaka eşlemesi (envanter kurulum koşularını kur_log.oku_kurulum'dan okur): iki müşteri (biri vakasız)
    # basılır, bağlantı yalnız vakalıya; slug sayfada 0; basılı olmayan vakaya bağlantı yok (yeşil 3) · aynı müşteriye iki vaka,
    # bir desene iki müşteri, sızan slug → DUR (kırmızı 3). Geçici dizinde; gerçek kayda dokunmaz.
    sys.path.insert(0, str(KUR))
    import kur_log
    for ad_, ok in kur_log.sina_kurulum_vaka():
        if not ok:
            raise AssertionError("kurulum vaka eşlemesi: %s" % ad_)
        if "DUR" in ad_:
            kirmizi += 1
        else:
            yesil += 1
    # M · MÜŞTERİ SAYISI (defterden): her "müşteri" kart sayılır (kendi-işi dahil), "örnek-demo" sayılmaz; örnek portal (data-demo="1")
    # müşteri portalı değildir, müşteri kartının portalı (takma adla da) sayılır; ödeyen ayrı; defter yok/bozuk ya da türü, ödemesi
    # küme dışı kart → DURUR.
    with tempfile.TemporaryDirectory(prefix="recla-envanter-musteri-") as g:
        k_, d_ = pathlib.Path(g)/"kok", pathlib.Path(g)/"depo"
        kart_ = lambda ad, tur="müşteri", odeme="ödemeyen", takma=(): {"ad": ad, "tur": tur, "odeme": odeme, "takma": list(takma)}
        kartlar_ = [kart_("alfaco", takma=["alfa-co", "alfaco.com.tr"]), kart_("betaco", odeme="ödeyen"), kart_("recla"),
                    kart_("gamma", tur="örnek-demo")]
        (d_/"recla").mkdir(parents=True); (d_/"recla"/"index.html").write_text("<h1>recla</h1>", encoding="utf-8")
        for ad_, dm in (("ornek-1", "1"), ("ornek-2", "1"), ("gamma", "1")):
            (d_/"p"/ad_).mkdir(parents=True); (d_/"p"/ad_/"index.html").write_text('<form data-demo="%s">' % dm, encoding="utf-8")
        (d_/"alfa-co").mkdir(parents=True); (d_/"alfa-co"/"index.html").write_text("<h1>alfa</h1>", encoding="utf-8")
        for ad_, rb in (("v1", "index,follow"), ("v2-askida", "noindex,nofollow")):
            (d_/"vaka"/ad_).mkdir(parents=True); (d_/"vaka"/ad_/"index.html").write_text('<meta name="robots" content="%s">' % rb, encoding="utf-8")
        mp = dict(musteri_parcalari(k_, d_, kartlar_))
        assert mp == {"musteri_kaydi": 3, "portal": 2, "ornek_portal": 3, "vaka": 1, "odeyen": 1}, mp
        # defterin kendisi: sahte araç JSON basar (çıkış 3 = uyarı okunur) · araç yok · bozuk çıktı · küme dışı tür · küme dışı ödeme
        (k_/MUSTERI_DEFTER).parent.mkdir(parents=True)
        yaz_ = lambda cikis, govde: (k_/MUSTERI_DEFTER).write_text("import sys\nprint(%r)\nsys.exit(%d)\n" % (govde, cikis), encoding="utf-8")
        yaz_(3, json.dumps({"kart": kartlar_}, ensure_ascii=False))
        assert dict(musteri_parcalari(k_, d_))["musteri_kaydi"] == 3
        for cikis_, govde_, ne_ in ((2, "{}", "okunamadı"), (0, "bozuk", "okunamadı"),
                                    (0, json.dumps({"kart": [kart_("x", tur="tedarikçi")]}, ensure_ascii=False), "küme dışı"),
                                    (0, json.dumps({"kart": [kart_("x", odeme="?")]}, ensure_ascii=False), "küme dışı")):
            yaz_(cikis_, govde_)
            try:
                musteri_parcalari(k_, d_); raise AssertionError("defter kapısı kaçırdı: %s" % govde_[:40])
            except EnvanterDurdu as e:
                assert ne_ in str(e), e
        (k_/MUSTERI_DEFTER).unlink()
        try:
            musteri_parcalari(k_, d_); raise AssertionError("defter yokken geçti")
        except EnvanterDurdu as e:
            assert "defteri yok" in str(e), e
        kirmizi += 1
    print("envanter --sina: kırmızı %d · yeşil %d · hepsi beklendiği gibi" % (kirmizi, yesil))
    return kirmizi, yesil


def ozet(v):
    s = v["sayilar"]
    return ("envanter %s · robot %d (adlı %d · tepe %d · ordu %d · görev adıyla %d · numaralı %d; +%d kurulmadı, %d çalışıyor) · asistan robot "
            "%d rol · %d koşu (Recla'nın %d rol · %d koşu) · iş akışı %d · oturum %d (şef %d · işçi %d · başsız robot %d) · sistem %d "
            "(durumlu %d) · araç %d (gizli %d; dış servis %d, %d sahip) · kaynak kaydı %d"
            % (v["an"], s["robot"], s["adli_robot"], s["tepe_robot"], s["ordu_robot"], s["gorev_robot"], s["numarali_robot"],
               s["robot_kurulmadi"], s["robot_calisiyor"], s["asistan_rol"], s["asistan_kosu"], s["reader_rol"], s["reader_kosu"],
               s["is_akisi"], s["oturum"], s["sef_oturumu"], s["isci_oturumu"], s["robot_oturumu"], s["sistem"], s["sistem_durumlu"],
               s["arac_tam"], s["arac_gizli"], s["arac"], s["arac_sahip"], s["kaynak_kayit"]))


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["--sina"]:
        sina()
    elif a[:1] == ["--yaz"] and len(a) == 2:
        v = olc()
        pathlib.Path(a[1]).write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(ozet(v))
        print("yazıldı: %s" % a[1])
    elif a[:1] == ["--tekillestir"] and len(a) == 2:
        # K50: kayıtlı ölçüme (aynı an) birleştirmeyi uygular; diski yeniden ölçmez. Kapılar: sıra · ad · robot sayımı.
        yol = pathlib.Path(a[1])
        v = json.loads(yol.read_text(encoding="utf-8"))
        v, oz = tekillestir_veri(v)
        sira_kapisi(v)
        ad_kapisi(v)
        yol.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print("tekilleştirme (an %s): bu uygulamada satır %d → %d (N. TUR %d grup/%d ad · seri %d grup/%d ad) · görev adı %d → robot %d · robot %d → %d"
              % (v["an"], oz["once"], oz["sonra"], oz["tur_grup"], oz["tur_uye"], oz["seri_grup"], oz["seri_uye"], v["sayilar"]["gorev_ad"], v["sayilar"]["gorev_robot"], v["sayilar"]["robot_ham"], v["sayilar"]["robot"]))
        print(ozet(v))
        print("yazıldı: %s" % yol)
    elif a[:1] == ["--musteri"] and len(a) == 2:
        # Yalnız müşteri bloğu bugünkü diskten yeniden ölçülür (--tekillestir gibi kayıtlı ölçüme uygulanır; robot sayımı değişmez,
        # / ve /yatirimci ile eşlik korunur). Bloğun ölçüm anı blokta yazar (kaydın "an"ı değil). Kapılar: yapı · ad.
        yol = pathlib.Path(a[1])
        v = json.loads(yol.read_text(encoding="utf-8"))
        blok = next(e for e in v["ek"] if e["id"] == "musteri")
        once = [(q["id"], q["sayi"]) for q in blok["parca"]]
        blok["parca"] = [{"id": i, "sayi": n} for i, n in musteri_parcalari()]
        blok["an"] = datetime.datetime.now().replace(microsecond=0).isoformat()
        kapi(v)
        yol.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print("müşteri bloğu (an %s, kayıt an %s): %s → %s" % (blok["an"], v["an"], once, [(q["id"], q["sayi"]) for q in blok["parca"]]))
        print("yazıldı: %s" % yol)
    elif a[:1] == ["--kaynak-suz"] and len(a) == 2:
        # Yeni ölçüm YOK: kayıtlı ölçüme yalnız kaynak adı süzgeci (kaynak_suz_veri) + kapı. Toplam araç ve robot sayısı değişmez.
        yol = pathlib.Path(a[1])
        v = json.loads(yol.read_text(encoding="utf-8"))
        oz = kaynak_suz_veri(v)
        kapi(v)
        yol.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print("kaynak-suz (an %s): görev adı %d · araç satırı gizliye %d · sistem adı %d · adı gizli %d" % (v["an"], oz["gorev"], oz["arac"], oz["sistem"], v["sayilar"]["arac_gizli"]))
        print("yazıldı: %s" % yol)
    elif not a:
        print(ozet(olc()))
    else:
        raise SystemExit("kullanım: python3 tools/kur/envanter.py [--yaz <dosya> | --tekillestir <dosya> | --musteri <dosya> | --kaynak-suz <dosya> | --sina]")

# -*- coding: utf-8 -*-
"""Hareket rolü · K74·2 + K75 tek rol sözlüğü: KİM yaptı (döküm başına TEK rol) ve gelen mesaj NEREDEN geldi.

İki defter aynı kuralı buradan alır (ikinci kopya yok): tools/kur/hareket_sayac.py (sayaç, ~/.recla/hareket-defter.sqlite) ve
$/Robotlar/motor/hareket_defteri.py (hareket defteri, ~/.recla/hareket-defteri/).

NEDEN (kullanıcı 9 Eki 07:1x, fiş 20261009-0845): "Log everything - every action auditable vizyonunu bir turlu anlamiyorsun …
hareket olarak ne goruyorsun, neleri gormuyorsun … neler auditable neler degil netlestirilmeli". Ölçüm (plan-anlik/
20261009-LOG-EVERYTHING-HARITA-PLAN-PIYASA.md §A1-A2): defterde rol sütunu VAR ama bütün üst dökümler tek değere düşüyordu
(ust_oturum 105.908); sayaçtaki "robot = 0" dar kovadan çıktı.
KARAR (DKS K74·2, plan-anlik/20261009-ders-kararlari-log-everything.md:19-23): robot = fişli işçi + robot.sh + denetçi + alt ajan +
iş akışı ajanı; insanın açtığı şef/kullanıcı oturumu hariç; sınıflanmamış kova "sınıflanmadı" (robota eklenmez, 0 yazılmaz); bir
döküm tek role girer; çift sayım yok. K75 (:89-91): kullanıcının Recla'ya verdiği komut "insan" kaynaklı satırdır.

ROL (döküm başına TEK):
  alt_ajan · is_akisi · masaustu   yoldan (subagents/ · subagents/workflows/ · masaüstü ajan kökü); çağıran verir
  is_akisi_gunlugu   subagents/workflows/wf_*/journal.jsonl: iş akışının olay günlüğü (launched · started · result), ajan dökümü
               DEĞİL, araç çağrısı 0 (denetim 9 Eki 15:2x: 185/185 çağrısız; robot döküm sayısını %3,9 şişiriyordu) → ayrı kova
               "gunluk", robot sayısına girmez
  robot_sh     üst döküm; oturum kimliği Robotlar/**/akis.jsonl'de (robot.sh başsız koşusunun eşi)
  denetci      üst döküm; uygulama meta dosyası yok; yolunda "recla-denetci" (başsız denetçinin çalışma dizini)
  basiz_diger  meta yok, yukarıdakiler değil, fiş mesajı da yok (meta'sız dökümde şef sözü sayılmaz: başsız şef yok)
  meta'lı üst döküm: TEMEL rol başlıktan (desenler aşağıda _SEF_BASLIK · _DENETCI_BASLIK · _ISCI_BASLIK · _ROBOT_BASLIK; sıra bu):
               sef      "ESKİ ŞEF …" · eski adla açılmış şef başlığı ("<eski ad> Claude …", 28 Eyl ad göçünden önce) · "<söz>" ·
                        "<söz> (fork)" · "<söz> · şef …"
               denetci  "Denetçi · …" · "DENETİM · …"
               fisli_isci  "[✓ ]<önek> ·" önek ∈ LOCAL · WORKTREE · ÜRETİM · ONARIM · ÖLÇÜM/Ölçüm · BİTTİ · DEVRETTİ · BEKLER · DURDU ·
                        TEK PROTOTİP · PROTOTİP · İşçi · "Defter <harf><sayı>" · "Okuyucu <harf><sayı>" · "S<sayı>" (şefin işçiye
                        verdiği adlar) · başlığın herhangi bir yerinde "Asistan" / "Asitatn" (yazım hatası, ölçüldü) / "Robotu -" ya da "Robotu –" (eski
                        robot adları: "<Rol> Robotu Asistanı - …", "#71 … Robotu - …") · çipten doğmuş (meta spawnedFrom; çip yalnız
                        cip_uret fişinden)
               insan    yukarıdakiler değil ("Bekle" · "Recla bekle" · "İşçi bekle" · "HAZIR · boş işçi" · sohbet)
  BELİRLEYİCİ MESAJ (kaynağı insan, başka oturum ya da alansız; bağlam özeti ve sistem eki sayılmaz; sarmalayıcı soyulur) dökümü
               DİLİMLERE böler: mesaj başında etkinleştirme sözü (kancanın deseni, ~/.claude/hooks/reader-move.py:21) → sef
               dilimi; bir satırın başında "Fişi uygula:" (ya da "<başlık> — Fişi uygula:" · "… → Fişi uygula:") → fisli_isci
               dilimi; şef dilimindeyken gelen fiş metni dilim AÇMAZ (şefe işçi raporu ve alıntı da gelir). Sözün hemen ardından
               kesme işareti gelirse ("…'a rapor") ya da başka oturumdan gelen iletide "(" / "[" gelirse (duyuru "… (yeni şef …)")
               belirlemez. İlk belirleyiciden önceki çağrılar temel role yazılır.
  TEK ROL      dilimlerden EN ÇOK araç çağrısı taşıyanın rolü (eşitlikte sırada önce gelen); çağrısı 0 olan dökümde son
               belirleyicinin rolü, o da yoksa temel rol. Ölçüm 9 Eki: "Recla bekle" oturumu önce fiş aldı (119 çağrı), devirle
               şef oldu (687 çağrı) → sef; işçi oturumu fişte 135 çağrı yaptı, sonra insan ad duyurusu yazdı (5 çağrı) → fisli_isci.
  siniflanmadi döküm silinmiş ya da çağrı dökümüne eşlenemedi (sayılır, robota eklenmez)
KOVA: robot = fisli_isci + robot_sh + denetci + alt_ajan + is_akisi · insan · sef · siniflanmadi = masaustu + basiz_diger +
  siniflanmadi · gunluk = is_akisi_gunlugu (döküm sayılır, robot değil).
MESAJ KAYNAĞI (K75; dökümdeki origin.kind): insan (human) · oturum (peer; gönderen fromSession/from) · gorev_bildirimi
  (task-notification) · koordinator (coordinator) · baglam_ozeti (isCompactSummary) · sistem_eki (isMeta, insan değil) · alansiz
  (alan yok: eski döküm, başsız ilk istem, alt ajanın üstten aldığı istem) · bilinmeyen (küme dışı kind; görünür kalır).
Kural adları, dilim/çoğunluk kuralı, başlık desenleri: ders kapsamıyor [TÜRETİLDİ]; dayanak fiş 20261009-0845 madde 3 ve kadro
HAFIZA (sistem: "Bekleyen işçi oturumu fiş sonradan 'Fişi uygula' mesajıyla gelir" · "Teslim = satır başındaki 'Fişi uygula:';
özet ilk istem sayılmaz" · "Oturum başlığı sonradan değiştirilir").
"""
import json, os, re

ROL = ("insan", "sef", "fisli_isci", "robot_sh", "denetci", "basiz_diger", "alt_ajan", "is_akisi", "masaustu", "siniflanmadi",
       "is_akisi_gunlugu")
KOVA = {"robot": ("fisli_isci", "robot_sh", "denetci", "alt_ajan", "is_akisi"), "insan": ("insan",), "sef": ("sef",),
        "siniflanmadi": ("masaustu", "basiz_diger", "siniflanmadi"), "gunluk": ("is_akisi_gunlugu",)}
KOVA_SIRA = ("robot", "insan", "sef", "siniflanmadi", "gunluk")
GUNLUK_AD = "journal.jsonl"      # iş akışının olay günlüğü (subagents/workflows/wf_*/journal.jsonl): ajan dökümü değil, çağrı taşımaz
ROL_KOVA = {r: k for k, v in KOVA.items() for r in v}
assert set(ROL_KOVA) == set(ROL) and len(ROL_KOVA) == len(ROL), "her rol tek kovada"
MESAJ = ("insan", "oturum", "gorev_bildirimi", "koordinator", "baglam_ozeti", "sistem_eki", "alansiz", "bilinmeyen")
YOL_ROL = {"alt_ajan": "alt_ajan", "is_akisi": "is_akisi", "masaustu": "masaustu"}
# Tanım ve kapsam cümleleri VERİDİR (sayaç dosyasında alan); sitedeki görünür metin SM yazım sürecinden gelir (K74 uygulama 3).
ROBOT_TANIM = ("robot = fişli işçi + robot.sh koşusu + denetçi + alt ajan + iş akışı ajanı (K74·2); insanın açtığı şef ve kullanıcı "
               "oturumu sayılmaz; masaüstü ve başka başsız oturum ayrı satırda 'sınıflanmadı' (robota eklenmez, 0 yazılmaz); "
               "bir döküm tek role girer, aynı çağrı bir kez sayılır")
INSAN_ROLU = "insan yön verir, sınar, onaylar ve ana dala birleştirir"

_SOZ = r"^\W{0,3}(?:recla|reader)\s*move\b(?!ment)(?!['’])"
_ETK = re.compile(_SOZ, re.I)                                   # insan / alansız: söz mesaj başında
_ETK_ILETI = re.compile(_SOZ + r"(?!\s*[(\[])", re.I)            # başka oturum: duyuru "(yeni şef …)" · "[kimlik] …" değil
_FIS = re.compile(r"(?m)^(?:[^\n]{0,160}?\s[—→-]\s*)?Fişi uygula:\s*\S")
_SR = re.compile(r"^(?:\s*<system-reminder>.*?</system-reminder>)+", re.S)
_SAR = re.compile(r"^\s*Another Claude session sent a message:\s*<(?:cross-session-message|agent-message)\b[^>]*>", re.S)
# Eski ad (28 Eyl göçünden önce) yalnız tarihsel oturum başlığını tanımak için, _SOZ gibi küçük harfle: 12 Eki ölçümü 1.087 meta'da
# 15 başlık ("<eski ad> Claude …" 2 · "<eski ad> Move …" 13) hâlâ eski adla; bu kollar kalkarsa o şef dökümleri insan sayılır.
_SEF_BASLIK = re.compile(r"^(?:ESKİ ŞEF\b.*|(?i:reader) Claude\b.*|(?:Recla|(?i:reader)) Move(?:\s*\(fork\))?\s*"
                         r"|(?:Recla|(?i:reader)) Move\s*·\s*şef\b.*)$", re.S)
_DENETCI_BASLIK = re.compile(r"^(?:Denetçi|DENETİM)\s*·")
# Şefin işçiye verdiği adlar (oturum adı sonradan değişir: kadro HAFIZA sistem); "İşçi bekle" · "HAZIR · boş işçi" · "Bekle" İNSANIN
# açtığı bekleyen oturumdur, burada değil (fiş gelirse mesaj dilimi karar verir).
_ISCI_BASLIK = re.compile(r"^(?:✓\s*)?(?:LOCAL|WORKTREE|ÜRETİM|ONARIM|ÖLÇÜM|Ölçüm|BİTTİ|DEVRETTİ|BEKLER|DURDU|TEK PROTOTİP|PROTOTİP|İşçi"
                          r"|Defter [A-Z]\d+|Okuyucu [A-Z]\d+|S\d+)\s*·")
_ROBOT_BASLIK = re.compile(r"Asistan|Asitatn|Robotu\s*[-–]")      # eski adlandırma: "<Rol> Robotu Asistanı - …" · "#71 … Robotu - …"
DENETCI_IZ = "recla-denetci"
_UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"
_AKIS_SID = re.compile(rb'"session_?[iI]d"\s*:\s*"(' + _UUID.encode() + rb')"')
_TU = re.compile(rb'"type":"tool_use","id":"([^"]+)"')
# Ham bayt ön süzgeci: belirleyici olabilecek kullanıcı satırı (dökümde "ş" ham UTF-8 ya da ş kaçışlı yazılabilir).
ON_SUZGEC = re.compile(rb"Fi(?:\xc5\x9f|\\u015f)i uygula|(?i:(?:recla|reader)\s*move)")


def metin(d):
    """Kullanıcı satırının düz metni (içerik dizesi ya da text parçaları)."""
    m = d.get("message") if isinstance(d.get("message"), dict) else {}
    c = m.get("content")
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(p["text"] for p in c if isinstance(p, dict) and p.get("type") == "text" and isinstance(p.get("text"), str))
    return ""


def _origin(d):
    o = d.get("origin")
    return o if isinstance(o, dict) else {}


def mesaj_kaynagi(d):
    """K75: gelen mesajın kaynağı (MESAJ kümesinden)."""
    k = _origin(d).get("kind")
    if d.get("isCompactSummary"):
        return "baglam_ozeti"
    if k == "human":
        return "sistem_eki" if d.get("isMeta") else "insan"
    if k == "peer":
        return "oturum"
    if k == "task-notification":
        return "gorev_bildirimi"
    if k == "coordinator":
        return "koordinator"
    if k:
        return "bilinmeyen"
    return "sistem_eki" if d.get("isMeta") else "alansiz"


def gonderen(d):
    """Başka oturumdan gelen mesajın göndereni: (ham kimlik: fromSession ya da from · gönderen oturumun adı) ya da (None, None)."""
    o = _origin(d)
    if o.get("kind") != "peer":
        return None, None
    ham = o.get("fromSession") or o.get("from")
    ad = o.get("name")
    return (str(ham)[:120] if ham else None), (str(ad)[:80] if isinstance(ad, str) and ad else None)


def govde(d):
    """Belirleyici sınama için gövde: başka oturum iletisinde origin.body (yoksa sarmalayıcı soyulur); baştaki sistem hatırlatmaları
    soyulur."""
    o = _origin(d)
    t = o["body"] if o.get("kind") == "peer" and isinstance(o.get("body"), str) else metin(d)
    t = _SR.sub("", t.strip(), count=1).strip()
    t = _SAR.sub("", t, count=1).strip()
    return t


def sinyal(d):
    """Belirleyici mesaj: ('sef' | 'fisli_isci', kural) ya da None. Belirleyen: insan · oturum kaynaklı mesaj ve kaynak alanı
    OLMAYAN kullanıcı mesajı (origin alanı dökümlere sonradan girdi: eski dökümde insanın yazdığı istem ve başsız koşunun ilk istemi
    alansızdır; kural adı "_alansiz" ile ayrı görünür). Bağlam özeti ve sistem eki belirlemez."""
    mk = mesaj_kaynagi(d)
    if mk not in ("insan", "oturum", "alansiz"):
        return None
    t = govde(d)
    if not t:
        return None
    if (_ETK_ILETI if mk == "oturum" else _ETK).match(t):
        return ("sef", "etk_" + mk)
    if _FIS.search(t):
        return ("fisli_isci", "fis_" + mk)
    return None


def kova(rol):
    return ROL_KOVA.get(rol, "siniflanmadi")


class DokumDurumu:
    """Bir üst dökümün ARTIMLI rol durumu: belirleyici dilimler + dilim başına araç çağrısı. kayit() JSON'u defterde saklanır, sonraki
    turda yalnız yeni satırlar işlenir. once = ilk belirleyiciden önceki çağrılar; dilim = [[rol, kural, çağrı], …] (sırayla)."""

    def __init__(self, kayit=None):
        try:
            k = json.loads(kayit) if kayit else {}
        except ValueError:
            k = {}
        self.dilim = [list(x) for x in (k.get("dilim") or []) if isinstance(x, list) and len(x) == 3]
        self.once = int(k.get("once") or 0)
        self.degisti = False

    def mesaj(self, d):
        s = sinyal(d)
        if s and self.dilim and self.dilim[-1][0] == "sef" and s[0] != "sef":
            return s                      # şef dilimi: gelen fiş metni (rapor, alıntı) şefi işçi yapmaz
        if s and (not self.dilim or self.dilim[-1][:2] != list(s)):
            self.dilim.append([s[0], s[1], 0])
            self.degisti = True
        return s

    def cagri(self, n=1):
        if self.dilim:
            self.dilim[-1][2] += n
        else:
            self.once += n
        self.degisti = True

    def kayit(self):
        return json.dumps({"once": self.once, "dilim": self.dilim}, ensure_ascii=False, separators=(",", ":"))

    def karar(self, temel):
        """(rol, kural): en çok çağrı taşıyan rol; ilk belirleyiciden önceki çağrılar temel role (temel = (rol, kural))."""
        oy, sira = {}, []

        def ekle(rol, kural, n):
            if rol not in oy:
                oy[rol] = [0, kural]
                sira.append(rol)
            oy[rol][0] += n
        ekle(temel[0], temel[1], self.once)
        for rol, kural, n in self.dilim:
            ekle(rol, kural, n)
        if sum(v[0] for v in oy.values()) == 0:
            return (self.dilim[-1][0], self.dilim[-1][1]) if self.dilim else (temel[0], temel[1])
        en = max(sira, key=lambda r: (oy[r][0], -sira.index(r)))
        return en, oy[en][1]


class Siniflayici:
    """Üst döküm → rol. meta: uygulamanın oturum meta dosyaları (claude-code-sessions/<hesap>/*/local_*.json → cliSessionId · title ·
    spawnedFrom · sessionId); akis: Robotlar altındaki akis.jsonl dosyalarının oturum kimlikleri. İkisi de nesne başına bir kez okunur."""

    def __init__(self, meta_kokler=(), robotlar=None, meta=None, akis=None):
        self.meta_kokler = [str(k) for k in meta_kokler]
        self.robotlar = str(robotlar) if robotlar else None
        self._meta, self._akis, self._yerel = meta, akis, None

    def meta(self):
        if self._meta is None:
            import glob
            self._meta = {}
            for kok in self.meta_kokler:
                for f in glob.glob(os.path.join(kok, "*", "*", "local_*.json")):
                    try:
                        with open(f, encoding="utf-8") as fh:
                            d = json.load(fh)
                    except (OSError, ValueError):
                        continue
                    if isinstance(d, dict) and d.get("cliSessionId"):
                        self._meta[d["cliSessionId"]] = {"baslik": d.get("title") if isinstance(d.get("title"), str) else "",
                                                         "cip": bool(d.get("spawnedFrom")), "yerel": d.get("sessionId")}
        return self._meta

    def yerel_oturum(self, yerel):
        """Uygulamanın yerel oturum kimliği (local_…) → döküm oturum kimliği (cliSessionId) ya da None."""
        if self._yerel is None:
            self._yerel = {v["yerel"]: k for k, v in self.meta().items() if v.get("yerel")}
        return self._yerel.get(yerel)

    def akis(self):
        if self._akis is None:
            self._akis = set()
            if self.robotlar and os.path.isdir(self.robotlar):
                for kok, dizinler, dosyalar in os.walk(self.robotlar):
                    dizinler[:] = [x for x in dizinler if x not in ("node_modules", ".git")]
                    if "akis.jsonl" not in dosyalar:
                        continue
                    try:
                        with open(os.path.join(kok, "akis.jsonl"), "rb") as fh:
                            bas = fh.read(65536)
                    except OSError:
                        continue
                    m = _AKIS_SID.search(bas)
                    if m:
                        self._akis.add(m.group(1).decode("ascii"))
        return self._akis

    def temel(self, yol, oturum):
        """Mesajdan bağımsız rol: (rol, kural, kesin). kesin = mesaj dilimleri bu rolü DEĞİŞTİREMEZ (robot.sh · denetçi)."""
        if oturum and oturum in self.akis():
            return "robot_sh", "akis_esi", True
        m = self.meta().get(oturum) if oturum else None
        if m is None:
            if DENETCI_IZ in str(yol):
                return "denetci", "denetci_dizini", True
            return "basiz_diger", "metasiz", False
        if _SEF_BASLIK.match(m["baslik"]):
            return "sef", "baslik_sef", False
        if _DENETCI_BASLIK.match(m["baslik"]):
            return "denetci", "baslik_denetci", False
        if _ISCI_BASLIK.match(m["baslik"]):
            return "fisli_isci", "baslik_isci", False
        if _ROBOT_BASLIK.search(m["baslik"]):
            return "fisli_isci", "baslik_robot", False
        if m["cip"]:
            return "fisli_isci", "cip", False
        return "insan", "uygulama", False

    def ust(self, yol, oturum, durum=None):
        """(rol, kural). durum: DokumDurumu (belirleyici mesaj dilimleri) ya da None."""
        rol, kural, kesin = self.temel(yol, oturum)
        if kesin or durum is None:
            return rol, kural
        if rol == "basiz_diger":          # meta'sız: yalnız fiş dilimleri oy verir (başsız şef yok); şef dilimi temel role döner
            d = DokumDurumu()
            d.once = durum.once
            for r, k, n in durum.dilim:
                if r == "fisli_isci":
                    d.dilim.append([r, k, n])
                elif d.dilim:
                    d.dilim[-1][2] += n
                else:
                    d.once += n
            return d.karar((rol, kural))
        return durum.karar((rol, kural))


def satir_isle(durum, ham, gorulen=None):
    """Ham döküm satırını DokumDurumu'na işler: yeni tool_use kimliği → cagri(); aday kullanıcı satırı → mesaj(). gorulen: bu dökümde
    sayılmış tool_use kimlikleri (aynı satır ikinci kez gelirse çift sayılmaz)."""
    if b'"assistant"' in ham and b'"tool_use"' in ham:
        yeni = [t for t in _TU.findall(ham) if gorulen is None or t not in gorulen]
        if gorulen is not None:
            gorulen.update(yeni)
        if yeni:
            durum.cagri(len(yeni))
        return
    if b'"user"' not in ham or not ON_SUZGEC.search(ham):
        return
    try:
        d = json.loads(ham)
    except ValueError:
        return
    if isinstance(d, dict) and d.get("type") == "user":
        durum.mesaj(d)


def dokum_durumu(yol, bitis=None):
    """Bir üst dökümü baştan okuyup DokumDurumu kurar (geriye dönük sınıflama ve sınama). bitis: bu bayta kadar (defter imlecinin
    okuduğu kısım; sonrası canlı turda artımlı işlenir, çift sayılmaz). Araç çağrısı tool_use kimliği başına bir kez sayılır."""
    durum, gorulen = DokumDurumu(), set()
    okunan = 0
    try:
        with open(yol, "rb") as fh:
            for ham in fh:
                if not ham.endswith(b"\n"):
                    break
                okunan += len(ham)
                if bitis is not None and okunan > bitis:
                    break
                satir_isle(durum, ham, gorulen)
    except OSError:
        pass
    return durum

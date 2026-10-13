# -*- coding: utf-8 -*-
"""Hareket sayacı · S22 (D1): robotların her hareketi, tek tek, ASLA AZALMAYAN sayaçta. /robots/sayac.json · /robots/anlik.json.

NEDEN (kullanıcı, birebir; döküm 1495f1d1, soz_topla bul): "LOG EVERYTHING - EVERY ACTION AUDITABLE" (29 Eyl 05:26) · "dalga mi
geciyorsun son gunlerde milyonlarca hareket oldu bir sey degismiyor robots sayfasinda" (05:26) · "25- CANLI PLANINDA MILYARLARCA
CIKIYORDU O 4 GUN ONCEKI PLAN SU AN 10 MILYARLARCA CIKMASI LAZIM" (05:27).
PLAN (söz alıntısı DEĞİL): 25-CANLI-PLAN K21 · K22 · K23 (Context :427 ve karar tablosu): hareket birimi saliseye iner, sayaç asla
eksilmez, altındaki log zamanla arşivlenir. Planın orada "birebir" diye yazdığı 26 Eyl sözlerinin döküm karşılığı yok (soz_topla bul,
538 döküm: 0); kural gereği burada söz olarak alıntılanmaz.
Ölçüm (29 Eyl 05:3x): canlı /robots/hareket.json 7 günde 734 satır (yalnız n8n + git + kayıt); aynı 7 günde dökümlerde 88.759 tekil araç
çağrısı ve 18,45 milyar tekil jeton vardı. /robots/sayac.json ve /robots/anlik.json 404 (S22 hiç başlatılmamıştı).

TANIM (25-CANLI-PLAN K21): hareket = jeton (robotların okuduğu + yazdığı, önbellek dahil) + kod satırı + dosya + araç çağrısı.
  jeton      her model yanıtı BİR KEZ (message.id; aynı yanıtın satırları arasında alan başına EN BÜYÜK değer). Döküm bir yanıtın
             usage'ını ortalama 2,02 satıra yazar ve usage içindeki "iterations" listesi aynı dört alanı bir kez daha taşır (29 Eyl
             ölçümü: iterations taşıyan 98.975 tekil yanıtın 98.966'sında tek öğe, toplamı üst usage'a eşit; 9'unda liste boş);
             satır satır regex ikisini de sayar. 26 Eyl'in 59,47 milyarı böyle ölçüldü. Aynı kesit (~/.claude/projects, 26 Eyl
             03:30 öncesi) 29 Eyl'de yeniden: regex 59.483.830.046 (157.871 satır), tekil 17.346.028.875 (78.279 yanıt), 3,43 kat;
             dosyalardan bağımsız geçiş ile defter aynı tekil sayıyı verdi. O anın bütün kaynaklı tekil toplamı 27.426.242.214.
             Burada yalnız usage'ın kendi dört alanı okunur.
  cagri      her tool_use kimliği BİR KEZ (kaynaklar arası tekil: masaüstü denetim dökümü ile iç döküm, robot akışı ile oturum dökümü
             aynı çağrıyı taşır).
  git_satir  bütün ortak git dizinlerinin bütün dallarındaki her commit BİR KEZ (hash), eklenen + silinen satır (numstat).
  arsiv      Masters dosyası (13.336.581; "_" ile başlayan ad hariç): hareket değil ARŞİV sayımı, ayrı etiketle.
KAYNAKLAR (hepsi artımlı; imleç = dosya başına ofset):
  oturum    ~/.claude/projects/**/*.jsonl (üst döküm · alt ajan · iş akışı ajanı)
  masaustu  ~/Library/Application Support/Claude/local-agent-mode-sessions/** (denetim dökümü + GİZLİ .claude dizinindeki iç döküm;
            rg/glob gizli dizini atlar, os.walk atlamaz)
  robot     $/Robotlar/**/akis.jsonl (başsız robot koşuları; oturum dökümünün kopyası, tekil anahtarla güvenli)
  eylem     $/Bilinc/orkestra/eylem-defteri/*.jsonl (şefin her eylemi; her satır bir hareket)
  git       ortak git dizinleri (RECLA_SAYAC_GIT ya da tarama)
  akis      otomasyon sunucusunun yürütmeleri (public API, N8N_API_KEY kasadan; yoksa "kurulmadi", sayı uydurulmaz)
  arsiv     Masters (dizin mtime'ı artımlı)
  (iş akışı durum dosyaları */workflows/wf_*.json ayrı kaynak DEĞİL: ajan dökümlerinin özeti. 29 Eyl: 133 koşunun 133'ünün ajan
   dökümü subagents/workflows altında "oturum" kaynağında okunuyor; oradaki 52.832 tekil çağrı ≥ özetlerin toplamı 50.413.)

DEFTER (~/.recla/hareket-defter.sqlite, RECLA_SAYAC_DEFTER; izin 600): imlec · yanit · cagri · sonuc_bekleyen · oturum · git_commit ·
  eylem · akis_calisma · masters_dizin · yuksek_su · capa · arsiv · tur. SATIR ASLA SİLİNMEZ (tetik); toplam = SUM; yayına giden =
  MAX(SUM, yüksek su, çapa terimi). Log arşivlense ya da silinse bile sayaç düşmez: kaybolan dosyanın imleci ve satırları defterde kalır.
DEFTER KAYBI (29 Eyl doğrulayıcısı T5 · T6 · T7): dış yüksek su = ayna (defter.sqlite.yuksek-su.json, sürüm 2: değer + zaman W) ·
  İKİNCİ ayna BAŞKA dizinde ($/_arsiv/sayac/hareket-yuksek-su.json, RECLA_SAYAC_AYNA2; ~/.recla bütünüyle kaybolsa da kalır) ·
  basılı sayac-son.json · --yaz hedefi · yayındaki /robots/sayac.json. Defterin kendi yüksek suyunu aşan dış değer P, defterin W'ye kadar
  açıkladığından büyükse ÇAPA olur: yayın = P + W'den sonra doğan hareket. Sonuç: kayıptan sonra yeni hareket AYNI turda eklenir (donma
  yok), yeniden okunan eski döküm çift sayılmaz, ölçülmeyen kaynağın kırılımı yüksek suyuyla kalır, --yaz basılı dosyaya küçük değer
  yazmaz (küçülme kapısı → DUR, çıkış ≠ 0).
ARTIMLI OKUMA: stat → inode ve ilk ≤4 KB özeti aynı, boyut ≥ ofset ise ofsete atla, yalnız SON TAM SATIRA (\\n) kadar oku; yarım son satır
  bir sonraki tura kalır. Boyut küçüldüyse ya da özet değiştiyse 0'dan oku (tekil anahtarlar çift saymayı önler). Yeni inode 0'dan.
YAYIN: paket yalnız sayı · zaman · kapalı küme kodu taşır (paket_kapisi + hareket.YASAK); yol, komut, metin, araç adı, oturum kimliği 0.

  python3 tools/kur/hareket_sayac.py --kuru              bir tur + özet (yazma yalnız yerel deftere; ağ yalnız akış GET)
  python3 tools/kur/hareket_sayac.py --kuru --json       /robots/sayac.json + /robots/anlik.json biçimi + sürüm 5 paket + paket_v6 (0104 rol)
  python3 tools/kur/hareket_sayac.py --yaz <sayac.json> [<anlik.json>]
                                                         basılı son durum (tools/kur/sayac-son.json): önce kapı, sonra yazım
  python3 tools/kur/hareket_sayac.py --gonder            sürüm 5 paketi webhook'a (kasa.sh n8n-api,robot-hareket -- ile; 0089 şart)
  python3 tools/kur/hareket_sayac.py --izle [--aralik N] K24 olay tetikli: en çok 60 sn'de bir döküm/defter imzası (yalnız stat) ve
                                                         sınıf sınıf koşan (K25) yoklanır; değiştiyse hafif tur (git · akış · arşiv YOK) +
                                                         sürüm 5 paketi (kasa.sh n8n-api,robot-hareket -- ile; launchd app.recla.hareket-anlik,
                                                         depoda hazır, YÜKLENMEDİ). Değişim yoksa tur da gönderim de yok. 900 sn kipi aynen.
  python3 tools/kur/hareket_sayac.py --izle --kuru [--tur N]  aynı döngü, ağ yok: gidecek paketin özeti satır satır (yerel defter yazılır)
  python3 tools/kur/hareket_sayac.py --sina              kırmızı/yeşil (sahte kökler; gerçek dosya okunmaz, yazılmaz)
  python3 tools/kur/hareket_sayac.py --sozluk-json       kümeler (0089 CHECK eşliği test/hareket-sayac.test.mjs'te)

KOŞAN (K25 · 25-CANLI-PLAN:453, :514; şef kararı 29 Eyl 17:1x): o an canlı her şey, SINIF SINIF: surec (ps: model CLI + uygulama + onların
  altındaki node; bu Mac'in 3 hesabı) · ust_oturum · alt_ajan · is_akisi · masaustu · robot (son 5 dk'da yazılan döküm) · denetci ·
  akis_aktif (otomasyon sunucusu, salt okur GET) · zamanli (launchctl, "recla") · saglik (servis ucu HTTP 200) · sekme (ölçülmedi).
  ps ALT SINIRDIR: koşan < ps → kapı DURUR. Ölçülemeyen sınıf 0 yazılmaz: anlik.json "olculemedi" listesinde, toplama girmez. Yayına
  yalnız sınıf kodu + sayı + ölçüm saati (kimlik · yol · hesap adı → DUR); hesap başına kırılım ve nedenler yalnız yerel özette.
K24 (şef kararı): stat imzalı en çok 60 sn'lik yoklama, "olay tetikli POST"un VEKİLİDİR (XJUqWH34 ASR:79 "Proxies are acceptable.");
  kanca yok. 900 sn turu defter kilidini tutarken --izle en çok aralık kadar (≤ 60 sn) bekler, sonra o yoklamayı atlar.

Kaynak izi (ham Masters, grep -F): a0GjG6td · kareler-ocr.jsonl:7568 · "Log everything - every action auditable" ·
XJUqWH34:15 "I don't recommend any of you pretend that something is implemented when it isn't." (ölçülemeyen kaynak "kurulmadi"/
"okunamadi", 0 yazılmaz). İmleç, sqlite, yüksek su, dizin mtime'ı: ders kapsamıyor [TÜRETİLDİ].
"""
import datetime as dt
import fcntl, hashlib, json, os, pathlib, re, sqlite3, ssl, subprocess, sys, time, urllib.error, urllib.request

KUR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(KUR))
import hareket as H            # noqa: E402  (kümeler, YASAK, rol_bul, zaman_coz, webhook adresi)
import hareket_sinif as HS     # noqa: E402  (araç çağrısı → H1 · H2 · H3 · H4)
import hareket_rol as R        # noqa: E402  (K74·2 tek rol sözlüğü: döküm → yapan; hareket defteriyle aynı kural)

EV = pathlib.Path.home()


def _yol(ad, varsayilan):
    return pathlib.Path(os.environ.get(ad, str(varsayilan)))


def kokler():
    """Kaynak kökleri (her çağrıda ortamdan: sınama sahte kök verir)."""
    return {
        "oturum": _yol("RECLA_SAYAC_CC", H.AJAN_KOK),
        "masaustu": _yol("RECLA_SAYAC_COWORK", EV / "Library" / "Application Support" / "Claude" / "local-agent-mode-sessions"),
        "robot": _yol("RECLA_SAYAC_ROBOT", H.ROBOTLAR),
        "eylem": _yol("RECLA_SAYAC_EYLEM", H.OLCUM_KOK / "Bilinc" / "orkestra" / "eylem-defteri"),
        "arsiv": _yol("RECLA_SAYAC_MASTERS", H.OLCUM_KOK / "Masters"),
    }


def defter_yolu():
    return _yol("RECLA_SAYAC_DEFTER", EV / ".recla" / "hareket-defter.sqlite")


def meta_koku():
    """Uygulamanın oturum meta dosyaları (başlık · çip): üst dökümün rolü için (hareket_rol.Siniflayici)."""
    return _yol("RECLA_SAYAC_META", EV / "Library" / "Application Support" / "Claude" / "claude-code-sessions")


YOKLA_URL = os.environ.get("RECLA_SAYAC_YOKLA", "https://recla.app/robots/sayac.json")
SURUM = 1                      # sayac.json / anlik.json biçim sürümü
YAZICI = 5                     # 0089: robot_hareket_yaz sürüm 5 (sayaç + anlık + dakika); okuyucunun "yazici" yoklaması bu sayıyı arar
YAZICI_ROL = 6                 # 0104: sürüm 6 = sürüm 5 + rol · robot_kirilim · rol_kontrol (K74·2); okuyucuda "rol" anahtarı varsa
ROL_PAKET = ("rol", "robot_kirilim", "rol_kontrol")
KOSAN_SN = H.KOSAN_DK * 60     # "şu an koşan" = son yazımı bu kadar saniyeden yeni döküm (hareket.KOSAN_DK ile aynı eşik)
ANLIK_SN = 60                  # "son 60 sn": anlık bölümün penceresi
DAKIKA_DK = 60                 # anlik.json'a giden dakika özetinin penceresi (dk)
DAKIKA_PAKET_SA = 6            # sürüm 5 pakete giden dakika satırlarının penceresi (saat); veritabanı greatest() ile yazar
DAKIKA_UST = 5000              # bir pakette en çok bu kadar dakika satırı (0089 CHECK ile aynı)
SAYI_UST = 10 ** 15            # bir birimin üst sınırı (jeton 29 Eyl 3,4·10^10; 0089 CHECK ile aynı)
PARCA = 8 * 1024 * 1024        # okuma parçası (bayt)
BAS_UZ = 4096                  # dosyanın baştan yazıldığını yakalayan özetin uzunluğu
KOPYA_ESIK = 256               # kopya döküm kararı için en kısa ortak baş (bayt; kısa ve genel ilk satır kopya sanılmasın)
IZLE_SN = 60                   # --izle: en uzun yoklama aralığı (K24 "anlik.json 60 sn"); daha kısası verilebilir, uzunu 60'a iner
IZLE_KAYNAK = ("oturum", "masaustu", "robot", "eylem")   # --izle imzası ve hafif turu (git · akış · arşiv 900 sn turunda kalır)

# ——— kapalı kümeler (0089 CHECK'leri bunlarla birebir; test/hareket-sayac.test.mjs eşliği ölçer) ——————————————————————
# Adlar hareket.YASAK'a takılmaz: "claude", "n8n", "session", "token" paket metninde geçemez, bu yüzden kaynak "oturum", "akis".
BIRIM = ("jeton", "jeton_okunan", "jeton_yazilan", "yanit", "cagri", "arac_adi", "dokum", "kosu", "oturum",
         "git_satir", "git_commit", "eylem", "akis_calismasi", "arsiv_dosya")
KAYNAK = ("oturum", "masaustu", "robot", "eylem", "git", "akis", "arsiv")
KAYNAK_BIRIM = {
    "oturum": ("jeton", "jeton_okunan", "jeton_yazilan", "yanit", "cagri", "dokum", "kosu", "oturum"),
    "masaustu": ("jeton", "jeton_okunan", "jeton_yazilan", "yanit", "cagri", "dokum", "kosu", "oturum"),
    "robot": ("jeton", "jeton_okunan", "jeton_yazilan", "yanit", "cagri", "dokum", "kosu", "oturum"),
    "eylem": ("eylem",), "git": ("git_satir", "git_commit"), "akis": ("akis_calismasi",), "arsiv": ("arsiv_dosya",),
}
DURUM = ("okundu", "okunamadi", "kurulmadi")
DAKIKA_SINIF = ("H1", "H2", "H3", "H4")            # okunan · ölçülen · denenen · reddedilen/başarısız (hareket_sinif)
DAKIKA_ROL = ("ust_oturum", "masaustu", "robot") + H.ROL + H.KAYIT_ROBOT
KOSAN_TUR = ("ust_oturum", "alt_ajan", "is_akisi", "masaustu", "robot")
SON60 = ("cagri", "yanit", "jeton")
KOPYA = {("masaustu", "audit"), ("robot", "akis")}  # başka dökümün kopyası: döküm sayılır, koşu sayılmaz
assert len(set(DAKIKA_ROL)) == len(DAKIKA_ROL), "rol kümesinde çakışma"
for _v in BIRIM + KAYNAK + DAKIKA_ROL + KOSAN_TUR + SON60:
    assert not H.YASAK.search(_v), "küme değeri YASAK'a takılıyor: %s" % _v

F = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")
UTC = dt.timezone.utc
_SID = re.compile(rb'"session(?:Id|_id)"\s*:\s*"([0-9A-Za-z_-]{8,80})"')
_TS = re.compile(rb'"timestamp"\s*:\s*"([0-9T:.+Z-]{19,40})"')
_ISO_TAM = re.compile(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$")
_GUN = re.compile(r"^\d{4}-\d\d-\d\d$")
_DK = re.compile(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:00[+-]\d\d:\d\d$")   # dakika başı (yerel dosya +03:00, okuyucu +00:00)


class SayacDurdu(SystemExit):
    """Paket ya da yayın dosyası kapıdan geçmedi (yol, metin, küme dışı değer, küçülen toplam). Hiçbir şey yazılmaz, gönderilmez."""


# ——— zaman —————————————————————————————————————————————————————————————————————————————————————————————————————
def utc_iso(ts):
    """Döküm zamanı → UTC 'YYYY-MM-DDTHH:MM:SS' (sıralanabilir metin) ya da None. Hızlı yol: 'Z' ile biten."""
    if not isinstance(ts, str) or len(ts) < 19:
        return None
    if ts.endswith("Z") and ts[10:11] == "T":
        return ts[:19]
    try:
        return H.zaman_coz(ts).astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S")
    except (ValueError, TypeError):
        return None


def tr_iso(an):
    return an.astimezone(H.TR_SAAT).replace(microsecond=0).isoformat()


def utc_metin(an):
    return an.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S")


def dk_tr(utc_dk):
    """'YYYY-MM-DDTHH:MM' (UTC) → 'YYYY-MM-DDTHH:MM:00+03:00' (Türkiye saati; dakika özetinin anahtarı)."""
    an = dt.datetime.strptime(utc_dk, "%Y-%m-%dT%H:%M").replace(tzinfo=UTC)
    return tr_iso(an)


# ——— defter —————————————————————————————————————————————————————————————————————————————————————————————————————
SEMA = """
create table if not exists imlec (yol text primary key, kaynak text not null, tur text not null, rol text not null,
  cihaz integer, inode integer, ofset integer not null default 0, boyut integer, mtime real, bas_ozet text, bas_uz integer,
  ilk text, son_okuma text, satir integer not null default 0, bozuk integer not null default 0, dogum text,
  kopya integer not null default 0);
create table if not exists yanit (mesaj_id text primary key, kaynak text not null, zaman text,
  girdi integer not null, cikti integer not null, onbellek_okuma integer not null, onbellek_yazma integer not null);
create table if not exists cagri (tool_use_id text primary key, arac text, zaman text, kaynak text not null, rol text not null,
  basari integer, h2 integer not null default 0, sonuc integer);
create table if not exists sonuc_bekleyen (tool_use_id text primary key, hata integer not null, cozuldu integer not null default 0);
create table if not exists oturum (kimlik text primary key, kaynak text not null, ilk text);
create table if not exists git_commit (hash text primary key, depo text, eklenen integer not null, silinen integer not null, zaman text);
create table if not exists eylem (dosya text not null, ofset integer not null, zaman text, primary key (dosya, ofset));
create table if not exists akis_calisma (kimlik text primary key, zaman text, durum text);
create table if not exists masters_dizin (yol text primary key, mtime_ns integer, dosya integer not null, altlar text not null);
create table if not exists yuksek_su (birim text primary key, deger integer not null, zaman text);
create table if not exists arsiv (yol text primary key, hedef text not null, boyut integer, sha256 text, zaman text);
create table if not exists tur (zaman text primary key, sure_ms integer, bayt integer, satir integer, dosya integer, durum text);
create table if not exists capa (birim text primary key, deger integer not null, zaman text, taban integer not null default 0,
  kaynak text, kuruldu text);
create table if not exists dokum (no integer primary key, yol text not null unique, kaynak text not null, tur text not null,
  oturum text, durum text, yapan text not null default 'siniflanmadi', kural text, guncellendi text);
create table if not exists yapan_gecmis (no integer primary key, dokum integer not null, eski text, yeni text not null, kural text,
  zaman text not null);
create index if not exists cagri_zaman on cagri (zaman);
create index if not exists yanit_zaman on yanit (zaman);
create index if not exists imlec_ozet on imlec (kaynak, bas_uz, bas_ozet);
"""
SILINMEZ = ("imlec", "yanit", "cagri", "oturum", "git_commit", "eylem", "akis_calisma", "yuksek_su", "arsiv", "tur",
            "sonuc_bekleyen", "masters_dizin", "capa", "dokum", "yapan_gecmis")


def _yalniz_sahip(*yollar):
    """Defter, ayna ve kilit yalnız sahibince okunur (600): iki kullanıcılı Mac'te tam yol, oturum kimliği, araç adı taşırlar."""
    for y in yollar:
        try:
            os.chmod(str(y), 0o600)
        except OSError:
            pass


def defter_ac(yol=None):
    yol = pathlib.Path(yol or defter_yolu())
    yol.parent.mkdir(parents=True, exist_ok=True)
    if not yol.exists():                                   # ilk açılışta 600 doğar (sqlite -wal/-shm'ye aynı izni verir)
        os.close(os.open(str(yol), os.O_CREAT | os.O_WRONLY, 0o600))
    _yalniz_sahip(yol, str(yol) + "-wal", str(yol) + "-shm")
    db = sqlite3.connect(str(yol), timeout=120)
    db.execute("pragma journal_mode=wal")
    db.execute("pragma synchronous=normal")
    db.executescript(SEMA)
    sutun = {r[1] for r in db.execute("pragma table_info(imlec)")}
    if "dogum" not in sutun:                     # 29 Eyl öncesi defter: sütun eklenir, satır silinmez
        db.execute("alter table imlec add column dogum text")
    if "kopya" not in sutun:                     # 29 Eyl onarım 2 öncesi defter: eski satırlar kopya sayılmaz (sayı düşmez, donmaz)
        db.execute("alter table imlec add column kopya integer not null default 0")
    if "dokum" not in {r[1] for r in db.execute("pragma table_info(cagri)")}:
        # 9 Eki K74·2 (fiş 20261009-0845): çağrının dökümü (dokum.no) → yapan rolü. Eski satır silinmez; --rol-gecis doldurur.
        db.execute("alter table cagri add column dokum integer")
    db.execute("create index if not exists cagri_dokum on cagri (dokum)")
    _yalniz_sahip(str(yol) + "-wal", str(yol) + "-shm")
    # Satır asla silinmez; yüksek su asla düşmez (defterin kendi emniyeti; yayın tarafında 0089 tetiği aynı kuralı taşır).
    for t in SILINMEZ:
        db.execute("create trigger if not exists %s_silinmez before delete on %s begin "
                   "select raise(abort, 'defter: satır silinmez'); end" % (t, t))
    db.execute("create trigger if not exists yuksek_su_dusmez before update on yuksek_su when new.deger < old.deger begin "
               "select raise(abort, 'defter: yüksek su düşmez'); end")
    db.commit()
    return db


KILIT_SN = 120                 # elle ya da 900 sn turu: başka tur defteri tutuyorsa en çok bu kadar beklenir


class KilitMesgul(SayacDurdu):
    """Kilit bekleme sınırında alınamadı. .gecen: ölçülen bekleme (sn)."""
    def __init__(self, metin, gecen):
        SayacDurdu.__init__(self, metin)
        self.gecen = gecen


class Kilit:
    """Aynı anda iki tur defteri yazmasın (launchd + elle). Kilit alınamazsa bekle_sn bekler, sonra KilitMesgul ile durur.
    K24 (29 Eyl): --izle aralığı kadar bekler (en çok 60 sn), 120 değil: 900 sn turu kilidi tutarken yoklama 60 sn'yi aşmasın."""
    def __init__(self, yol, bekle_sn=KILIT_SN):
        self.yol = pathlib.Path(str(yol) + ".kilit")
        self.bekle_sn = max(0.0, float(bekle_sn))
        self.f = None
        self.gecen = 0.0

    def __enter__(self):
        self.yol.parent.mkdir(parents=True, exist_ok=True)
        self.f = open(self.yol, "w")
        _yalniz_sahip(self.yol)
        bas = time.time()
        son = bas + self.bekle_sn
        while True:
            try:
                fcntl.flock(self.f, fcntl.LOCK_EX | fcntl.LOCK_NB)
                self.gecen = time.time() - bas
                return self
            except OSError:
                if time.time() >= son:
                    self.f.close()
                    gecen = time.time() - bas
                    raise KilitMesgul("başka bir tur defteri tutuyor (%.1f sn beklendi, sınır %g sn)" % (gecen, self.bekle_sn), gecen)
                time.sleep(max(0.0, min(0.1, son - time.time())))

    def __exit__(self, *a):
        fcntl.flock(self.f, fcntl.LOCK_UN)
        self.f.close()
        return False


# ——— dosya türü ve rol ———————————————————————————————————————————————————————————————————————————————————————————————
_UUID_AD = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")


def _ust_oturum(yol):
    """Üst dökümün oturum kimliği (dosya adı) ya da None."""
    ad = pathlib.Path(str(yol)).name[:-len(".jsonl")] if str(yol).endswith(".jsonl") else ""
    return ad if _UUID_AD.match(ad) else None


def sabit_yapan(kaynak, tur, yol=None):
    """K74·2 yoldan rol: alt ajan · iş akışı (oturum kaynağı; iş akışının journal.jsonl günlüğü ayrı: is_akisi_gunlugu) · masaüstü
    (bütün türleri) · robot.sh akışı; başka tür sınıflanmadı. imlec.tur DEĞİŞMEZ (koşu birimi ve yayın aynı kalır)."""
    if kaynak == "oturum":
        if tur == "is_akisi" and yol is not None and pathlib.Path(str(yol)).name == R.GUNLUK_AD:
            return "is_akisi_gunlugu"
        return {"alt_ajan": "alt_ajan", "is_akisi": "is_akisi"}.get(tur, "siniflanmadi")
    if kaynak == "masaustu":
        return "masaustu"
    if kaynak == "robot":
        return "robot_sh"
    return "siniflanmadi"


def tur_bul(kaynak, rel):
    r = "/" + rel
    if kaynak == "oturum":
        if rel.count("/") == 1:
            return "ust"
        if "/subagents/workflows/" in r:
            return "is_akisi"
        if "/subagents/" in r:
            return "alt_ajan"
        return "diger"
    if kaynak == "masaustu":
        if rel.endswith("audit.jsonl"):
            return "audit"
        if "/subagents/" in r:
            return "alt_ajan"
        return "ic"
    if kaynak == "robot":
        return "akis"
    return "eylem"


def _meta_rol(yol, wf):
    """Alt ajanın rolü: eşi agent-*.meta.json'dan hareket.rol_bul ile (açıklama yayına çıkmaz, yalnız ROL kodu döner)."""
    meta = yol.with_name(yol.name[:-len(".jsonl")] + ".meta.json")
    try:
        m = json.loads(meta.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        m = {}
    if not isinstance(m, dict):
        m = {}
    aciklama = m.get("description") if isinstance(m.get("description"), str) else None
    evre = m.get("workflowPhase") if isinstance(m.get("workflowPhase"), str) else None
    rol = H.rol_bul(m.get("agentType"), None if wf else aciklama, aciklama if wf else None, evre)
    return rol if rol in H.ROL else "genel"


def rol_bul(kaynak, tur, yol, rel):
    if kaynak == "oturum":
        if tur == "ust":
            return "ust_oturum"
        return _meta_rol(yol, tur == "is_akisi")
    if kaynak == "masaustu":
        return _meta_rol(yol, False) if tur == "alt_ajan" else "masaustu"
    if kaynak == "robot":
        ad = rel.split("/", 1)[0]
        return ad if ad in H.KAYIT_ROBOT else "robot"
    return "ust_oturum"


def kosan_turu(kaynak, tur):
    if kaynak == "oturum":
        return {"ust": "ust_oturum", "alt_ajan": "alt_ajan", "is_akisi": "is_akisi"}.get(tur)
    if kaynak == "masaustu":
        return None if tur == "audit" else "masaustu"
    if kaynak == "robot":
        return "robot"
    return None


# ——— K25 · koşan = o an canlı her şey, SINIF SINIF ————————————————————————————————————————————————————————————————————————————
# Plan (kullanıcının): 25-CANLI-PLAN.md:453 K25 "Koşan robot = o an canlı her şey: ps süreçleri (3 kullanıcı) + oturumlar + alt ajanlar +
#   başsız robot.sh + denetçi + n8n aktif + launchd + servis sağlık uçları + sekmeler; sınıf sınıf sayı" · :514 S22 kırmızısı "koşan < ps
#   → düşer". Şef kararı 29 Eyl 17:1x (One Key System): plan, önceki fişin cümlesinin (wf_f4ad7aae-dfe.js:9 "ps'te süreç yoksa koşan
#   düşer") önündedir. ps ALT SINIRDIR: yayına giden koşan, ps'in saydığı süreçten az olamaz; az çıkarsa kapı DURUR (kosan_kapisi).
#   Önceki sürüm ps'i ÜST sınır yapıyordu (min(döküm, CLI)): denetçinin sahte girişinde döküm 1, ps 26 → koşan 1 (29 Eyl 16:5x).
# Sınıflar (KOSAN_SINIF; yayına YALNIZ sınıf kodu + sayı + ölçüm saati; kimlik · yol · hesap adı → DUR):
#   surec        ps (bu Mac'in bütün hesapları; ps -ax hepsini gösterir): model CLI (etkileşimli + başsız; tarayıcı köprüsü hariç) +
#                masaüstü uygulamasının ana süreci + bir model CLI'nin ya da uygulamanın ALTINDA koşan node süreci (sınama, geliştirme
#                sunucusu, araç sunucusu). Hesap başına kırılım yalnız yerel özette ("bu hesap" · "öteki hesap N"; ad yazılmaz).
#   ust_oturum · alt_ajan · is_akisi · masaustu · robot
#                döküm: son KOSAN_SN içinde yazılan döküm (yalnız bu hesabın dökümleri okunabilir; öteki hesapların oturumu surec'te)
#   denetci      ps'te denetçi betiği (denetle.py) ya da son KOSAN_SN içinde yazılan denetçi kayıt dizini (hangisi büyükse)
#   akis_aktif   otomasyon sunucusunda aktif akış (public API, salt okur GET; anahtar kasadan, yoksa ölçülemedi)
#   zamanli      bu hesabın zamanlanmış işleri (launchctl list, etiketinde "recla"; öteki hesapların alanı bu hesaptan okunmaz)
#   saglik       SAGLIK_UC listesinden sağlıklı (HTTP 200) cevap veren servis ucu
#   sekme        ölçülmedi (SEKME_NEDEN)
# Sınıflar AYRI KATMANDIR: aynı iş birden çok sınıfta görünebilir (bir oturum hem süreçtir hem döküm yazar). Toplam "o an canlı nesne"
# sayısıdır, tekil iş sayısı değil; yayında bu yüzden sınıf sınıf durur. Ölçülemeyen sınıf 0 YAZILMAZ: "olculemedi" listesine girer,
# toplama girmez. Dayanak XJUqWH34 ASR:78-80 "Proof is best." / "Proxies are acceptable." / "Lying is never allowed." (ham: Masters/
# ai-automation/…/Proof Stack or Proof Proxy/02-ALTYAZI-ASR-SES.txt:78-80). S22'nin "anlik koşan ≥ 50"si BEKLENTİDİR: ölçülen gerçek
# toplam yazılır, 50'ye tamamlanmaz. Sınıf ayrımı, node alt süreci kuralı, denetçi eşiği ve SAGLIK_UC listesi: ders kapsamıyor [TÜRETİLDİ].
KOSAN_SINIF = ("surec", "ust_oturum", "alt_ajan", "is_akisi", "masaustu", "robot", "denetci", "akis_aktif", "zamanli", "saglik", "sekme")
DOKUM_KAYNAK = {"ust_oturum": "oturum", "alt_ajan": "oturum", "is_akisi": "oturum", "masaustu": "masaustu", "robot": "robot"}
assert set(DOKUM_KAYNAK) == set(KOSAN_TUR) and set(KOSAN_TUR) < set(KOSAN_SINIF)
CANLI_SINIF = tuple(x for x in KOSAN_SINIF if x not in KOSAN_TUR)         # döküm dışı: canli_olc() ölçer
SAGLIK_UC = (("site", "https://recla.app/"), ("otomasyon", H.N8N_TABAN + "/healthz"),
             ("hareket", "https://recla.app/robots/hareket.json"), ("sayac", "https://recla.app/robots/sayac.json"),
             ("anlik", "https://recla.app/robots/anlik.json"))
SEKME_NEDEN = ("ölçülmedi: tarayıcı sekmesi yalnız tarayıcının otomasyon izniyle okunur; izin sistem ayarıdır, robot açmaz, "
               "okuma denenmedi")
AG_SN = 10                     # ağ sınıflarının (akis_aktif · saglik) istek zaman aşımı: --izle turunu 60 sn'nin üstüne itmesin
PS_KOPRU = ("--chrome-native-host",)
PS_TUR = ("etkilesimli", "basiz", "uygulama", "alt_surec")
_PS_BASIZ = re.compile(r"(?:^|\s)(?:-p|--print)(?:\s|$)")
DENETCI_BETIK = "skills/denetci/denetle.py"
GIZLI = "████"


def surec_turu(yol, arg):
    """Çalıştırılabilir yol + argümanlar → 'etkilesimli' · 'basiz' · 'uygulama' · None (alt süreç ağaçtan: ps_olc)."""
    ad = yol.rsplit("/", 1)[-1]
    if any(k in arg for k in PS_KOPRU):
        return None
    if ad in ("claude", "claude.exe") or (ad == "node" and "@anthropic-ai/claude-code" in arg):
        return "basiz" if _PS_BASIZ.search(arg) else "etkilesimli"
    if yol.endswith("/Claude.app/Contents/MacOS/Claude"):
        return "uygulama"
    return None


def _ps_ham():
    """(bu hesabın adı, [hesap adı (uid sırasıyla)], [(hesap, pid, yol, argüman, üst pid)] ya da None). RECLA_SAYAC_PS: sınamanın sahte
    ps'i (JSON {"ben", "hesap", "surec": [[hesap, pid, yol, argüman(, üst pid)]]} ya da {…, "okunamadi": true}); gerçek ps'e dokunulmaz."""
    sahte = os.environ.get("RECLA_SAYAC_PS")
    if sahte:
        try:
            v = json.loads(pathlib.Path(sahte).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None, [], None
        surec = [tuple(x[:4]) + ((x[4] if len(x) > 4 else 0),) for x in v.get("surec") or []]
        return v.get("ben"), list(v.get("hesap") or []), (None if v.get("okunamadi") else surec)
    import pwd
    try:
        ben = pwd.getpwuid(os.getuid()).pw_name
        hesap = [a for _, a in sorted({(p.pw_uid, p.pw_name) for p in pwd.getpwall() if p.pw_uid >= 501 and p.pw_dir.startswith("/Users/")})]
    except (KeyError, OSError):
        ben, hesap = None, []
    try:
        kw = dict(capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=30)
        r1 = subprocess.run(["/bin/ps", "-axo", "pid=,ppid=,user=,comm="], **kw)
        r2 = subprocess.run(["/bin/ps", "-axo", "pid=,args="], **kw)
    except (OSError, subprocess.SubprocessError):
        return ben, hesap, None
    if r1.returncode or r2.returncode:
        return ben, hesap, None
    arg = {}
    for l in r2.stdout.splitlines():
        p = l.strip().split(None, 1)
        if p and p[0].isdigit():
            arg[int(p[0])] = p[1] if len(p) > 1 else ""
    out = []
    for l in r1.stdout.splitlines():
        p = l.strip().split(None, 3)
        if len(p) == 4 and p[0].isdigit() and p[1].isdigit():
            out.append((p[2], int(p[0]), p[3], arg.get(int(p[0]), ""), int(p[1])))
    return ben, hesap, out


def ps_olc():
    """{"durum": okundu | okunamadi, "toplam": int | None, "denetci": int | None, "ben": {tür: sayı} | None,
        "hesap": [{"ad": "bu hesap" | "öteki hesap N", tür: sayı | ████}]}. Tür: etkileşimli · başsız CLI · uygulama · alt_surec (bir CLI'nin
    ya da uygulamanın altında koşan node). Hesap adı yazılmaz. ps okunamazsa her hücre ████ ve toplam None (0 yazılmaz)."""
    ben, hesap, satir = _ps_ham()
    if ben and ben not in hesap:
        hesap = [ben] + hesap
    etiket, n = {}, 0
    for h in hesap:
        if h == ben:
            etiket[h] = "bu hesap"
        else:
            n += 1
            etiket[h] = "öteki hesap %d" % n
    if satir is None or ben is None:
        return {"durum": "okunamadi", "toplam": None, "denetci": None, "ben": None,
                "hesap": [dict({"ad": etiket[h]}, **{t: GIZLI for t in PS_TUR}) for h in hesap]}
    tur = {pid: surec_turu(yol, arg) for _k, pid, yol, arg, _u in satir}
    ust = {pid: u for _k, pid, _y, _a, u in satir}
    say = {h: {t: 0 for t in PS_TUR} for h in hesap}
    denetci = 0
    for kullanici, pid, yol, arg, _u in satir:
        if DENETCI_BETIK in arg and yol.rsplit("/", 1)[-1].lower().startswith("python"):
            denetci += 1
        t = tur[pid]
        if t is None and yol.rsplit("/", 1)[-1] == "node":
            x, adim = ust.get(pid), 0
            while x and adim < 64:                       # ata zinciri: bir CLI ya da uygulama bulunursa robotun alt sürecidir
                if tur.get(x) in ("etkilesimli", "basiz", "uygulama"):
                    t = "alt_surec"
                    break
                x, adim = ust.get(x), adim + 1
        if t and kullanici in say:
            say[kullanici][t] += 1
    return {"durum": "okundu", "toplam": sum(sum(d.values()) for d in say.values()), "denetci": denetci, "ben": dict(say[ben]),
            "hesap": [dict({"ad": etiket[h]}, **say[h]) for h in hesap]}


def _sinif(durum, sayi=None, neden=None, **ayrinti):
    """Bir sınıfın ölçümü. sayi yalnız durum 'okundu' iken tamsayıdır; başka her durumda None (0 değil)."""
    return {"durum": durum, "sayi": sayi if durum == "okundu" else None, "neden": neden, "ayrinti": ayrinti}


def denetci_olc(ps, simdi):
    """denetci: ps'teki denetçi betiği ile son KOSAN_SN'de yazılan denetçi kayıt dizininin büyüğü. Kayıt kökü yoksa ve ps de
    okunamadıysa ölçülemedi."""
    kok = kokler()["robot"] / "organizasyon" / "kayit"
    esik = simdi.timestamp() - KOSAN_SN
    dizin = None
    if kok.is_dir():
        dizin = 0
        try:
            for d in os.scandir(str(kok)):
                if d.name.startswith("_") or not d.is_dir(follow_symlinks=False):
                    continue
                try:
                    son = d.stat().st_mtime
                    for f in os.scandir(d.path):
                        son = max(son, f.stat(follow_symlinks=False).st_mtime)
                except OSError:
                    continue
                if son >= esik:
                    dizin += 1
        except OSError:
            dizin = None
    betik = ps.get("denetci") if ps.get("durum") == "okundu" else None
    if dizin is None and betik is None:
        return _sinif("okunamadi", neden="denetçi kayıt kökü yok ve ps okunamadı")
    return _sinif("okundu", max(dizin or 0, betik or 0), kayit_dizini=dizin, betik=betik)


def _ag_kapali():
    return os.environ.get("RECLA_SAYAC_AG", "1").strip() == "0"


def _http_durum(url):
    """GET (anahtarsız, gövde okunmaz) → HTTP durum kodu; bağlantı kurulamazsa None."""
    try:
        istek = urllib.request.Request(url, headers={"Accept": "*/*", "User-Agent": "recla-hareket-sayac"})
        with urllib.request.urlopen(istek, timeout=AG_SN, context=ssl.create_default_context()) as f:
            return f.status
    except urllib.error.HTTPError as e:
        return e.code
    except (urllib.error.URLError, OSError, ValueError):
        return None


def saglik_olc():
    """saglik: SAGLIK_UC'dan HTTP 200 veren. Hiçbirine bağlanılamadıysa (ağ yok) ölçülemedi; ağ kapalıysa (sınama) ölçülmedi."""
    if _ag_kapali():
        return _sinif("olculmedi", neden="ağ kapalı (RECLA_SAYAC_AG=0)")
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=len(SAGLIK_UC)) as h:      # paralel: en kötü AG_SN, uç sayısıyla büyümez
        kod = dict(zip([ad for ad, _ in SAGLIK_UC], h.map(lambda u: _http_durum(u[1]), SAGLIK_UC)))
    if all(v is None for v in kod.values()):
        return _sinif("okunamadi", neden="hiçbir uca bağlanılamadı", uc=kod)
    return _sinif("okundu", sum(1 for v in kod.values() if v == 200), uc=kod)


def _akis_aktif_say(anahtar):
    """Otomasyon sunucusunun public API'si: aktif akış sayısı (yalnız GET, gövdeden yalnız 'active' okunur; ad ve düğüm okunmaz)."""
    n, imlec, sayfa = 0, None, 0
    while sayfa < 40:
        y = H.N8N_TABAN + "/api/v1/workflows?active=true&limit=250" + ("&cursor=" + urllib.request.quote(imlec) if imlec else "")
        istek = urllib.request.Request(y, headers={"X-N8N-API-KEY": anahtar, "Accept": "application/json"})
        with urllib.request.urlopen(istek, timeout=AG_SN, context=ssl.create_default_context()) as f:
            d = json.loads(f.read().decode("utf-8"))
        n += sum(1 for w in (d.get("data") or []) if isinstance(w, dict) and w.get("active") is True)
        imlec, sayfa = d.get("nextCursor"), sayfa + 1
        if not imlec:
            return n
    raise ValueError("40 sayfadan uzun")


def akis_aktif_olc():
    if _ag_kapali():
        return _sinif("olculmedi", neden="ağ kapalı (RECLA_SAYAC_AG=0)")
    anahtar = os.environ.get("N8N_API_KEY", "").strip()
    if not anahtar:
        return _sinif("kurulmadi", neden="anahtar yok (kasa.sh n8n-api ile koşulmadı)")
    try:
        return _sinif("okundu", _akis_aktif_say(anahtar))
    except (urllib.error.URLError, OSError, ValueError) as e:
        return _sinif("okunamadi", neden="API okunamadı (%s)" % type(e).__name__)


def zamanli_olc():
    """zamanli: bu hesabın launchctl listesinde etiketi 'recla' içeren iş (yüklü = zamanlanmış; PID'li olan o an çalışıyor).
    RECLA_SAYAC_ZAMANLI: sınamanın sahte listesi (dosya; içeriği 'okunamadi' ise ölçülemedi)."""
    sahte = os.environ.get("RECLA_SAYAC_ZAMANLI")
    try:
        if sahte:
            metin = pathlib.Path(sahte).read_text(encoding="utf-8")
            if metin.strip() == "okunamadi":
                raise OSError("sahte: okunamadı")
        else:
            r = subprocess.run(["/bin/launchctl", "list"], capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=15)
            if r.returncode:
                raise OSError("launchctl çıkış %d" % r.returncode)
            metin = r.stdout
    except (OSError, subprocess.SubprocessError) as e:
        return _sinif("okunamadi", neden="liste okunamadı (%s)" % (e.args[0] if e.args else type(e).__name__))
    yuklu = calisan = 0
    for l in metin.splitlines():
        p = l.split("\t")
        if len(p) == 3 and "recla" in p[2].lower():
            yuklu += 1
            calisan += p[0].strip().isdigit()
    return _sinif("okundu", yuklu, calisan=calisan)


def canli_olc(simdi=None, ps=None):
    """K25 · döküm DIŞI sınıflar, o an: {"ps": ps_olc(), "sinif": {kod: _sinif(...)}}. Ayrıntı ve neden yalnız yerel özete gider."""
    simdi = simdi or dt.datetime.now(UTC)
    ps = ps if ps is not None else ps_olc()
    s = {"surec": _sinif("okundu", ps["toplam"]) if ps.get("durum") == "okundu" and type(ps.get("toplam")) is int
         else _sinif("okunamadi", neden="ps okunamadı")}
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=2) as h:                  # iki ağ sınıfı aynı anda: yoklama en kötü ~AG_SN uzar
        f_akis, f_saglik = h.submit(akis_aktif_olc), h.submit(saglik_olc)
        s["denetci"] = denetci_olc(ps, simdi)
        s["akis_aktif"] = f_akis.result()
        s["zamanli"] = zamanli_olc()
        s["saglik"] = f_saglik.result()
    s["sekme"] = _sinif("olculmedi", neden=SEKME_NEDEN)
    assert tuple(s) == CANLI_SINIF
    return {"ps": ps, "sinif": s}


def kosan_hesapla(dokum, dokum_durum, canli):
    """Sınıf sınıf koşan → (kosan {kod: sayı}, olculemedi [kod]). Döküm sınıfı kaynağı okunduysa sayılır; döküm dışı sınıf ölçümü
    'okundu' ise. Öteki her sınıf olculemedi'ye girer: 0 YAZILMAZ, toplama girmez."""
    kosan, yok = {}, []
    for x in KOSAN_SINIF:
        if x in DOKUM_KAYNAK:
            if (dokum_durum or {}).get(DOKUM_KAYNAK[x]) == "okundu":
                kosan[x] = int(dokum.get(x, 0))
            else:
                yok.append(x)
        else:
            c = (canli or {}).get("sinif", {}).get(x) or {}
            if c.get("durum") == "okundu" and type(c.get("sayi")) is int:
                kosan[x] = c["sayi"]
            else:
                yok.append(x)
    return kosan, yok


def kosan_kapisi(a, canli, dokum_durum):
    """K25 kapısı (yayından ÖNCE). (1) ps ALT SINIRDIR: ps okunduysa surec = ps'in saydığı süreç ve koşan_toplam ≥ o sayı; değilse DUR
    (S22 kırmızısı "koşan < ps"). (2) ölçülemeyen sınıf koşan'da sayı taşımaz (0 dahil) ve olculemedi'dedir; ölçülen sınıf olculemedi'de
    değildir. (3) toplam = Σ koşan."""
    ps = (canli or {}).get("ps") or {}
    kosan, yok = a.get("kosan") or {}, a.get("olculemedi") or []
    if ps.get("durum") == "okundu":
        if kosan.get("surec") != ps.get("toplam"):
            raise SayacDurdu("koşan: süreç sınıfı ps'in saydığından farklı (K25: ps alt sınırdır)")
        if a.get("kosan_toplam", -1) < ps["toplam"]:
            raise SayacDurdu("koşan < ps (K25 alt sınır; S22 kırmızısı)")
    olcum = {x: ((dokum_durum or {}).get(DOKUM_KAYNAK[x]) == "okundu") if x in DOKUM_KAYNAK
             else (((canli or {}).get("sinif", {}).get(x) or {}).get("durum") == "okundu") for x in KOSAN_SINIF}
    for x, ok in olcum.items():
        if not ok and x in kosan:
            raise SayacDurdu("koşan: ölçülemeyen sınıf sayı taşıyor (%s; 0 yazılmaz, olculemedi'ye girer)" % x)
        if not ok and x not in yok:
            raise SayacDurdu("koşan: ölçülemeyen sınıf olculemedi listesinde yok (%s)" % x)
        if ok and x in yok:
            raise SayacDurdu("koşan: ölçülen sınıf olculemedi listesinde (%s)" % x)
    if sum(kosan.values()) != a.get("kosan_toplam"):
        raise SayacDurdu("koşan: toplam sınıfların toplamı değil")
    return True


def _eski_ps_sinir(kosan, ps):
    """YALNIZ SINAMA: 29 Eyl 16:5x'e kadarki K25 (ps ÜST sınır: min(döküm, CLI)). Plana ters; kırmızı örnek bununla kurulur."""
    out = dict(kosan)
    b = (ps or {}).get("ben") or {}
    cli = b.get("etkilesimli", 0) + b.get("basiz", 0)
    out["ust_oturum"] = min(out.get("ust_oturum", 0), cli)
    if cli == 0:
        out["alt_ajan"] = out["is_akisi"] = 0
    out["robot"] = min(out.get("robot", 0), b.get("basiz", 0))
    if b.get("uygulama", 0) == 0:
        out["masaustu"] = 0
    return out


def kosan_dokum(db, simdi):
    """Son KOSAN_SN içinde yazan döküm, tür türü (defterdeki imleç mtime'ı)."""
    esik = simdi.timestamp() - KOSAN_SN
    kosan = {x: 0 for x in KOSAN_TUR}
    for kaynak, t, _mt in db.execute("select kaynak, tur, mtime from imlec where mtime >= ?", (esik,)):
        kt = kosan_turu(kaynak, t)
        if kt:
            kosan[kt] += 1
    return kosan


def dosyalar(kaynak, kok):
    """Kaynağın jsonl dosyaları (os.walk GİZLİ dizinlere de iner: masaüstünün iç dökümü .claude altında). (yol, göreli yol)."""
    if kaynak == "eylem":
        for p in sorted(kok.glob("*.jsonl")):
            yield p, p.name
        return
    for root, dirs, fs in os.walk(str(kok)):
        dirs[:] = sorted(d for d in dirs if d not in ("node_modules", ".git"))
        for f in sorted(fs):
            if not f.endswith(".jsonl"):
                continue
            if kaynak == "robot" and f != "akis.jsonl":
                continue
            p = pathlib.Path(root) / f
            yield p, str(p.relative_to(kok))


def _ozet(yol, n):
    if not n:
        return ""
    with open(yol, "rb") as f:
        return hashlib.sha1(f.read(n)).hexdigest()


# ——— tur ————————————————————————————————————————————————————————————————————————————————————————————————————————
def _ilk_zaman(a, zaman):
    """Dökümün doğumu = okunan satırların en erken zamanı (çapa, W'den sonra doğan dökümü buradan ayırır)."""
    if zaman and (a["ilk_zaman"] is None or zaman < a["ilk_zaman"]):
        a["ilk_zaman"] = zaman


def _oturum_ekle(a, sid, zaman):
    """Oturum kimliği → bu okumada gördüğü en erken satır zamanı (None: zaman yok)."""
    e = a["oturum"].get(sid, "")
    if e == "" or (zaman and (e is None or zaman < e)):
        a["oturum"][sid] = zaman


class Tur:
    def __init__(self, db, simdi=None):
        self.db = db
        self.simdi = simdi or dt.datetime.now(UTC)
        self.durum = {}
        self.not_ = {"dosya": 0, "okunan_dosya": 0, "bayt": 0, "satir": 0, "bozuk": 0, "bastan": 0, "kaybolan": 0, "kopya": 0}
        self.masters = None
        self.canli = None              # K25: canli_olc() (ps + döküm dışı sınıflar; kos() ölçer ya da çağıran verir)
        self.tasinan = ()              # --izle: bu turda okunmayan, durumu son tam turdan taşınan kaynaklar
        self._sin = None               # K74·2: üst döküm sınıflayıcısı (meta + akis eşi; tur başına bir kez okunur)
        self.not_["rol_degisen"] = 0

    @property
    def sin(self):
        if self._sin is None:
            self._sin = R.Siniflayici([meta_koku()], kokler()["robot"])
        return self._sin

    def yapan_bul(self, yol, kaynak, tur, rd):
        """K74·2: döküm → (yapan, kural). Üst döküm sınıflayıcıdan; ötekiler yoldan (hareket_rol docstring)."""
        if kaynak == "oturum" and tur == "ust":
            return self.sin.ust(str(yol), _ust_oturum(yol), rd)
        return sabit_yapan(kaynak, tur, yol), "yol"

    def yapan_yaz(self, no, yapan, kural, durum):
        """dokum.yapan güncellenir (türetilmiş değer); her DEĞİŞİM (ilk karar dahil) yapan_gecmis'e EK satır (silinmez)."""
        db = self.db
        x = db.execute("select yapan, kural from dokum where no = ?", (no,)).fetchone()
        simdi = utc_metin(self.simdi)
        db.execute("update dokum set durum = coalesce(?, durum), yapan = ?, kural = ?, guncellendi = ? where no = ?",
                   (durum, yapan, kural, simdi, no))
        if x is None or x[1] is None or x[0] != yapan:
            db.execute("insert into yapan_gecmis (dokum, eski, yeni, kural, zaman) values (?,?,?,?,?)",
                       (no, x[0] if x and x[1] is not None else None, yapan, kural, simdi))
            return True
        return False

    def yapan_guncelle(self):
        """Bu turda okunmayan üst dökümler de yeniden değerlendirilir (başlık sonradan değişir, akis eşi sonradan doğar)."""
        n = 0
        with self.db:
            for no, yol, durum, yapan in self.db.execute(
                    "select no, yol, durum, yapan from dokum where kaynak = 'oturum' and tur = 'ust'").fetchall():
                y, k = self.yapan_bul(pathlib.Path(yol), "oturum", "ust", R.DokumDurumu(durum))
                if y != yapan:
                    n += self.yapan_yaz(no, y, k, None)
        self.not_["rol_degisen"] += n
        return n

    @property
    def ps(self):
        return (self.canli or {}).get("ps")

    # — satır —
    def _satir(self, b, a, eylem_dosya, bas):
        if eylem_dosya is not None:
            try:
                d = json.loads(b)
            except ValueError:
                a["bozuk"] += 1
                return
            z = None
            if isinstance(d, dict) and isinstance(d.get("tarih"), str) and isinstance(d.get("saat"), str):
                try:
                    z = utc_metin(dt.datetime.strptime(d["tarih"] + "T" + d["saat"][:5], "%Y-%m-%dT%H:%M").replace(tzinfo=H.TR_SAAT))
                except ValueError:
                    z = None
            a["eylem"].append((eylem_dosya, bas, z))
            return
        if b'"usage"' not in b and b"tool_use" not in b and b"tool_result" not in b:
            z = _TS.search(b)
            zaman = utc_iso(z.group(1).decode("ascii")) if z else None
            _ilk_zaman(a, zaman)
            m = _SID.search(b)
            if m:
                _oturum_ekle(a, m.group(1).decode("ascii", "replace"), zaman)
            if a.get("rd") is not None and b'"user"' in b and R.ON_SUZGEC.search(b):
                try:
                    d = json.loads(b)
                except ValueError:
                    d = None
                if isinstance(d, dict) and d.get("type") == "user":
                    a["rd"].mesaj(d)           # K74·2 belirleyici mesaj (fiş · şef sözü) yeni dilim açar
            return
        try:
            d = json.loads(b)
        except ValueError:
            a["bozuk"] += 1
            return
        if not isinstance(d, dict):
            return
        if a.get("rd") is not None and d.get("type") == "user" and R.ON_SUZGEC.search(b):
            a["rd"].mesaj(d)
        zaman = utc_iso(d.get("timestamp"))
        _ilk_zaman(a, zaman)
        sid = d.get("sessionId") or d.get("session_id")
        if isinstance(sid, str) and sid:
            _oturum_ekle(a, sid[:80], zaman)
        m = d.get("message")
        if not isinstance(m, dict):
            return
        u = m.get("usage")
        mid = m.get("id") or d.get("requestId") or d.get("request_id") or d.get("uuid")
        if isinstance(u, dict) and isinstance(mid, str) and mid:
            v = [u.get(k) if type(u.get(k)) is int and u.get(k) >= 0 else 0 for k in F]
            e = a["yanit"].get(mid)
            if e is None:
                a["yanit"][mid] = [zaman] + v
            else:
                if zaman and (e[0] is None or zaman < e[0]):
                    e[0] = zaman
                for i in range(4):
                    if v[i] > e[i + 1]:
                        e[i + 1] = v[i]
        c = m.get("content")
        if not isinstance(c, list):
            return
        for x in c:
            if not isinstance(x, dict):
                continue
            t = x.get("type")
            if t == "tool_use" and isinstance(x.get("id"), str) and x["id"]:
                tid = x["id"]
                if tid in a["cagri"]:
                    continue
                ad = str(x.get("name") or "")[:200]
                try:
                    s, _ = HS.sinifla(ad, x.get("input"), {"is_error": False, "content": ""})
                except Exception:                      # sınıflayıcı bir girdide düşerse çağrı yine sayılır (H3), sınıfı "yapılan"
                    s = {"H3", "H5"}
                a["cagri"][tid] = (ad, zaman, 1 if "H1" in s else 2, 1 if "H2" in s else 0)
                if a.get("rd") is not None:
                    a["rd"].cagri(1)
            elif t == "tool_result" and isinstance(x.get("tool_use_id"), str) and x["tool_use_id"]:
                hata = x.get("is_error") is True or HS.cikis_hatasi_mi(x.get("content"))
                a["sonuc"][x["tool_use_id"]] = 1 if hata else 0

    # — dosya —
    def dosya(self, yol, kaynak, rel):
        ys = str(yol)
        try:
            st = os.stat(ys)
        except OSError:
            return
        self.not_["dosya"] += 1
        db = self.db
        r = db.execute("select cihaz, inode, ofset, mtime, bas_ozet, bas_uz, tur, rol from imlec where yol = ?", (ys,)).fetchone()
        if r is None:
            tur = tur_bul(kaynak, rel)
            rol = rol_bul(kaynak, tur, yol, rel)
            ofset, yeni = 0, True
        else:
            cihaz, inode, ofset, mtime, bas_ozet, bas_uz, tur, rol = r
            yeni = False
            if (st.st_dev, st.st_ino) != (cihaz, inode) or st.st_size < ofset:
                ofset = 0
                self.not_["bastan"] += 1
            elif st.st_size == ofset and st.st_mtime == mtime:
                return
            elif bas_uz:
                try:
                    if _ozet(ys, bas_uz) != bas_ozet:
                        ofset = 0
                        self.not_["bastan"] += 1
                except OSError:
                    return
        dk = db.execute("select no, durum from dokum where yol = ?", (ys,)).fetchone() if kaynak != "eylem" else None
        rd = R.DokumDurumu(dk[1] if dk else None) if (kaynak == "oturum" and tur == "ust") else None
        a = {"yanit": {}, "cagri": {}, "sonuc": {}, "oturum": {}, "eylem": [], "satir": 0, "bozuk": 0, "ilk_zaman": None, "rd": rd}
        eylem_dosya = rel if kaynak == "eylem" else None
        bas = ofset
        try:
            with open(ys, "rb") as f:
                f.seek(ofset)
                kalan = b""
                while True:
                    parca = f.read(PARCA)
                    if not parca:
                        break
                    veri = kalan + parca
                    son = veri.rfind(b"\n")
                    if son < 0:
                        kalan = veri
                        continue
                    i = 0
                    while i <= son:
                        j = veri.index(b"\n", i)
                        if j > i:
                            a["satir"] += 1
                            self._satir(veri[i:j], a, eylem_dosya, bas + i)
                        i = j + 1
                    bas += son + 1
                    kalan = veri[son + 1:]
        except OSError:
            self.durum[kaynak] = "okunamadi"
            return
        yeni_ofset = bas
        self.not_["okunan_dosya"] += 1
        self.not_["bayt"] += yeni_ofset - ofset
        self.not_["satir"] += a["satir"]
        self.not_["bozuk"] += a["bozuk"]
        bu = min(BAS_UZ, yeni_ofset)
        try:
            oz = _ozet(ys, bu)
        except OSError:
            return
        simdi = utc_metin(self.simdi)
        # KOPYA DÖKÜM: kökün içinde başka yola kopyalanan ya da taşınan döküm, ilk BAS_UZ baytı (en az bir tam satır ve KOPYA_ESIK
        # bayt) aynı kaynakta başka bir yolun özetiyle aynıysa yeni döküm/koşu sayılmaz (jeton ve çağrı zaten tekil anahtarla tek).
        # Yalnız YENİ satırda karar verilir: eski satırlar yeniden sınıflanmaz, sayı düşmez, yüksek suyun altında donmaz.
        kopya = 0
        if yeni and bu >= KOPYA_ESIK:
            kopya = 1 if db.execute("select 1 from imlec where kaynak = ? and bas_uz = ? and bas_ozet = ? and yol != ? limit 1",
                                    (kaynak, bu, oz, ys)).fetchone() else 0
            self.not_["kopya"] += kopya
        with db:
            dk_no = None
            if kaynak != "eylem":
                dk_no = dk[0] if dk else db.execute("insert into dokum (yol, kaynak, tur, oturum) values (?,?,?,?)",
                                                    (ys, kaynak, tur, _ust_oturum(yol))).lastrowid
            if a["yanit"]:
                db.executemany(
                    "insert into yanit (mesaj_id, kaynak, zaman, girdi, cikti, onbellek_okuma, onbellek_yazma) values (?,?,?,?,?,?,?) "
                    "on conflict (mesaj_id) do update set girdi = max(girdi, excluded.girdi), cikti = max(cikti, excluded.cikti), "
                    "onbellek_okuma = max(onbellek_okuma, excluded.onbellek_okuma), "
                    "onbellek_yazma = max(onbellek_yazma, excluded.onbellek_yazma), "
                    "zaman = case when yanit.zaman is null or (excluded.zaman is not null and excluded.zaman < yanit.zaman) "
                    "then excluded.zaman else yanit.zaman end",
                    [(mid, kaynak, e[0], e[1], e[2], e[3], e[4]) for mid, e in a["yanit"].items()])
            if a["cagri"]:
                db.executemany("insert or ignore into cagri (tool_use_id, arac, zaman, kaynak, rol, basari, h2, dokum) "
                               "values (?,?,?,?,?,?,?,?)",
                               [(tid, v[0], v[1], kaynak, rol, v[2], v[3], dk_no) for tid, v in a["cagri"].items()])
            for tid, hata in a["sonuc"].items():
                cur = db.execute("update cagri set sonuc = case when ? = 1 then 4 else basari end where tool_use_id = ? and sonuc is null",
                                 (hata, tid))
                if cur.rowcount == 0 and db.execute("select 1 from cagri where tool_use_id = ?", (tid,)).fetchone() is None:
                    db.execute("insert or ignore into sonuc_bekleyen (tool_use_id, hata) values (?, ?)", (tid, hata))
            if a["oturum"]:
                # ilk = oturumun en erken satır zamanı (yoksa tur zamanı): çapa, W'den sonra doğan oturumu buradan ayırır
                db.executemany("insert into oturum (kimlik, kaynak, ilk) values (?,?,?) on conflict (kimlik) do update "
                               "set ilk = excluded.ilk where excluded.ilk < oturum.ilk",
                               [(s, kaynak, z or simdi) for s, z in a["oturum"].items()])
            if a["eylem"]:
                db.executemany("insert or ignore into eylem (dosya, ofset, zaman) values (?,?,?)", a["eylem"])
            if yeni:
                db.execute("insert into imlec (yol, kaynak, tur, rol, cihaz, inode, ofset, boyut, mtime, bas_ozet, bas_uz, ilk, son_okuma, "
                           "satir, bozuk, dogum, kopya) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                           (ys, kaynak, tur, rol, st.st_dev, st.st_ino, yeni_ofset, st.st_size, st.st_mtime, oz, bu, simdi, simdi,
                            a["satir"], a["bozuk"], a["ilk_zaman"] or utc_metin(dt.datetime.fromtimestamp(
                                getattr(st, "st_birthtime", None) or st.st_mtime, UTC)), kopya))
            else:
                db.execute("update imlec set cihaz = ?, inode = ?, ofset = ?, boyut = ?, mtime = ?, bas_ozet = ?, bas_uz = ?, "
                           "son_okuma = ?, satir = satir + ?, bozuk = bozuk + ? where yol = ?",
                           (st.st_dev, st.st_ino, yeni_ofset, st.st_size, st.st_mtime, oz, bu, simdi, a["satir"], a["bozuk"], ys))
            if dk_no is not None:
                yapan, kural = self.yapan_bul(yol, kaynak, tur, rd)
                self.not_["rol_degisen"] += self.yapan_yaz(dk_no, yapan, kural, rd.kayit() if rd is not None else None)

    def bekleyenler(self):
        """Sonucu çağrısından önce okunan (başka dosyada ya da sırada önce gelen) araç sonuçları: çağrı gelince bağlanır."""
        db = self.db
        with db:
            for tid, hata in db.execute("select tool_use_id, hata from sonuc_bekleyen where cozuldu = 0").fetchall():
                if db.execute("select 1 from cagri where tool_use_id = ?", (tid,)).fetchone() is None:
                    continue
                db.execute("update cagri set sonuc = case when ? = 1 then 4 else basari end where tool_use_id = ? and sonuc is null",
                           (hata, tid))
                db.execute("update sonuc_bekleyen set cozuldu = 1 where tool_use_id = ?", (tid,))

    def kaynak(self, ad, kok):
        if not kok.is_dir():
            self.durum[ad] = "kurulmadi"
            return
        try:
            liste = list(dosyalar(ad, kok))
        except OSError:
            self.durum[ad] = "okunamadi"
            return
        self.durum[ad] = "okundu"
        for p, rel in liste:
            self.dosya(p, ad, rel)
        if self.durum.get(ad) == "okundu":
            bilinen = self.db.execute("select count(*) from imlec where kaynak = ?", (ad,)).fetchone()[0]
            self.not_["kaybolan"] += max(0, bilinen - len(liste))

    # — git —
    def git(self):
        depolar = git_depolari()
        if not depolar:
            self.durum["git"] = "kurulmadi"
            return
        db = self.db
        okunan = 0
        for ortak, ad in depolar:
            r = subprocess.run(["git", "--git-dir=" + ortak, "rev-list", "--all"], capture_output=True, text=True, timeout=300)
            if r.returncode:
                continue
            okunan += 1
            hepsi = [h for h in r.stdout.split() if re.match(r"^[0-9a-f]{40}$", h)]
            bilinen = set()
            for i in range(0, len(hepsi), 500):
                parti = hepsi[i:i + 500]
                bilinen |= {x[0] for x in db.execute("select hash from git_commit where hash in (%s)" % ",".join("?" * len(parti)), parti)}
            yeni = [h for h in hepsi if h not in bilinen]
            if not yeni:
                continue
            r = subprocess.run(["git", "--git-dir=" + ortak, "log", "--no-walk=unsorted", "--stdin", "--numstat", "--format=C %H %ct"],
                               input="\n".join(yeni) + "\n", capture_output=True, text=True, timeout=600)
            if r.returncode:
                continue
            satirlar, h, e, s, z = [], None, 0, 0, None
            for l in r.stdout.splitlines():
                if l.startswith("C "):
                    if h:
                        satirlar.append((h, ad, e, s, z))
                    p = l.split()
                    h, e, s = p[1], 0, 0
                    z = utc_metin(dt.datetime.fromtimestamp(int(p[2]), UTC)) if len(p) > 2 and p[2].isdigit() else None
                else:
                    q = l.split("\t")
                    if len(q) >= 3 and q[0].isdigit() and q[1].isdigit():
                        e += int(q[0])
                        s += int(q[1])
            if h:
                satirlar.append((h, ad, e, s, z))
            with db:
                db.executemany("insert or ignore into git_commit (hash, depo, eklenen, silinen, zaman) values (?,?,?,?,?)", satirlar)
        self.durum["git"] = "okundu" if okunan else "okunamadi"

    # — otomasyon akışı yürütmeleri —
    def akis(self):
        anahtar = os.environ.get("N8N_API_KEY", "").strip()
        if not anahtar:
            self.durum["akis"] = "kurulmadi"
            return
        db = self.db
        imlec, sayfa, yeni = None, 0, []
        try:
            while sayfa < 400:                         # en çok 400 × 250 = 100 000 yürütme bir turda
                y = "/executions?limit=250&includeData=false" + ("&cursor=" + urllib.request.quote(imlec) if imlec else "")
                d = H._n8n(y, anahtar)
                parti = [c for c in (d.get("data") or []) if isinstance(c, dict) and c.get("id") is not None]
                sayfa += 1
                kimlik = [str(c["id"]) for c in parti]
                bilinen = {x[0] for x in db.execute("select kimlik from akis_calisma where kimlik in (%s)" % ",".join("?" * len(kimlik)),
                                                    kimlik)} if kimlik else set()
                for c in parti:
                    if str(c["id"]) not in bilinen:
                        yeni.append((str(c["id"]), utc_iso(c.get("startedAt")), str(c.get("status") or "")[:20]))
                imlec = d.get("nextCursor")
                if not imlec or not parti or bilinen:     # en yeniden eskiye: bilinene değince durulur
                    break
        except (urllib.error.URLError, OSError, ValueError):
            self.durum["akis"] = "okunamadi"
            return
        with db:
            db.executemany("insert or ignore into akis_calisma (kimlik, zaman, durum) values (?,?,?)", yeni)
        self.durum["akis"] = "okundu"

    # — Masters (arşiv sayımı; dizin mtime'ı değişmeyenin içeriği yeniden listelenmez) —
    def arsiv(self, kok):
        if not kok.is_dir():
            self.durum["arsiv"] = "kurulmadi"
            return
        db = self.db
        onceki = {r[0]: (r[1], r[2], r[3]) for r in db.execute("select yol, mtime_ns, dosya, altlar from masters_dizin")}
        guncel, toplam, yigin, liste_n = [], 0, [str(kok)], 0
        while yigin:
            p = yigin.pop()
            try:
                mt = os.stat(p).st_mtime_ns
            except OSError:
                continue
            e = onceki.get(p)
            if e is not None and e[0] == mt:
                n, altlar = e[1], json.loads(e[2])
            else:
                n, altlar = 0, []
                try:
                    with os.scandir(p) as it:
                        for x in it:
                            if x.name.startswith("_"):
                                continue
                            try:
                                d = x.is_dir(follow_symlinks=False)
                            except OSError:
                                continue
                            if d:
                                altlar.append(x.name)
                            else:
                                n += 1
                except OSError:
                    continue
                liste_n += 1
                guncel.append((p, mt, n, json.dumps(sorted(altlar), ensure_ascii=False)))
            toplam += n
            yigin.extend(os.path.join(p, a) for a in altlar)
        with db:
            db.executemany("insert into masters_dizin (yol, mtime_ns, dosya, altlar) values (?,?,?,?) on conflict (yol) do update "
                           "set mtime_ns = excluded.mtime_ns, dosya = excluded.dosya, altlar = excluded.altlar", guncel)
        self.masters = toplam
        self.not_["arsiv_listelenen_dizin"] = liste_n
        self.durum["arsiv"] = "okundu"

    def kos(self, kaynaklar=None, git=True, akis=True, arsiv=True, canli=None):
        t0 = time.time()
        k = kokler()
        for ad in ("oturum", "masaustu", "robot", "eylem"):
            if kaynaklar is None or ad in kaynaklar:
                self.kaynak(ad, k[ad])
        if self.durum.get("oturum") == "okundu":
            self.yapan_guncelle()
        self.bekleyenler()
        if git:
            self.git()
        if akis:
            self.akis()
        if arsiv:
            self.arsiv(k["arsiv"])
        self.canli = canli if canli is not None else canli_olc(self.simdi)
        self.not_["sure_sn"] = round(time.time() - t0, 1)
        with self.db:
            self.db.execute("insert or ignore into tur (zaman, sure_ms, bayt, satir, dosya, durum) values (?,?,?,?,?,?)",
                            (utc_metin(self.simdi) + ".%06d" % self.simdi.microsecond, int((time.time() - t0) * 1000),
                             self.not_["bayt"], self.not_["satir"], self.not_["okunan_dosya"], json.dumps(self.durum)))
        # Bu turda OKUNMAYAN kaynağın (--izle: git · akış · arşiv) durumu, onu okuyan son turun kaydından taşınır; tur satırına
        # yalnız bu turda ölçülen yazıldı (taşınan kendini beslemez). Hiç okunmadıysa "kurulmadi" kalır. Sayısı defterde/yüksek suda.
        tasinan = []
        for ad in [a for a, acik in (("git", git), ("akis", akis), ("arsiv", arsiv)) if not acik and a not in self.durum]:
            for (v,) in self.db.execute("select durum from tur where durum like ? order by zaman desc limit 1", ('%%"%s"%%' % ad,)):
                try:
                    d = json.loads(v).get(ad)
                except (ValueError, AttributeError):
                    d = None
                if d in DURUM:
                    self.durum[ad] = d
                    tasinan.append(ad)
        self.tasinan = tuple(tasinan)
        return self


# ——— git depoları ———————————————————————————————————————————————————————————————————————————————————————————————
def _git_tara(kok, derinlik):
    """kok altında (derinlik sınırlı) .git taşıyan dizinler. Masters, node_modules, arşiv ve .claude (worktree kopyaları) atlanır."""
    out, yigin = [], [(str(kok), 0)]
    while yigin:
        p, d = yigin.pop()
        try:
            with os.scandir(p) as it:
                for x in it:
                    if x.name == ".git":
                        out.append(p)
                    elif d < derinlik and x.is_dir(follow_symlinks=False) and x.name not in (
                            "Masters", "node_modules", "_arsiv", ".claude", "Library", ".Trash"):
                        yigin.append((x.path, d + 1))
        except OSError:
            continue
    return out


def git_depolari():
    """[(ortak git dizini, ad)]: RECLA_SAYAC_GIT (yol listesi, os.pathsep ile) ya da tarama ($ · ~/Documents/Recla · ~/.recla).
    Aynı deponun worktree'leri tek ortak dizine iner; klonlar ayrı dizindir ama commit tablosu hash'le tekil."""
    env = os.environ.get("RECLA_SAYAC_GIT")
    if env is not None:
        adaylar = [p for p in env.split(os.pathsep) if p]
    else:
        adaylar = _git_tara(H.OLCUM_KOK, 3) + _git_tara(EV / "Documents" / "Recla", 2) + _git_tara(EV / ".recla", 2)
    ortak = {}
    for d in adaylar:
        r = subprocess.run(["git", "-C", d, "rev-parse", "--path-format=absolute", "--git-common-dir"], capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip():
            c = r.stdout.strip()
            ortak.setdefault(c, pathlib.Path(c).parent.name if pathlib.Path(c).name == ".git" else pathlib.Path(c).name)
    return sorted(ortak.items(), key=lambda x: ("/.recla/" in x[0], x[0]))     # ana depo önce: commit'in "depo"su ilk görülen


# ——— sayaç (defterden) ——————————————————————————————————————————————————————————————————————————————————————————————
def _bir(db, sql, arg=()):
    return db.execute(sql, arg).fetchone()[0] or 0


def guncel(db, masters=None, durum=None):
    """Defterin bugünkü SUM'ları (birim ve kaynak başına). Hiç okunmamış kaynağın birimi YAZILMAZ (0 değil; XJUqWH34:15): kaynak bu
    turda okunduysa ya da defterde satırı varsa yazılır. masters: bu turda sayılan arşiv dosyası (yoksa o birim yazılmaz)."""
    durum = durum or {}
    b, k = {}, {x: {} for x in KAYNAK}
    for kaynak in ("oturum", "masaustu", "robot"):
        dokum = _bir(db, "select count(*) from imlec where kaynak = ? and kopya = 0", (kaynak,))
        if not dokum and durum.get(kaynak) != "okundu":
            continue
        o, y, n = db.execute("select coalesce(sum(girdi + onbellek_okuma + onbellek_yazma), 0), coalesce(sum(cikti), 0), count(*) "
                             "from yanit where kaynak = ?", (kaynak,)).fetchone()
        k[kaynak].update(jeton=o + y, jeton_okunan=o, jeton_yazilan=y, yanit=n, dokum=dokum)
        k[kaynak]["cagri"] = _bir(db, "select count(*) from cagri where kaynak = ?", (kaynak,))
        k[kaynak]["kosu"] = sum(n for t, n in db.execute("select tur, count(*) from imlec where kaynak = ? and kopya = 0 group by tur",
                                                          (kaynak,)) if (kaynak, t) not in KOPYA)
        k[kaynak]["oturum"] = _bir(db, "select count(*) from oturum where kaynak = ?", (kaynak,))
    for kaynak, birim, sql in (("eylem", "eylem", "select count(*) from eylem"),
                               ("git", "git_satir", "select coalesce(sum(eklenen + silinen), 0) from git_commit"),
                               ("git", "git_commit", "select count(*) from git_commit"),
                               ("akis", "akis_calismasi", "select count(*) from akis_calisma")):
        n = _bir(db, sql)
        if n or durum.get(kaynak) == "okundu":
            k[kaynak][birim] = n
    if masters is not None:
        k["arsiv"]["arsiv_dosya"] = masters
    uc = [x for x in ("oturum", "masaustu", "robot") if k[x]]
    if uc:
        for x in ("jeton", "jeton_okunan", "jeton_yazilan", "yanit", "cagri", "dokum", "kosu"):
            b[x] = sum(k[kaynak].get(x, 0) for kaynak in uc)
        b["oturum"] = _bir(db, "select count(*) from oturum")          # oturum kimliği kaynaklar arası tekil
        b["arac_adi"] = _bir(db, "select count(distinct arac) from cagri")
    for kaynak in ("eylem", "git", "akis", "arsiv"):
        b.update(k[kaynak])
    return b, {x: v for x, v in k.items() if v}


# ——— K74·2 geriye dönük rol geçişi (eski satır silinmez; yalnız boş alan dolar) ——————————————————————————————————————————————
_TU_ID = re.compile(rb'"id"\s*:\s*"(toolu_[A-Za-z0-9_-]+)"')


def rol_gecis(db, simdi=None):
    """(1) imleçteki her döküm (oturum · masaüstü · robot) için dokum satırı; (2) üst dökümün rol durumu dökümün DEFTERCE okunmuş
    kısmından (imleç ofsetine kadar), silinmiş üst döküm yalnız meta/akis kuralıyla (kural sonuna "+dokum_yok"); (3) eski çağrının
    dökümü: diskteki dökümler ilk okunma sırasıyla taranır, çağrı YALNIZ kendi kaynağındaki (cagri.kaynak) ilk dökümüne bağlanır
    (insert or ignore'un ilk yazan kuralıyla aynı); dökümü silinmiş çağrı boş kalır → siniflanmadi. Dönüş: sayılar."""
    t0 = time.time()
    t = Tur(db, simdi)
    out = {"dokum_yeni": 0, "ust": 0, "ust_dokum_yok": 0, "eslenen_cagri": 0, "taranan_dosya": 0, "okunamayan": 0}
    satirlar = db.execute("select yol, kaynak, tur, ofset, ilk from imlec where kaynak in ('oturum', 'masaustu', 'robot') "
                          "order by ilk, yol").fetchall()
    with db:
        for yol, kaynak, tur, _of, _ilk in satirlar:
            if db.execute("select 1 from dokum where yol = ?", (yol,)).fetchone() is None:
                db.execute("insert into dokum (yol, kaynak, tur, oturum) values (?,?,?,?)", (yol, kaynak, tur, _ust_oturum(yol)))
                out["dokum_yeni"] += 1
    with db:
        for yol, kaynak, tur, of, _ilk in satirlar:
            no, durum = db.execute("select no, durum from dokum where yol = ?", (yol,)).fetchone()
            if kaynak == "oturum" and tur == "ust":
                if os.path.exists(yol):
                    rd = R.dokum_durumu(yol, bitis=of)
                    y, k = t.yapan_bul(pathlib.Path(yol), kaynak, tur, rd)
                    t.yapan_yaz(no, y, k, rd.kayit())
                    out["ust"] += 1
                else:
                    y, k = t.yapan_bul(pathlib.Path(yol), kaynak, tur, R.DokumDurumu(durum))
                    t.yapan_yaz(no, y, k + "+dokum_yok", None)
                    out["ust_dokum_yok"] += 1
            else:
                y, k = t.yapan_bul(pathlib.Path(yol), kaynak, tur, None)
                t.yapan_yaz(no, y, k, None)
    for yol, kaynak, tur, of, _ilk in satirlar:
        no = db.execute("select no from dokum where yol = ?", (yol,)).fetchone()[0]
        try:
            fh = open(yol, "rb")
        except OSError:
            out["okunamayan"] += 1
            continue
        ids, okunan = [], 0
        with fh:
            for ham in fh:
                okunan += len(ham)
                if okunan > of:
                    break
                if b"tool_use" in ham:
                    ids.extend(x.decode("ascii") for x in _TU_ID.findall(ham))
        out["taranan_dosya"] += 1
        if ids:
            with db:
                cur = db.executemany("update cagri set dokum = ? where tool_use_id = ? and kaynak = ? and dokum is null",
                                     [(no, i, kaynak) for i in ids])
                out["eslenen_cagri"] += cur.rowcount
    out["eslenmeyen_cagri"] = _bir(db, "select count(*) from cagri where kaynak in ('oturum', 'masaustu', 'robot') and dokum is null")
    out["sure_sn"] = round(time.time() - t0, 1)
    return out


# ——— yüksek su · çapa · ayna ————————————————————————————————————————————————————————————————————————————————————————
# Yayına giden değer = MAX(bugünkü SUM, defterin yüksek suyu, çapa terimi). Dış kaynaklar (ayna JSON · basılı sayac-son.json ·
# --yaz hedefi · yayındaki /robots/sayac.json) defterin bilmediği bir değer taşıyorsa (defter kayboldu, eskisiyle değişti, makine
# ya da hesap devredildi) o değer ÇAPA olur: çapa terimi = P + (çapa zamanı W'den SONRA doğan hareket). W'den önceki satırlar P'nin
# içinde sayılmış kabul edilir: defter kaybından sonra yeniden okunan eski döküm çift sayılmaz, yeni hareket AYNI turda eklenir,
# arşivlenip silinen döküm sayıyı düşürmez. Zamansız birim (arşiv dosyası: Masters'ın o anki sayımı) çapadan bu yana büyümeyi
# ekler. Çapa zamanı: jeton · yanıt · çağrı → yanıtın ve çağrının kendi satır zamanı; döküm · koşu → dökümün en erken satırı
# (satırında zaman yoksa dosyanın doğumu);
# oturum → en erken satırı; araç adı → ilk çağrısı; eylem · git · akış → kendi zamanı. [TÜRETİLDİ: ders kapsamıyor]
AYNA_SURUM = 2
UC = ("oturum", "masaustu", "robot")
_UTC_METIN = re.compile(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$")
_JETON_IFADE = {"jeton": "girdi + cikti + onbellek_okuma + onbellek_yazma", "jeton_okunan": "girdi + onbellek_okuma + onbellek_yazma",
                "jeton_yazilan": "cikti", "yanit": "1"}


def anahtar_coz(anahtar):
    """'birim' → (None, birim) · 'kaynak:birim' → (kaynak, birim) · küme dışı → None."""
    if not isinstance(anahtar, str):
        return None
    if ":" in anahtar:
        kaynak, birim = anahtar.split(":", 1)
        return (kaynak, birim) if kaynak in KAYNAK and birim in KAYNAK_BIRIM[kaynak] else None
    return (None, anahtar) if anahtar in BIRIM else None


def sayac_duz(o):
    """sayac.json → {anahtar: değer} ('birim' ve 'kaynak:birim')."""
    d = dict(o.get("birim") or {})
    for kaynak, v in (o.get("kaynak") or {}).items():
        for x, n in v.items():
            d["%s:%s" % (kaynak, x)] = n
    return d


def sayac_dosyasi(yol, ad):
    """Basılı ya da yayındaki sayaç → (ad, W, düz sözlük); yok, okunamıyor ya da kapıdan geçmiyorsa None."""
    try:
        o = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
    except (OSError, ValueError, TypeError):
        return None
    return sayac_kaynagi(o, ad)


def sayac_kaynagi(o, ad):
    try:
        sayac_kapisi(o)
        w = utc_metin(dt.datetime.fromisoformat(o["olcum_zamani"]))
    except (SayacDurdu, ValueError, TypeError):
        return None
    return (ad, w, sayac_duz(o))


def ayna_yolu():
    return pathlib.Path(str(defter_yolu()) + ".yuksek-su.json")


def ayna2_yolu():
    """İKİNCİ ayna, defterden BAŞKA dizinde: ~/.recla bütünüyle (defter + ayna) kaybolsa da yüksek su kalır (29 Eyl onarım 2: "defter
    ve ayna aynı dizinde; ikisi birlikte kaybolursa ve basılı dosya ile uzak okuyucu yoksa sayaç düşüyor"). $/_arsiv hareket_arsiv'in
    kökü: eski dökümler oraya taşınır, sayacın yüksek suyu da orada kalır. RECLA_SAYAC_AYNA2 ile değişir ("" = kapalı); başka bir
    defterle (RECLA_SAYAC_DEFTER) koşan tur gerçek ikinci aynayı okumaz, yazmaz (sınama gerçek sayıya dokunmasın)."""
    if "RECLA_SAYAC_AYNA2" in os.environ:
        v = os.environ["RECLA_SAYAC_AYNA2"].strip()
        return pathlib.Path(v) if v else None
    if os.environ.get("RECLA_SAYAC_DEFTER"):
        return None
    return H.OLCUM_KOK / "_arsiv" / "sayac" / "hareket-yuksek-su.json"


AYNA2_DURUM = {"durum": "kapali"}     # son turda ikinci aynanın yazımı: kapali · yazildi · yazilamadi (özet satırı söyler, gizlemez)


def ayna_oku(yol=None, ad="ayna"):
    """Ayna → (ad, W, değerler). Sürüm 2: {"surum": 2, "zaman": W, "deger": {…}}; sürüm 1 (düz sözlük): W = dosyanın mtime'ı."""
    yol = yol or ayna_yolu()
    try:
        v = json.loads(yol.read_text(encoding="utf-8"))
        mt = yol.stat().st_mtime
    except (OSError, ValueError):
        return None
    if isinstance(v, dict) and v.get("surum") == AYNA_SURUM and isinstance(v.get("deger"), dict):
        w = v.get("zaman")
        return (ad, w if isinstance(w, str) and _UTC_METIN.match(w) else None, v["deger"])
    if isinstance(v, dict):
        return (ad, utc_metin(dt.datetime.fromtimestamp(mt, UTC)), v)
    return None


def aynalar():
    """Okunabilen aynalar: defterin yanındaki + ikinci (başka dizin)."""
    out = [ayna_oku()]
    y2 = ayna2_yolu()
    if y2 is not None:
        out.append(ayna_oku(y2, "ayna2"))
    return [x for x in out if x]


def _ayna_yaz(yol, z, tum):
    """Atomik yazım (geçici dosya + os.replace), izin 600. Yalnız anahtar (küme kodu) ve sayı taşır."""
    yol.parent.mkdir(parents=True, exist_ok=True)
    tmp = yol.with_suffix(".tmp")
    tmp.write_text(json.dumps({"surum": AYNA_SURUM, "zaman": z, "deger": tum}, sort_keys=True), encoding="utf-8")
    _yalniz_sahip(tmp)
    os.replace(str(tmp), str(yol))


def basili_yolu():
    """Basılı son durum (tools/kur/sayac-son.json). RECLA_SAYAC_BASILI ile değişir ("" = yok); başka bir defterle (RECLA_SAYAC_DEFTER)
    koşan tur deponun basılı dosyasını miras almaz (sınama gerçek sayıyı okumasın)."""
    if "RECLA_SAYAC_BASILI" in os.environ:
        v = os.environ["RECLA_SAYAC_BASILI"].strip()
        return pathlib.Path(v) if v else None
    if os.environ.get("RECLA_SAYAC_DEFTER"):
        return None
    return KUR / "sayac-son.json"


def dis_kaynaklar(ek=()):
    """Defterin dışındaki yüksek su kaynakları: iki ayna · basılı dosya · ek (--yaz hedefi, yayındaki okuyucu)."""
    out = aynalar()
    b = basili_yolu()
    if b is not None:
        out.append(sayac_dosyasi(b, "basili"))
    return [x for x in out + list(ek) if x]


def sonrasi(db, anahtar, w):
    """W'den (UTC metni) SONRA doğan hareket; birim zamansızsa ya da W yoksa None."""
    c = anahtar_coz(anahtar)
    if c is None or not isinstance(w, str) or not _UTC_METIN.match(w):
        return None
    kaynak, birim = c
    ks = (kaynak,) if kaynak else UC
    yer = ",".join("?" * len(ks))
    if birim in _JETON_IFADE:
        return _bir(db, "select coalesce(sum(%s), 0) from yanit where zaman > ? and kaynak in (%s)" % (_JETON_IFADE[birim], yer), (w,) + ks)
    if birim == "cagri":
        return _bir(db, "select count(*) from cagri where zaman > ? and kaynak in (%s)" % yer, (w,) + ks)
    if birim in ("dokum", "kosu"):
        return sum(n for kk, tt, n in db.execute("select kaynak, tur, count(*) from imlec where dogum > ? and kopya = 0 and kaynak in (%s) "
                                                 "group by 1, 2" % yer, (w,) + ks)
                   if birim == "dokum" or (kk, tt) not in KOPYA)
    if birim == "oturum":
        if kaynak:
            return _bir(db, "select count(*) from oturum where ilk > ? and kaynak = ?", (w, kaynak))
        return _bir(db, "select count(*) from oturum where ilk > ?", (w,))
    if birim == "arac_adi":
        return _bir(db, "select count(*) from (select min(zaman) m from cagri group by arac) where m > ?", (w,))
    sql = {"eylem": "select count(*) from eylem where zaman > ?",
           "git_satir": "select coalesce(sum(eklenen + silinen), 0) from git_commit where zaman > ?",
           "git_commit": "select count(*) from git_commit where zaman > ?",
           "akis_calismasi": "select count(*) from akis_calisma where zaman > ?"}.get(birim)
    return _bir(db, sql, (w,)) if sql else None


def yuksek_su(db, b, k, simdi, dis=()):
    """Yayına giden değer = MAX(güncel, yüksek su, çapa terimi); yüksek su yalnız artar (defter tetiği). Bu turda ölçülmeyen ama
    daha önce yayınlanan her anahtar (kaynak kırılımı dahil) yüksek suyuyla kalır. dis: [(ad, W, {anahtar: değer})]."""
    olcum = dict(b)
    for kaynak, d in k.items():
        for x, v in d.items():
            olcum["%s:%s" % (kaynak, x)] = v
    eski = {r[0]: r[1] for r in db.execute("select birim, deger from yuksek_su")}
    capa = {r[0]: (r[1], r[2], r[3]) for r in db.execute("select birim, deger, zaman, taban from capa")}
    enbuyuk = {}
    for ad, w, d in dis:
        for a_, v in (d or {}).items():
            if anahtar_coz(a_) is None or not _sayi(v):
                continue
            e = enbuyuk.get(a_)
            if e is None or v > e[0] or (v == e[0] and (w or "") > (e[1] or "")):
                enbuyuk[a_] = (v, w, ad)

    def terim(a_, p, w, taban):
        s = sonrasi(db, a_, w)
        return p + (s if s is not None else max(0, olcum.get(a_, 0) - (taban or 0)))

    z = utc_metin(simdi)
    out = {}
    with db:
        for a_ in sorted(set(olcum) | {x for x in eski if anahtar_coz(x)} | set(enbuyuk)):
            yayin = max(olcum.get(a_, 0), eski.get(a_, 0))
            if a_ in capa:
                yayin = max(yayin, terim(a_, *capa[a_]))
            e = enbuyuk.get(a_)
            if e and e[0] > eski.get(a_, 0):
                # Dış değer defterin kendi yüksek suyundan büyük: defter onu hiç yayınlamadı (kayboldu, eskisiyle değişti, devredildi).
                # Defterin W'ye kadar açıkladığı (bugünkü sayı − W'den sonra doğan) P'den küçükse P çapa olur. max(güncel, P) YETMEZ:
                # kayıptan sonraki yeni hareket kaybolan satırları örter, sayaç donar ya da kaybı sessizce yutar (29 Eyl T6 · T7).
                p, w, ad = e
                sonra = sonrasi(db, a_, w)
                simdiki = olcum.get(a_, 0)
                aciklanan = simdiki - sonra if sonra is not None else simdiki
                # Zamansız birimde çapa yalnız bu turda ölçüldüyse: ölçülmeyen kaynağın tabanı 0 olur, kök geri gelince eski
                # dosyalar çift sayılırdı. Zamanlı birimde W'den önceki satır zaten hiç eklenmez.
                if p > aciklanan and (sonra is not None or a_ in olcum):
                    yeni = terim(a_, p, w, simdiki)
                    if a_ not in capa or yeni > terim(a_, *capa[a_]):
                        db.execute("insert into capa (birim, deger, zaman, taban, kaynak, kuruldu) values (?,?,?,?,?,?) on conflict "
                                   "(birim) do update set deger = excluded.deger, zaman = excluded.zaman, taban = excluded.taban, "
                                   "kaynak = excluded.kaynak, kuruldu = excluded.kuruldu", (a_, p, w, simdiki, ad, z))
                    yayin = max(yayin, yeni)
                yayin = max(yayin, p)
            db.execute("insert into yuksek_su (birim, deger, zaman) values (?,?,?) on conflict (birim) do update "
                       "set deger = excluded.deger, zaman = excluded.zaman where excluded.deger > yuksek_su.deger", (a_, yayin, z))
            out[a_] = yayin
    out_b, out_k = {}, {}
    for a_, v in out.items():
        kaynak, birim = anahtar_coz(a_)
        if kaynak is None:
            out_b[birim] = v
        else:
            out_k.setdefault(kaynak, {})[birim] = v
    # Ayna: defterin BÜTÜN yüksek suyu (bu turda ölçülmeyen anahtar dahil) + iki aynada kalan geçerli anahtar; hiçbiri düşmez.
    # İki ayna aynı içeriği taşır; biri kaybolsa öteki bir sonraki turda onu yeniden kurar.
    tum = {r[0]: r[1] for r in db.execute("select birim, deger from yuksek_su") if anahtar_coz(r[0])}
    for onceki in aynalar():
        for a_, v in (onceki[2] or {}).items():
            if anahtar_coz(a_) and _sayi(v) and v > tum.get(a_, -1):
                tum[a_] = v
    _ayna_yaz(ayna_yolu(), z, tum)
    y2 = ayna2_yolu()
    if y2 is None:
        AYNA2_DURUM["durum"] = "kapali"
    else:
        try:
            _ayna_yaz(y2, z, tum)
            AYNA2_DURUM["durum"] = "yazildi"
        except OSError as e:                  # ikinci ayna yazılamazsa tur durmaz (defter + ilk ayna yazıldı); özet satırı söyler
            AYNA2_DURUM["durum"] = "yazilamadi (%s)" % type(e).__name__
    return out_b, out_k


def ilk_gun(db):
    """Sayılan model yanıtlarının ve araç çağrılarının en eski günü (Türkiye saati): jeton ve çağrı serisinin başı. git'in kendi
    geçmişi daha eskidir (29 Eyl ölçümü: 24 Mart), bu güne katılmaz: sayfa "… günden beri" derken jeton serisini anlatır."""
    adaylar = [db.execute("select min(zaman) from yanit").fetchone()[0], db.execute("select min(zaman) from cagri").fetchone()[0]]
    adaylar = [a for a in adaylar if a]
    if not adaylar:
        return None
    return (dt.datetime.strptime(min(adaylar)[:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=UTC).astimezone(H.TR_SAAT)).strftime("%Y-%m-%d")


# ——— K74·2 rol kırılımı (fiş 20261009-0845) ————————————————————————————————————————————————————————————————————————————
# Sayaç dosyasında YEREL alan: rol (kova: robot · insan · sef · siniflanmadi) · robot_kirilim (robot kovasının beş rolü) · tanım · insan rolü ·
# kapsam cümlesi. Sürüm 5 paketine GİRMEZ (paket() yalnız birim · kaynak · durum taşır; 0089 şeması değişmedi): canlı /robots/sayac.json
# için göç taslağı ayrı (kullanıcı "evet"). Kova arası yer değiştirme (yeniden sınıflama) toplamı değiştirmez; toplam = defterdeki
# çağrı sayısı (yüksek su değil), "kontrol" alanı farkı basar (0 olmalı).
ROL_BIRIM = ("cagri", "dokum", "dokum_cagrili")
KAPSAM = ("yalnız bu Mac kullanıcısının dökümleri (üst döküm · alt ajan · iş akışı ajanı · masaüstü · robot.sh akışı); öteki Mac "
          "kullanıcıları, dış servisler ve silinmiş döküm içeriği dahil değil; çağrı tekil kimlikle bir kez sayılır; rolü eşlenemeyen "
          "çağrı 'sınıflanmadı' satırında")


def rol_kirilim(db):
    """(rol_ayrinti, rol, kontrol). Çağrı: cagri.dokum → dokum.yapan (dokum'u boş = eşlenemedi → siniflanmadi). Döküm: kopya
    olmayan (imlec.kopya = 0) ve KOPYA türü olmayan döküm (masaüstü denetim dökümü, robot akışı: başka dökümün kopyası);
    dokum_cagrili = bunlardan en az bir çağrısı bu dökümün kendisine bağlı olan (denetim 9 Eki: 329 iş akışı + 2 denetçi dökümü
    çağrısız). İş akışı günlüğü (journal) kendi rolünde/kovasında (gunluk), robot döküm sayısına girmez."""
    ay = {x: {"cagri": 0, "dokum": 0, "dokum_cagrili": 0} for x in R.ROL}
    for y, n in db.execute("select coalesce(d.yapan, 'siniflanmadi'), count(*) from cagri c left join dokum d on d.no = c.dokum "
                           "where c.kaynak in ('oturum', 'masaustu', 'robot') group by 1"):
        ay[y if y in ay else "siniflanmadi"]["cagri"] += n
    for y, kaynak, t, n, nc in db.execute(
            "select d.yapan, d.kaynak, d.tur, count(*), sum(exists (select 1 from cagri c where c.dokum = d.no)) "
            "from dokum d join imlec i on i.yol = d.yol where i.kopya = 0 group by 1, 2, 3"):
        if (kaynak, t) not in KOPYA:
            ay[y if y in ay else "siniflanmadi"]["dokum"] += n
            ay[y if y in ay else "siniflanmadi"]["dokum_cagrili"] += nc or 0
    kova = {k: {b: sum(ay[r][b] for r in R.KOVA[k]) for b in ROL_BIRIM} for k in R.KOVA_SIRA}
    toplam = _bir(db, "select count(*) from cagri where kaynak in ('oturum', 'masaustu', 'robot')")
    return ({x: v for x, v in ay.items() if v["cagri"] or v["dokum"]}, kova,
            {"cagri_defter": toplam, "cagri_rol": sum(v["cagri"] for v in kova.values()),
             "fark": toplam - sum(v["cagri"] for v in kova.values())})


def sayac_nesnesi(tur, dis=()):
    """/robots/sayac.json biçimi (yalnız sayı · zaman · küme kodu). dis: ek yüksek su kaynakları (dis_kaynaklar'a eklenir).
    K74·2 rol alanları yerel dosyada (rol_kirilim); pakete girmez."""
    db = tur.db
    b, k = guncel(db, tur.masters, tur.durum)
    yb, yk = yuksek_su(db, b, k, tur.simdi, dis_kaynaklar(dis))
    durum = {x: tur.durum.get(x, "kurulmadi") for x in KAYNAK}
    o = {"surum": SURUM, "olcum_zamani": tr_iso(tur.simdi), "ilk_gun": ilk_gun(db),
         "birim": {x: yb[x] for x in BIRIM if x in yb},
         "kaynak": {x: {y: yk[x][y] for y in KAYNAK_BIRIM[x] if y in yk.get(x, {})} for x in KAYNAK if yk.get(x)},
         "durum": durum}
    if durum.get("oturum") == "okundu" or _bir(db, "select count(*) from dokum"):
        ay, kova, kontrol = rol_kirilim(db)
        # robot kırılımı (K74·2 beş rol); sınıflanmadı kovasının alt kırılımı (masaüstü · başka başsız) yalnız --rol çıktısında:
        # "basiz" ps kırılımının adıdır, yayın sızıntı sınaması onu arar (K25)
        o.update(rol=kova, robot_kirilim={x: ay.get(x, {"cagri": 0, "dokum": 0, "dokum_cagrili": 0}) for x in R.KOVA["robot"]},
                 rol_kontrol=kontrol,
                 robot_tanim=R.ROBOT_TANIM, insan_rolu=R.INSAN_ROLU, kapsam=KAPSAM)
    return o


def anlik_nesnesi(tur):
    """/robots/anlik.json biçimi: şu an koşan SINIF SINIF (K25: kosan · kosan_toplam · ölçülemeyen sınıflar ayrı listede, toplama girmez)
    · son 60 sn hareket · son 60 dk dakika özeti. Yayından önce K25 kapısı (ps alt sınır; ölçülemeyen sınıf 0 yazılmaz)."""
    db = tur.db
    simdi = tur.simdi
    dokum = kosan_dokum(db, simdi)
    tur.not_["kosan_dokum"] = dokum
    kosan, yok = kosan_hesapla(dokum, tur.durum, tur.canli)
    a = {"surum": SURUM, "olcum_zamani": tr_iso(simdi), "kosan_sn": KOSAN_SN, "pencere_sn": ANLIK_SN,
         "kosan": kosan, "kosan_toplam": sum(kosan.values()), "olculemedi": yok, "son60": son60_olc(db, simdi),
         "dakika": dakika_ozeti(db, simdi, DAKIKA_DK)}
    kosan_kapisi(a, tur.canli, tur.durum)
    return a


def son60_olc(db, simdi):
    """Son ANLIK_SN içinde: araç çağrısı · model yanıtı · jeton (satırın kendi zamanıyla)."""
    s60 = utc_metin(simdi - dt.timedelta(seconds=ANLIK_SN))
    son = utc_metin(simdi + dt.timedelta(seconds=5))
    y = db.execute("select count(*), coalesce(sum(girdi + cikti + onbellek_okuma + onbellek_yazma), 0) from yanit where zaman >= ? and zaman <= ?",
                   (s60, son)).fetchone()
    return {"cagri": _bir(db, "select count(*) from cagri where zaman >= ? and zaman <= ?", (s60, son)), "yanit": y[0], "jeton": y[1]}


def dakika_ozeti(db, simdi, dakika):
    """[[dakika (TR), sınıf, rol, sayı], …]: H3 her çağrı · H1 okuma · H2 ölçüm (hatasız) · H4 hata ya da ret. Sıfır yazılmaz."""
    alt = utc_metin(simdi - dt.timedelta(minutes=dakika))
    ust = utc_metin(simdi + dt.timedelta(seconds=5))
    out = []
    for dk, rol, h3, h1, h2, h4 in db.execute(
            "select substr(zaman, 1, 16), rol, count(*), sum(sonuc = 1), sum(h2 = 1 and sonuc in (1, 2)), sum(sonuc = 4) "
            "from cagri where zaman >= ? and zaman <= ? group by 1, 2 order by 1, 2", (alt, ust)):
        if rol not in DAKIKA_ROL:
            rol = "genel"
        for sinif, n in (("H1", h1), ("H2", h2), ("H3", h3), ("H4", h4)):
            if n:
                out.append([dk_tr(dk), sinif, rol, int(n)])
    return out


# ——— kapı ————————————————————————————————————————————————————————————————————————————————————————————————————————
def _sayi(x):
    return type(x) is int and 0 <= x <= SAYI_UST


def sayac_kapisi(o):
    """sayac.json: yalnız beklenen alanlar; birim/kaynak kapalı kümeden; her değer negatif olmayan tamsayı; zaman ISO; metin 0."""
    if not isinstance(o, dict) or set(o) - {"surum", "olcum_zamani", "ilk_gun", "birim", "kaynak", "durum", "yazici", "guncellendi",
                                          "rol", "robot_kirilim", "rol_kontrol", "robot_tanim", "insan_rolu", "kapsam"}:
        raise SayacDurdu("sayaç: beyaz liste dışı üst alan")
    # K74·2 yerel rol alanları: kapalı kümeler + sayı; metin alanları yalnız sabit tanım cümleleri (kodda, yol/ad yok)
    if "rol" in o and (not isinstance(o["rol"], dict) or set(o["rol"]) - set(R.KOVA_SIRA)
                       or any(not isinstance(v, dict) or set(v) - set(ROL_BIRIM) or not all(_sayi(x) for x in v.values())
                              for v in o["rol"].values())):
        raise SayacDurdu("sayaç: rol kovası küme dışı")
    if "robot_kirilim" in o and (not isinstance(o["robot_kirilim"], dict) or set(o["robot_kirilim"]) - set(R.KOVA["robot"])
                                 or any(not isinstance(v, dict) or set(v) - set(ROL_BIRIM) or not all(_sayi(x) for x in v.values())
                                        for v in o["robot_kirilim"].values())):
        raise SayacDurdu("sayaç: robot kırılımı küme dışı")
    if "rol_kontrol" in o and (not isinstance(o["rol_kontrol"], dict) or set(o["rol_kontrol"]) - {"cagri_defter", "cagri_rol", "fark"}
                               or not all(isinstance(x, int) for x in o["rol_kontrol"].values())):
        raise SayacDurdu("sayaç: rol kontrolü biçim dışı")
    for ad, deger in (("robot_tanim", R.ROBOT_TANIM), ("insan_rolu", R.INSAN_ROLU), ("kapsam", KAPSAM)):
        if ad in o and o[ad] != deger:
            raise SayacDurdu("sayaç: %s sabit cümleden farklı" % ad)
    if o.get("surum") != SURUM or not _ISO_TAM.match(str(o.get("olcum_zamani"))):
        raise SayacDurdu("sayaç: sürüm ya da ölçüm zamanı biçim dışı")
    if o.get("ilk_gun") is not None and not _GUN.match(str(o["ilk_gun"])):
        raise SayacDurdu("sayaç: ilk gün biçim dışı")
    if not isinstance(o.get("birim"), dict) or any(k not in BIRIM or not _sayi(v) for k, v in o["birim"].items()):
        raise SayacDurdu("sayaç: birim küme dışı ya da değer sayı değil")
    if not isinstance(o.get("kaynak"), dict):
        raise SayacDurdu("sayaç: kaynak nesne değil")
    for kaynak, d in o["kaynak"].items():
        if kaynak not in KAYNAK or not isinstance(d, dict) or any(k not in KAYNAK_BIRIM[kaynak] or not _sayi(v) for k, v in d.items()):
            raise SayacDurdu("sayaç: kaynak kırılımı küme dışı")
    if not isinstance(o.get("durum"), dict) or any(k not in KAYNAK or v not in DURUM for k, v in o["durum"].items()):
        raise SayacDurdu("sayaç: kaynak durumu küme dışı")
    _metin(o)
    return True


def anlik_kapisi(o):
    """anlik.json: yalnız beklenen alanlar · koşan kapalı küme (KOSAN_SINIF), değer negatif olmayan tamsayı · ölçülemeyen sınıflar
    ayrı listede (kapalı küme, tekrarsız, koşan'la kesişmez; ikisinin birleşimi = KOSAN_SINIF) · son 60 sn kapalı küme · metin 0.
    Kimlik, yol, hesap adı ne anahtar ne değer olabilir → DUR."""
    if not isinstance(o, dict) or set(o) - {"surum", "olcum_zamani", "kosan_sn", "pencere_sn", "kosan", "kosan_toplam", "olculemedi",
                                          "son60", "dakika", "yazici", "guncellendi", "simdi"}:
        raise SayacDurdu("anlık: beyaz liste dışı üst alan")
    if o.get("surum") != SURUM or not _ISO_TAM.match(str(o.get("olcum_zamani"))):
        raise SayacDurdu("anlık: sürüm ya da ölçüm zamanı biçim dışı")
    if not (_sayi(o.get("kosan_sn")) and _sayi(o.get("pencere_sn")) and _sayi(o.get("kosan_toplam"))):
        raise SayacDurdu("anlık: pencere ya da toplam sayı değil")
    if not isinstance(o.get("kosan"), dict) or any(k not in KOSAN_SINIF or not _sayi(v) for k, v in o["kosan"].items()):
        raise SayacDurdu("anlık: koşan kümesi dışı")
    yok = o.get("olculemedi")
    if not isinstance(yok, list) or any(not isinstance(x, str) or x not in KOSAN_SINIF for x in yok) or len(set(yok)) != len(yok):
        raise SayacDurdu("anlık: ölçülemeyen sınıf listesi kümesi dışı")
    if set(yok) & set(o["kosan"]) or set(yok) | set(o["kosan"]) != set(KOSAN_SINIF):
        raise SayacDurdu("anlık: her sınıf ya sayılır ya ölçülemeyen listesindedir (ikisi birden ya da hiçbiri değil)")
    if sum(o["kosan"].values()) != o["kosan_toplam"]:
        raise SayacDurdu("anlık: koşan toplamı tutmuyor")
    if not isinstance(o.get("son60"), dict) or any(k not in SON60 or not _sayi(v) for k, v in o["son60"].items()):
        raise SayacDurdu("anlık: son 60 sn küme dışı")
    dakika_kapisi(o.get("dakika"))
    _metin(o)
    return True


def dakika_kapisi(liste):
    if not isinstance(liste, list) or len(liste) > DAKIKA_UST:
        raise SayacDurdu("dakika: liste değil ya da %d'den uzun" % DAKIKA_UST)
    for x in liste:
        if not (isinstance(x, list) and len(x) == 4 and isinstance(x[0], str) and _DK.match(x[0]) and x[1] in DAKIKA_SINIF
                and x[2] in DAKIKA_ROL and _sayi(x[3]) and x[3] > 0):
            raise SayacDurdu("dakika: satır biçim dışı (dakika · sınıf · rol · sayı)")
    return True


def _metin(o):
    """Son emniyet: JSON metninde hareket.YASAK (yol · e-posta · adres · araç adı · sır izi) 0."""
    m = H.YASAK.search(json.dumps(o, ensure_ascii=False))
    if m:
        raise SayacDurdu("metin: yayında yasak iz var (%s…)" % H.katla(m.group(0))[:3])


def rol_paketi(sayac, birim):
    """K74·2 sürüm 6 eki: sayaçtaki rol alanları 0104 yazıcısının kapısını geçerse {rol, robot_kirilim, rol_kontrol}, geçmezse
    (None, neden). Kapı 0104 ile aynı: kova ve robot kırılımı kümesi TAM, birim TAM, tamsayı, çağrılı ≤ döküm, kırılım toplamı =
    rol.robot (çift sayım yok), rollere dağılan çağrı = defter (fark 0) ≤ birim.cagri. Geçmeyen rol GÖNDERİLMEZ: sayaç sürüm 5 ile
    akmayı sürdürür, yayındaki rol son geçerli ölçümde kalır (bilinmeyen 0 yazılmaz)."""
    if not all(x in sayac for x in ROL_PAKET):
        return None, "sayaçta rol alanı yok"
    rol, kir, kon = sayac["rol"], sayac["robot_kirilim"], sayac["rol_kontrol"]
    tam = lambda o, kume: (isinstance(o, dict) and set(o) == set(kume)
                           and all(isinstance(v, dict) and set(v) == set(ROL_BIRIM) and all(_sayi(x) for x in v.values())
                                   and v["dokum_cagrili"] <= v["dokum"] for v in o.values()))
    if not tam(rol, R.KOVA_SIRA):
        return None, "rol kova kümesi tam değil"
    if not tam(kir, R.KOVA["robot"]):
        return None, "robot kırılımı kümesi tam değil"
    if any(sum(v[b] for v in kir.values()) != rol["robot"][b] for b in ROL_BIRIM):
        return None, "robot kırılımı toplamı rol.robot ile aynı değil (çift sayım)"
    toplam = sum(v["cagri"] for v in rol.values())
    if (not isinstance(kon, dict) or set(kon) != {"cagri_defter", "cagri_rol", "fark"} or kon["fark"] != 0
            or kon["cagri_rol"] != toplam or kon["cagri_defter"] != toplam):
        return None, "rol kontrolü tutmuyor (fark 0 değil)"
    if _sayi(birim.get("cagri")) and toplam > birim["cagri"]:
        return None, "rollere dağılan çağrı birim sayacından büyük"
    return {"rol": rol, "robot_kirilim": kir, "rol_kontrol": kon}, None


def paket(sayac, anlik, db, simdi, uzak=None):
    """Sürüm 5 paketi: sayaç (uzaktaki yüksek suyla MAX; toplam asla küçülmez) + kaynak kırılımı + durum + anlık + dakika (son 6 sa).
    Sürüm 6 (0104, K74·2): yayındaki okuyucu "rol" anahtarını taşıyorsa (yazıcı sürüm 6'yı kabul ediyor) ve rol kapıdan geçerse
    aynı paket + rol · robot_kirilim · rol_kontrol; kaynak.robot GÖNDERİLMEZ (yanlış kova; KOPYA kuralı yerinde, satır silinmez).
    Öteki alanlar sürüm 5 ile birebir. Okuyucuda rol yoksa ya da rol kapıdan geçmezse sürüm 5 aynen."""
    uzak = uzak or {}
    ub, uk = uzak.get("birim") or {}, uzak.get("kaynak") or {}
    birim = {x: max(v, ub.get(x, 0) if _sayi(ub.get(x)) else 0) for x, v in sayac["birim"].items()}
    kaynak = {kk: {x: max(v, (uk.get(kk) or {}).get(x, 0) if _sayi((uk.get(kk) or {}).get(x)) else 0) for x, v in d.items()}
              for kk, d in sayac["kaynak"].items()}
    dakika = dakika_ozeti(db, simdi, DAKIKA_PAKET_SA * 60)[-DAKIKA_UST:] if db is not None else []
    p = {"surum": YAZICI, "olcum_zamani": sayac["olcum_zamani"], "ilk_gun": sayac["ilk_gun"], "sayac": birim, "sayac_kaynak": kaynak,
         "durum": sayac["durum"], "anlik": {k: anlik[k] for k in ("kosan", "olculemedi", "son60", "kosan_sn", "pencere_sn")},
         "dakika": dakika}
    if isinstance(uzak.get("rol"), dict):
        ek, _neden = rol_paketi(sayac, birim)
        if ek is not None:
            p.update(surum=YAZICI_ROL, sayac_kaynak={kk: d for kk, d in kaynak.items() if kk != "robot"}, **ek)
    paket_kapisi(p, uzak)
    return p


def paket_kapisi(p, uzak=None):
    """Sürüm 5/6 paketi ağa çıkmadan: yapı + metin + KÜÇÜLME (uzaktaki yüksek sudan küçük tek değer = DUR). Sürüm 6: rol kapısı
    (rol_paketi, 0104 ile aynı) + kaynak.robot yok."""
    temel = {"surum", "olcum_zamani", "ilk_gun", "sayac", "sayac_kaynak", "durum", "anlik", "dakika"}
    if not isinstance(p, dict) or p.get("surum") not in (YAZICI, YAZICI_ROL) or set(p) != (
            temel | set(ROL_PAKET) if p.get("surum") == YAZICI_ROL else temel):
        raise SayacDurdu("paket: üst alanlar beyaz listeyle aynı değil")
    if p["surum"] == YAZICI_ROL:
        if "robot" in p["sayac_kaynak"]:
            raise SayacDurdu("paket: sürüm 6'da kaynak.robot gönderilmez (K74·2)")
        _ek, neden = rol_paketi({x: p[x] for x in ROL_PAKET}, p["sayac"])
        if neden:
            raise SayacDurdu("paket: %s" % neden)
    sayac_kapisi({"surum": SURUM, "olcum_zamani": p["olcum_zamani"], "ilk_gun": p["ilk_gun"], "birim": p["sayac"],
                  "kaynak": p["sayac_kaynak"], "durum": p["durum"]})
    a = p["anlik"]
    if not isinstance(a, dict) or set(a) != {"kosan", "olculemedi", "son60", "kosan_sn", "pencere_sn"}:
        raise SayacDurdu("paket: anlıkta beyaz liste dışı alan")
    anlik_kapisi({"surum": SURUM, "olcum_zamani": p["olcum_zamani"], "kosan_sn": a.get("kosan_sn"), "pencere_sn": a.get("pencere_sn"),
                  "kosan": a.get("kosan"), "kosan_toplam": sum((a.get("kosan") or {}).values()) if isinstance(a.get("kosan"), dict) else -1,
                  "olculemedi": a.get("olculemedi"), "son60": a.get("son60"), "dakika": p["dakika"]})
    ub = (uzak or {}).get("birim") or {}
    for x, v in p["sayac"].items():
        if _sayi(ub.get(x)) and v < ub[x]:
            raise SayacDurdu("paket: %s toplamı yayındakinden küçük (sayaç asla azalmaz)" % x)
    _metin(p)
    return True


def kuculme_kapisi(yeni, yol):
    """Basılı sayaç asla küçülmez: hedefte kapıdan geçen bir sayaç varsa, oradaki her anahtar (birim ve kaynak kırılımı) yenide
    var ve ondan küçük değil. Değilse DUR (yazılan 0). Hedef yoksa ya da okunamıyorsa kapı geçer (karşılaştırılacak sayı yok)."""
    eski = sayac_dosyasi(yol, "hedef")
    if eski is None:
        return True
    y = sayac_duz(yeni)
    for a_, v in sorted(eski[2].items()):
        if a_ not in y:
            raise SayacDurdu("yayın: %s basılı dosyada var, yenide yok (sayaç asla azalmaz)" % a_)
        if y[a_] < v:
            raise SayacDurdu("yayın: %s %d < basılı %d (sayaç asla azalmaz)" % (a_, y[a_], v))
    return True


def yaz(o, yol, kapi):
    """Basılı son durum / önizleme: ÖNCE kapı (sayaçta küçülme kapısı da), SONRA yazım. Kapı durursa yazılan dosya 0."""
    kapi(o)
    if kapi is sayac_kapisi:
        kuculme_kapisi(o, yol)
    metin = json.dumps(o, ensure_ascii=False, indent=0, sort_keys=False) + "\n"
    pathlib.Path(yol).write_text(metin, encoding="utf-8")
    return len(metin)


# ——— yayın (yazıcı yoklaması + gönderim) ———————————————————————————————————————————————————————————————————————————
def uzak_sayac(url=None):
    """/robots/sayac.json (0089 okuyucusu): {"yazici": 5, "birim": …} ya da None (0089 uygulanmadı / okunamadı)."""
    url = url or YOKLA_URL
    if not url.startswith("https://"):
        return None, "yoklama adresi https değil"
    try:
        istek = urllib.request.Request(url, headers={"Accept": "application/json"})
        with urllib.request.urlopen(istek, timeout=30, context=ssl.create_default_context()) as f:
            v = json.loads(f.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return None, "okuyucu %d döndü (0089 uygulanmadı)" % e.code
    except (urllib.error.URLError, OSError, ValueError) as e:
        return None, "okuyucu okunamadı (%s)" % type(e).__name__
    if isinstance(v, dict) and v.get("yazici") == YAZICI and isinstance(v.get("birim"), dict):
        return v, "okuyucu yazici %d dedi" % YAZICI
    return None, "okuyucu cevabında yazici %d yok" % YAZICI


def gonder(p):
    sir = os.environ.get("RECLA_HAREKET_SIR", "").strip()
    if not sir:
        raise SayacDurdu("RECLA_HAREKET_SIR yok: kasa.sh n8n-api,robot-hareket -- ile koş (şef kurar)")
    if not H.GONDER_URL.startswith("https://"):
        raise SayacDurdu("gönderim adresi https değil")
    paket_kapisi(p)
    istek = urllib.request.Request(H.GONDER_URL, data=json.dumps(p).encode("utf-8"), method="POST")
    istek.add_header("Content-Type", "application/json")
    istek.add_header(H.GONDER_BASLIK, sir)
    try:
        with urllib.request.urlopen(istek, timeout=120, context=ssl.create_default_context()) as f:
            return f.status, f.read().decode("utf-8", "replace")[:300]
    except urllib.error.HTTPError as e:
        raise SayacDurdu("gönderim %d döndü" % e.code)


# ——— tek giriş: bir tur + iki nesne ——————————————————————————————————————————————————————————————————————————————————
def tur_kos(simdi=None, dis=(), kilit_sn=KILIT_SN, **kw):
    yol = defter_yolu()
    if kw.get("canli") is None:                      # K25 canlı sınıflar (ps · ağ · launchctl) kilitten ÖNCE: defter kilidi ağ süresi kadar uzamasın
        kw["canli"] = canli_olc(simdi)
    with Kilit(yol, kilit_sn):
        db = defter_ac(yol)
        t = Tur(db, simdi).kos(**kw)
        s = sayac_nesnesi(t, dis)
        a = anlik_nesnesi(t)
        sayac_kapisi(s)
        anlik_kapisi(a)
        return t, s, a


# ——— K24 · olay tetikli anlık gönderim (--izle) ——————————————————————————————————————————————————————————————————————————
# 900 sn launchd turu (hareket-topla.sh) AYNEN kalır: git · akış · arşiv · hareket.py gönderimi orada. --izle ayrı, sürekli bir süreçtir:
# en çok IZLE_SN'de bir (1) döküm köklerinin ve defterin İMZASINA bakar (yalnız stat; içerik okunmaz), (2) sınıf sınıf koşanı (K25)
# ölçer. İkisi de değişmediyse tur da gönderim de YOK (otomasyon sunucusunda boşuna yürütme doğmaz). Değiştiyse hafif tur (yalnız
# IZLE_KAYNAK, artımlı) + sürüm 5 paketi: anlık + sayaç (artımlı okunan, asla azalmayan toplam). Paket 900 sn turununkiyle aynı yazıcıya,
# aynı kapılardan gider; 0089 yoksa (okuyucu 404) GÖNDERİLMEZ, yerel defter yine tazelenir. [TÜRETİLDİ: ders kapsamıyor]
def izle_araligi(n):
    """Yoklama aralığı: 1..IZLE_SN (60'tan uzunu 60'a iner: K24 'anlik.json 60 sn')."""
    try:
        n = int(n)
    except (TypeError, ValueError):
        n = IZLE_SN
    return max(1, min(IZLE_SN, n))


def dokum_imzasi():
    """Döküm kökleri (IZLE_KAYNAK): kaynak başına (dosya sayısı, toplam boyut, en yeni mtime_ns). Yalnız stat."""
    k = kokler()
    out = []
    for ad in IZLE_KAYNAK:
        n = b = m = 0
        if k[ad].is_dir():
            try:
                for p, _rel in dosyalar(ad, k[ad]):
                    try:
                        st = os.stat(str(p))
                    except OSError:
                        continue
                    n, b, m = n + 1, b + st.st_size, max(m, st.st_mtime_ns)
            except OSError:
                pass
        out.append((ad, n, b, m))
    return tuple(out)


def defter_imzasi():
    """Defter + WAL (boyut, mtime_ns): 900 sn turu (ya da elle bir tur) defteri değiştirince --izle de yeni sayıyı gönderir."""
    # 13 Eki (fix/ci-hermetik): boş (0 bayt) WAL ile hiç olmayan WAL aynı imza: bekleyen değişiklik yok. Linux SQLite'ında salt-okur
    # bir bağlantı (ör. okuyucu, sınamanın tur sayımı) kapanırken 0 baytlık -wal bırakabiliyor; mtime'ı imzaya girince defter
    # değişmeden "defter değişti" turu koşuyordu (CI run 38323194495 · K24). macOS'te WAL kalıcı olduğu için yerelde görünmüyordu.
    y = str(defter_yolu())
    out = []
    for yol in (y, y + "-wal"):
        try:
            st = os.stat(yol)
            out.append(None if yol.endswith("-wal") and st.st_size == 0 else (st.st_size, st.st_mtime_ns))
        except OSError:
            out.append(None)
    return tuple(out)


def anlik_ozu(db, simdi, canli, dokum_durum):
    """Anlık paketin zamanla değişen özü: koşan sınıf sınıf + ölçülemeyenler + son 60 sn. Döküm değişmese de bu değişir (oturum kapanır,
    süreç biter, uç düşer, son 60 sn boşalır): değiştiyse --izle bir paket daha gönderir, anlik.json eski anı "şimdi" diye taşımaz."""
    kosan, yok = kosan_hesapla(kosan_dokum(db, simdi), dokum_durum, canli)
    return {"kosan": kosan, "olculemedi": yok, "son60": son60_olc(db, simdi)}


def anlik_simdi(simdi, canli, dokum_durum):
    """Tur koşmadan anlik_ozu (defter salt okunur; imleçler son turdaki kadar taze). Defter yoksa ya da okunamazsa None."""
    y = defter_yolu()
    if not y.exists() or dokum_durum is None:
        return None
    try:
        db = sqlite3.connect("file:%s?mode=ro" % urllib.request.pathname2url(str(y)), uri=True, timeout=30)
    except sqlite3.Error:
        return None
    try:
        return anlik_ozu(db, simdi, canli, dokum_durum)
    except sqlite3.Error:
        return None
    finally:
        db.close()


def izle_adim(hal, simdi=None, gonder_fn=None, uzak_fn=None, kilit_sn=KILIT_SN):
    """Bir yoklama. Değişim yoksa None. Varsa hafif tur + paket → (neden, paket ya da None, gönderim sonucu metni).
    gonder_fn/uzak_fn: sınama ve --kuru için (varsayılan: gerçek okuyucu yoklaması + webhook). kilit_sn: 900 sn turu defteri
    tutuyorsa en çok bu kadar beklenir (izle() aralığı verir, ≤ 60), sonra KilitMesgul: bu yoklama atlanır."""
    simdi = simdi or dt.datetime.now(UTC)
    imza = dokum_imzasi()
    canli = canli_olc(simdi)
    if "imza" not in hal:
        neden = "ilk yoklama"
    elif hal["imza"] != imza:
        neden = "döküm değişti"
    elif hal.get("defter") != defter_imzasi():
        neden = "defter değişti"
    else:
        k = anlik_simdi(simdi, canli, hal.get("durum"))
        if k is not None and k == hal.get("oz"):
            return None
        neden = "anlık değişti (koşan sınıfları ya da son 60 sn)"
    uzak, uneden = (uzak_fn or uzak_sayac)()
    dis = []
    if uzak is not None:
        u = sayac_kaynagi({x: uzak[x] for x in uzak if x not in ("yazici", "guncellendi")}, "uzak")
        dis = [u] if u else []
    t, s, a = tur_kos(simdi=simdi, dis=dis, kilit_sn=kilit_sn, git=False, akis=False, arsiv=False, canli=canli)
    try:
        p = paket(s, a, t.db, t.simdi, uzak) if (uzak is not None or gonder_fn is not None) else None
    finally:
        t.db.close()
    # İmza TURDAN ÖNCE alındı: tur sırasında yazılan satır bir sonraki yoklamada "döküm değişti" olur (kaçmaz). Defter imzası
    # bağlantı kapandıktan sonra (WAL devri bitti): kendi yazımımız bir sonraki yoklamayı tetiklemez.
    hal.update(imza=imza, defter=defter_imzasi(), durum=dict(t.durum),
               oz={"kosan": a["kosan"], "olculemedi": a["olculemedi"], "son60": a["son60"]})
    tur_notu = "tur %.1f sn · okunan %s bayt · %s" % (t.not_.get("sure_sn", 0), _bin(t.not_["bayt"]), kosan_metni(t, a, tek_satir=True))
    if p is None:
        return neden, None, "sayaç GÖNDERİLMEDİ: %s · yerel defter tazelendi (%s) · %s" % (uneden, s["olcum_zamani"], tur_notu)
    durum, govde = (gonder_fn or gonder)(p)
    return neden, p, "gönderildi → %s · %s · %s" % (durum, str(govde)[:120], tur_notu)


def izle(aralik=IZLE_SN, en_cok=None, kuru=False, cikti=print, gonder_fn=None, uzak_fn=None, dur=None):
    """Döngü: en çok izle_araligi(aralik) sn'de bir izle_adim. Geçici hata (ağ · gönderim · kapı · kilit) döngüyü durdurmaz: satır
    yazılır, hal sıfırlanır (bir sonraki yoklama yeniden dener). Kilit en çok ARALIK kadar beklenir (120 değil): 900 sn turu defteri
    tutarken yoklama aralığı aşılmaz. --kuru: ağ yok, gidecek paketin özeti basılır. dur(): sınamanın durdurma kancası."""
    aralik = izle_araligi(aralik)
    if kuru:
        gonder_fn = gonder_fn or (lambda p: (0, "kuru: gönderilmedi"))
        uzak_fn = uzak_fn or (lambda: (None, "kuru: yayın yoklanmadı"))
    elif not os.environ.get("RECLA_HAREKET_SIR", "").strip():
        raise SayacDurdu("RECLA_HAREKET_SIR yok: kasa.sh robot-hareket -- ile koş (şef kurar)")
    hal, n = {}, 0
    cikti("%s izle başladı · aralık %d sn · %s" % (tr_iso(dt.datetime.now(UTC)), aralik, "kuru (ağ yok)" if kuru else "gönderim açık"))
    while en_cok is None or n < en_cok:
        bas = time.time()
        try:
            r = izle_adim(hal, gonder_fn=gonder_fn, uzak_fn=uzak_fn, kilit_sn=aralik)
        except KilitMesgul as e:
            hal.clear()
            r = ("kilit", None, "ATLANDI (başka tur defteri tutuyor; %.1f sn beklendi, sınır %d sn; bir sonraki yoklama yeniden dener)"
                 % (e.gecen, aralik))
        except (SayacDurdu, urllib.error.URLError, OSError, sqlite3.Error) as e:
            hal.clear()
            r = ("hata", None, "DURDU (bir sonraki yoklama yeniden dener): %s" % (e.args[0] if e.args else type(e).__name__))
        if r is not None:
            neden, p, sonuc = r
            ek = ""
            if p is not None:
                ek = " · koşan %d %s · ölçülemeyen %s · son 60 sn %s · çağrı %s · jeton %s" % (
                    sum(p["anlik"]["kosan"].values()), json.dumps(p["anlik"]["kosan"]), json.dumps(p["anlik"]["olculemedi"]),
                    json.dumps(p["anlik"]["son60"]), p["sayac"].get("cagri"), p["sayac"].get("jeton"))
            cikti("%s %s%s · %s" % (tr_iso(dt.datetime.now(UTC)), neden, ek, sonuc))
        n += 1
        if (en_cok is not None and n >= en_cok) or (dur is not None and dur()):
            break
        bekle = aralik - (time.time() - bas)
        while bekle > 0 and not (dur is not None and dur()):
            time.sleep(min(bekle, 0.2))
            bekle = aralik - (time.time() - bas)
    return 0


def _bin(n):
    return "{:,}".format(n).replace(",", ".")


def ozet_metni(t, s, a):
    b = s["birim"]
    satir = ["SAYAÇ (%s · tur %.1f sn · okunan %s bayt, %s satır, %d dosya · baştan okunan %d · kaybolan %d · bozuk satır %d)" % (
        s["olcum_zamani"], t.not_.get("sure_sn", 0), _bin(t.not_["bayt"]), _bin(t.not_["satir"]), t.not_["okunan_dosya"],
        t.not_["bastan"], t.not_["kaybolan"], t.not_["bozuk"])]
    for x in BIRIM:
        if x in b:
            satir.append("  %-15s %s" % (x, _bin(b[x])))
    satir.append("  kaynak: " + " · ".join("%s %s" % (k, s["durum"][k]) for k in KAYNAK))
    satir.append("  ikinci ayna: %s · kopya döküm (bu tur, sayılmadı): %d" % (AYNA2_DURUM["durum"], t.not_.get("kopya", 0)))
    for k in KAYNAK:
        if k in s["kaynak"]:
            satir.append("  %-9s %s" % (k, " · ".join("%s %s" % (x, _bin(v)) for x, v in s["kaynak"][k].items())))
    satir.append("  ilk gün %s · son 60 sn: %s · dakika satırı %d" % (s["ilk_gun"], json.dumps(a["son60"]), len(a["dakika"])))
    satir.append(kosan_metni(t, a))
    if t.tasinan:
        satir.append("  bu turda okunmadı, durumu son tam turdan: %s" % " · ".join(t.tasinan))
    return "\n".join(satir)


def kosan_metni(t, a, tek_satir=False):
    """K25 (yerel): sınıf sınıf koşan · ölçülemeyen ████ + neden (toplama girmedi) · ps alt sınırı · hesap başına süreç (ad yok) ·
    sınıfların yerel ayrıntısı (denetçi · zamanlı · sağlık uçları)."""
    canli = t.canli or {}
    ps = canli.get("ps") or {}
    sinif = canli.get("sinif") or {}
    neden = lambda x: (sinif.get(x) or {}).get("neden") or ("kaynak %s" % t.durum.get(DOKUM_KAYNAK[x], "kurulmadi")
                                                          if x in DOKUM_KAYNAK else "ölçülemedi")
    sayilan = " · ".join("%s %d" % (x, a["kosan"][x]) for x in KOSAN_SINIF if x in a["kosan"])
    yok = " · ".join("%s %s (%s)" % (x, GIZLI, neden(x)) for x in a["olculemedi"])
    if ps.get("durum") == "okundu":
        alt = "ps alt sınır %d süreç → koşan %d ≥ %d" % (ps["toplam"], a["kosan_toplam"], ps["toplam"])
    else:
        alt = "ps okunamadı: alt sınır %s (süreç sınıfı ölçülemeyenlerde)" % GIZLI
    if tek_satir:
        return "koşan %d (%s)%s · %s" % (a["kosan_toplam"], sayilan, (" · ölçülemeyen: " + ", ".join(a["olculemedi"])) if yok else "", alt)
    hesap = " | ".join("%s: %s" % (h["ad"], " · ".join("%s %s" % (k, h[k]) for k in PS_TUR)) for h in ps.get("hesap") or [])
    ay = lambda x: (sinif.get(x) or {}).get("ayrinti") or {}
    uc = ay("saglik").get("uc") or {}
    satir = ["  KOŞAN (K25, sınıf sınıf; sınıflar ayrı katman, aynı iş iki sınıfta görünebilir): %d = %s" % (a["kosan_toplam"], sayilan),
             "  ölçülemeyen (toplama girmedi, 0 yazılmadı): %s" % (yok or "yok"),
             "  %s · %s" % (alt, hesap or GIZLI),
             "  döküm (son %d sn): %s · denetçi: kayıt dizini %s · betik %s · zamanlı: yüklü %s · o an çalışan %s · sağlık: %s" % (
                 KOSAN_SN, json.dumps(t.not_.get("kosan_dokum") or {}), _yok_gizli(ay("denetci").get("kayit_dizini")),
                 _yok_gizli(ay("denetci").get("betik")), _yok_gizli((sinif.get("zamanli") or {}).get("sayi")),
                 _yok_gizli(ay("zamanli").get("calisan")),
                 " · ".join("%s %s" % (k, v if v is not None else GIZLI) for k, v in uc.items()) or GIZLI)]
    return "\n".join(satir)


def _yok_gizli(v):
    return GIZLI if v is None else str(v)


# ——— sınama ——————————————————————————————————————————————————————————————————————————————————————————————————————
def sina():
    """Kırmızı/yeşil (sahte kökler geçici dizinde; gerçek döküm, gerçek defter OKUNMAZ, YAZILMAZ)."""
    import tempfile, shutil
    sonuc = []

    def kontrol(ad, kosul, ayrinti=""):
        sonuc.append((ad, bool(kosul)))
        print("  %s %s%s" % ("✅" if kosul else "❌", ad, ("  · " + str(ayrinti)[:200]) if ayrinti and not kosul else ""))

    def ek(p, *satirlar, son_nl=True):
        p.parent.mkdir(parents=True, exist_ok=True)
        with open(p, "ab") as f:
            metin = "\n".join(json.dumps(x, ensure_ascii=False) for x in satirlar)
            f.write((metin + ("\n" if son_nl else "")).encode("utf-8"))

    def yanit(mid, sid, ts, cr, out=10, iterations=True, araclar=(), sonuclar=()):
        u = {"input_tokens": 3, "output_tokens": out, "cache_read_input_tokens": cr, "cache_creation_input_tokens": 100}
        if iterations:
            u["iterations"] = [dict(u)]                # 26 Eyl regex'inin ikinci kez saydığı kopya
        icerik = [{"type": "tool_use", "id": t, "name": n, "input": i} for t, n, i in araclar]
        return {"type": "assistant", "sessionId": sid, "timestamp": ts, "message": {"id": mid, "usage": u, "content": icerik}}

    def sonuc_satiri(sid, ts, tid, hata=False, icerik="tamam"):
        return {"type": "user", "sessionId": sid, "timestamp": ts,
                "message": {"content": [{"type": "tool_result", "tool_use_id": tid, "is_error": hata, "content": icerik}]}}

    asil = {k: os.environ.get(k) for k in ("RECLA_SAYAC_CC", "RECLA_SAYAC_COWORK", "RECLA_SAYAC_ROBOT", "RECLA_SAYAC_EYLEM",
                                           "RECLA_SAYAC_MASTERS", "RECLA_SAYAC_DEFTER", "RECLA_SAYAC_GIT", "N8N_API_KEY",
                                           "RECLA_SAYAC_BASILI", "RECLA_SAYAC_AYNA2", "RECLA_SAYAC_PS", "RECLA_SAYAC_AG",
                                           "RECLA_SAYAC_ZAMANLI", "RECLA_SAYAC_META")}
    asil_islev = {k: globals()[k] for k in ("_http_durum", "_akis_aktif_say", "kosan_hesapla")}
    d = pathlib.Path(tempfile.mkdtemp(prefix="hareket-sayac-sina-"))
    # Ağ ve launchctl sınamada GERÇEK değil: ağ sınıfları "ölçülmedi" (RECLA_SAYAC_AG=0), zamanlı iş listesi sahte dosyadan
    (d / "sahte-zamanli.txt").write_text("PID\tStatus\tLabel\n-\t0\tapp.recla.hareket\n4242\t0\tapp.recla.anlik\n-\t0\tcom.apple.x\n",
                                          encoding="utf-8")
    os.environ.update(RECLA_SAYAC_AG="0", RECLA_SAYAC_ZAMANLI=str(d / "sahte-zamanli.txt"),
                      RECLA_SAYAC_META=str(d / "meta-yok"))   # K74·2: gerçek uygulama meta dosyaları okunmaz

    # K25 sahte ps (gerçek ps ve gerçek hesap listesi okunmaz): hesap adları yalnız bu dosyada, yayına ve özete gitmez
    CLI = "/Users/ali/Library/Application Support/Claude/claude-code/2.1.281/claude.app/Contents/MacOS/claude"
    ROBOT_CLI = "/Users/ali/.robot/lib/node_modules/@anthropic-ai/claude-code/bin/claude.exe"
    UYG = "/Applications/Claude.app/Contents/MacOS/Claude"
    SARMA = "/Applications/Claude.app/Contents/Helpers/disclaimer"

    def ps_dosyasi(ad, surec, okunamadi=False):
        y = d / "sahte-ps" / (ad + ".json")
        y.parent.mkdir(parents=True, exist_ok=True)
        y.write_text(json.dumps({"ben": "ali", "hesap": ["ali", "veli", "can"], "surec": surec, "okunamadi": okunamadi}), encoding="utf-8")
        return str(y)

    PS_TAM = [["ali", 11, CLI, CLI + " --output-format stream-json --input-format stream-json"],
              ["ali", 12, ROBOT_CLI, ROBOT_CLI + " -p --output-format stream-json"], ["ali", 13, UYG, UYG]]
    try:
        os.environ["RECLA_SAYAC_PS"] = ps_dosyasi("tam", PS_TAM)
        cc, cw, rb, ey, ms = d / "cc", d / "cowork", d / "Robotlar", d / "eylem", d / "Masters"
        os.environ.update(RECLA_SAYAC_CC=str(cc), RECLA_SAYAC_COWORK=str(cw), RECLA_SAYAC_ROBOT=str(rb), RECLA_SAYAC_EYLEM=str(ey),
                          RECLA_SAYAC_MASTERS=str(ms), RECLA_SAYAC_DEFTER=str(d / "defter.sqlite"), RECLA_SAYAC_GIT="", N8N_API_KEY="",
                          RECLA_SAYAC_BASILI=str(d / "basili" / "sayac-son.json"),
                          RECLA_SAYAC_AYNA2=str(d / "baska-dizin" / "_arsiv" / "sayac" / "hareket-yuksek-su.json"))
        ayna2 = pathlib.Path(os.environ["RECLA_SAYAC_AYNA2"])
        simdi = dt.datetime(2026, 9, 29, 3, 0, 30, tzinfo=UTC)
        SID = "11111111-2222-3333-4444-555555555555"
        # Gizlilik iğneleri: komut, yol, e-posta, sır, müşteri adı, oturum kimliği. Yayında 0 olmalı.
        IGNE = ("ali.veli@kirlangic.com.tr", "/Users/ali/gizli", "ghp_ABCDEFGH12345678", "Kırlangıç", "kirlangic", SID, "rm -rf")
        ust = cc / "-Users-ali-proje" / (SID + ".jsonl")
        ek(ust,
           # ilk satır 4 KB'tan uzun: baş özeti sabit kalır, ofset/inode kuralları özete sığınmadan sınanır
           {"type": "user", "sessionId": SID, "timestamp": "2026-09-29T02:58:00.000Z",
            "message": {"content": "Kırlangıç için /Users/ali/gizli " + "x" * 5000}},
           yanit("msg_1", SID, "2026-09-29T02:59:00.000Z", 64500, araclar=[
               ("toolu_1", "Bash", {"command": "cat /Users/ali/gizli/notlar.txt # ali.veli@kirlangic.com.tr ghp_ABCDEFGH12345678"}),
               ("toolu_2", "Read", {"file_path": "/Users/ali/gizli/a.md"}),
               ("toolu_3", "Bash", {"command": "rm -rf /tmp/x && node --test test/a.test.mjs"})]),
           yanit("msg_1", SID, "2026-09-29T02:59:01.000Z", 64500, out=40),        # aynı yanıt ikinci satırda (akış): tek sayılır, çıktı max
           sonuc_satiri(SID, "2026-09-29T02:59:10.000Z", "toolu_1"),
           sonuc_satiri(SID, "2026-09-29T02:59:11.000Z", "toolu_2"),
           sonuc_satiri(SID, "2026-09-29T03:00:10.000Z", "toolu_3", icerik="Exit code 1\nfail"))
        alt = cc / "-Users-ali-proje" / SID / "subagents" / "agent-a1.jsonl"
        ek(alt, yanit("msg_2", SID, "2026-09-29T03:00:20.000Z", 1000, araclar=[("toolu_4", "Grep", {"pattern": "kirlangic"})]),
           sonuc_satiri(SID, "2026-09-29T03:00:21.000Z", "toolu_4", hata=True, icerik="permission denied"))
        (alt.parent / "agent-a1.meta.json").write_text(json.dumps({"agentType": "general-purpose", "description": "Denetle PR #7 Kırlangıç"}),
                                                        encoding="utf-8")
        # masaüstü: denetim dökümü ile gizli .claude altındaki iç döküm AYNI yanıtı ve AYNI çağrıyı taşır
        cid = "99999999-8888-7777-6666-555555555555"
        ayni = yanit("msg_3", cid, "2026-09-29T02:30:00.000Z", 5000, araclar=[("toolu_5", "Write", {"file_path": "/Users/ali/x"})])
        ek(cw / "a" / "b" / "local_1" / "audit.jsonl", dict(ayni, session_id=cid, _audit_hmac="x"))
        ek(cw / "a" / "b" / "local_1" / ".claude" / "projects" / "p" / (cid + ".jsonl"), ayni)
        # robot akışı: oturum dökümünün kopyası (msg_1 bir daha)
        ek(rb / "site" / "kayit" / "20260929-055900" / "akis.jsonl", yanit("msg_1", SID, "2026-09-29T02:59:00.000Z", 64500))
        ek(ey / "20260929.jsonl", {"tarih": "2026-09-29", "saat": "05:59", "tur": "olcum", "hedef": "ali.veli@kirlangic.com.tr"},
           {"tarih": "2026-09-29", "saat": "06:00", "tur": "yazma", "hedef": "/Users/ali/gizli"})
        for i in range(5):
            (ms / "a" / "b").mkdir(parents=True, exist_ok=True)
            (ms / "a" / "b" / ("f%d.txt" % i)).write_text("x")
        (ms / "_arsiv").mkdir(parents=True, exist_ok=True)
        (ms / "_arsiv" / "gizli.txt").write_text("x")
        (ms / "a" / "_gecici.txt").write_text("x")

        def kos(sn, acik=False):
            t_, s_, a_ = tur_kos(simdi + dt.timedelta(seconds=sn))
            if not acik:
                t_.db.close()
            return t_, s_, a_

        t, s, a = kos(0, acik=True)
        b = s["birim"]
        beklenen_jeton = (3 + 40 + 64500 + 100) + (3 + 10 + 1000 + 100) + (3 + 10 + 5000 + 100)
        kontrol("tamlık: örnek dökümde 5 araç çağrısı → cagri 5 (masaüstü kopyası tek)", b["cagri"] == 5, b["cagri"])
        kontrol("jeton tekil: iterations kopyası sayılmaz (kendi 64.500, regex 129.000 → 64.500) · aynı yanıtın iki satırı tek, çıktı max",
                b["jeton"] == beklenen_jeton, (b["jeton"], beklenen_jeton))
        kontrol("yanıt tekil: 3 (oturum · alt ajan · masaüstü; robot akışı ve denetim dökümü kopyası 0)", b["yanit"] == 3, b["yanit"])
        kontrol("okunan + yazılan = jeton", b["jeton_okunan"] + b["jeton_yazilan"] == b["jeton"])
        kontrol("döküm 5 (üst · alt ajan · denetim · iç · robot) · koşu 3 (kopyalar hariç)", b["dokum"] == 5 and b["kosu"] == 3, (b["dokum"], b["kosu"]))
        kontrol("eylem defteri: her satır bir hareket (2)", b["eylem"] == 2, b["eylem"])
        kontrol("arşiv: '_' ile başlayan ad sayılmaz (5)", b["arsiv_dosya"] == 5, b.get("arsiv_dosya"))
        kontrol("durum: git ve akış kurulmadı → birimi YAZILMAZ (0 değil)", s["durum"]["git"] == "kurulmadi" and s["durum"]["akis"] == "kurulmadi"
                and "git_satir" not in b and "akis_calismasi" not in b and "git" not in s["kaynak"], (s["durum"], sorted(b)))
        dk = {(x[1], x[2]): x[3] for x in a["dakika"]}
        kontrol("dakika özeti: H3 her çağrı · H1 okuma · H2 ölçüm (hatasızsa) · H4 hata/ret · rol kodu (alt ajan 'denetci')",
                dk.get(("H3", "ust_oturum")) and sum(v for (h, r), v in dk.items() if h == "H3") == 5
                and sum(v for (h, r), v in dk.items() if h == "H4") == 2 and dk.get(("H4", "denetci")) == 1
                and sum(v for (h, r), v in dk.items() if h == "H1") == 2, a["dakika"])
        kontrol("şu an koşan: son 5 dk'da yazan döküm türü türü, toplam tutar", a["kosan_toplam"] == sum(a["kosan"].values()) > 0, a["kosan"])
        yayin = json.dumps({"s": s, "a": a, "p": paket(s, a, t.db, simdi)}, ensure_ascii=False)
        t.db.close()
        kontrol("gizlilik: sır · e-posta · yol · komut · müşteri adı · oturum kimliği yayında 0 (%d iğne)" % len(IGNE),
                not any(i.lower() in yayin.lower() for i in IGNE), [i for i in IGNE if i.lower() in yayin.lower()])

        # 1 · aynı dosyalar iki kez okunursa toplam değişmez
        t2, s2, a2 = kos(30)
        kontrol("ikinci tur (yeni satır yok): toplam aynı", s2["birim"] == b, (s2["birim"], b))
        # 2 · yarım son satır: sayılmaz; tamamlanınca bir kez sayılır
        yarim = json.dumps(yanit("msg_4", SID, "2026-09-29T03:01:00.000Z", 700, araclar=[("toolu_6", "Read", {})]))
        with open(ust, "ab") as f:
            f.write(yarim[:40].encode())
        _, s3, _ = kos(60)
        kontrol("yarım son satır okunmaz (çağrı hâlâ 5, bozuk 0)", s3["birim"]["cagri"] == 5, s3["birim"]["cagri"])
        with open(ust, "ab") as f:
            f.write((yarim[40:] + "\n").encode())
        _, s4, _ = kos(90)
        _, s4b, _ = kos(95)
        kontrol("yarım satır tamamlanınca 1 kez sayılır (6) · bir tur daha: 6", s4["birim"]["cagri"] == 6 and s4b["birim"]["cagri"] == 6,
                (s4["birim"]["cagri"], s4b["birim"]["cagri"]))
        # 3 · inode değişirse (dosya yeniden yazıldı: ilk 4 KB aynı, ilk satırdan sonra 1 çağrı ARAYA girdi, sona 1 çağrı eklendi)
        #     → 0'dan okunur: aradaki de sayılır, eskiler çift sayılmaz
        ilk_satir, geri = ust.read_bytes().split(b"\n", 1)
        araya = json.dumps(yanit("msg_6", SID, "2026-09-29T02:58:30.000Z", 10, araclar=[("toolu_8", "Glob", {})])).encode() + b"\n"
        sona = json.dumps(yanit("msg_5", SID, "2026-09-29T03:02:00.000Z", 10, araclar=[("toolu_7", "Edit", {})])).encode() + b"\n"
        yeni = ust.with_name("gecici")
        yeni.write_bytes(ilk_satir + b"\n" + araya + geri + sona)
        os.replace(str(yeni), str(ust))
        _, s5, _ = kos(120)
        kontrol("inode değişti: 0'dan okundu, araya giren sayıldı, çift sayım 0 (çağrı 8, yanıt 6)",
                s5["birim"]["cagri"] == 8 and s5["birim"]["yanit"] == 6, (s5["birim"]["cagri"], s5["birim"]["yanit"]))
        # 4 · aynı inode, baştan yazıldı (başa 1 çağrı girdi; ilk 4 KB özeti değişti, boyut büyüdü) → 0'dan okunur: baştaki sayılır,
        #     eskiler tekil anahtarla çift sayılmaz
        eski_icerik = ust.read_bytes()
        basa = json.dumps(yanit("msg_7", SID, "2026-09-29T02:57:00.000Z", 10, araclar=[("toolu_9", "Read", {})])).encode() + b"\n"
        with open(ust, "r+b") as f:
            f.seek(0)
            f.write(basa + eski_icerik + json.dumps(sonuc_satiri(SID, "2026-09-29T03:03:00.000Z", "toolu_7")).encode() + b"\n")
        _, s6, _ = kos(150)
        kontrol("baş özeti değişti (aynı inode): 0'dan okundu, baştaki sayıldı, çift sayım 0 (çağrı 9, yanıt 7)",
                s6["birim"]["cagri"] == 9 and s6["birim"]["yanit"] == 7, (s6["birim"]["cagri"], s6["birim"]["yanit"]))
        # 5 · dosya silinirse (ya da arşivlenirse) toplam düşmez; Masters dosyası silinirse yayın yüksek suda kalır
        once = s6["birim"]
        shutil.rmtree(str(cc / "-Users-ali-proje" / SID))
        os.remove(str(ms / "a" / "b" / "f0.txt"))
        _, s7, _ = kos(180)
        kontrol("alt ajan dökümü silindi: jeton · çağrı · döküm düşmedi", all(s7["birim"][x] >= once[x] for x in once), (s7["birim"], once))
        kontrol("Masters dosyası silindi: yayın yüksek suda (5), düşmedi", s7["birim"]["arsiv_dosya"] == 5, s7["birim"]["arsiv_dosya"])
        (ms / "a" / "b" / "f9.txt").write_text("x")
        (ms / "a" / "b" / "f10.txt").write_text("x")
        _, s8, _ = kos(210)
        kontrol("Masters'a 2 dosya eklendi (4 → 6): yayın 6", s8["birim"]["arsiv_dosya"] == 6, s8["birim"]["arsiv_dosya"])
        # 6 · defter bir satırı silemez, yüksek su düşemez (tetik)
        db = defter_ac()
        for ad, sql in (("yanit satırı silme", "delete from yanit"), ("imleç silme", "delete from imlec"),
                        ("yüksek su düşürme", "update yuksek_su set deger = deger - 1")):
            try:
                with db:
                    db.execute(sql)
                kontrol("defter: %s REDDEDİLİR" % ad, False)
            except sqlite3.DatabaseError:
                kontrol("defter: %s REDDEDİLİR (tetik)" % ad, True)
        # 7 · defter kaybı (29 Eyl doğrulayıcısı T5 · T6 · T7): kırılım düşmez · sayaç donmaz · eski döküm çift sayılmaz ·
        #     defter ve ayna birlikte kaybolsa da basılı dosyanın altına inilmez · basılı dosyaya küçük değer yazılmaz
        izin = {x: oct(os.stat(str(d / x)).st_mode & 0o777) for x in ("defter.sqlite", "defter.sqlite.yuksek-su.json", "defter.sqlite.kilit")}
        kontrol("defter · ayna · kilit yalnız sahibince okunur (600)", set(izin.values()) == {"0o600"}, izin)
        db.close()

        def defter_sil(ayna_da=False, ayna2_da=None):
            """ayna_da: defterin yanındaki ayna da gider. ayna2_da (varsayılan ayna_da ile aynı): başka dizindeki ikinci ayna da gider
            (T7 basılı dosyayı ve --yaz hedefini TEK BAŞINA sınar; ikinci ayna T8'de ayrı sınanır)."""
            for ek_ in ("", "-wal", "-shm", ".kilit") + ((".yuksek-su.json",) if ayna_da else ()):
                try:
                    os.remove(str(d / "defter.sqlite") + ek_)
                except OSError:
                    pass
            if (ayna_da if ayna2_da is None else ayna2_da):
                try:
                    os.remove(str(ayna2))
                except OSError:
                    pass

        def fark(s_, o_, adlar):
            return tuple(s_["birim"][x] - o_["birim"][x] for x in adlar)

        defter_sil()
        cw_yedek = d / "cowork-yedek"
        shutil.move(str(cw), str(cw_yedek))                  # masaüstü kökü bu turda yok (takılı olmayan disk gibi)
        n1 = 3 + 10 + 75000 + 100
        ek(ust, yanit("msg_8", SID, "2026-09-29T03:04:10.000Z", 75000, araclar=[("toolu_10", "Read", {"file_path": "/Users/ali/b"})]))
        _, s9, _ = kos(240)
        sabit = ("dokum", "kosu", "oturum", "arac_adi", "eylem", "arsiv_dosya")
        kontrol("T5 · defter silindi + masaüstü kökü yok: kaynak.masaustu kırılımı yüksek suyuyla kaldı",
                s9["kaynak"].get("masaustu") == s8["kaynak"]["masaustu"], (s9["kaynak"].get("masaustu"), s8["kaynak"]["masaustu"]))
        ayna = json.loads((d / "defter.sqlite.yuksek-su.json").read_text(encoding="utf-8"))
        kontrol("T5 · ayna masaustu:* anahtarlarını korudu (sürüm 2, zamanlı)", ayna.get("surum") == AYNA_SURUM
                and all("masaustu:" + x in ayna["deger"] for x in s8["kaynak"]["masaustu"]), sorted(ayna.get("deger", ayna)))
        kontrol("T6 · defter kaybıyla aynı turda gelen yeni hareket sayıldı: jeton +%d · çağrı +1 · yanıt +1 (donma yok)" % n1,
                fark(s9, s8, ("jeton", "cagri", "yanit")) == (n1, 1, 1), fark(s9, s8, ("jeton", "cagri", "yanit")))
        kontrol("T6 · yeniden okunan eski döküm çift sayılmadı (döküm · koşu · oturum · araç adı · eylem · arşiv aynı)",
                all(s9["birim"][x] == s8["birim"][x] for x in sabit), {x: (s9["birim"][x], s8["birim"][x]) for x in sabit})
        ek(ust, yanit("msg_9", SID, "2026-09-29T03:04:35.000Z", 500, araclar=[("toolu_11", "Bash", {"command": "ls"})]))
        _, s9b, _ = kos(250)
        kontrol("T6 · sonraki turda da artar: jeton +613 · çağrı +1", fark(s9b, s9, ("jeton", "cagri")) == (613, 1),
                fark(s9b, s9, ("jeton", "cagri")))
        shutil.move(str(cw_yedek), str(cw))                  # kök geri geldi: eski masaüstü dökümü yeniden okunur
        _, s9c, _ = kos(260)
        kontrol("T6 · kaybolan kök geri geldi: eski masaüstü dökümü çift sayılmadı (bütün birimler ve kırılım aynı)",
                s9c["birim"] == s9b["birim"] and s9c["kaynak"] == s9b["kaynak"],
                {x: (s9c["birim"][x], s9b["birim"].get(x)) for x in s9c["birim"] if s9c["birim"][x] != s9b["birim"].get(x)})
        basili = pathlib.Path(os.environ["RECLA_SAYAC_BASILI"])
        basili.parent.mkdir(parents=True, exist_ok=True)
        yaz(s9c, basili, sayac_kapisi)
        defter_sil(ayna_da=True)
        n3 = 3 + 10 + 900 + 100
        ek(ust, yanit("msg_10", SID, "2026-09-29T03:05:00.000Z", 900, araclar=[("toolu_12", "Read", {"file_path": "/Users/ali/c"})]))
        _, s9d, _ = kos(275)
        kontrol("T7 · defter VE ayna kayboldu: basılı dosyanın altına inilmedi, yeni hareket eklendi (jeton +%d · çağrı +1)" % n3,
                fark(s9d, s9c, ("jeton", "cagri")) == (n3, 1) and all(s9d["birim"][x] >= s9c["birim"][x] for x in s9c["birim"])
                and s9d["kaynak"]["masaustu"] == s9c["kaynak"]["masaustu"], (fark(s9d, s9c, ("jeton", "cagri")),))
        once_b = basili.read_bytes()
        for ad, bozuk in (("jeton 1 eksik", dict(s9d, birim=dict(s9d["birim"], jeton=s9c["birim"]["jeton"] - 1))),
                          ("masaüstü kırılımı yok", dict(s9d, kaynak={x: v for x, v in s9d["kaynak"].items() if x != "masaustu"}))):
            try:
                yaz(bozuk, basili, sayac_kapisi)
                kontrol("T7 · --yaz basılıdan küçüğü REDDEDER: %s" % ad, False)
            except SayacDurdu:
                kontrol("T7 · --yaz basılıdan küçüğü REDDEDER: %s · basılı dosya aynı kaldı" % ad, basili.read_bytes() == once_b)
        yaz(s9d, basili, sayac_kapisi)
        defter_sil(ayna_da=True)                             # komut satırı: --yaz hedefi de yüksek su (basılı kök kapalı)
        os.environ["RECLA_SAYAC_BASILI"] = ""
        import contextlib, io
        with contextlib.redirect_stdout(io.StringIO()):
            main(["--yaz", str(basili)])
        s9e = json.loads(basili.read_text(encoding="utf-8"))
        kontrol("T7 · defter + ayna yok, yalnız --yaz hedefi: komut basılı sayıyı düşürmedi",
                all(s9e["birim"][x] >= s9d["birim"][x] for x in s9d["birim"]) and s9e["kaynak"]["masaustu"] == s9d["kaynak"]["masaustu"],
                {x: (s9e["birim"].get(x), s9d["birim"][x]) for x in s9d["birim"] if s9e["birim"].get(x, -1) < s9d["birim"][x]})
        os.environ["RECLA_SAYAC_BASILI"] = str(basili)
        # T8 · ~/.recla BÜTÜNÜYLE kayboldu (defter + ayna + kilit), basılı dosya ve uzak okuyucu yok: yalnız BAŞKA dizindeki ikinci ayna
        #      kalır. Kırmızı örnek önce: ikinci ayna da yoksa sayaç düşer (onarım 2 öncesi risk, 23.977.949 → 14.976.271 kopya sınaması);
        #      yeşil: ikinci aynayla düşmez, kayıptan sonraki yeni hareket aynı turda eklenir.
        _, s_ref, _ = kos(280)
        try:
            izin2, a2 = oct(os.stat(str(ayna2)).st_mode & 0o777), json.loads(ayna2.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            izin2, a2 = None, {"deger": {}}
        kontrol("T8 · ikinci ayna başka dizinde yazıldı: 600 · sürüm 2 · yalnız küme anahtarı ve sayı (yol, metin 0)",
                izin2 == "0o600" and a2.get("surum") == AYNA_SURUM and a2["deger"].get("jeton") == s_ref["birim"]["jeton"]
                and all(anahtar_coz(x) and _sayi(v) for x, v in a2["deger"].items()) and not H.YASAK.search(json.dumps(a2)),
                (izin2, a2.get("surum"), a2.get("deger", {}).get("jeton"), s_ref["birim"]["jeton"]))
        yedek2 = ayna2.read_bytes() if ayna2.exists() else None
        os.environ["RECLA_SAYAC_BASILI"] = ""
        defter_sil(ayna_da=True, ayna2_da=True)
        _, s_kirmizi, _ = kos(283)
        kontrol("T8 · kırmızı örnek: defter + iki ayna + basılı yok → sayaç DÜŞER (jeton %d → %d): ikinci aynanın işi gerçek"
                % (s_ref["birim"]["jeton"], s_kirmizi["birim"]["jeton"]), s_kirmizi["birim"]["jeton"] < s_ref["birim"]["jeton"],
                (s_kirmizi["birim"]["jeton"], s_ref["birim"]["jeton"]))
        defter_sil(ayna_da=True, ayna2_da=True)
        if yedek2 is not None:
            ayna2.write_bytes(yedek2)                        # kırmızı turun yazdığı küçük değer yerine T8 öncesi ikinci ayna
        n4 = 3 + 10 + 4000 + 100
        ek(ust, yanit("msg_11", SID, "2026-09-29T03:05:15.000Z", 4000, araclar=[("toolu_13", "Grep", {"pattern": "x"})]))
        _, s_yesil, _ = kos(287)
        kontrol("T8 · ~/.recla bütünüyle gitti, yalnız ikinci ayna kaldı: sayaç düşmedi, yeni hareket aynı turda eklendi (jeton +%d · çağrı +1)"
                % n4, fark(s_yesil, s_ref, ("jeton", "cagri")) == (n4, 1)
                and all(s_yesil["birim"][x] >= s_ref["birim"][x] for x in s_ref["birim"])
                and s_yesil["kaynak"].get("masaustu") == s_ref["kaynak"]["masaustu"],
                (fark(s_yesil, s_ref, ("jeton", "cagri")), {x: (s_yesil["birim"].get(x), v) for x, v in s_ref["birim"].items()
                                                              if s_yesil["birim"].get(x, -1) < v}))
        kontrol("T8 · ~/.recla'daki ayna ikinci aynadan yeniden kuruldu (aynı jeton)",
                json.loads((d / "defter.sqlite.yuksek-su.json").read_text(encoding="utf-8"))["deger"]["jeton"] == s_yesil["birim"]["jeton"])
        os.environ["RECLA_SAYAC_BASILI"] = str(basili)
        # 8 · paket kapısı: küçülen toplam · yol · metin · küme dışı → DUR
        t10, s10, a10 = kos(290, acik=True)
        p = paket(s10, a10, t10.db, simdi)
        uzak = {"yazici": YAZICI, "birim": dict(s10["birim"], jeton=s10["birim"]["jeton"] + 1000)}
        p2 = paket(s10, a10, t10.db, simdi, uzak)
        t10.db.close()
        kontrol("uzaktaki yüksek su büyükse paket onu taşır (asla küçülmez)", p2["sayac"]["jeton"] == uzak["birim"]["jeton"])
        kirmizi = [("küçülen toplam", lambda q: q, {"birim": dict(p["sayac"], cagri=p["sayac"]["cagri"] + 5)}),
                   ("birimde yol", lambda q: dict(q, sayac=dict(q["sayac"], **{"/Users/ali": 1})), None),
                   ("durumda serbest metin", lambda q: dict(q, durum=dict(q["durum"], oturum="Kırlangıç okundu")), None),
                   ("dakikada rol yerine e-posta", lambda q: dict(q, dakika=[["2026-09-29T06:00:00+03:00", "H3", "ali.veli@kirlangic.com.tr", 1]]), None),
                   ("sayı yerine metin", lambda q: dict(q, sayac=dict(q["sayac"], jeton="34 milyar")), None),
                   ("negatif sayı", lambda q: dict(q, sayac=dict(q["sayac"], eylem=-1)), None),
                   ("fazla üst alan (komut)", lambda q: dict(q, komut="cat /Users/ali"), None),
                   ("anlıkta oturum kimliği", lambda q: dict(q, anlik=dict(q["anlik"], kosan=dict(q["anlik"]["kosan"], **{SID: 1}))), None),
                   ("sınıf kümesi dışı", lambda q: dict(q, dakika=[["2026-09-29T06:00:00+03:00", "H9", "ust_oturum", 1]]), None)]
        for ad, bozan, u in kirmizi:
            try:
                paket_kapisi(bozan(json.loads(json.dumps(p))), u)
                kontrol("kırmızı paket DURUR: %s" % ad, False)
            except SayacDurdu:
                kontrol("kırmızı paket DURUR: %s" % ad, True)
        # 9 · yayın dosyası: kapı durursa yazılan dosya 0
        hedef = d / "cikti" / "sayac.json"
        hedef.parent.mkdir()
        try:
            yaz(dict(s10, birim=dict(s10["birim"], jeton="/Users/ali")), hedef, sayac_kapisi)
            kontrol("bozuk sayaç yazılmaz", False)
        except SayacDurdu:
            kontrol("bozuk sayaç: kapı durdu, yazılan dosya 0", not hedef.exists())
        yaz(s10, hedef, sayac_kapisi)
        kontrol("yeşil: sayaç yazıldı ve geri okununca kapıdan geçer", sayac_kapisi(json.loads(hedef.read_text(encoding="utf-8"))))
        # 10 · git: aynı depo iki kez okunursa aynı · yeni commit satırı ekler
        g = d / "depo"
        g.mkdir()
        ortam = dict(os.environ, GIT_AUTHOR_NAME="s", GIT_AUTHOR_EMAIL="s@s", GIT_COMMITTER_NAME="s", GIT_COMMITTER_EMAIL="s@s")
        run = lambda *x: subprocess.run(["git", "-C", str(g)] + list(x), capture_output=True, text=True, env=ortam)
        run("init", "-q")
        (g / "a.txt").write_text("1\n2\n3\n")
        run("add", "."); run("commit", "-qm", "ilk")
        os.environ["RECLA_SAYAC_GIT"] = str(g)
        _, g1, _ = kos(300)
        _, g2, _ = kos(310)
        (g / "a.txt").write_text("1\n2\n")
        run("commit", "-qam", "iki")
        _, g3, _ = kos(320)
        kontrol("git: 3 satır, 1 commit · ikinci okuma aynı · yeni commit (+1 silinen): 4 satır, 2 commit",
                (g1["birim"]["git_satir"], g1["birim"]["git_commit"], g2["birim"]["git_satir"], g3["birim"]["git_satir"], g3["birim"]["git_commit"])
                == (3, 1, 3, 4, 2), (g1["birim"]["git_satir"], g3["birim"]["git_satir"], g3["birim"]["git_commit"]))
        kontrol("git durumu okundu", g3["durum"]["git"] == "okundu")
        # 11 · kopya döküm: kökün içinde başka yola KOPYALANAN ya da TAŞINAN döküm yeni döküm/koşu sayılmaz (onarım 2 öncesi +1'di);
        #      gerçekten yeni döküm yine +1. Jeton, yanıt, çağrı zaten tekil anahtarla tek. AYRI ve TEMİZ defterle: yukarıdaki kayıp
        #      sınamalarının çapası ve yüksek suyu SUM'daki +1'i örtmesin (örtünce kırmızı örnek kopyada yeşil kalıyordu).
        d11 = d / "kopya"
        cc11 = d11 / "cc"
        os.environ.update(RECLA_SAYAC_CC=str(cc11), RECLA_SAYAC_COWORK=str(d11 / "yok"), RECLA_SAYAC_ROBOT=str(d11 / "yok"),
                          RECLA_SAYAC_EYLEM=str(d11 / "yok"), RECLA_SAYAC_MASTERS=str(d11 / "yok"),
                          RECLA_SAYAC_DEFTER=str(d11 / "defter.sqlite"), RECLA_SAYAC_GIT="", RECLA_SAYAC_BASILI="", RECLA_SAYAC_AYNA2="")
        ilk11 = cc11 / "-Users-ali-proje" / (SID + ".jsonl")
        ek(ilk11, {"type": "user", "sessionId": SID, "timestamp": "2026-09-29T03:05:30.000Z", "message": {"content": "iş " + "z" * 300}},
           yanit("msg_k1", SID, "2026-09-29T03:05:40.000Z", 70, araclar=[("toolu_k1", "Read", {})]))
        _, k0, _ = kos(330)
        sabit_k = ("dokum", "kosu", "jeton", "yanit", "cagri", "oturum")
        kopya_yol = cc11 / "-Users-ali-kopya" / (SID + ".jsonl")
        kopya_yol.parent.mkdir(parents=True)
        shutil.copy2(str(ilk11), str(kopya_yol))
        _, k1, _ = kos(340)
        kontrol("kopya döküm: kök içinde kopyalanan döküm yeni döküm/koşu sayılmadı (döküm %d · koşu %d aynı)" % (k0["birim"]["dokum"],
                k0["birim"]["kosu"]), all(k1["birim"][x] == k0["birim"][x] for x in sabit_k),
                {x: (k1["birim"][x], k0["birim"][x]) for x in sabit_k})
        tasinan = cc11 / "-Users-ali-tasinan" / "oturum.jsonl"
        tasinan.parent.mkdir(parents=True)
        shutil.move(str(kopya_yol), str(tasinan))
        _, k2, _ = kos(350)
        kontrol("kopya döküm: kök içinde taşınan döküm yeni döküm/koşu sayılmadı",
                all(k2["birim"][x] == k0["birim"][x] for x in sabit_k), {x: (k2["birim"][x], k0["birim"][x]) for x in sabit_k})
        SID2 = "22222222-3333-4444-5555-666666666666"
        ek(cc11 / "-Users-ali-yeni" / (SID2 + ".jsonl"),
           {"type": "user", "sessionId": SID2, "timestamp": "2026-09-29T03:06:00.000Z", "message": {"content": "yeni iş " + "y" * 400}},
           yanit("msg_k2", SID2, "2026-09-29T03:06:10.000Z", 50, araclar=[("toolu_k2", "Read", {})]))
        _, k3, _ = kos(360)
        kontrol("kopya döküm: gerçekten yeni döküm yine sayıldı (döküm +1 · koşu +1 · çağrı +1 · oturum +1)",
                fark(k3, k2, ("dokum", "kosu", "cagri", "oturum")) == (1, 1, 1, 1), fark(k3, k2, ("dokum", "kosu", "cagri", "oturum")))

        # 12 · K24 · --izle (olay tetikli): değişim yoksa tur da gönderim de 0 · yeni döküm satırı → bir sonraki yoklamada (≤ 60 sn)
        #      anlık + sayaç paketi · anlık boşalınca bir paket daha · 900 sn turu defteri değiştirince paket · git durumu taşınır
        d12 = d / "izle"
        cc12 = d12 / "cc"
        os.environ.update(RECLA_SAYAC_CC=str(cc12), RECLA_SAYAC_COWORK=str(d12 / "yok"), RECLA_SAYAC_ROBOT=str(d12 / "yok"),
                          RECLA_SAYAC_EYLEM=str(d12 / "yok"), RECLA_SAYAC_MASTERS=str(d12 / "yok"),
                          RECLA_SAYAC_DEFTER=str(d12 / "defter.sqlite"), RECLA_SAYAC_GIT="", RECLA_SAYAC_BASILI="", RECLA_SAYAC_AYNA2="")
        SID3 = "33333333-4444-5555-6666-777777777777"
        izle_dokum = cc12 / "-Users-ali-proje" / (SID3 + ".jsonl")
        an0 = dt.datetime.now(UTC).replace(microsecond=0)
        zs = lambda sn: (an0 + dt.timedelta(seconds=sn)).strftime("%Y-%m-%dT%H:%M:%S.000Z")
        ek(izle_dokum, {"type": "user", "sessionId": SID3, "timestamp": zs(-30), "message": {"content": "izle " + "w" * 300}},
           yanit("msg_i1", SID3, zs(-20), 80, araclar=[("toolu_i1", "Read", {})]))
        giden = []
        gf = lambda p: (giden.append(p), (200, "sahte"))[1]
        uf = lambda: (None, "sahte")
        hal = {}
        adim = lambda sn: izle_adim(hal, an0 + dt.timedelta(seconds=sn), gf, uf)
        r0, r1, r1b = adim(0), adim(60), adim(120)
        kontrol("K24 · izle: ilk yoklama paket gönderir (son 60 sn çağrı 1) · son 60 sn boşalınca bir paket daha (0) · sonra değişim yok → gönderim 0",
                r0 is not None and r0[0] == "ilk yoklama" and r0[1]["anlik"]["son60"]["cagri"] == 1 and r1 is not None
                and r1[1]["anlik"]["son60"] == {"cagri": 0, "yanit": 0, "jeton": 0} and r1b is None and len(giden) == 2,
                (r0 and (r0[0], r0[1]["anlik"]["son60"]), r1 and r1[0], r1b, len(giden)))

        def tur_sayisi():
            c = sqlite3.connect("file:%s?mode=ro" % urllib.request.pathname2url(os.environ["RECLA_SAYAC_DEFTER"]), uri=True)
            try:
                return c.execute("select count(*) from tur").fetchone()[0]
            finally:
                c.close()
        n_tur = tur_sayisi()
        # Linux benzetimi (13 Eki · CI K24): salt-okur bağlantı kapanırken 0 baytlık, yeni tarihli -wal bırakır; defter DEĞİŞMEDİ sayılmalı
        wal = pathlib.Path(os.environ["RECLA_SAYAC_DEFTER"] + "-wal")
        if not wal.exists() or wal.stat().st_size == 0:
            wal.touch()
            os.utime(str(wal), ns=(time.time_ns() + 10 ** 9,) * 2)
        r1c = adim(125)
        kontrol("K24 · değişim yokken yoklama defter turu da koşmaz (tur satırı aynı: %d)" % n_tur, r1c is None and tur_sayisi() == n_tur,
                (r1c, tur_sayisi(), n_tur))
        ek(izle_dokum, yanit("msg_i2", SID3, zs(125), 90, araclar=[("toolu_i2", "Grep", {})]))
        r2 = adim(150)
        kontrol("K24 · yeni döküm satırı (125. sn) → bir sonraki yoklamada (150. sn, ≤ 60) paket: son 60 sn çağrı 1 · sayaç çağrı 1 → 2",
                r2 is not None and r2[0] == "döküm değişti" and r2[1]["anlik"]["son60"]["cagri"] == 1 and r2[1]["sayac"]["cagri"] == 2
                and r0[1]["sayac"]["cagri"] == 1 and r2[1]["anlik"]["kosan"]["ust_oturum"] == 1, r2 and (r2[0], r2[1]["anlik"], r2[1]["sayac"]))
        r3, r4 = adim(210), adim(240)
        kontrol("K24 · hareket durunca anlık boşaltılır (son 60 sn 0, bir paket) · sonra sessiz",
                r3 is not None and r3[1]["anlik"]["son60"]["cagri"] == 0 and r4 is None, (r3 and r3[1]["anlik"], r4))
        os.environ["RECLA_SAYAC_GIT"] = str(g)                      # 900 sn turu: git dahil tam tur, defteri değiştirir
        tur_kos(an0 + dt.timedelta(seconds=245))[0].db.close()
        os.environ["RECLA_SAYAC_GIT"] = ""
        r5, r6 = adim(250), adim(255)
        kontrol("K24 · 900 sn turu defteri değiştirdi → paket; izle turu git'i OKUMADI, durumu son tam turdan (okundu), satırı defterden (4)",
                r5 is not None and r5[0] == "defter değişti" and r5[1]["durum"]["git"] == "okundu" and r5[1]["sayac"].get("git_satir") == 4
                and r6 is None, r5 and (r5[0], r5[1]["durum"], r5[1]["sayac"].get("git_satir"), r6))
        kontrol("K24 · aralık en çok 60 sn (900 → 60 · 0 → 1 · 30 → 30)", (izle_araligi(900), izle_araligi(0), izle_araligi(30)) == (60, 1, 30),
                (izle_araligi(900), izle_araligi(0), izle_araligi(30)))
        # gerçek saat: döngü (aralık 1 sn) iş parçacığında; ilk paketten sonra satır eklenir, paket saniyesi ölçülür
        import threading
        giden2, bitti = [], []
        th = threading.Thread(target=izle, kwargs=dict(aralik=1, en_cok=120, kuru=True, cikti=lambda m: None, uzak_fn=uf,
                                                       gonder_fn=lambda p: (giden2.append((time.time(), p)), (200, "sahte"))[1],
                                                       dur=lambda: bool(bitti)))
        th.start()
        son = time.time() + 30
        while not giden2 and time.time() < son:
            time.sleep(0.05)
        t_ek = time.time()
        ek(izle_dokum, yanit("msg_i3", SID3, dt.datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%S.000Z"), 95, araclar=[("toolu_i3", "Read", {})]))
        yakalanan = []
        son = time.time() + 60
        while not yakalanan and time.time() < son:
            yakalanan = [(tt, p) for tt, p in list(giden2) if tt >= t_ek and p["sayac"]["cagri"] == 3 and p["anlik"]["son60"]["cagri"] >= 1]
            time.sleep(0.05)
        bitti.append(1)
        th.join(10)
        gecen = (yakalanan[0][0] - t_ek) if yakalanan else None
        # Eşik aralık + 4 sn (tur payı): son 60 sn penceresinin kendiliğinden kayması da tur tetikler; 60 sn eşiği imza algısı
        # bozukken bile (mutasyon: ~41 sn) geçerdi, kırmızı örnek görmezdi.
        kontrol("K24 · gerçek saat (aralık 1 sn): yeni döküm satırı %s sn'de anlık pakete girdi (≤ aralık + 4 sn; son 60 sn çağrı ≥ 1, sayaç 3)"
                % ("%.1f" % gecen if gecen is not None else GIZLI), gecen is not None and gecen <= 5 and not th.is_alive(),
                (gecen, len(giden2), th.is_alive()))

        # 12b · K24 · KİLİT BEKLEME YOLU: 900 sn turu defter kilidini tutarken --izle en çok ne kadar bekler (ölçülen gecikme).
        #       Tutucu ayrı iş parçacığında kilidi H sn tutar (900 sn turunun defteri tuttuğu süre). Sınır: izle() kilit_sn = aralık.
        def tutucu(sn, hazir):
            f = open(str(defter_yolu()) + ".kilit", "w")
            fcntl.flock(f, fcntl.LOCK_EX)
            hazir.set()
            time.sleep(sn)
            fcntl.flock(f, fcntl.LOCK_UN)
            f.close()

        def tut(sn):
            hazir = threading.Event()
            th_ = threading.Thread(target=tutucu, args=(sn, hazir))
            th_.start()
            hazir.wait(10)
            return th_, time.time()

        # (a) kilit aralıktan KISA tutulur (2,0 sn; sınır 5 sn): yoklama tutucu bırakınca devam eder, paket çıkar
        hal_k = {}
        th_k, t_k = tut(2.0)
        r_k = izle_adim(hal_k, None, gf, uf, kilit_sn=5)
        gecen_a = time.time() - t_k
        th_k.join(10)
        kontrol("K24 · kilit: 900 sn turu kilidi 2,0 sn tuttu, sınır 5 sn → --izle %.1f sn bekledi (≥ 1,8 · ≤ 5), paket çıktı" % gecen_a,
                r_k is not None and r_k[1] is not None and 1.8 <= gecen_a <= 5.0, (gecen_a, r_k and r_k[0]))
        # (b) kilit aralıktan UZUN tutulur (6 sn; sınır = aralık 1,5 sn): yoklama sınırda KilitMesgul, bekleme ≤ sınır + 0,3
        th_k, t_k = tut(6.0)
        mesgul = None
        try:
            izle_adim({}, None, gf, uf, kilit_sn=1.5)
        except KilitMesgul as e:
            mesgul = e.gecen
        kontrol("K24 · kilit: tur kilidi 6 sn tutarken sınır 1,5 sn → --izle %s sn bekleyip o yoklamayı ATLADI (≤ 1,8; 120 değil)"
                % ("%.1f" % mesgul if mesgul is not None else GIZLI), mesgul is not None and 1.4 <= mesgul <= 1.8, mesgul)
        # (c) kırmızı örnek: sınır aralığa bağlanmasaydı (eski yol, 120 sn): aynı tutucu altında yoklama tutucunun süresi kadar bekler
        t_c = time.time()
        tur_kos(dt.datetime.now(UTC), git=False, akis=False, arsiv=False)[0].db.close()     # kilit_sn verilmedi → KILIT_SN (120)
        gecen_c = time.time() - t_c
        th_k.join(10)
        kontrol("K24 · kilit kırmızı örneği: sınır aralığa bağlanmazsa (120 sn) aynı yoklama %.1f sn bekledi > aralık 1,5 sn (tutucu bitene dek)"
                % gecen_c, gecen_c > 1.8, gecen_c)
        # (d) gerçek saat döngüsü (aralık 1 sn): tutucu 4 sn; döngü "kilit ATLANDI" yazar, tutucu bırakınca ≤ aralık + 4 sn'de paket
        cikan, giden3, bitti3 = [], [], []
        th_k, t_k = tut(4.0)
        th3 = threading.Thread(target=izle, kwargs=dict(aralik=1, en_cok=40, kuru=True, cikti=lambda m: cikan.append((time.time(), m)),
                                                        uzak_fn=uf, gonder_fn=lambda p: (giden3.append((time.time(), p)), (200, "sahte"))[1],
                                                        dur=lambda: bool(bitti3)))
        th3.start()
        th_k.join(10)
        t_birak = time.time()
        son = time.time() + 20
        while not [x for x in giden3 if x[0] >= t_birak] and time.time() < son:
            time.sleep(0.05)
        bitti3.append(1)
        th3.join(10)
        atlanan = [m for tt, m in cikan if " kilit " in m and "ATLANDI" in m]
        sonra = [tt for tt, _p in giden3 if tt >= t_birak]
        gecikme = (sonra[0] - t_birak) if sonra else None
        en_uzun = max([float(re.search(r"([\d.]+) sn beklendi", m).group(1)) for m in atlanan] or [0.0])
        kontrol("K24 · kilit gerçek saat (aralık 1 sn, tutucu 4 sn): %d yoklama atlandı (en uzun bekleme %.1f sn ≤ 1,3), tutucu bırakınca "
                "%s sn'de paket (≤ aralık + 4)" % (len(atlanan), en_uzun, "%.1f" % gecikme if gecikme is not None else GIZLI),
                len(atlanan) >= 2 and en_uzun <= 1.3 and gecikme is not None and gecikme <= 5 and not th3.is_alive(),
                (len(atlanan), en_uzun, gecikme, [m[:80] for _t, m in cikan[:3]]))

        # 13 · K25 · koşan = o an canlı her şey, SINIF SINIF (25-CANLI-PLAN :453 · :514). ps ALT SINIR: koşan < ps → kapı DURUR.
        #      Kırmızı örnekler: (a) koşan < ps üreten sahte uygulama (eski ps_sinir: ps üst sınır) · (b) ölçülemeyen sınıfı 0 basan sahte
        #      uygulama · (c) anlıkta kimlik / yol / hesap adı. Üçü de DURMALI, yayına (sayaç · anlık · paket) hesap adı ve ps kırılımı 0.
        d13 = d / "k25"
        cc13, cw13, rb13 = d13 / "cc", d13 / "cowork", d13 / "Robotlar"
        os.environ.update(RECLA_SAYAC_CC=str(cc13), RECLA_SAYAC_COWORK=str(cw13), RECLA_SAYAC_ROBOT=str(rb13),
                          RECLA_SAYAC_EYLEM=str(d13 / "yok"), RECLA_SAYAC_MASTERS=str(d13 / "yok"),
                          RECLA_SAYAC_DEFTER=str(d13 / "defter.sqlite"), RECLA_SAYAC_GIT="", RECLA_SAYAC_BASILI="", RECLA_SAYAC_AYNA2="")
        an1 = dt.datetime.now(UTC)
        z1 = an1.strftime("%Y-%m-%dT%H:%M:%S.000Z")
        for i, yol in enumerate((cc13 / "-Users-ali-p" / "s1.jsonl", cc13 / "-Users-ali-q" / "s2.jsonl",
                                 cc13 / "-Users-ali-p" / "s1" / "subagents" / "agent-k1.jsonl",
                                 cw13 / "o" / "p" / ".claude" / "projects" / "r" / "s3.jsonl",
                                 rb13 / "site" / "kayit" / "20260929-090000" / "akis.jsonl")):
            ek(yol, yanit("msg_p%d" % i, "sid-k25-%d" % i, z1, 10, araclar=[("toolu_p%d" % i, "Read", {})]))
        (rb13 / "organizasyon" / "kayit" / "20260929-sef-denetci-pr7").mkdir(parents=True)          # süren denetim: az önce yazıldı
        (rb13 / "organizasyon" / "kayit" / "20260929-sef-denetci-pr7" / "rapor.md").write_text("taslak", encoding="utf-8")
        (rb13 / "organizasyon" / "kayit" / "_fis").mkdir()
        eski_dizin = rb13 / "organizasyon" / "kayit" / "20260901-eski"
        eski_dizin.mkdir()
        (eski_dizin / "hukum.json").write_text("{}", encoding="utf-8")
        os.utime(str(eski_dizin / "hukum.json"), (an1.timestamp() - 3600, an1.timestamp() - 3600))
        os.utime(str(eski_dizin), (an1.timestamp() - 3600, an1.timestamp() - 3600))
        PY = "/usr/bin/python3"
        PS_K25 = [["ali", 31, CLI, CLI + " --output-format stream-json", 1], ["ali", 32, ROBOT_CLI, ROBOT_CLI + " -p --output-format x", 1],
                  ["ali", 33, UYG, UYG, 1], ["ali", 34, "/opt/homebrew/bin/node", "node --test a.test.mjs", 31],       # CLI'nin altında: sayılır
                  ["ali", 35, "/opt/homebrew/bin/node", "node sunucu.js", 1],                                         # sahipsiz node: sayılmaz
                  ["ali", 36, ROBOT_CLI, ROBOT_CLI + " --chrome-native-host", 33],                                     # köprü: sayılmaz
                  ["ali", 37, SARMA, SARMA + " " + CLI + " --output-format x", 33],                                    # sarmalayıcı: sayılmaz
                  ["ali", 61, PY, PY + " Robotlar/organizasyon/skills/denetci/denetle.py --fis f.md", 1],
                  ["veli", 41, CLI, CLI, 1], ["veli", 42, CLI, CLI, 1], ["veli", 43, "/usr/local/bin/node", "node x.js", 41],
                  ["can", 51, UYG, UYG, 1], ["root", 71, CLI, CLI, 1]]                                                   # hesap dışı: sayılmaz
        yayin13, metin13 = [], []

        def k25(ad, surec, okunamadi=False):
            os.environ["RECLA_SAYAC_PS"] = ps_dosyasi(ad, surec, okunamadi)
            t_, s_, a_ = tur_kos(an1)
            metin = kosan_metni(t_, a_)
            metin13.append(metin)
            yayin13.append(json.dumps({"s": s_, "a": a_, "p": paket(s_, a_, t_.db, an1)}, ensure_ascii=False))
            t_.db.close()
            return t_, a_, metin

        t1_, a1_, m1_ = k25("tam", PS_K25)
        bek = {"surec": 8, "ust_oturum": 2, "alt_ajan": 1, "is_akisi": 0, "masaustu": 1, "robot": 1, "denetci": 1, "zamanli": 2}
        kontrol("K25 · sınıf sınıf: süreç 8 (3 hesap: CLI + uygulama + CLI altındaki node; köprü · sarmalayıcı · sahipsiz node · hesap dışı 0) "
                "· döküm üst 2 · alt ajan 1 · masaüstü 1 · robot 1 · denetçi 1 · zamanlı 2 → koşan 16 = Σ",
                a1_["kosan"] == bek and a1_["kosan_toplam"] == 16 == sum(bek.values()), (a1_["kosan"], t1_.ps))
        kontrol("K25 · ölçülemeyen sınıf 0 yazılmaz, ayrı listede, toplama girmez: akış · sağlık (ağ kapalı) · sekme (izin yok) → ████ + neden",
                a1_["olculemedi"] == ["akis_aktif", "saglik", "sekme"] and not set(a1_["olculemedi"]) & set(a1_["kosan"])
                and m1_.count(GIZLI) >= 3 and "ağ kapalı" in m1_ and "otomasyon izniyle" in m1_, (a1_["olculemedi"], m1_))
        kontrol("K25 · ps ALT SINIR: koşan 16 ≥ ps 8 · süreç sınıfı = ps · hesap başına kırılım yalnız yerel özette (bu hesap 4 · öteki 1: 3 · "
                "öteki 2: 1), özette hesap adı 0",
                t1_.ps["toplam"] == 8 and a1_["kosan"]["surec"] == 8 and a1_["kosan_toplam"] >= t1_.ps["toplam"]
                and [(h["ad"], sum(h[k] for k in PS_TUR)) for h in t1_.ps["hesap"]] == [("bu hesap", 4), ("öteki hesap 1", 3), ("öteki hesap 2", 1)]
                and "ps alt sınır 8 süreç → koşan 16 ≥ 8" in m1_ and not re.search(r"\b(?:ali|veli|can)\b", m1_), (t1_.ps, m1_))
        # denetçinin sahte girişi (29 Eyl 16:5x): bu hesapta döküm az, öteki hesaplarda 26 süreç → koşan ≥ 26 (eskisi 1 derdi)
        PS_26 = [["veli", 100 + i, CLI, CLI, 1] for i in range(17)] + [["veli", 130, UYG, UYG, 1]] + \
                [["ali", 200 + i, CLI, CLI, 1] for i in range(7)] + [["ali", 230, UYG, UYG, 1]]
        t2_, a2_, m2_ = k25("denetci26", PS_26)
        eski26 = sum(_eski_ps_sinir(t2_.not_["kosan_dokum"], t2_.ps).values())
        kontrol("K25 · denetçinin sahte girişi: ps 26 süreç (bu hesap 7+1 · öteki 17+1) → koşan %d ≥ 26 (eski ps_sinir aynı girişte %d: ps'in altı)"
                % (a2_["kosan_toplam"], eski26), t2_.ps["toplam"] == 26 and a2_["kosan_toplam"] >= 26 and a2_["kosan"]["surec"] == 26 and eski26 < 26,
                (a2_["kosan"], t2_.ps["toplam"], eski26))
        # KIRMIZI (a): koşan < ps üreten sahte uygulama → kapı DURUR, anlık da paket de çıkmaz
        def sahte_eski(dokum, dd, canli):
            k, y = asil_islev["kosan_hesapla"](dokum, dd, canli)
            sinirli = _eski_ps_sinir({x: k[x] for x in KOSAN_TUR if x in k}, canli["ps"])
            k = dict({x: v for x, v in k.items() if x not in KOSAN_TUR and x != "surec"}, **sinirli)
            return k, [x for x in KOSAN_SINIF if x not in k]
        def sahte_surec_min(dokum, dd, canli):
            k, y = asil_islev["kosan_hesapla"](dokum, dd, canli)
            return dict(k, surec=min(k.get("surec", 0), sum(dokum.values()))), y
        durdu_a = []
        for ad, sahte in (("eski ps_sinir (ps üst sınır, süreç sınıfı yok)", sahte_eski), ("süreç = min(ps, döküm)", sahte_surec_min)):
            globals()["kosan_hesapla"] = sahte
            try:
                tur_kos(an1)[0].db.close()
            except SayacDurdu as e:
                durdu_a.append(("ps" in str(e.args[0])) and ad)
            finally:
                globals()["kosan_hesapla"] = asil_islev["kosan_hesapla"]
        try:
            kosan_kapisi({"kosan": dict(a2_["kosan"], surec=26, ust_oturum=0), "olculemedi": a2_["olculemedi"], "kosan_toplam": 1},
                         t2_.canli, t2_.durum)
            durdu_a.append(False)
        except SayacDurdu as e:
            durdu_a.append("ps" in str(e.args[0]) or "toplam" in str(e.args[0]))
        kontrol("K25 · KIRMIZI (a): koşan < ps üreten sahte uygulama DURDU %d/3 (eski ps_sinir · süreç=min(ps, döküm) · toplam 1 < ps 26)"
                % sum(1 for x in durdu_a if x), len(durdu_a) == 3 and all(durdu_a), durdu_a)
        # KIRMIZI (b): ölçülemeyen sınıfı 0 basan sahte uygulama → DURUR (ps okunamadı: süreç ████; ağ kapalı: akış · sağlık; sekme)
        def sahte_sifir(dokum, dd, canli):
            k, y = asil_islev["kosan_hesapla"](dokum, dd, canli)
            return dict(k, **{x: 0 for x in y}), []
        def sahte_iki_yerde(dokum, dd, canli):
            k, y = asil_islev["kosan_hesapla"](dokum, dd, canli)
            return dict(k, sekme=0), y
        durdu_b = []
        for ad, sahte, surec in (("ölçülemeyenler 0", sahte_sifir, PS_K25), ("sekme hem 0 hem listede", sahte_iki_yerde, PS_K25),
                                 ("ps okunamadı, süreç 0", sahte_sifir, None)):
            os.environ["RECLA_SAYAC_PS"] = ps_dosyasi("b-" + ad[:4], surec or [], okunamadi=surec is None)
            globals()["kosan_hesapla"] = sahte
            try:
                tur_kos(an1)[0].db.close()
            except SayacDurdu as e:
                durdu_b.append(ad)
            finally:
                globals()["kosan_hesapla"] = asil_islev["kosan_hesapla"]
        t3_, a3_, m3_ = k25("okunamadi", [], okunamadi=True)
        kontrol("K25 · KIRMIZI (b): ölçülemeyen sınıfı 0 basan sahte uygulama DURDU %d/3 · gerçek kod: ps okunamayınca süreç ████ "
                "(0 değil, toplama girmez), denetçi kayıt dizininden (1), özet 'ps okunamadı'" % len(durdu_b),
                len(durdu_b) == 3 and "surec" in a3_["olculemedi"] and "surec" not in a3_["kosan"] and a3_["kosan"]["denetci"] == 1
                and "ps okunamadı" in m3_ and all(h["etkilesimli"] == GIZLI for h in t3_.ps["hesap"]), (durdu_b, a3_["kosan"], m3_[:200]))
        # KIRMIZI (c): anlık pakette kimlik / yol / hesap adı → DUR
        temel = {"surum": SURUM, "olcum_zamani": a1_["olcum_zamani"], "kosan_sn": KOSAN_SN, "pencere_sn": ANLIK_SN,
                 "kosan": dict(a1_["kosan"]), "kosan_toplam": a1_["kosan_toplam"], "olculemedi": list(a1_["olculemedi"]),
                 "son60": dict(a1_["son60"]), "dakika": []}
        p1 = json.loads(yayin13[0])["p"]
        c_vakalar = (("koşanda yol", lambda: anlik_kapisi(dict(temel, kosan=dict(temel["kosan"], **{"/Users/ali/x": 1}), kosan_toplam=17))),
                     ("koşanda hesap adı", lambda: anlik_kapisi(dict(temel, kosan=dict(temel["kosan"], ali=1), kosan_toplam=17))),
                     ("koşanda oturum kimliği", lambda: anlik_kapisi(dict(temel, kosan=dict(temel["kosan"], **{SID: 1}), kosan_toplam=17))),
                     ("ölçülemeyende hesap adı", lambda: anlik_kapisi(dict(temel, olculemedi=temel["olculemedi"] + ["veli"]))),
                     ("hesap kırılımı alanı", lambda: anlik_kapisi(dict(temel, hesap=[{"ad": "ali", "surec": 4}]))),
                     ("pakette anlık yolu", lambda: paket_kapisi(dict(p1, anlik=dict(p1["anlik"], yol="/Users/ali/gizli")))),
                     ("pakette ps alanı", lambda: paket_kapisi(dict(p1, anlik=dict(p1["anlik"], ps={"ben": {"etkilesimli": 1}})))))
        durdu_c = []
        for ad, f in c_vakalar:
            try:
                f()
            except SayacDurdu:
                durdu_c.append(ad)
        kontrol("K25 · KIRMIZI (c): anlıkta kimlik · yol · hesap adı · ps kırılımı DURDU %d/%d; temiz anlık geçer" % (len(durdu_c), len(c_vakalar)),
                len(durdu_c) == len(c_vakalar) and anlik_kapisi(temel), [a for a, _ in c_vakalar if a not in durdu_c])
        # ağ sınıfları (sahte ağ; gerçek istek YOK): aktif akış 15 · sağlık 3/5 (sayac ve anlik 404) · bağlantı yok → ████ · anahtar yok → ████
        os.environ["RECLA_SAYAC_PS"] = ps_dosyasi("tam", PS_K25)
        os.environ.update(RECLA_SAYAC_AG="1", N8N_API_KEY="sahte-anahtar")
        kodlar = {"site": 200, "otomasyon": 200, "hareket": 200, "sayac": 404, "anlik": 404}
        globals()["_http_durum"] = lambda url: kodlar[[ad for ad, u in SAGLIK_UC if u == url][0]]
        globals()["_akis_aktif_say"] = lambda anahtar: 15
        try:
            t4_, a4_, m4_ = k25("ag", PS_K25)
            globals()["_http_durum"] = lambda url: None
            os.environ["N8N_API_KEY"] = ""
            t5_, a5_, m5_ = k25("agyok", PS_K25)
        finally:
            globals()["_http_durum"], globals()["_akis_aktif_say"] = asil_islev["_http_durum"], asil_islev["_akis_aktif_say"]
            os.environ.update(RECLA_SAYAC_AG="0", N8N_API_KEY="")
        kontrol("K25 · ağ sınıfları (sahte ağ): aktif akış 15 · sağlık 3/5 (sayaç ve anlık okuyucusu 404) → koşan 34; bağlantı yok → sağlık ████, "
                "anahtar yok → akış ████ (0 değil)",
                a4_["kosan"].get("akis_aktif") == 15 and a4_["kosan"].get("saglik") == 3 and a4_["kosan_toplam"] == 34
                and a4_["olculemedi"] == ["sekme"] and "sayac 404" in m4_ and a5_["olculemedi"] == ["akis_aktif", "saglik", "sekme"]
                and "hiçbir uca bağlanılamadı" in m5_ and "anahtar yok" in m5_, (a4_["kosan"], a4_["olculemedi"], a5_["olculemedi"], m5_[:300]))
        os.environ["RECLA_SAYAC_ZAMANLI"] = str(d / "zamanli-yok.txt")
        (d / "zamanli-yok.txt").write_text("okunamadi", encoding="utf-8")
        t6_, a6_, m6_ = k25("zamanliyok", PS_K25)
        os.environ["RECLA_SAYAC_ZAMANLI"] = str(d / "sahte-zamanli.txt")
        kontrol("K25 · zamanlı işler: sahte liste 3 satır, etiketinde recla 2 (1'i o an çalışıyor), başka etiket sayılmaz · liste okunamazsa ████",
                a1_["kosan"]["zamanli"] == 2 and "yüklü 2 · o an çalışan 1" in m1_ and "zamanli" in a6_["olculemedi"]
                and "zamanli" not in a6_["kosan"], (m1_, a6_["olculemedi"]))
        sizan = [x for x in ('"ps"', '"ali"', '"veli"', '"can"', "hesap", "etkilesimli", "basiz", "uygulama", "alt_surec", GIZLI, "/Users/",
                             "denetle", "recla.app", "ağ kapalı") if any(x in y for y in yayin13)]
        kontrol("K25 · yayına (sayaç · anlık · paket, %d tur) hesap adı · ps kırılımı · neden · uç adresi gitmez; anlık alanları = 0089 kümesi"
                % len(yayin13), not sizan and set(a1_) == {"surum", "olcum_zamani", "kosan_sn", "pencere_sn", "kosan", "kosan_toplam",
                                                           "olculemedi", "son60", "dakika"} and len(yayin13) == 6, (sizan, sorted(a1_)))

        # 14 · K74·2 (fiş 20261009-0845): döküm başına TEK rol, robot = fişli işçi + robot.sh + denetçi + alt ajan + iş akışı; insan ve
        # şef ayrı; masaüstü "sınıflanmadı"; kırılım toplamı = defterdeki çağrı (çift sayım 0); yeniden sınıflama geçmişe EK satır;
        # geriye dönük geçiş bağsız çağrıyı dökümüne bağlar (kırmızı: bağ yokken robot 0).
        k2 = d / "k74"
        cc2, cw2, rb2, mt2 = k2 / "cc", k2 / "cw", k2 / "Robotlar", k2 / "meta" / "aaaaaaaa-0000-4000-8000-00000000000a" / "x"
        os.environ.update(RECLA_SAYAC_CC=str(cc2), RECLA_SAYAC_COWORK=str(cw2), RECLA_SAYAC_ROBOT=str(rb2),
                          RECLA_SAYAC_EYLEM=str(k2 / "eylem"), RECLA_SAYAC_MASTERS=str(k2 / "Masters"),
                          RECLA_SAYAC_DEFTER=str(k2 / "defter.sqlite"), RECLA_SAYAC_META=str(k2 / "meta"),
                          RECLA_SAYAC_BASILI=str(k2 / "basili.json"), RECLA_SAYAC_AYNA2=str(k2 / "ayna2.json"))
        soz = "Recla" + " Move"
        RA, RB, RC, RD = ("%08d-aaaa-4bbb-8ccc-dddddddddddd" % n for n in (1, 2, 3, 4))

        def ilk(sid, metin_, origin=None):
            x = {"type": "user", "sessionId": sid, "timestamp": "2026-10-09T02:00:00.000Z", "uuid": "u" + sid[:8],
                 "message": {"content": metin_}}
            if origin:
                x["origin"] = origin
            return x
        ek(cc2 / "-p" / (RA + ".jsonl"), ilk(RA, "Fişi uygula: /x/fis.md", {"kind": "human"}),
           yanit("m_a1", RA, "2026-10-09T02:00:01.000Z", 10, araclar=[("toolu_k1", "Read", {"file_path": "/x"})]),
           yanit("m_a2", RA, "2026-10-09T02:00:02.000Z", 10, araclar=[("toolu_k2", "Read", {"file_path": "/x"})]))
        ek(cc2 / "-p" / RA / "subagents" / "agent-k.jsonl",
           yanit("m_s1", RA, "2026-10-09T02:00:03.000Z", 10, araclar=[("toolu_k3", "Grep", {"pattern": "x"})]))
        ek(cc2 / "-p" / (RB + ".jsonl"), ilk(RB, soz, {"kind": "human"}),
           yanit("m_b1", RB, "2026-10-09T02:00:04.000Z", 10, araclar=[("toolu_k4", "Read", {"file_path": "/x"})]))
        ek(cc2 / "-p" / (RC + ".jsonl"), ilk(RC, "merhaba", {"kind": "human"}),
           yanit("m_c1", RC, "2026-10-09T02:00:05.000Z", 10, araclar=[("toolu_k5", "Read", {"file_path": "/x"})]))
        akis_d = yanit("m_d1", RD, "2026-10-09T02:00:06.000Z", 10, araclar=[("toolu_k6", "Read", {"file_path": "/x"})])
        ek(cc2 / "-p" / (RD + ".jsonl"), ilk(RD, "görev"), akis_d)
        ek(rb2 / "site" / "kayit" / "1" / "akis.jsonl", {"type": "system", "subtype": "init", "session_id": RD}, akis_d)   # kopya
        ek(cc2 / "-p" / RA / "subagents" / "workflows" / "wf_k1" / "journal.jsonl", {"type": "launched"},
           {"type": "started", "agentId": "k", "label": "x"})                       # iş akışı günlüğü: döküm değil, robot değil
        ek(cc2 / "-p" / RA / "subagents" / "workflows" / "wf_k1" / "agent-w.jsonl", ilk(RA, "iş akışı görevi"))   # çağrısız ajan
        ek(cw2 / "a" / "b" / "local_9" / ".claude" / "projects" / "p" / "c9.jsonl",
           yanit("m_w1", "c9", "2026-10-09T02:00:07.000Z", 10, araclar=[("toolu_k7", "Read", {"file_path": "/x"})]))
        mt2.mkdir(parents=True, exist_ok=True)
        for n_, (sid, baslik) in enumerate(((RA, ""), (RB, ""), (RC, "Bekle"))):
            (mt2 / ("local_%d.json" % n_)).write_text(json.dumps({"cliSessionId": sid, "title": baslik, "sessionId": "local_%d" % n_}),
                                                      encoding="utf-8")
        an = dt.datetime(2026, 10, 9, 2, 1, 0, tzinfo=UTC)
        t14, s14, _a14 = tur_kos(an)
        rk = s14.get("rol", {})
        bek = {"robot": 4, "insan": 1, "sef": 1, "siniflanmadi": 1}
        kontrol("K74·2 · rol kovası (çağrı): robot 4 (fiş 2 · alt ajan 1 · robot.sh 1; akış kopyası tek) · insan 1 · şef 1 · masaüstü "
                "sınıflanmadı 1", {k: rk.get(k, {}).get("cagri") for k in bek} == bek, rk)
        kontrol("K74·2 · robot kırılımı: fişli işçi 2 · alt ajan 1 · robot.sh 1; döküm robot 4 (akış kopyası sayılmaz, çağrısız iş akışı "
                "ajanı sayılır), çağrılı 3; journal robot değil, gunluk kovasında 1",
                {x: v["cagri"] for x, v in s14["robot_kirilim"].items() if v["cagri"]} == {"fisli_isci": 2, "alt_ajan": 1, "robot_sh": 1}
                and rk["robot"]["dokum"] == 4 and rk["robot"]["dokum_cagrili"] == 3 and rk.get("gunluk", {}).get("dokum") == 1
                and rk["gunluk"]["cagri"] == 0, (s14["robot_kirilim"], rk.get("robot"), rk.get("gunluk")))
        kontrol("K74·2 · kayıp/çift 0: kırılım toplamı = defterdeki çağrı (7) · tanım ve kapsam alanı var · kapıdan geçer",
                s14["rol_kontrol"] == {"cagri_defter": 7, "cagri_rol": 7, "fark": 0} and s14["robot_tanim"] == R.ROBOT_TANIM
                and s14["kapsam"] == KAPSAM and sayac_kapisi(s14), s14.get("rol_kontrol"))
        p5_ = paket(s14, _a14, t14.db, an)
        kontrol("K74·2 · okuyucuda rol anahtarı YOKKEN (0104 öncesi) paket sürüm 5, rol alanı GİTMEZ (0089 şeması aynı)",
                p5_["surum"] == 5 and not any(x in p5_ for x in ("rol", "robot_kirilim", "kapsam"))
                and "rol" not in json.dumps(p5_["sayac"]) and p5_ == paket(s14, _a14, t14.db, an, {"yazici": 5, "birim": {}}), None)
        # sürüm 6 (0104): okuyucu "rol" taşıyor → rol · robot_kirilim · rol_kontrol gider; kaynak.robot gitmez; gerisi sürüm 5 ile birebir
        p6_ = paket(s14, _a14, t14.db, an, {"yazici": 5, "birim": {}, "rol": {}})
        kontrol("K74·2 · sürüm 6: okuyucuda rol anahtarı varken paket rol kırılımını taşır (kova 5 · kırılım 5 · kontrol fark 0)",
                p6_["surum"] == 6 and p6_["rol"] == s14["rol"] and p6_["robot_kirilim"] == s14["robot_kirilim"]
                and p6_["rol_kontrol"] == s14["rol_kontrol"] and set(p6_["rol"]) == set(R.KOVA_SIRA)
                and not any(x in p6_ for x in ("robot_tanim", "insan_rolu", "kapsam")), p6_.get("rol"))
        kontrol("K74·2 · sürüm 6: kaynak.robot GÖNDERİLMEZ (sürüm 5'te vardı), öteki alanlar sürüm 5 ile bayt bayt aynı",
                "robot" in p5_["sayac_kaynak"] and "robot" not in p6_["sayac_kaynak"]
                and json.dumps({k: v for k, v in p6_.items() if k not in ROL_PAKET + ("surum", "sayac_kaynak")}, sort_keys=True)
                == json.dumps({k: v for k, v in p5_.items() if k not in ("surum", "sayac_kaynak")}, sort_keys=True)
                and json.dumps(p6_["sayac_kaynak"], sort_keys=True)
                == json.dumps({k: v for k, v in p5_["sayac_kaynak"].items() if k != "robot"}, sort_keys=True),
                (sorted(p5_["sayac_kaynak"]), sorted(p6_["sayac_kaynak"])))
        kontrol("K74·2 · sürüm 6 paketi kapıdan geçer, metinde yasak iz 0", paket_kapisi(p6_) is True)

        def bozuk(**ek):
            x = json.loads(json.dumps(s14))
            for k_, f_ in ek.items():
                f_(x[k_])
            return x
        kirmizi_rol = (("çift sayım (fisli_isci +1)", bozuk(robot_kirilim=lambda o: o["fisli_isci"].update(cagri=o["fisli_isci"]["cagri"] + 1))),
                       ("fark ≠ 0", bozuk(rol_kontrol=lambda o: o.update(fark=1, cagri_defter=o["cagri_defter"] + 1))),
                       ("eksik kova (sınıflanmadı)", bozuk(rol=lambda o: o.pop("siniflanmadi"))),
                       ("çağrılı > döküm", bozuk(rol=lambda o: o["sef"].update(dokum_cagrili=o["sef"]["dokum"] + 1))),
                       ("rol > birim.cagri", bozuk(birim=lambda o: o.update(cagri=1))))
        dusen = [(ad, paket(x, _a14, t14.db, an, {"rol": {}})) for ad, x in kirmizi_rol[:4]]
        kontrol("K74·2 · KIRMIZI · tutarsız rol (çift sayım · fark · eksik kova · çağrılı > döküm) GÖNDERİLMEZ: paket sürüm 5'e düşer, "
                "sayaç akar, 0 yazılmaz", all(q_["surum"] == 5 and "rol" not in q_ and q_["sayac"] == p5_["sayac"] for _, q_ in dusen)
                and all(rol_paketi(x, x["birim"])[1] for _, x in kirmizi_rol), [(ad, q_["surum"]) for ad, q_ in dusen])
        kontrol("K74·2 · rolsüz sayaç (döküm okunmadı) + okuyucuda rol: sürüm 5, rol {} uydurulmaz",
                paket({k: v for k, v in s14.items() if k not in ROL_PAKET}, _a14, t14.db, an, {"rol": {}})["surum"] == 5)
        elle = []
        for ad, f_ in (("kaynak.robot'lu sürüm 6", lambda q_: q_["sayac_kaynak"].update(robot={"cagri": 0})),
                       ("çift sayımlı sürüm 6", lambda q_: q_["robot_kirilim"]["alt_ajan"].update(cagri=q_["robot_kirilim"]["alt_ajan"]["cagri"] + 1)),
                       ("rolsüz sürüm 6", lambda q_: q_.pop("rol")),
                       ("rollü sürüm 5", lambda q_: q_.update(surum=5)),
                       ("tanınmayan sürüm 7", lambda q_: q_.update(surum=7)),
                       ("rol kovasında yol", lambda q_: q_["rol"].update({"/Users/ali/gizli": q_["rol"].pop("insan")}))):
            q_ = json.loads(json.dumps(p6_))
            f_(q_)
            try:
                paket_kapisi(q_)
                elle.append(ad)
            except SayacDurdu:
                pass
        kontrol("K74·2 · KIRMIZI · elle bozulmuş sürüm 6 paketi (6 örnek) kapıda DURUR (ağa çıkmaz)", not elle, elle)
        t14.db.close()
        (mt2 / "local_2.json").write_text(json.dumps({"cliSessionId": RC, "title": "LOCAL · sonradan işçi", "sessionId": "local_2"}),
                                          encoding="utf-8")
        t15, s15, _a15 = tur_kos(an + dt.timedelta(seconds=30))
        gecmis = t15.db.execute("select count(*) from yapan_gecmis g join dokum k on k.no = g.dokum where k.oturum = ?",
                                (RC,)).fetchone()[0]
        kontrol("K74·2 · başlık değişti (Bekle → LOCAL ·): okunmayan döküm yeniden sınıflandı (robot 5 · insan 0), eski karar geçmişte (2 satır)",
                s15["rol"]["robot"]["cagri"] == 5 and s15["rol"]["insan"]["cagri"] == 0 and gecmis == 2, (s15["rol"], gecmis))
        with t15.db:
            t15.db.execute("update cagri set dokum = null")           # geçiş öncesi defter: bağ yok (satır silinmez)
        _ay, kv0, _ = rol_kirilim(t15.db)
        g = rol_gecis(t15.db, an + dt.timedelta(seconds=40))
        _ay, kv1, kt1 = rol_kirilim(t15.db)
        kontrol("K74·2 · geriye dönük geçiş: bağsız defterde robot %d (kırmızı) → geçişten sonra 5, eşlenmeyen 0, fark 0"
                % kv0["robot"]["cagri"], kv0["robot"]["cagri"] == 0 and kv1["robot"]["cagri"] == 5 and g["eslenmeyen_cagri"] == 0
                and kt1["fark"] == 0, (kv0, kv1, g))
        t15.db.close()
    finally:
        globals().update(asil_islev)
        for k, v in asil.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        shutil.rmtree(str(d), ignore_errors=True)
    kalan = [a for a, ok in sonuc if not ok]
    print("hareket_sayac sınama: %d/%d yeşil%s" % (len(sonuc) - len(kalan), len(sonuc), (" · KALAN: " + " | ".join(kalan)) if kalan else ""))
    return 0 if not kalan else 1


def sozluk():
    return {"birim": BIRIM, "kaynak": KAYNAK, "kaynak_birim": KAYNAK_BIRIM, "durum": DURUM, "dakika_sinif": DAKIKA_SINIF,
            "dakika_rol": DAKIKA_ROL, "kosan_tur": KOSAN_TUR, "kosan_sinif": KOSAN_SINIF, "son60": SON60, "yazici": YAZICI, "surum": SURUM,
            "sayi_ust": SAYI_UST, "dakika_ust": DAKIKA_UST}


def main(argv):
    if "--sina" in argv:
        return sina()
    if "--sozluk-json" in argv:
        print(json.dumps(sozluk(), ensure_ascii=False, indent=1))
        return 0
    if "--izle" in argv:
        deger = lambda ad: argv[argv.index(ad) + 1] if ad in argv and argv.index(ad) + 1 < len(argv) else None
        en_cok = deger("--tur")
        return izle(deger("--aralik") or IZLE_SN, int(en_cok) if en_cok and en_cok.isdigit() else None, kuru="--kuru" in argv,
                    cikti=lambda m: print(m, flush=True))
    if "--rol-gecis" in argv or "--rol" in argv:
        # K74·2: --rol-gecis geriye dönük doldurur (kilitle; satır silinmez) · --rol yalnız okur ve kırılımı basar
        yol = defter_yolu()
        if "--rol-gecis" in argv:
            with Kilit(yol):
                db = defter_ac(yol)
                print(json.dumps({"rol_gecis": rol_gecis(db)}, ensure_ascii=False))
        else:
            db = sqlite3.connect("file:%s?mode=ro" % yol, uri=True, timeout=30)
        ay, kova, kontrol = rol_kirilim(db)
        print(json.dumps({"rol": kova, "rol_ayrinti": ay, "rol_kontrol": kontrol, "robot_tanim": R.ROBOT_TANIM,
                          "insan_rolu": R.INSAN_ROLU, "kapsam": KAPSAM}, ensure_ascii=False, indent=1))
        return 0
    if not any(x in argv for x in ("--kuru", "--yaz", "--gonder")):
        print(__doc__)
        return 0
    # Yüksek su kaynakları turdan ÖNCE toplanır: --yaz hedefindeki basılı sayaç ve (gönderimde) yayındaki okuyucu. Defter ve ayna
    # birlikte kaybolsa da sayaç bunların altına inmez; yalnız sonrasında doğan hareket eklenir.
    dis, yollar, uzak, neden = [], [], None, ""
    if "--yaz" in argv:
        i = argv.index("--yaz")
        yollar = [x for x in argv[i + 1:i + 3] if not x.startswith("--")]
        if not yollar:
            raise SayacDurdu("--yaz <sayac.json> [<anlik.json>]")
        dis.append(sayac_dosyasi(yollar[0], "hedef"))
    if "--gonder" in argv:
        uzak, neden = uzak_sayac()
        if uzak is not None:
            dis.append(sayac_kaynagi({x: uzak[x] for x in uzak if x not in ("yazici", "guncellendi")}, "uzak"))
    t, s, a = tur_kos(dis=[x for x in dis if x])
    if yollar:
        n = yaz(s, yollar[0], sayac_kapisi)
        print("sayaç yazıldı: %s · %d bayt" % (pathlib.Path(yollar[0]).name, n))
        if len(yollar) > 1:
            n = yaz(a, yollar[1], anlik_kapisi)
            print("anlık yazıldı: %s · %d bayt" % (pathlib.Path(yollar[1]).name, n))
    if "--gonder" in argv:
        if uzak is None:
            print("sayaç GÖNDERİLMEDİ: %s · yerel defter tazelendi (%s)" % (neden, s["olcum_zamani"]))
        else:
            p = paket(s, a, t.db, t.simdi, uzak)
            durum, govde = gonder(p)
            print("sayaç gönderildi · yazıcı %d (%s) · %d birim · %d dakika satırı%s → %d · %s" % (
                p["surum"], neden, len(p["sayac"]), len(p["dakika"]),
                " · rol robot %d çağrı" % p["rol"]["robot"]["cagri"] if "rol" in p else " · rol GÖNDERİLMEDİ (%s)" % (
                    rol_paketi(s, p["sayac"])[1] if isinstance(uzak.get("rol"), dict) else "okuyucuda rol yok"),
                durum, govde[:160]))
    if "--kuru" in argv:
        if "--json" in argv:
            # "canli" yalnız bu çıktıda (yerel): ps hesap başına (ad yok) · sınıf ölçümlerinin nedeni ve ayrıntısı. Yayına giden paket
            # ve anlik.json'da yalnız sınıf kodu + sayı + ölçülemeyen sınıfların kodu.
            # paket_v6: okuyucu "rol" taşısaydı (0104 canlıda) gidecek sürüm 6 paketi; ağ yok (yoklama yapılmaz). Rol kapıdan
            # geçmezse sürüm 5 basılır, nedeni rol_neden'de.
            print(json.dumps({"sayac": s, "anlik": a, "paket": paket(s, a, t.db, t.simdi),
                              "paket_v6": paket(s, a, t.db, t.simdi, {"rol": {}}), "rol_neden": rol_paketi(s, s["birim"])[1],
                              "canli": dict(t.canli or {}, kosan_dokum=t.not_.get("kosan_dokum"))}, ensure_ascii=False, indent=1))
        else:
            print(ozet_metni(t, s, a))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

#!/usr/bin/env python3
"""
Recla — n8n SQL DENETİMİ  (regresyon kapısı)
===========================================
Her n8n workflow'undaki HAM SQL'i, repodaki migration'lardan kurulmuş
GERÇEK şemaya karşı doğrular.

Yöntem
------
1. {{ n8n ifadeleri }} TİP-UYUMLU sahte değerlerle doldurulur.
   Tip, PostgreSQL katalogundan okunur (kolon adı → veri tipi), tahminle değil.
2. Sorgu  BEGIN ... EXPLAIN ... ROLLBACK  içinde çalıştırılır.
   EXPLAIN planlar ama YÜRÜTMEZ → yan etki yok, ama tablo/kolon/tip/enum
   doğrulaması tamdır.
3. Tek bir kırık sorgu → çıkış kodu 1. CI'da kapı olarak kullanılabilir.

  python3 n8n_sql_denetimi.py <veritabani>
"""
import json, re, glob, os, shlex, subprocess, sys

DB   = sys.argv[1] if len(sys.argv) > 1 else "recla_test"
REPO = os.environ.get("RECLA_REPO", "/home/claude/recla")
UUID = "11111111-1111-1111-1111-111111111111"
PH   = "__PH__"


# Bağlantı: calistir.sh ile aynı değişken (ör. PGHOST_ARG="-h 127.0.0.1 -p 5499 -U postgres").
# 24 Eyl: soket sabit yazılıydı → TCP'deki yalıtılmış PG'de 54 sorgunun 54'ü "kırık" görünüyordu (PR #50 çürütmesi).
HOST = shlex.split(os.environ.get("PGHOST_ARG", "-h /var/run/postgresql -U postgres"))


def psql(sql, db=DB, args=("-Atq",)):
    return subprocess.run(
        ["psql", *HOST, "-d", db,
         "-v", "ON_ERROR_STOP=1", *args, "-c", sql],
        capture_output=True, text=True)


# ---------------------------------------------------------------- tip katalogu
def tip_katalogu():
    """kolon adı -> postgres veri tipi  (belirsizse en sık görüleni)"""
    r = psql("""
      select column_name, data_type, count(*)
      from information_schema.columns
      where table_schema='public'
      group by 1,2 order by 1, 3 desc;""")
    m = {}
    for satir in r.stdout.strip().split("\n"):
        if not satir:
            continue
        ad, tip, _ = satir.split("|")
        m.setdefault(ad, tip)
    return m


def enum_ilk_deger():
    """enum tip adı -> ilk etiket"""
    r = psql("""
      select t.typname, (array_agg(e.enumlabel order by e.enumsortorder))[1]
      from pg_type t join pg_enum e on e.enumtypid=t.oid
      join pg_namespace n on n.oid=t.typnamespace where n.nspname='public'
      group by 1;""")
    return dict(l.split("|") for l in r.stdout.strip().split("\n") if l)


def enum_kolonlari():
    """kolon adı -> enum tip adı"""
    r = psql("""
      select c.column_name, c.udt_name
      from information_schema.columns c
      where c.table_schema='public' and c.data_type='USER-DEFINED';""")
    return dict(l.split("|") for l in r.stdout.strip().split("\n") if l)


TIPLER  = tip_katalogu()
ENUMILK = enum_ilk_deger()
ENUMKOL = enum_kolonlari()


def tipe_gore_deger(kolon: str, tirnakli: bool) -> str:
    """Kolon adına bakarak tip-uyumlu bir literal üret."""
    tip = TIPLER.get(kolon, "text")
    if kolon in ENUMKOL:
        return ENUMILK.get(ENUMKOL[kolon], "x")
    if tip == "uuid":
        return UUID
    if tip in ("integer", "bigint", "smallint", "numeric", "double precision"):
        return "1" if not tirnakli else "1"
    if tip == "boolean":
        return "true"
    if tip == "jsonb" or tip == "json":
        return "{}"
    if "timestamp" in tip:
        return "2026-01-01T00:00:00Z"
    return "x"


# ---------------------------------------------------------------- doldurma
def sahte_doldur(sql: str) -> str:
    s = re.sub(r"\{\{.*?\}\}", PH, sql, flags=re.S)

    # 1) JSON string literali içindeki yer tutucu:  "anahtar": "__PH__"
    #    (dıştaki '...'::jsonb'i bozmasın diye tırnaksız bırak)
    s = re.sub(r'("\s*:\s*")' + PH + r'(")', r'\1x\2', s)
    #    JSON içinde tırnaksız sayısal:  "expires_at": __PH__
    s = re.sub(r'("\s*:\s*)' + PH + r'(\s*[,}])', r'\g<1>0\g<2>', s)

    # 2) Açık tip dönüşümü:  '__PH__'::uuid  /  '__PH__'::jsonb
    s = s.replace(f"'{PH}'::uuid", f"'{UUID}'::uuid")
    s = s.replace(f"{PH}::uuid",   f"'{UUID}'::uuid")
    s = s.replace(f"'{PH}'::jsonb", "'{}'::jsonb")
    s = s.replace(f"{PH}::jsonb",   "'{}'::jsonb")

    # 3) INSERT INTO t (kolonlar) VALUES (degerler) — konum konum eşle
    def insert_esle(m):
        tablo, kolonlar, degerler = m.group(1), m.group(2), m.group(3)
        kl = [k.strip() for k in kolonlar.split(",")]
        # degerleri en üst seviye virgüllerden böl
        parcalar, derinlik, buf, tirnak = [], 0, "", False
        for ch in degerler:
            if ch == "'":
                tirnak = not tirnak
            if not tirnak:
                if ch == "(":
                    derinlik += 1
                elif ch == ")":
                    derinlik -= 1
                elif ch == "," and derinlik == 0:
                    parcalar.append(buf); buf = ""; continue
            buf += ch
        parcalar.append(buf)
        yeni = []
        for i, p in enumerate(parcalar):
            kol = kl[i] if i < len(kl) else "x"
            if PH in p:
                if f"'{PH}'" in p:
                    p = p.replace(f"'{PH}'", "'" + tipe_gore_deger(kol, True) + "'")
                else:
                    p = p.replace(PH, "'" + tipe_gore_deger(kol, False) + "'")
            yeni.append(p)
        return f"INSERT INTO {tablo} ({kolonlar}) VALUES ({','.join(yeni)})"

    s = re.sub(r"INSERT\s+INTO\s+(\w+)\s*\(([^)]*)\)\s*VALUES\s*\((.*?)\)(?=\s*(?:ON\s+CONFLICT|RETURNING|;|$))",
               insert_esle, s, flags=re.I | re.S)

    # 4) kolon = '__PH__'   ve   kolon = __PH__
    def esitlik(m):
        kol, tirnak = m.group(1), m.group(2)
        d = tipe_gore_deger(kol.split(".")[-1], bool(tirnak))
        return f"{m.group(0).split('=')[0]}= '{d}'"
    s = re.sub(r"([\w.]+)\s*=\s*(')?" + PH + r"(?(2)')", esitlik, s)

    # 5) fonksiyon içi:  replace(kolon,'+','') = '__PH__'
    s = re.sub(r"=\s*'" + PH + r"'", "= 'x'", s)

    # 6) SET kolon = '__PH__'
    #    (yukarıdaki 4 zaten yakalıyor)

    # 7) Geriye kalan: SQL parçası üreten dinamik ifade → boşalt
    s = s.replace(f"'{PH}'", "'x'").replace(PH, "")
    return s


# ---------------------------------------------------------------- çalıştır
def yorum_sil(sql: str) -> str:
    """-- satir yorumlarini kaldir (tirnak icindekilere dokunma)."""
    out, tirnak, i = "", False, 0
    while i < len(sql):
        ch = sql[i]
        if ch == "'":
            tirnak = not tirnak
        if not tirnak and sql.startswith("--", i):
            j = sql.find("\n", i)
            i = len(sql) if j == -1 else j
            continue
        out += ch; i += 1
    return out


def parametre_yenile(ifade: str) -> str:
    """
    PREPARE $1..$n'in BITISIK olmasini ister. Cok ifadeli bir sorguyu boldugumuzde
    ikinci parcada $4 tek basina kalabiliyor -> 'could not determine data type'.
    Her parcanin kendi numaralandirmasini 1'den baslat.
    """
    gorulen, sira = {}, []
    for m in re.finditer(r"\$(\d+)", ifade):
        if m.group(1) not in gorulen:
            gorulen[m.group(1)] = None; sira.append(m.group(1))
    for yeni, eski in enumerate(sira, start=1):
        gorulen[eski] = yeni
    return re.sub(r"\$(\d+)", lambda m: "$" + str(gorulen[m.group(1)]), ifade)


def ust_seviye_bol(sql: str):
    """Tirnak ve parantez disindaki ';' den bol."""
    sql = yorum_sil(sql)
    parca, buf, derin, tirnak, dolar = [], "", 0, False, False
    i = 0
    while i < len(sql):
        ch = sql[i]
        if sql.startswith("$$", i):
            dolar = not dolar; buf += "$$"; i += 2; continue
        if not dolar:
            if ch == "'":
                tirnak = not tirnak
            elif not tirnak:
                if ch == "(":
                    derin += 1
                elif ch == ")":
                    derin -= 1
                elif ch == ";" and derin == 0:
                    if buf.strip():
                        parca.append(buf.strip())
                    buf = ""; i += 1; continue
        buf += ch; i += 1
    if buf.strip():
        parca.append(buf.strip())
    return parca


def dogrula(sql: str):
    """
    İki yol:
      · $1,$2 bagli parametre varsa → PREPARE (Postgres tipleri kendi cikarir).
        Bagli parametre SQL enjeksiyonuna kapalidir; dogrulamasi da boyle yapilir.
      · yoksa → BEGIN/EXPLAIN/ROLLBACK.
    """
    if re.search(r"\$\d+", sql):
        ifadeler = ust_seviye_bol(sql)
        for k, ifade in enumerate(ifadeler):
            ad = f"_chk_{k}"
            p = psql(f"PREPARE {ad} AS {parametre_yenile(ifade)};\nDEALLOCATE {ad};",
                     args=("-Atq",))
            if p.returncode != 0:
                hata = [l for l in p.stderr.split("\n")
                        if l.startswith("ERROR:") or l.startswith("HINT:")]
                return (" | ".join(hata[:2]) if hata else p.stderr.strip()[:200])
        return None

    p = psql(f"BEGIN;\nEXPLAIN {sql};\nROLLBACK;", args=("-Atq",))
    if p.returncode == 0:
        return None
    hata = [l for l in p.stderr.split("\n")
            if l.startswith("ERROR:") or l.startswith("HINT:")]
    return " | ".join(hata[:2]) if hata else p.stderr.strip()[:200]


sorgular = []
for path in sorted(glob.glob(f"{REPO}/n8n-workflows/*.json")):
    wf = json.load(open(path, encoding="utf-8"))
    def gez(o, dugum=None):
        if isinstance(o, dict):
            ad = o.get("name", dugum)
            for k, v in o.items():
                if k == "query" and isinstance(v, str):
                    sorgular.append((os.path.basename(path), ad or "?", v))
                else:
                    gez(v, ad)
        elif isinstance(o, list):
            for v in o:
                gez(v, dugum)
    gez(wf)

print("=" * 78)
print(f"n8n SQL DENETİMİ — {len(sorgular)} sorgu · şema: {DB}")
print("=" * 78)

kirik = []
for dosya, dugum, sql in sorgular:
    h = dogrula(sql if re.search(r'\$\d+', sql) else sahte_doldur(sql))
    if h:
        kirik.append((dosya, dugum, sql, h))

for dosya, dugum, sql, h in kirik:
    print(f"\n❌ {dosya}  ▸ {dugum}")
    print(f"   {h}")
    print(f"   {' '.join(sql.split())[:170]}")

print()
print("─" * 78)
print(f"✅ geçen: {len(sorgular)-len(kirik)}    ❌ kırılan: {len(kirik)}    toplam: {len(sorgular)}")
if kirik:
    print("kırık workflow'lar: " + ", ".join(sorted(set(d for d, _, _, _ in kirik))))
sys.exit(1 if kirik else 0)

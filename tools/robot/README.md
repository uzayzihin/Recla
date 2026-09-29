# tools/robot · kalıcı robotlar veri katmanı

Fiş `20260929-1710` Aşama 1. Kullanıcı 29 Eyl 17:07: "kalici robotlar lazim" (25 Eyl Kural 1-4'ün ikinci kez verilişi).
Kalıcı robot = kadro rolü: `Robotlar/kadro/roller.json` (29 Eyl'de 18). Rol listesi elle yazılmaz.

```
python3 tools/robot/kalici.py --kuru            # özet, yazmaz
python3 tools/robot/kalici.py --hedef <dizin>   # robots/kalici.json + robots/<rol>/kosular.json
python3 tools/robot/kalici_test.py              # kırmızı örnekli sınama (node --test test/robot-kalici.test.mjs da koşturur)
```

Çıkış kodu: 0 yazıldı · 5 kapı durdu (hiçbir dosya yazılmadı) · 2 müşteri sözlüğü okunamadı (gizlilik süzgeci açık kalmasın diye).
Yazma yok: `tools/kur/*`, `robots*.html`, sitemap, göç (Aşama 2'de, şefin "şerit açık" mesajından sonra).

## Kaynaklar (salt okunur)

| Kaynak | Ne verir |
|---|---|
| `Robotlar/kadro/roller.json` | 18 anahtar + ad + görev (tek rol kaynağı) |
| `<rol>/KIMLIK.md` · `HAFIZA.md` · `GECMIS.md` | ne yapar · son öğrenilen (son kaynaklı satır) · ne ölçtü (son satır) + SONUC → sıradaki |
| `Bilinc/orkestra/fisler/uretilen/*.md` (+ `fisler/*.md`) | koşu = fiş; rol `BAŞLA` satırından (roller.json'da varsa), yoksa `Sen "…"sun` / başlık deseniyle |
| `~/.claude/projects/*/*.jsonl` | ilk kullanıcı mesajı `Fişi uygula: <fiş>` olan döküm = koşunun logu |
| `…/<oturum>/subagents/**/agent-*.jsonl` | robotun asistan robotları (Kural 4; `spawnDepth` > 1 = asistanın asistanı) |
| `Bilinc/orkestra/plan-anlik/*SONUC.md` | bitti kanıtı: önce GECMIS'teki SONUC, sonra fişin BİTİŞ'teki adı; koşudan önce yazılmışsa sayılmaz |
| `Bilinc/orkestra/eylem-defteri/*.jsonl` | fiş adını anan defter satırı sayısı + son saati |
| `ps` + `lsof -d cwd` | canlı claude süreçlerinin proje dizini (oturum kimliği süreçte yok; kanıt proje dizini düzeyinde) |

## Durum (yalnız ölçüm)

| Durum | Kural |
|---|---|
| `kosuyor` | dökümün son zaman damgalı kaydı < 300 sn **ve** o proje dizininde canlı claude süreci. Süreç ölçülemezse hiç verilmez. |
| `bitti` | koşunun SONUC'u diskte ve koşu başladıktan sonra yazılmış |
| `beklemede` | SONUC yok; süreç var ya da döküm/fiş 6 saatten yeni |
| `yarim` | SONUC yok, 6 saatten eski |

Son yazım dosya saatinden değil zaman damgasından: masaüstü uygulaması bitmiş dökümün sonuna zaman damgasız başlık kaydı ekliyor
(29 Eyl ölçüldü). Eşikler `hareket.KOSAN_DK` ve `hareket.YARIM_SAAT` ile aynı.

## Gizlilik (kur_log.py kuralı)

- Log satırı yalnız sabit sözlük ve sayı: `{"z": saat, "t": adım türü, "s": [H1…], "r": ret türü, "a": "████"}`. Komut, yol,
  içerik, açıklama hiç okunmaz; gizlenen adım silinmez, `ayrinti_gizli` sayılır.
- Serbest metin (ne yapar · ne ölçtü · ne öğrendi · sonraki adım · fiş başlığı) tek dedektörden (`_bulgular`) geçer: yol · klasör ·
  dosya adı · komut · bayrak · noktalı/deveHörgücü/alt çizgili ad · e-posta · telefon · adres · sır · sha · araç adı · kaynak adı ·
  eski tabir · müşteri/kişi adı (müşteri defteri + yaygın adlar + cümle ortası bilinmeyen özel ad + beyaz liste dışı BÜYÜK harfli
  sözcük) · fiyat bağlamında sayılar → `████`. Maske ile kapı aynı dedektörü kullanır; kapıdan geçmeyen alanın tamamı `████` olur,
  `sebep` kodu yazar.
- Kapı (`kapi`) iki katman: YAPI (robot kümesi == roller.json, sabit kümeler, `kosuyor` iki ayaklı kanıtla) + METİN (serbest alan
  dedektörden, öteki her dizge kod/zaman/iç bağlantı biçiminde, son emniyet `hareket.YASAK`). Düşerse hiçbir dosya yazılmaz.
- Bilinen sınır: cümle başındaki büyük harfli ad (müşteri defterinde yoksa) maskelenmez; `hareket.ozet_suz` ile aynı kural.

## Şema

`robots/kalici.json`

```
{surum, olcum, olcu{kosan_sn, yarim_sn, surec, dokum, defter}, robot_sayisi, kosu_sayisi, kosan_sayisi, eslenemeyen_fis,
 durum_ad{…}, belge_ad{…},
 robotlar: [{anahtar, ad,
   ne_yapar | ne_olctu | ne_ogrendi | sonraki_adim: {metin, gizli, sebep, olculmedi, kaynak{belge, satir, zaman}, olcum},
   hafiza{satir, kaynakli}, gecmis{kosu, son_tarih}, kosu{toplam, kosuyor, beklemede, bitti, yarim},
   son_kosu{no, baslik, durum, baslangic, son_yazim}, simdi[{no, baslik, son_yazim, son_yazim_sn, adim, asistan}],
   kaynak_izi{kimlik, hafiza, gecmis, fis, dokum, sonuc, defter}, log: "/robots/<rol>/log", kosular: "/robots/<rol>/kosular.json"}]}
```

`robots/<rol>/kosular.json`

```
{surum, olcum, robot, ad, kosular: [{no, baslik, baslik_gizli, tarih, baslangic, son_yazim, durum,
   kanit{son_yazim_sn, surec, surec_olcu, sonuc, dokum, olcum}, kaynak{fis, dokum, sonuc, defter, rol_kaynak}, defter_son,
   pr[], commit, push, adim{toplam, okunan, yapilan, basarisiz, uretilen, olculen, devredilen, ayrinti_gizli},
   asistan[{no, tur, ust, baslangic, son_yazim, durum, adim}], log[{z, t, s, r, a}], asistan_log[{no, log[]}]}]}
```

Kaynak izi yol değil belge türü + satırdır (`kimlik:7`, `hafiza:37`); yol yayına çıkmaz. Örnek çıktı: `tools/robot/ornek/`.

## Canlı nabız · `tools/robot/canli/` (Aşama 1b)

Kullanıcı 29 Eyl 17:58: "live olmaliyiz her salise guncellenmeli". Şef onayı 18:2x: saniyede en çok 1 birleştirilmiş nabız, yalnız
görünür sekmede abonelik, bütçe gözcüsü; sayfada dürüstçe "1 sn'de bir güncellenir". /app bu katmanı OKUR, yazmaz.

```
olay (kanca · gözcü) ──► gözcü (0,5 sn döngü, tekilleştirme, saniyede ≤1 nabız) ──► taşıma ──► sayfa (canli.js)
kanca.py → ~/.recla/canli/olay.jsonl        dosya · supabase (robot_canli_yaz) · yerel SSE (yerel.py /akis)
```

| Dosya | İş |
|---|---|
| `olay.py` | olay şeması + `olay_kapisi` (yalnız sayı ve sabit kod) |
| `kanca.py` | Claude Code kancası (PostToolUse · PostToolUseFailure · SubagentStop · Stop); ağ yok, çıktı yok, her durumda 0 |
| `kanca_kur.py` | kancayı `~/.claude/settings.json`'a ekler/çıkarır (KULLANICI ADIMI; yedekli, `async: true`) |
| `gozcu.py` | kuyruk + döküm imzası → olay → nabız; `nabiz_kapisi`; bütçe (`~/.recla/canli/butce.json`) |
| `kosan.py` | şu an koşan (lider · cip · diger · is_akisi · alt_ajan · onay) + boşta + öteki hesap + bugünün sayaçları |
| `canli.js` | sayfa istemcisi (UMD; `ReclaCanli.bagla/al/gorunum/kapi`) |
| `yerel.py` · `ornek.html` | YEREL ölçüm (SSE); yayın değil |
| `goc-taslak.sql` | Supabase göç TASLAĞI (supabase/migrations'a Aşama 2'de; uygulama ayrı "evet") |

**Sabit şema adları** (değişirse sürüm artar):

- Olay: `z` (ms) · `e` (`arac`/`ajan_bitti`/`oturum_durdu`) · `t` (adım türü) · `s` (H kodları) · `r` (ret türü) · `k` (`kanca`/`gozcu`) ·
  `o` (oturum numarası) · `i` (çağrı numarası) · `a` (0/1 asistan)
- Nabız (`surum` 1, `anahtar` `recla`): `gonderim` · `z_son` · `aralik_ms` · `n` · `sinif` · `arac_bugun` · `kosan{olcum, esik_sn,
  sayim{lider,cip,diger,is_akisi,alt_ajan,onay}, liste[{tur, rol, son_sn, o}], bosta, surec, oteki_hesap{surec, dokum}}` ·
  `bugun{olcum, gun, dokum, sayim{yazilan_mesaj, cip_tiklama, kesme, arac_cagrisi, asistan_arac_cagrisi, fis_denetimi, fis_ret,
  kisit_kapisi, kisit_ret, bildirim, defter_cip, defter_kullanici_onayi}}` · `gecikme{ornek, p50, p95}` · `butce{ay_satir, sinir, kip}`
- Supabase: tablo `robot_canli_nabiz(anahtar, nabiz, yazildi, surum)` tek satır · yazıcı `robot_canli_yaz(jsonb)` (service_role) ·
  okuyucu `robot_canli_oku()` (anon) · Realtime kanalı `robot-canli`, `postgres_changes` süzgeci `anahtar=eq.recla`

**Kurallar:** "canlı" yalnız bağlantı açık + son ileti ≤ 40 sn + ölçülmüş gecikme; koşan satırı 300 sn'yi geçince düşer (onay hariç);
ilk okuma gecikme örneği sayılmaz; sözlük dışı kod `████`; yalnız `textContent`.

**Ücret (ölçüldü 29 Eyl 18:1x, resmî belge):** Free (K17) Realtime ek ücreti $0; kota ayda 2 milyon ileti (her değişiklik × dinleyen
istemci), aşılınca Fair Use kısıtı bütün projeye; Free: 200 eşzamanlı bağlantı, saniyede 100 ileti. Bugünkü hız 13.961 araç çağrısı,
olaylı saniye 10.246 → sürekli açık 1 ziyaretçi ≈ 307 bin/ay. Bütçe varsayılanı 600.000 nabız/ay; aşınca 5 sn.

**Kanca kurulumu (kullanıcı, tek komut):** `python3 tools/robot/canli/kanca_kur.py --uygula` (geri: `--geri`). Kanca kurulmazsa gözcü
dökümden yine görür (algılama +0,5 sn).

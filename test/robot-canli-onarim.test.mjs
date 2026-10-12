// Onarım fişi 20260930-0804 (tam denetim SONUC 20260930-ROBOTS-TAM-DENETIM §2 · §4): denetimin YANLIŞ 16 · KAYNAKSIZ 14 · TANIMSIZ 6
// satırını 30 Eyl canlı sayfasının (origin/main 0a0a5e63 robots.html, canlıyla bayt aynı) kesitlerinden YENİDEN ÜRETİR (kırmızı örnek)
// ve yeni basımda 0 bekler. Kesitler aşağıda sabit (birleşmeden sonra main değişince de kırmızı örnek kırmızı kalsın).
// Kullanıcı 30 Eyl 07:22: "kosan isler yanlis bir de benim yazdigim mesaj sayisi yanlis · galiba her sey yanlis hala".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const C = require(path.join(KOK, k22Eski('tools/robot/canli/canli.js')));
const ESKI = {
"pano": "<p class=\"nabiz\"><span data-canli=\"durum\">akış bağlı değil · basılı görüntü 29 Eyl 20:52:12</span> · <span data-canli=\"cozunurluk\">1 sn’de bir güncellenir</span> · <span data-i18n=\"k525\">gecikme (olay → bu ekran): </span><span data-canli=\"gecikme\">henüz ölçülmedi</span></p><div class=\"kp\"><div class=\"pt\" data-olcum=\"2026-09-29T20:52:12+03:00\" data-kaynak=\"dokum\"><b><b data-canli=\"kosan-toplam\">2</b></b><span><span data-i18n=\"k480\">koşan iş: oturum ve asistan robotu</span></span><small><span data-i18n=\"k481\">ölçüm</span> <time datetime=\"2026-09-29T20:52:12+03:00\" data-canli=\"kosan-olcum\">29 Eyl 20:52:12</time> · <span data-i18n=\"k482\">oturum dökümleri + süreç ölçümü</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:52:12+03:00\" data-kaynak=\"dokum\"><b><b data-canli=\"sayim-onay\">2</b></b><span><span data-i18n=\"k483\">onayını bekleyen</span></span><small><span data-i18n=\"k484\">ölçüm</span> <time datetime=\"2026-09-29T20:52:12+03:00\">29 Eyl 20:52:12</time> · <span data-i18n=\"k485\">oturum dökümleri + süreç ölçümü</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:52:12+03:00\" data-kaynak=\"surec\"><b><b data-canli=\"bosta\">13</b></b><span><span data-i18n=\"k486\">açık ama boşta oturum</span></span><small><span data-i18n=\"k487\">ölçüm</span> <time datetime=\"2026-09-29T20:52:12+03:00\">29 Eyl 20:52:12</time> · <span data-i18n=\"k488\">süreç ölçümü</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:52:12+03:00\" data-kaynak=\"surec\"><b><b>████</b></b><span><span data-i18n=\"k490\">öteki hesabın işi: dökümü okunamaz (izin), yalnız süreci sayılır</span></span><span class=\"pt-ek\"><span data-i18n=\"k489\">süreç: </span><span data-canli=\"oteki-hesap\">31</span></span><small><span data-i18n=\"k491\">ölçüm</span> <time datetime=\"2026-09-29T20:52:12+03:00\">29 Eyl 20:52:12</time> · <span data-i18n=\"k492\">süreç ölçümü</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:52:12+03:00\" data-kaynak=\"dokum_bugun\"><b><b data-canli=\"arac-bugun\">17.297</b></b><span><span data-i18n=\"k493\">bugün araç çağrısı (asistanlar dahil)</span></span><small><span data-i18n=\"k494\">ölçüm</span> <time datetime=\"2026-09-29T20:52:12+03:00\" data-canli=\"bugun-olcum\">29 Eyl 20:52:12</time> · <span data-i18n=\"k495\">bugünün oturum dökümleri</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T07:59:55+03:00\" data-kaynak=\"sayac\"><b><b>154.520</b></b><span><span data-i18n=\"k496\">toplam hareket: araç çağrısı, 29 Tem tarihinden beri, asla azalmaz</span></span><small><span data-i18n=\"k497\">ölçüm</span> <time datetime=\"2026-09-29T07:59:55+03:00\">29 Eyl 07:59:55</time> · <span data-i18n=\"k498\">asla azalmayan hareket sayacı</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:54:09+03:00\" data-kaynak=\"kadro\"><b><b>18</b></b><span><span data-i18n=\"k499\">kalıcı robot · 129 koşu</span></span><small><span data-i18n=\"k500\">ölçüm</span> <time datetime=\"2026-09-29T20:54:09+03:00\">29 Eyl 20:54:09</time> · <span data-i18n=\"k501\">kadro rol tablosu + iş fişleri</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:54:09+03:00\" data-kaynak=\"kosu\"><b><b>110</b></b><span><span data-i18n=\"k502\">görev bitti · 16 yarım · 1 koşuyordu · 2 beklemede</span></span><small><span data-i18n=\"k503\">ölçüm</span> <time datetime=\"2026-09-29T20:54:09+03:00\">29 Eyl 20:54:09</time> · <span data-i18n=\"k504\">iş fişi ↔ döküm ↔ sonuç raporu</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:52:14+03:00\" data-kaynak=\"sistem\"><b><b>66</b></b><span><span data-i18n=\"k505\">sistem, durumu ölçülen (açık · kurulu · kapalı; emekli sayılmaz)</span></span><small><span data-i18n=\"k506\">ölçüm</span> <time datetime=\"2026-09-29T20:52:14+03:00\">29 Eyl 20:52:14</time> · <span data-i18n=\"k507\">sistem listesi: akış · veritabanı · üretici · zamanlı iş · skill</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:52:12+03:00\" data-kaynak=\"dokum_bugun\"><b><b data-canli=\"bugun-yazilan_mesaj\">64</b></b><span><span data-i18n=\"k508\">The Run Keyboard: bugün yazılan mesaj · çip tıklaması </span></span><span class=\"pt-ek\"><span data-canli=\"bugun-cip_tiklama\">34</span></span><small><span data-i18n=\"k509\">ölçüm</span> <time datetime=\"2026-09-29T20:52:12+03:00\">29 Eyl 20:52:12</time> · <span data-i18n=\"k510\">bugünün oturum dökümleri</span></small></div><div class=\"pt\" data-olcum=\"2026-09-29T20:52:12+03:00\" data-kaynak=\"dokum_defter\"><b><b data-canli=\"bugun-fis_denetimi\">6</b></b><span><span data-i18n=\"k511\">One Key: bugün fiş denetimi · ret · kısıt kapısı · ret · defterde çip · kullanıcı onayı</span></span><span class=\"pt-ek\"><span data-canli=\"bugun-fis_ret\">0</span> · <span data-canli=\"bugun-kisit_kapisi\">10</span> · <span data-canli=\"bugun-kisit_ret\">0</span> · <span data-canli=\"bugun-defter_cip\">37</span> · <span data-canli=\"bugun-defter_kullanici_onayi\">34</span></span><small><span data-i18n=\"k512\">ölçüm</span> <time datetime=\"2026-09-29T20:52:12+03:00\">29 Eyl 20:52:12</time> · <span data-i18n=\"k513\">dökümler + eylem defteri</span></small></div></div><h3 class=\"kp-bas\"><span data-i18n=\"k526\">Koşan işler</span></h3><ul class=\"kosan-liste\" data-canli=\"kosan\">",
"tepe": "<div><b>0</b><span><span data-i18n=\"k12\">müşteri sonucu</span></span></div>",
"kartlar": "<dt data-alan=\"sonraki_adim\"><span data-i18n=\"k125\">Sonraki adım</span></dt><dd><span data-i18n=\"k117\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k118\">kaynak: sonuç raporu · 29 Eyl 03:41</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k146\">Sonraki adım</span></dt><dd><span data-i18n=\"k138\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k139\">kaynak: sonuç raporu · 29 Eyl 18:09</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k166\">Sonraki adım</span></dt><dd><span lang=\"tr\">kusursuzlaştırma robotu satırı gündoğumuna bağlar · ████ 1-3 için kanca kararını kullanıcıya sunar · engel: yok.</span><small><span data-i18n=\"k159\">kaynak: sonuç raporu:63 · 28 Eyl 02:23</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k186\">Sonraki adım</span></dt><dd><span lang=\"tr\">gündoğumu: çıkış 0 · 17.003 ████ · UTF-8 geçerli</span><small><span data-i18n=\"k179\">kaynak: sonuç raporu:28 · 28 Eyl 03:39</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k207\">Sonraki adım</span></dt><dd><span data-i18n=\"k199\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k200\">kaynak: sonuç raporu · 28 Eyl 01:40</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k228\">Sonraki adım</span></dt><dd><span data-i18n=\"k220\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k221\">kaynak: sonuç raporu · 29 Eyl 19:11</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k248\">Sonraki adım</span></dt><dd><span lang=\"tr\">Canlıya çıkış yalnız kullanıcının kendi sözüyle (\"canlıya al\" / \"birleştir #████\"). Engel yok.</span><small><span data-i18n=\"k241\">kaynak: sonuç raporu:88 · 29 Eyl 14:03</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k269\">Sonraki adım</span></dt><dd><span data-i18n=\"k261\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k262\">kaynak: sonuç raporu · 29 Eyl 02:07</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k289\">Sonraki adım</span></dt><dd><span lang=\"tr\">Eşleştirici ████ koşullu başlık kuralını ele almaz (depoda 0).</span><small><span data-i18n=\"k282\">kaynak: sonuç raporu:22 · 28 Eyl 00:48</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k309\">Sonraki adım</span></dt><dd><span lang=\"tr\">Engel: yok.</span><small><span data-i18n=\"k302\">kaynak: sonuç raporu:54 · 28 Eyl 04:06</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k330\">Sonraki adım</span></dt><dd><span data-i18n=\"k322\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k323\">kaynak: sonuç raporu · 28 Eyl 01:26</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k350\">Sonraki adım</span></dt><dd><span lang=\"tr\">Kullanıcı: Çekirdek aylık tutarı · IBAN · 7 iş için unvan+VKN · Recla/████ iç mi · ████ gönderimi (████ §5).</span><small><span data-i18n=\"k343\">kaynak: sonuç raporu:23 · 28 Eyl 01:32</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k373\">Sonraki adım</span></dt><dd><span data-i18n=\"k365\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k366\">kaynak: sonuç raporu · saat kayıtta yok</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k394\">Sonraki adım</span></dt><dd><span data-i18n=\"k386\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k387\">kaynak: sonuç raporu · 28 Eyl 01:48</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k415\">Sonraki adım</span></dt><dd><span data-i18n=\"k407\">████ ölçülmedi: kaynağında bu alan yok</span><small><span data-i18n=\"k408\">kaynak: sonuç raporu · 29 Eyl 20:33</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k435\">Sonraki adım</span></dt><dd><span lang=\"tr\">Sıra, planın \"Sıra değişikliği (C’ye)\" satırındaki gibi:</span><small><span data-i18n=\"k428\">kaynak: sonuç raporu:83 · 29 Eyl 15:54</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k455\">Sonraki adım</span></dt><dd><span lang=\"tr\">████ ve ████ · :742 aynı seviyede açık** (sınayıcı #1 · #3). Kapıyı ortam değişkenini aynen geçirerek çağırıyorlar. Öneri: ████'daki sertleşmenin (dizin sabit, kancalar çıkar, ████) bu iki dosyaya da uygulanması; ayrı fiş. ████ kapsamı ölçülmedi.</span><small><span data-i18n=\"k448\">kaynak: sonuç raporu:89 · 29 Eyl 19:08</span></small></dd><dt data-alan=\"sonraki_adim\"><span data-i18n=\"k476\">Sonraki adım</span></dt><dd><span lang=\"tr\">Sitemap’e /geo + /vaka (lastmod’lu) · ayrı fiş.</span><small><span data-i18n=\"k469\">kaynak: sonuç raporu:63 · 28 Eyl 00:00</span></small></dd>",
"rk": "<li><span data-i18n=\"k28\">Enter sayımı, envanterin ölçüm günü (27 Eyl): 13 tuş → 1045 araç çağrısı. Tuş = The Reader’ın mesajı (alt sınır); içerik sayılmaz. Bugünün canlı sayısı yukarıdaki panoda.</span></li><li><span data-i18n=\"k29\">Büyük söz: ölçülmüş müşteri sonucu gelene dek gizli. Müşteri sonucu: 0.</span></li>",
"sayac": "<span data-hk-toplam-metin><span data-i18n=\"k832\">Sayaç asla azalmaz: döküm arşivlense ya da silinse de sayı düşmez. Jeton ve çağrı sayımı ilk kayıttan (29 Temmuz) bu yana; her model yanıtı ve her araç çağrısı bir kez sayılır. Döküm aynı yanıtın kullanımını birden çok satıra yazar; satırları toplamak jetonu ortalama 3,4 kez sayar. 26 Eylül’de oturum dökümleri (masaüstü ajanı hariç) bu yolla 59,47 milyar ölçülmüştü, tekil sayıları 17,34 milyardı; bu sayaçla o anın toplamı 27,42 milyar. Yalnız Recla’nın kullanıcı hesabı; bu bilgisayardaki öteki iki hesap henüz sayılmadı.</span>"
};

function kesitler(h) {
  const a = h.indexOf('<p class="nabiz">'), b = h.indexOf('<ul class="kosan-liste" data-canli="kosan">', a);
  const tepe = (h.match(/<div><b[^>]*>[^<]*<\/b><span><span data-i18n="k\d+">(?:iş ortağı sonucu|ödeyen iş ortağı)<\/span><\/span><\/div>/) || [''])[0];
  return { pano: a >= 0 && b > a ? h.slice(a, b) : '', tepe,
    kartlar: [...h.matchAll(/<dt data-alan="sonraki_adim">[\s\S]*?<\/dd>/g)].map((x) => x[0]).join(''),
    rk: [...h.matchAll(/<li><span data-i18n="k\d+">(?:Enter sayımı|Büyük söz)[^<]*<\/span><\/li>/g)].map((x) => x[0]).join(''),
    sayac: (h.match(/<span data-hk-toplam-metin><span data-i18n="k\d+">Sayaç asla azalmaz[^<]*<\/span>/) || [''])[0] };
}
const duz = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const KUTU = /<div class="pt"([^>]*)>([\s\S]*?)<\/small><\/div>/g;
const GUN_YUVA = new Set(['bugun-gun', 'arac-gun']);

/* Denetimin kuralları, satır düzeyinde (§2 tablo · "YANLIŞ · TANIMSIZ · KAYNAKSIZ satırları (hepsi)"). */
function denetle(p) {
  const r = { donuk_damga: 0, bugun_etiketi: 0, elle_tepe: 0, elle_rk: 0, sonuc_isaretci: 0, elle_sayac: 0, enter_gunu: 0,
    tanimsiz_kutu: 0, bagli_degil_ve_1sn: 0 };
  for (const [, , ic] of p.pano.matchAll(KUTU)) {
    const deger = ic.split('<small>')[0];
    const canli = [...deger.matchAll(/data-canli="([a-z_-]+)"/g)].map((x) => x[1]).filter((x) => !GUN_YUVA.has(x));
    if (/data-sayac-kutu=/.test(deger)) canli.push('sayac');
    const zaman = (ic.match(/<time ([^>]*)>/) || ['', ''])[1];
    // YANLIŞ R08: değeri canlı kutunun damgası basım anında (gün + saat = 2 belirteç; canli.js:155 yalnız ilk yuvayı tazeliyordu)
    if (canli.length && !/data-canli="[a-z-]+-olcum"|data-sayac-kutu-an=/.test(zaman)) r.donuk_damga += 2;
    // YANLIŞ R07: basılı etiket "bugün" → JS'siz okur ertesi gün dünün sayısını "bugün" okur (etiketin altındaki her sayı)
    if (/(^|[^a-zçğıöşü])bugün([^a-zçğıöşü]|$)/.test(duz(deger))) r.bugun_etiketi += (deger.match(/>\d[\d.]*</g) || []).length;
    // TANIMSIZ R07/G03: tanımı sayfada olmayan kutu (koşan · boşta · yazılan mesaj); basılı değer + görünür sekmede canlı değer
    const d = duz(deger);
    const tanimli = /<small class="pt-tanim">/.test(ic);
    if (!tanimli && /koşan iş/.test(d)) r.tanimsiz_kutu += 1;
    if (!tanimli && /boşta/.test(d)) r.tanimsiz_kutu += 2;
    if (!tanimli && /mesaj/.test(d)) r.tanimsiz_kutu += 2;
  }
  // "akış bağlı değil" ile "1 sn'de bir güncellenir" aynı anda (fiş İŞ 3)
  if (/akış bağlı değil/.test(p.pano) && /data-canli="cozunurluk">[^<]*güncellenir/.test(p.pano)) r.bagli_degil_ve_1sn += 1;
  // KAYNAKSIZ R02 · R04 · R14 · R24
  if (/<b>0<\/b><span><span data-i18n="k\d+">müşteri sonucu/.test(p.tepe)) r.elle_tepe += 1;
  if (/Müşteri sonucu: 0\./.test(p.rk)) r.elle_rk += 1;
  r.sonuc_isaretci = (p.kartlar.match(/kaynak: sonuç raporu:\d+(?!\d)(?! \(adı geçmiş:\d+)/g) || []).length;
  if (/59,47 milyar/.test(p.sayac) && !/ölçüm anı ve kaynağı/.test(p.sayac)) r.elle_sayac += 3;
  // TANIMSIZ R04: "ölçüm günü" tam gün değil (27 Eyl 00:00-01:28)
  if (/envanterin ölçüm günü \(/.test(p.rk)) r.enter_gunu += 1;
  r.YANLIS = r.donuk_damga + r.bugun_etiketi;
  r.KAYNAKSIZ = r.elle_tepe + r.elle_rk + r.sonuc_isaretci + r.elle_sayac;
  r.TANIMSIZ = r.enter_gunu + r.tanimsiz_kutu;
  return r;
}

test('KIRMIZI örnek: 30 Eyl canlı sayfası denetimin sayılarını yeniden üretir (YANLIŞ 16 · KAYNAKSIZ 14 · TANIMSIZ 6)', () => {
  const e = denetle(ESKI);
  // Denetim §2: R08 donuk damga 10 + R07 'bugün' etiketli 9 basılı sayı (6 YANLIŞ · 1 TANIMSIZ · 2'si o gün aynıydı; statik ölçü 9 sayar)
  assert.equal(e.donuk_damga, 10, 'donuk damga 10 (5 kutu × gün + saat)');
  assert.equal(e.bugun_etiketi, 9, "basılı 'bugün' etiketli 9 sayı");
  assert.equal(e.KAYNAKSIZ, 14, 'KAYNAKSIZ 14 = tepe 0 (1) + Müşteri sonucu: 0 (1) + sonuç raporu işaretçisi (9) + 59,47/17,34/27,42 (3)');
  assert.deepEqual([e.elle_tepe, e.elle_rk, e.sonuc_isaretci, e.elle_sayac], [1, 1, 9, 3]);
  assert.equal(e.TANIMSIZ, 6, 'TANIMSIZ 6 = Enter ölçüm günü (1) + koşan (1) + boşta (basılı + canlı 2) + yazılan mesaj (basılı + canlı 2)');
  assert.equal(e.bagli_degil_ve_1sn, 1);
});

test('YEŞİL: yeni basımda aynı ölçü 0 (YANLIŞ 0 · KAYNAKSIZ 0 · TANIMSIZ 0 · donuk damga 0)', () => {
  const y = denetle(kesitler(readFileSync(path.join(KOK, k22Eski('robots.html')), 'utf8')));
  assert.deepEqual({ Y: y.YANLIS, K: y.KAYNAKSIZ, T: y.TANIMSIZ, bagli_degil_ve_1sn: y.bagli_degil_ve_1sn },
    { Y: 0, K: 0, T: 0, bagli_degil_ve_1sn: 0 }, JSON.stringify(y));
});

test("YEŞİL: yeni basımın kesitleri gerçekten var (ölçü boş kesitle 0 vermesin)", () => {
  const k = kesitler(readFileSync(path.join(KOK, k22Eski('robots.html')), 'utf8'));
  assert.ok(k.pano.includes('<div class="pt"') && (k.pano.match(/<div class="pt"/g) || []).length === 11, 'pano 11 kutu');
  assert.ok(/ödeyen iş ortağı/.test(k.tepe), 'tepe kutusu ölçümden (ödeyen iş ortağı)');
  assert.equal((k.kartlar.match(/\(adı geçmiş:\d+ satırında\)/g) || []).length, (k.kartlar.match(/kaynak: sonuç raporu:\d+/g) || []).length);
  assert.ok((k.kartlar.match(/kaynak: sonuç raporu:\d+/g) || []).length >= 1);
  assert.ok(/00:00–\d\d:\d\d arası/.test(k.rk) && /Ödeyen iş ortağı: \d+ \(iş ortağı defteri/.test(k.rk), k.rk.slice(0, 200));
  assert.ok(/ölçüm anı ve kaynağı/.test(k.sayac));
});

/* ——— canli.js davranışı: değer ile damga birlikte (O1) · "bugün" o günün ölçümüne bakar (O4) ———————————————————— */
// En küçük sahte DOM: basılı panonun data-canli / data-olcum öğeleri; querySelectorAll('[data-canli="x"]') ve closest('[data-olcum]').
function sahteDom(html) {
  const ogeler = [], kutular = [];
  let kutu = null;
  for (const m of html.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>/g)) {
    const [, kapa, ad, oz] = m;
    if (!kapa && ad === 'div' && /class="pt"/.test(oz)) {
      kutu = { oz: { 'data-olcum': (oz.match(/data-olcum="([^"]+)"/) || [])[1] }, getAttribute(a) { return this.oz[a] ?? null; },
        setAttribute(a, v) { this.oz[a] = String(v); } };
      kutular.push(kutu);
    }
    if (kapa || !/data-canli=/.test(oz)) continue;
    const o = { ad, oz: {}, textContent: '', kutu };
    for (const a of oz.matchAll(/([a-z-]+)="([^"]*)"/g)) o.oz[a[1]] = a[2];
    o.getAttribute = (a) => o.oz[a] ?? null; o.setAttribute = (a, v) => { o.oz[a] = String(v); };
    o.closest = () => o.kutu; o.removeChild = () => {}; o.appendChild = () => {};
    ogeler.push(o);
  }
  const kok = { oz: {}, setAttribute(a, v) { this.oz[a] = v; },
    querySelectorAll(sec) { const m = sec.match(/^\[data-canli="([^"]+)"\]$/); return m ? ogeler.filter((o) => o.oz['data-canli'] === m[1]) : sec === '[data-canli-rol]' ? [] : []; },
    querySelector(sec) { return this.querySelectorAll(sec)[0] || null; } };
  return { kok, ogeler, kutular };
}
globalThis.document = globalThis.document || { createElement: () => ({ textContent: '' }) };

const YENI_PANO = kesitler(readFileSync(path.join(KOK, k22Eski('robots.html')), 'utf8')).pano;
const T0 = Date.UTC(2026, 8, 30, 10, 0, 0);                         // 13:00:00 +03:00
function nabiz(ek) {
  return Object.assign({ anahtar: 'recla', surum: 1, gonderim: T0 + 3000, z_son: T0 + 2500, aralik_ms: 1000, n: 1, sinif: {}, arac_bugun: 4321,
    kosan: { olcum: T0 + 1000, esik_sn: 300, tanim: 2, surec: 'proje_dizini', bosta: 7, oteki_hesap: { surec: 2, dokum: 'okunamaz_izin' },
      sayim: { lider: 1, cip: 1, diger: 0, is_akisi: 0, alt_ajan: 1, onay: 1 }, liste: [] },
    bugun: { olcum: T0 + 2000, gun: '2026-09-30', tanim: 2, dokum: 'okundu', sayim: { yazilan_mesaj: 22, cip_tiklama: 9, run_dugmesi: 8,
      yalniz_gorsel: 2, komut_kaydi: 4, baglam_ozeti: 1, oturumlar_arasi: 44, gorev_bildirimi: 7, kesme: 1, insan_diger: 0, diger_kayit: 27,
      fis_denetimi: 3, fis_ret: 1, kisit_kapisi: 0, kisit_ret: 0, defter_cip: 12, defter_kullanici_onayi: 5 } },
    gecikme: { ornek: 1, p50: 300, p95: 300 }, butce: { ay_satir: 1, sinir: 600000, kip: 'tam' } }, ek || {});
}
function ciz(nb, simdi) {
  const dom = sahteDom(YENI_PANO), d = C.yeni();
  d.baglanti = true; C.al(d, nb, simdi);
  C.bas(dom.kok, C.gorunum(d, simdi, 0), 0);
  return dom;
}
const yuva = (dom, ad) => dom.ogeler.filter((o) => o.oz['data-canli'] === ad);

test('canlı: değeri güncellenen HER kutunun damgası aynı ölçüm anına döner (donuk damga 0; KIRMIZI: eski canli.js yalnız ilk yuvayı tazeliyordu)', () => {
  const dom = ciz(nabiz(), T0 + 3500);
  const bekle = { 'kosan-olcum': T0 + 1000, 'bugun-olcum': T0 + 2000, 'arac-olcum': T0 + 3000 };
  let sayi = 0;
  for (const [ad, ms] of Object.entries(bekle)) {
    for (const t of yuva(dom, ad)) {
      sayi++;
      assert.equal(t.textContent, C.saat(ms, 0), `${ad} metni`);
      assert.equal(t.oz.datetime, C.isoTR(ms), `${ad} datetime`);
      assert.equal(t.kutu.getAttribute('data-olcum'), C.isoTR(ms), `${ad} kutunun data-olcum'u`);
    }
  }
  assert.equal(sayi, 4 + 2 + 1, 'kosan-olcum 4 kutu (koşan · onay · boşta · öteki) + bugun-olcum 2 (Run Keyboard · One Key) + araç 1');
  assert.equal(yuva(dom, 'bugun-yazilan_mesaj')[0].textContent, '22');
  assert.equal(yuva(dom, 'bosta')[0].textContent, '7');
});

test('canlı: eski gözcünün nabzı (tanım yok) kutunun basılı değerini VE basılı damgasını birlikte bırakır (yarım güncelleme yok)', () => {
  const eskiNb = nabiz(); delete eskiNb.kosan.tanim; delete eskiNb.bugun.tanim;
  const dom = ciz(eskiNb, T0 + 3500), bos = sahteDom(YENI_PANO);
  for (const ad of ['kosan-olcum', 'bugun-olcum', 'bosta', 'bugun-yazilan_mesaj', 'kosan-toplam']) {
    assert.deepEqual(yuva(dom, ad).map((o) => [o.textContent, o.oz.datetime]), yuva(bos, ad).map((o) => [o.textContent, o.oz.datetime]),
      `${ad}: eski tanımın sayısı yeni tanımın cümlesinin yanına yazılmamalı`);
  }
});

test("canlı: 'bugün' yalnız ölçümün günü ziyaretçinin Türkiye günüyse; değilse tarih (O4)", () => {
  assert.deepEqual(C.gunEtiketi('2026-09-30', Date.UTC(2026, 8, 30, 9, 0)), ['bugün', 'today']);
  assert.deepEqual(C.gunEtiketi('2026-09-29', Date.UTC(2026, 8, 29, 21, 30)), ['29 Eyl', 'Sep 29'], 'TR 00:30: dünün ölçümü "bugün" değil');
  const dom = ciz(nabiz(), T0 + 3500);
  assert.ok(yuva(dom, 'bugun-gun').every((o) => o.textContent === 'bugün'));
  const dun = ciz(nabiz({ bugun: Object.assign(nabiz().bugun, { gun: '2026-09-29' }) }), T0 + 3500);
  assert.ok(yuva(dun, 'bugun-gun').every((o) => o.textContent === '29 Eyl'));
});

test("canlı: 'akış bağlı değil' iken çözünürlük yazılmaz; bağlıyken yazılır", () => {
  const dom = sahteDom(YENI_PANO), d = C.yeni();
  C.al(d, nabiz(), T0, true);                                          // basılı görüntü, bağlantı yok
  C.bas(dom.kok, C.gorunum(d, T0 + 1000, 0), 0);
  assert.equal(yuva(dom, 'cozunurluk')[0].textContent, '');
  const b = ciz(nabiz(), T0 + 3500);
  assert.match(yuva(b, 'cozunurluk')[0].textContent, /sn'de bir güncellenir/);
});

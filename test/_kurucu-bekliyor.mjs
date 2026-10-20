// KA22 · DKS §AN3 (12 Eki 2026): "kurucu bekliyor" listesi. #162'nin getirdiği yeni sıkılaştırmanın (B52/KA23 terim · yerleşim) ve
// magician'da yeri olmayan main cümlelerinin 12 uygulaması kurucu kararına ertelendi; canlıda main'in onaylı metni/yerleşimi esastır (§V3).
// Kural: muafiyet YALNIZ listedeki bulguya ("dosya: terim" öneki birebir); listede olmayan yeni bulgu kırmızı; listedeki bulgu kapanırsa
// "liste bayat" kırmızı (satır elle çıkar). Liste kurucu kararıyla ayrı PR'da boşalır. İnsan okur biçimi:
// Bilinc/orkestra/plan-anlik/20261012-KA22-PR/KURUCU-BEKLIYOR.md (dosya:satır) · kalemler COPY-BEKLEYEN.md · fiş Bilinc/orkestra/fisler/uretilen/20261012-1142-162-seo-gerilemesi-171-k-rm-z.md
export const KURUCU_BEKLIYOR = [
 {
  "no": "KB1",
  "test": "yayin-ic-iz · yayın: iç yol · Recla Move · aylık bakım · lider robot 0",
  "terim": "\"lider robot\" · \"Recla Move\" — B52 (kur_kelime IC_TERIM) tablosunda YOK; eşleme X'in ayrı UNVAN katmanında (kur_kelime.py:91, şef 2 Eki ad kararı), §AI kapsamı \"yalnız B52\" olduğu için uygulanmadı. Ölçüm 12 Eki (denetçi B5): yayın dosyası main 7 · X fce2d5b9 21 (onaylı magician m/ sayfalarında da var) · dal 22 (X'in 20'si + main üreticisinden 2: robots/hareket-defter.js · supervise/working-robots.html); 43 = old/ arşivi dahil. Yeni içerik getirmedi. Karar: UNVAN katmanının uygulanması kurucuda",
  "copy": "T1 · T2",
  "sorun": [
   "_dil/0c44bf1207.js: Recla Move 2",
   "_dil/0c44bf1207.js: lider robot 28",
   "_dil/31a29d838a.js: lider robot 6",
   "_dil/3bc1b20cb4.js: Recla Move 2",
   "_dil/3bc1b20cb4.js: lider robot 28",
   "_dil/4abf69d4db.js: Recla Move 2",
   "_dil/4abf69d4db.js: lider robot 28",
   "_dil/61ecb0c19b.js: lider robot 2",
   "_dil/6d26b224ab.js: Recla Move 2",
   "_dil/6d26b224ab.js: lider robot 28",
   "_dil/0dd58ba491.js: lider robot 2",
   "_dil/bca7a33fcb.js: Recla Move 2",
   "_dil/bca7a33fcb.js: lider robot 28",
   "_dil/0847618a4c.js: Recla Move 2",
   "_dil/0847618a4c.js: lider robot 28",
   "api/supervise-panel.js: lider robot 35",
   "robots/araclar-listesi/index.html: lider robot 3",
   "robots/araclar/index.html: lider robot 5",
   "robots/hareket-defter.js: lider robot 2",
   "robots/hareket/index.html: lider robot 10",
   "robots/index.html: lider robot 7",
   "robots/kadro/index.html: lider robot 13",
   "robots/kayitlar/index.html: lider robot 4",
   "robots/organizasyon/log/index.html: lider robot 3",
   "robots/sistemler/index.html: Recla Move 1",
   "robots/sistemler/index.html: lider robot 7",
   "robots/sss/index.html: lider robot 5",
   "supervise/working-robots.html: lider robot 1",
   "vaka/recla-geo/index.html: lider robot 1"
  ]
 },
 {
  "no": "KB2",
  "test": "yayin-ic-iz · B52 görünür iç terim 0",
  "terim": "\"denetle:fiş robotu\" (/robots/araclar-listesi) · \"Görev fişini yazdı …\" (/vaka/danismanlik-gorunurluk)",
  "copy": "G1 · G2",
  "sorun": [
   "robots/araclar-listesi/index.html: iç terim 1",
   "vaka/danismanlik-gorunurluk/index.html: iç terim 1"
  ]
 },
 {
  "no": "KB3",
  "test": "yayin-ic-iz · B57-2 görünür \"prototip\" 0",
  "terim": "görünür \"prototip\" (B57-2, §AI kapsamı dışı)",
  "copy": "T3",
  "sorun": [
   "kaynak-izi/index.html: prototip 3",
   "robots/araclar-listesi/index.html: prototip 13",
   "robots/index.html: prototip 2",
   "robots/kadro/index.html: prototip 4",
   "robots/prototip/log/index.html: prototip 3",
   "robots/sistemler/index.html: prototip 2"
  ]
 },
 {
  "no": "KB4",
  "test": "yayin-ic-iz · hareket kaydı … 0",
  "terim": "/robots/hareket kayıt metninde \"müşteri\" 1",
  "copy": "T5",
  "sorun": [
   "robots/hareket/index.html: müşteri 1"
  ]
 },
 {
  "no": "KB5",
  "test": "k51-tek-anlam · basılı müşteri sayfaları K51 kapısı",
  "terim": "ana sayfa <link rel=\"help\" title=\"Geliştiriciler ve yapay zekâ ajanları\"> (\"ajan\")",
  "copy": "C5",
  "sorun": [
   "DURDU  index.html: 1 yerde · ajan (sayfa)"
  ]
 },
 {
  "no": "KB6",
  "test": "k51-tek-anlam · yatırımcıda robot sayısı yalnız kanıt bölümünde",
  "terim": "/yatirimci kanıt bölümü (main cümlesi Y1) yerleşimi",
  "copy": "Y1",
  "sorun": [
   "yatirimci.html: kanıt bölümünde görünür robot sayısı",
   "yatirimci.html: kanıt cümlesi (kadro + sayım kuralı) yok",
   "yatirimci.html: /robots#sayim-kurali bağı yok"
  ]
 },
 {
  "no": "KB7",
  "test": "pzt-sayfalar · /geo ücret cümlesi canlı / ile birebir",
  "terim": "/ ve /geo ücret cümlesi (main: \"… en az 5.000 $/ay …\"; K99 fiyat kararı kurucuda) · /geo A31 cümleleri · /robots durum rozetleri",
  "copy": "Y5",
  "sorun": [
   "geo: ücret cümlesi yok",
   "index: ücret cümlesi yok",
   "index: A31 cümlesi yok",
   "geo: A31 cümlesi yok",
   "robots: \"Yapay zekâya kaynak olmak inşa ediliyor\" yok",
   "robots: \"Yapay zekâ görünürlüğü teşhisi kurulu\" yok",
   "geo: \"Yapay zekâ görünürlüğü teşhisi kurulu\" yok"
  ]
 },
 {
  "no": "KB8",
  "test": "cevap-sayfalari · ana sayfa → /cevaplar · /vaka/recla-geo · /robots iki vakaya",
  "terim": "ana sayfa ve /robots vaka/cevaplar bağ cümleleri",
  "copy": "C1 · C2",
  "sorun": [
   "ana sayfa → /cevaplar",
   "ana sayfa → /vaka/recla-geo",
   "/robots → /vaka/recla-geo"
  ]
 },
 {
  "no": "KB9",
  "test": "cevap-sayfalari · her cevap sayfasına kardeşten bağ",
  "terim": "X'in yeni üç cevap sayfasına kardeş bağ cümlesi",
  "copy": "C3",
  "sorun": [
   "instagram-reklam-verme",
   "musteri-nasil-bulunur",
   "musteri-takip-programi"
  ]
 },
 {
  "no": "KB10",
  "test": "baslik-uzunlugu · başlık 50-60 · açıklama 150-160",
  "terim": "/kaynak-izi açıklaması 131 (beş robot günlüğü SWP K1 ile sitemap dışı, 13 Eki: listeden çıktı) · /sahne/fabrika başlık 34 · açıklama 105 (PR #178 (a), 13 Eki: ana sayfadan bağlı sayfa site haritasına girdi; yeni copy yazılmadı, metin kurucuda)",
  "copy": "C4 · C8",
  "sorun": [
   "kaynak-izi.html: açıklama",
   "sahne/fabrika.html: başlık",
   "sahne/fabrika.html: açıklama"
  ]
 },
 {
  "no": "KB11",
  "test": "metin-dogruluk · /robots/hareket menü adı \"Robot hareketleri\"",
  "terim": "magician üst menüsünde \"Robot hareketleri\" yerleşimi",
  "copy": "Y3",
  "sorun": [
   "index.html: üst menüde /robots/hareket \"Robot hareketleri\" yok"
  ]
 },
 {
  "no": "KB12",
  "test": "canli-dogruluk · İ05 · İ02 ana sayfa #kanit",
  "terim": "main'in landing kanıt bölümü (section#kanit) magician ana sayfada yok",
  "copy": "Y4",
  "sorun": [
   "#kanit bölümü yok"
  ]
 },
 {
  "no": "KB13",
  "test": "app-kaynak-izi · E3 AKTÖR · sayfada adı olmayan uç",
  "terim": "/app Kaynak İzi uç sözlüğünde \"ai-kapi\" (G20 harcama kapısı) Türkçe adı",
  "copy": "C9",
  "sorun": [
   "sayfada adı olmayan uç: ai-kapi"
  ]
 },
 {
  "no": "KB14",
  "test": "hukuk-altyapi · kvkk.html + gizlilik.html: işleyen yeri ve sağlayıcısı ölçülen gerçekle aynı",
  "terim": "Vercel Web Analytics satırında yer: bölge ölçülmedi (vercel.json regions yalnız fonksiyonları kapsar) → \"Frankfurt\" yazılmaz; AVUKAT bekliyor (E34). Rıza bandı 12 Eki ölçüldü: çalışıyor (DKS §AO2)",
  "copy": "A1 (avukat)",
  "sorun": [
   "kvkk.html: Vercel \"frankfurt\" demiyor · Vercel Web Analytics",
   "gizlilik.html: Vercel \"frankfurt\" demiyor · Vercel Web Analytics"
  ]
 },
 {
  "no": "KB15",
  "test": "logo-ucgen · sayfalar: sekme/ana ekran simgesi üçgen, head'de robot izi 0",
  "terim": "Recla Beyni/Fabrika sahnesi (sahne/* · 13 Eki landing standartı ana sayfası aynı sahne CSS'iyle) ve zincir sayfalarında head renk jetonu #34C759 + Fabrika maskot önyüklemesi (logo değil, onaylı sahne tasarımı) · zincir/cryptohighway simgesi CryptoHighway markası → tasarım kararı kurucuda (DKS §AO3 yalnız logoyu kaldırdı)",
  "copy": "D1 (tasarım)",
  "sorun": [
   "index.html head robot izi",
   "sahne/fabrika/index.html head robot izi",
   "sahne/beyin/index.html head robot izi",
   "sahne/cekirdek/index.html head robot izi",
   "sahne/cekirdek/adimlar/index.html head robot izi",
   "zincir/index.html head robot izi",
   "zincir/cryptohighway/index.html icon",
   "zincir/cryptohighway/marka/index.html icon"
  ]
 },
 {
  "no": "KB16",
  "test": "logo-ucgen · üretici: kur_logo.py --denetle (aynı sayfalar, üreticinin biçimi)",
  "terim": "KB15 ile aynı kalemler",
  "copy": "D1 (tasarım)",
  "sorun": [
   "index.html: head'de robot başı izi",
   "sahne/fabrika/index.html: head'de robot başı izi",
   "sahne/beyin/index.html: head'de robot başı izi",
   "sahne/cekirdek/index.html: head'de robot başı izi",
   "sahne/cekirdek/adimlar/index.html: head'de robot başı izi",
   "zincir/index.html: head'de robot başı izi",
   "zincir/cryptohighway/index.html: icon satır içi simge üçgen değil",
   "zincir/cryptohighway/marka/index.html: icon satır içi simge üçgen değil"
  ]
 },
 {
  "no": "KB17",
  "test": "app-girissiz · /app'e sunulan dosyada iç terim",
  "terim": "\"MONEY IN engine\" (/app üst çubuk marka alt satırı): B52 (kur_kelime IC_TERIM) tablosunda yok → değişmez; görünür ad kararı kurucuda (DKS §AS4)",
  "copy": "C10",
  "sorun": [
   "app/index.html: MONEY IN engine 2"
  ]
 }
];

/** sorunlar: testin bulgu listesi (string). Döner: listede olmayan bulgular + bayat satır uyarıları (boş = geçer). */
// Adet (denetçi #162 B2): satır sayıyla bitiyorsa ("dosya: terim N") bulgu BİREBİR o sayıda olmalı; aynı dosyada fazladan bulgu kırmızı
// ("adet arttı"), azalırsa da kırmızı ("adet azaldı → listeyi güncelle"). Sayısız satır önek eşlemesidir (tek bulgu satırları).
// KURUCU_DOKUM=1: eşleşen bulgular stderr'e basılır (liste güncellemesi için).
const ADET = /^(.*) (\d+)$/;
export function kurucuAyikla(no, sorunlar) {
  const k = KURUCU_BEKLIYOR.find((r) => r.no === no);
  if (!k) throw new Error('kurucu bekliyor: ' + no + ' satırı yok');
  const anahtar = (e) => { const m = e.match(ADET); return m ? m[1] : e; };
  const tut = (s, e) => s === e || s.startsWith(anahtar(e) + ' ');
  if (process.env.KURUCU_DOKUM) for (const s of sorunlar) console.error(no + ' · ' + s);
  const kalan = sorunlar.filter((s) => !k.sorun.some((e) => tut(s, e)));
  const adet = [];
  for (const e of k.sorun) {
    const m = e.match(ADET);
    const bul = sorunlar.filter((s) => tut(s, e));
    if (!bul.length) { adet.push(no + ' liste bayat: "' + e + '" artık yok → satırı KURUCU-BEKLIYOR listesinden çıkar'); continue; }
    if (!m) continue;
    for (const s of bul) {
      const n = Number((s.match(ADET) || [])[2]);
      if (n > Number(m[2])) adet.push(no + ' adet arttı: "' + s + '" (listede ' + m[2] + ') → aynı dosyada yeni bulgu');
      else if (n < Number(m[2])) adet.push(no + ' adet azaldı: "' + s + '" (listede ' + m[2] + ') → listeyi güncelle');
    }
  }
  return [...kalan, ...adet];
}

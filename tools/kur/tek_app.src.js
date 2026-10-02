//@@ BAS
// ── TEK prototip · ADIM 3 (şef 1495f1d1 · 29 Eyl) · /app'in kendisi; /pb yalnız karşılaştırma (anayasa kural 2)
// Anayasa: Bilinc/orkestra/plan-anlik/20260929-PROTOTIP-TALIMAT-ANALIZI/03-ANAYASA.md (S1-S16). Üretici: tools/kur/kur_tek_app.py
// Menü adları kullanıcınınki birebir (28 Eyl 06:47 · 06:50): Recla · Sistemler · Robot (+ seçili robot) · İşler · Onay · Aktif İşler.
// Ders türevi adlar ikinci seçenek olarak YALNIZ karşılaştırma sayfasında durur (/karsilastirma › Kararlar; kural 7). ONARIM 1: /app hiçbir
// ekranda senin adlarını değiştirmez (yasak 4: senin verdiğin adlar başka adla değişmez).
const ETIKET_SEN = {ad: "Senin adların", aktif: "Aktif İşler", ciktilar: "İşler", yeni: "Yeni iş"};
const ETIKET_DERS = {ad: "Ders türevi", aktif: "Şu an çalışılanlar", ciktilar: "Çıktılar", yeni: "Yeni sohbet"};
const ETIKET_KIP = "sen";
const ETIKET = ETIKET_KIP === "ders" ? ETIKET_DERS : ETIKET_SEN;
// Satoshi's Keyboard = CryptoHighway'in projesi (kullanıcı 28 Eyl 15:03 "CryptoHighway": tek iş). Sistem › Satoshi's Keyboard seçiliyken bant.
const SK_BANT = "Satoshi's Keyboard projesi · token dili süzgeci açık: getiri, kazanç ya da yatırım sözü içeren taslak Onay'a gelmez [TÜRETİLDİ · en az riskli]. Hukuk kapısı (SPK · kripto varlık) ölçülmedi: ████";
// R2 robot hâlleri (origin/prototip/app-tip-r2 app/index.html:2540-2550 · KARAR-logo-pil:104-106 "döngü ve ok çizilmez"):
// okuyor = tarama çizgisi · yazar = iki pil göz dolar · kosuyor = ışık geçer. Yalnız iş sürerken; iş bitince "bosta" (durağan). Mini (<64 px) robotta yok.
const Rh = ({src, hal, sinif, alt = ""}) => h`<span className=${"rh" + (sinif ? " " + sinif : "")} data-hal=${hal || "bosta"} style=${{"--rh-m": `url("${src}")`}}><img src=${src} alt=${alt}/><span className="rh-ic" aria-hidden="true"><i className="rh-tara"></i><i className="rh-dol"></i><i className="rh-dol rh-dol2"></i><i className="rh-kos"></i></span></span>`;
// C taramasındaki satır etiketleri: gerçek = Recla kaydında ölçülmüş · örnek = gerçek sürümde robot okur · kayıtta yok = ████
const ETK = {"gerçek": "olcu", "örnek": "ornek-e", "kayıtta yok": "yok-e", "senin": "senin-e"};
//@@ BC
// ── TEK · B akışı (ABC 20260929-APP-ABC/abc-veri.js:140-160 → P4 kabuğu): beceri · vakit · bütçe → 7 fikirlik havuzdan 3 fikir → iş kurulur → 3 taslak Onay'da
// Ders: BM "How Long Till You'll Make Money" vtt:244-250 "anywhere between two and six" "weeks of work" (ilk para 2-6 hafta) · D-B7 fibPdlDw
// "seven days for a fast setup or a quick win" (7 gün = kurulum + ilk görüşme) · S3-4 ilk 1-2 müşteri. Fikirler, fiyatlar ve adaylar ÖRNEK; teklif değil.
const BECERI = [["konusma", "Konuşmayı severim", "mesaj"], ["yazi", "Yazı yazarım", "kitap"], ["instagram", "Instagram'ı iyi bilirim", "insta"], ["tasarim", "Tasarım", "kalem"], ["yemek", "Yemek yaparım", "ates"], ["ingilizce", "İngilizce", "yardim"], ["satis", "Satış yaptım", "hedef"], ["kod", "Bilgisayar ve kod", "arac"], ["temizlik", "Temizlik ve düzen", "kalkan"]];
const FIKIRLER = [
  {id: "f1", ad: "Esnafa Google yorum cevaplama", kisaAd: "Yorum Cevaplama", beceri: ["yazi", "satis", "konusma"], robot: "marketing", kime: "Yorumu çok, cevabı az kafe, kuaför ve klinikler", para: "Aylık paket · işletme başına 1.500 ₺", teklif: "Google yorumlarınıza 24 saatte, sizin adınıza cevap yazarım; siz onaylamadan yayınlanmaz.", sistem: "Kadıköy kafe ve kuaförleri", yer: "Kadıköy", konu: "Google yorumlarınız",
    taslak: "Merhaba,\nGoogle'daki son yorumlarınızın çoğu cevapsız kalmış. Her yoruma 24 saat içinde sizin adınıza nazik bir cevap yazıyorum; siz onaylamadan hiçbiri yayınlanmaz.\nİlk hafta ücretsiz deneyelim mi?",
    aday: [["Moda Kahve Evi", "Kafe"], ["Işıl Kuaför", "Kuaför"], ["Gülümse Diş", "Diş kliniği"]], neden: ["son 10 yorumun 8'i cevapsız", "yorumlarda \"randevu\" şikâyeti", "yeni açıldı; yorumu hızlı artıyor"]},
  {id: "f2", ad: "Yerel işletmelere Instagram içerik paketi", kisaAd: "İçerik Paketi", beceri: ["instagram", "tasarim", "yazi"], robot: "marketing", kime: "Hesabı aylardır boş kalan pastane, butik ve spor salonları", para: "Ayda 12 gönderi · 4.000 ₺", teklif: "Hesabınızı ayda 12 gönderiyle canlı tutarım; her gönderiyi siz onaylarsınız.", sistem: "Pastane ve butikler", yer: "Kadıköy", konu: "Instagram hesabınız",
    taslak: "Merhaba,\nInstagram'daki son gönderiniz aylar önce. Ayda 12 gönderi hazırlıyorum: fotoğrafı siz çekin, metni ve düzeni ben yapayım. Her gönderiyi yayından önce siz onaylarsınız.\nÖrnek 3 gönderi hazırlayıp göndereyim mi?",
    aday: [["Tatlı Durak Pastanesi", "Pastane"], ["Moda Butik", "Butik"], ["Form Spor Salonu", "Spor salonu"]], neden: ["son gönderi 3 ay önce", "takipçi çok, gönderi az", "kampanya duyurusu yok"]},
  {id: "f3", ad: "Ofislere ev yapımı öğle menüsü", kisaAd: "Öğle Menüsü", beceri: ["yemek"], robot: "marketing", kime: "Yemekhanesi olmayan 20-50 kişilik ofisler", para: "Kişi başı günlük menü · haftalık fatura", teklif: "Sabah 11:00'e kadar sipariş, 12:30'da kapınızda ev yemeği.", sistem: "Ataşehir ofisleri", yer: "Ataşehir", konu: "Ekibiniz için öğle yemeği",
    taslak: "Merhaba,\nEkibiniz için her gün ev yapımı öğle menüsü hazırlıyorum: sabah 11:00'e kadar sipariş, 12:30'da kapınızda. Menüyü haftalık gönderiyorum.\nBu hafta bir gün deneme menüsü getireyim mi?",
    aday: [["Mavi Yazılım", "Yazılım ofisi"], ["Kuzey Mimarlık", "Mimarlık ofisi"], ["Parlak Reklam", "Ajans"]], neden: ["binada yemekhane yok", "ilanında \"yemek kartı\" yok", "30 kişilik ekip, yakında restoran az"]},
  {id: "f4", ad: "Sitesi olmayan esnafa tek sayfa site", kisaAd: "Tek Sayfa Site", beceri: ["kod", "tasarim"], robot: "automation", kime: "Google'da görünmeyen, sitesi olmayan esnaf", para: "Kurulum 5.000 ₺ + aylık bakım 500 ₺", teklif: "3 günde, tek dokunuşla arayan tek sayfa site.", sistem: "Sitesiz esnaf", yer: "Üsküdar", konu: "İşletmeniz için tek sayfa site",
    taslak: "Merhaba,\nGoogle'da sizi aradım, sitenizi bulamadım. 3 günde tek sayfalık bir site kuruyorum: adres, saatler, tek dokunuşla arama. Beğenmezseniz ödemezsiniz.\nÖrnek sayfanızı hazırlayıp göndereyim mi?",
    aday: [["Çınar Nalbur", "Nalbur"], ["Usta Terzi", "Terzi"], ["Kuzguncuk Çiçekçi", "Çiçekçi"]], neden: ["Google'da sitesi yok", "harita kaydında telefon eksik", "yorumlarda \"adresi bulamadım\""]},
  {id: "f5", ad: "İş görüşmesi için İngilizce prova", kisaAd: "İngilizce Prova", beceri: ["ingilizce", "konusma"], robot: "marketing", kime: "Yabancı şirket mülakatına hazırlanan yeni mezunlar", para: "4 derslik paket · 2.400 ₺", teklif: "4 derste gerçek mülakat soruları, kayıtlı prova, yazılı geri bildirim.", sistem: "Kariyer toplulukları", yer: "Online", konu: "Mülakat provası",
    taslak: "Merhaba,\nTopluluğunuzdaki yeni mezunlar için İngilizce mülakat provası yapıyorum: gerçek sorular, kayıtlı prova, yazılı geri bildirim. Üyelerinize ilk ders ücretsiz.\nDuyuru için kısa bir metin göndereyim mi?",
    aday: [["Kariyer Kulübü", "Öğrenci kulübü"], ["Yeni Mezun Ağı", "Topluluk"], ["Staj Günlüğü", "Instagram sayfası"]], neden: ["mülakat haftası duyurusu", "üyeler İngilizce soru soruyor", "staj ilanı paylaşıyor"]},
  {id: "f6", ad: "Salon ve ofislere haftalık temizlik", kisaAd: "Haftalık Temizlik", beceri: ["temizlik"], robot: "marketing", kime: "Kapalı günü olan kuaför, klinik ve küçük ofisler", para: "Haftalık temizlik · aylık paket", teklif: "Kapalı gününüzde 3 saatte derin temizlik; müşteriniz bizi görmez.", sistem: "Temizlik · Kadıköy", yer: "Kadıköy", konu: "Salonunuzun haftalık temizliği",
    taslak: "Merhaba,\nMüşterileriniz yorumlarda salonun ferahlığını övüyor; bunu korumanıza yardım edebilirim. Kapalı olduğunuz gün 3 saatte derin temizlik yapıyorum.\nBu hafta 15 dakikalık bir görüşme uygun olur mu?",
    aday: [["Moda Kuaför Atölyesi", "Kuaför"], ["Yeldeğirmeni Berber", "Berber"], ["Acıbadem Diş Kliniği", "Diş kliniği"]], neden: ["yorumlarda \"temiz\" sözü sık", "pazartesi kapalı", "mesai 19:00'da bitiyor"]},
  {id: "f7", ad: "Randevu hatırlatma kurulumu", kisaAd: "Randevu Hatırlatma", beceri: ["satis", "kod", "konusma"], robot: "automation", kime: "Randevusu boş geçen berber, diyetisyen ve fizyoterapistler", para: "Kurulum 3.000 ₺ + aylık 750 ₺", teklif: "Randevudan 1 gün önce WhatsApp hatırlatması; boş geçen saat azalır.", sistem: "Randevulu işletmeler", yer: "Kadıköy", konu: "Boş geçen randevular",
    taslak: "Merhaba,\nRandevusuna gelmeyen müşteri boş geçen bir saat demek. Randevudan 1 gün önce müşterinize otomatik WhatsApp hatırlatması kuruyorum; mesajı siz onaylarsınız.\n15 dakikada nasıl çalıştığını göstereyim mi?",
    aday: [["Keskin Berber", "Berber"], ["Denge Beslenme", "Diyetisyen"], ["Hareket Fizyo", "Fizyoterapi"]], neden: ["yorumda \"randevum unutuldu\"", "randevuyu telefonla alıyor", "haftada 40 randevu"]}
];
const fikirGunleri = f => [["1. gün", "Teklif cümlesi ve ilk 3 mesaj. Recla yazar, sen onaylarsın."], ["2. gün", "Aday listesi: " + f.kime.charAt(0).toLocaleLowerCase("tr-TR") + f.kime.slice(1)], ["3. gün", "Yeni mesajlar onayına gelir"], ["4. gün", "Cevapları birlikte okuruz, sorulara taslak"], ["5. gün", "Cevap vermeyenlere kısa takip"], ["6. gün", "İlk görüşme ya da ücretsiz deneme"], ["7. gün", "İlk teklif: " + f.para.split(" · ")[0]]];
const fikirSec = b => FIKIRLER.map((f, i) => [f, f.beceri.filter(x => b.includes(x)).length * 10 - i]).sort((x, y) => y[1] - x[1]).slice(0, 3).map(x => x[0]);
function KarsilamaB({bitir, kapat, cGec, adim0}) {
  const ui = useUI(); const a0 = adim0 || 0;
  const [adim, setAdim] = useState(a0), [bec, setBec] = useState(a0 >= 1 ? ["yazi", "satis"] : []), [vakit, setVakit] = useState("10"), [butce, setButce] = useState("0");
  const [dus, setDus] = useState(a0 >= 2 ? 3 : 0), [fikir, setFikir] = useState(a0 >= 3 ? fikirSec(["yazi", "satis"])[0].id : null), [acik, setAcik] = useState(null), [kur, setKur] = useState(0), [cik, setCik] = useState(false);
  const fikirler = useMemo(() => fikirSec(bec), [bec.join()]);
  useEffect(() => {
    if (adim !== 2 || dus >= 3) return;
    const t = [1, 2, 3].map(i => setTimeout(() => { setDus(i); haptik(4); }, i * 650)); return () => t.forEach(clearTimeout);
  }, [adim]);
  useEffect(() => {
    if (adim !== 3) return; setKur(0);
    const t = [1, 2, 3, 4, 5, 6].map(i => setTimeout(() => { setKur(i); haptik(i === 6 ? [10, 40, 10] : 5); if (i === 6) ui.kutla(); }, i * 480)); return () => t.forEach(clearTimeout);
  }, [adim]);
  const f = fikirler.find(x => x.id === fikir) || null;
  const bitti = () => { setCik(true); setTimeout(() => bitir(f), azHareket ? 0 : 420); };
  const sec = id => { haptik(8); setFikir(id); setAcik(id); };
  const ALT = [
    h`<button className="dg birincil tam" onClick=${() => setAdim(1)}>Başla</button><button className="link-dg" onClick=${cGec}>Hazır bir işim var</button>`,
    h`<button className="dg birincil tam" disabled=${!bec.length} style=${bec.length ? null : {opacity: .45}} onClick=${() => { setDus(0); setFikir(null); setAcik(null); setAdim(2); }}><${Ik} ad="hiz"/>3 fikir getir</button><div className="ornek">${bec.length ? `${bec.length} beceri seçili` : "En az bir beceri seç"}</div>`,
    dus < 3 ? null : h`<button className="dg birincil tam" disabled=${!f} style=${f ? null : {opacity: .45}} onClick=${() => setAdim(3)}>${f ? `“${f.kisaAd}” ile başla` : "Bir fikir seç"}</button>`,
    h`<button className="dg birincil tam" disabled=${kur < 6} style=${kur < 6 ? {opacity: .45} : null} onClick=${bitti}><${Ik} ad="onay"/>Onay'a git · 3 taslak</button>`
  ];
  const KURULUM = f ? [`İş açıldı: ${f.ad}`, "Teklif cümlesi yazıldı", `İlk müşteri tipi: ${f.kime}`, `Robot atandı: ${ROBOTLAR[f.robot].ad}`, "Örnek adaylar çıkarıldı · 3'ü ilk sırada", "İlk 3 mesaj taslağı Onay'da"] : [];
  return h`<${KzKabuk} adim=${adim} toplam=${4} geri=${adim > 0 && adim < 3 ? () => setAdim(a => a - 1) : null} kapat=${kapat} alt=${ALT[adim]} cikiyor=${cik} bant=${h`<${IsBant} ad=${f ? f.kisaAd : "Yeni iş · henüz yok"} hedef=${f ? f.para : "ilk ödeme, çoğu işte 2-6 hafta"}/>`}>
    ${adim === 0 && h`<div className="kz-adim" key="0">
      <${Rh} src=${ui.robot} sinif="kz-robot" alt="Recla"/>
      <h1>Recla sana <em>müşteri bulur</em>, mesajı yazar. Sen onaylarsın.</h1>
      <p className="alt">Hiçbir işin yoksa da olur. Önce birlikte bir iş seçeriz.</p>
      <div className="adim3">
        <div><span className="n">1</span><span><b>Kendini anlat</b><span>Neyi iyi yaparsın, ne kadar vaktin var. Bir dakika.</span></span></div>
        <div><span className="n">2</span><span><b>3 iş fikri getiririm</b><span>Her birinde kime satılır, para nereden gelir, ilk 7 gün.</span></span></div>
        <div><span className="n">3</span><span><b>Seçtiğin işi kurarım</b><span>Aday bulurum, ilk mesajları yazarım. Onayına gelir; test modu açık.</span></span></div>
      </div>
      <div className="sonra"><${Ik} ad="kalkan"/><span>Sen onaylamadan hiçbir mesaj gitmez. İlk para çoğu işte 2-6 hafta sürer; 7 günün hedefi ilk görüşme.</span></div>
    </div>`}
    ${adim === 1 && h`<div className="kz-adim" key="1">
      <h1>Neyi <em>iyi yaparsın?</em></h1>
      <p className="alt">Birkaç tane seç. Fikirleri buna göre getiririm.</p>
      <div className="secim-ciple" role="group" aria-label="Beceriler">${BECERI.map(([k, ad, ik]) => h`<button key=${k} aria-pressed=${bec.includes(k)} onClick=${() => { haptik(4); setBec(l => l.includes(k) ? l.filter(x => x !== k) : [...l, k]); }}><${Ik} ad=${bec.includes(k) ? "tik" : ik}/>${ad}</button>`)}</div>
      <div className="kz-etiket">Haftada ne kadar vaktin var?</div>
      <${Bolumlu} secenekler=${[["5", "5 saat"], ["10", "10 saat"], ["20", "20 saat +"]]} deger=${vakit} degis=${setVakit}/>
      <div className="kz-etiket">Başlamak için bütçe</div>
      <${Bolumlu} secenekler=${[["0", "0 ₺"], ["1000", "1.000 ₺ altı"], ["fazla", "Daha fazla"]]} deger=${butce} degis=${setButce}/>
    </div>`}
    ${adim === 2 && dus < 3 && h`<div className="kz-adim" key="2a">
      <div className="c-bas"><${Rh} src=${ui.robot} sinif="kz-robot" hal="okuyor"/><h1>Fikirleri <em>hazırlıyorum</em></h1></div>
      <div className="dusunme">${[["Becerilerin okunuyor", bec.map(b => (BECERI.find(x => x[0] === b) || [])[1]).join(", ")], ["7 fikirlik havuz taranıyor", "beceriye en uygun 3 fikir"], ["Para yolu çıkarılıyor", "MONEY IN"]].map(([t, alt], i) => h`<div className="sat" key=${i}>${dus > i ? h`<${Ik} ad="tik"/>` : h`<span className="bekle"></span>`}<span>${t}<span className="kaynak">${alt}</span></span></div>`)}</div>
    </div>`}
    ${adim === 2 && dus >= 3 && h`<div className="kz-adim" key="2b">
      <h1>Sana <em>3 iş</em> buldum</h1>
      <p className="alt">Her birinde para nereden gelir ve ilk 7 gün yazıyor. Birine dokun, seç.</p>
      ${fikirler.map((x, i) => h`<div key=${x.id} className=${"fikir" + (fikir === x.id ? " secik" : "")} style=${{animationDelay: i * .1 + "s"}} role="button" tabIndex="0" aria-pressed=${fikir === x.id} onClick=${() => sec(x.id)} onKeyDown=${e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sec(x.id); } }}>
        <div className="fikir-bas"><b>${x.ad}</b><span className="secim"><${Ik} ad="tik"/></span></div>
        <dl><dt>Teklif</dt><dd>${x.teklif}</dd><dt>Kime</dt><dd>${x.kime}</dd><dt>MONEY IN</dt><dd>${x.para}</dd><dt>İlk para</dt><dd>Çoğu işte 2-6 hafta · 7 günün hedefi ilk görüşme</dd></dl>
        <button className=${"acilir" + (acik === x.id ? " acik" : "")} aria-expanded=${acik === x.id} onClick=${e => { e.stopPropagation(); haptik(4); setAcik(a => a === x.id ? null : x.id); }}>İlk 7 gün<${Ik} ad="ok" s="asagi"/></button>
        ${acik === x.id && h`<div className="gunler">${fikirGunleri(x).map(([g, s]) => h`<${React.Fragment} key=${g}><b>${g}</b><span>${s}</span><//>`)}</div>`}
        <span className="etiket-t">örnek fikir · fiyat örnek, teklif değil</span>
      </div>`)}
      <div className="ders-not"><code>BM vtt:244-250</code> ilk para "anywhere between two and six" "weeks of work" · <code>D-B7 fibPdlDw</code> "seven days for a fast setup or a quick win"</div>
    </div>`}
    ${adim === 3 && f && h`<div className="kz-adim kuruluyor" key="3">
      <div className="c-bas"><${Rh} src=${ui.robot} sinif="kz-robot" hal=${kur < 6 ? "kosuyor" : "bosta"}/><h1><em>${f.kisaAd}</em> ${kur < 6 ? "kuruluyor" : "hazır"}</h1></div>
      <div className="tarama-cubuk" aria-hidden="true"><i style=${{width: kur / 6 * 100 + "%"}}></i></div>
      <div className="dusunme">${KURULUM.map((t, i) => kur > i && h`<div className="sat" key=${i}><${Ik} ad="tik"/><span>${t}</span></div>`)}</div>
      ${kur >= 6 && h`<div className="sonra"><${Ik} ad="takvim"/><span>Bugün 1. gün. Teklif cümlen: “${f.teklif}” Menünün en üstünde artık <b>${f.kisaAd}</b> yazıyor.</span></div>`}
    </div>`}
  <//>`;
}
// ── TEK · C akışı (ABC abc-bilesen.js:118-172 → P4 kabuğu): bağla → oku ("gerçek"/"örnek" etiketli) → "İşini böyle anladım" (düzeltilebilir) → ilk 3 taslak → Onay
// gerçek = Recla kaydında ölçülmüş (cryptohighway.md, satoshiskeyboard.md; curl 28 Eyl) · örnek = gerçek sürümde robot okur. Prototip hiçbir siteye bağlanmaz.
const C_GIRDI = [["site", "site", "Alan adı", "ornek.com"], ["magaza", "magaza", "App Store", "Uygulamanın adı"], ["insta", "insta", "Instagram", "@kullanici"], ["google", "harita", "Google işletme", "İşletmenin adı ve ilçesi"]];
const C_CH = {
  tarama: [["cryptohighway.app açıldı · 200", "Başlık: “Real prices. Fake money. Real discipline.”", "gerçek", "cryptohighway.md:4"],
    ["App Store", "CryptoHighway Strategy Game bulundu. Puan ve yorumlar gerçek sürümde okunur.", "örnek", "gerçek sürümde"],
    ["Bağlantılı adres: ch1.online", "Aynı oyunun Web3 sürümü (sayfa başlığında “Web3 Trading Game”)", "gerçek", "cryptohighway.md:4"],
    ["Proje: Satoshi's Keyboard", "satoshiskeyboard.com alındı; site yok (park sayfası)", "gerçek", "satoshiskeyboard.md:4 · :13"],
    ["Recla kaydı", "Ödeyen müşteri 0 · recla.app/cryptohighway portalı yok (404)", "gerçek", "cryptohighway.md:7 · :11"],
    ["Kitle ve benzerleri", "Yorumlardan ve benzer oyunlardan müşteri tipi çıkarılır.", "örnek", "gerçek sürümde"]],
  ozet: [["Ne satıyorsun", "App Store strateji oyunu: gerçek kripto fiyatlarıyla, sahte parayla disiplin. Web3 sürümü ch1.online; Satoshi's Keyboard bu işin projesi.", "gerçek", "cryptohighway.md:4"],
    ["Kime", "████ · kayıtta yok. Kaleme dokun, sen yaz.", "kayıtta yok", "cryptohighway.md"],
    ["MONEY IN", "Ödeyen müşteri 0. Yollar: eğitim kanallarıyla iş birliği · sınıf lisansı · premium mod · Satoshi's Keyboard sitesi. Token satışı önerilmez.", "örnek", "cryptohighway.md:7 · [TÜRETİLDİ]"],
    ["İlk hedef", "İlk ödeyen müşteri. Önce MONEY IN yolu seçilir, sonra ilk mesajlar yazılır.", "örnek", "[TÜRETİLDİ]"]],
  taslak: [["cryptohighway.app", "site", "Ana sayfa alt başlığı", "Real prices. Fake money. Real discipline.\nGerçek fiyatlarla, sahte parayla strateji. Disiplinini riske atmadan dene."],
    ["App Store sayfası", "magaza", "Açıklamanın ilk satırı", "CryptoHighway Strategy Game: gerçek kripto fiyatları, sahte para, gerçek disiplin."],
    ["satoshiskeyboard.com", "site", "Bekleme listesi · proje", "Satoshi's Keyboard yakında açılıyor. Haber almak için e-postanı bırak."]]
};
function cGenel(g) {
  const ham = (g.magaza || (g.site ? g.site.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[./]/)[0] : "") || g.google || (g.insta || "").replace("@", "")).trim() || "Yeni iş";
  const ad = ham.charAt(0).toLocaleUpperCase("tr-TR") + ham.slice(1);
  return {ad, bilinen: false,
    tarama: [...[[g.site, "Site"], [g.magaza, "App Store"], [g.insta, "Instagram"], [g.google, "Google işletme"]].filter(x => x[0] && x[0].trim()).map(([v, k]) => [k + " · " + v.trim(), "Sayfa okunur: ne sattığın, fiyat, yorumlar. Prototip gerçek tarama yapmaz.", "örnek", "gerçek sürümde"]),
      ["Kitle ve benzerleri", "Yorumlardan ve benzer işlerden müşteri tipi çıkarılır.", "örnek", "gerçek sürümde"]],
    ozet: [["Ne satıyorsun", "████ · prototip tarama yapmaz; gerçek sürümde bağladığın sayfadan okunur.", "kayıtta yok", "ölçülmedi"], ["Kime", "████ · yorumlardan ve benzer işlerden çıkarılır.", "kayıtta yok", "ölçülmedi"], ["MONEY IN", "████ · özet onaylanınca ilk müşteri tipi seçilir.", "kayıtta yok", "ölçülmedi"], ["İlk hedef", "İlk ödeyen müşteri.", "örnek", "[TÜRETİLDİ]"]],
    taslak: [1, 2, 3].map(n => [`Aday ${n} (örnek)`, "posta", `${ad} ile tanışma`, `Merhaba,\n${ad} olarak size kısa bir önerimiz var. Gerçek sürümde bu cümleyi sitenden okuduğum teklifle yazarım.\n15 dakikalık bir görüşme uygun mu?`])};
}
function KarsilamaC({bitir, kapat, bGec, adim0}) {
  const ui = useUI(); const a0 = adim0 || 0;
  const [adim, setAdim] = useState(a0), [alan, setAlan] = useState({site: "cryptohighway.app", magaza: "CryptoHighway Strategy Game", insta: "", google: ""});
  const [tara, setTara] = useState(a0 >= 1 ? 99 : 0), [yaz, setYaz] = useState(a0 >= 3 ? 3 : 0), [ozet, setOzet] = useState(null), [duzen, setDuzen] = useState(null), [cik, setCik] = useState(false);
  const bilinen = katla(alan.site + " " + alan.magaza).replace(/ı/g, "i").replace(/\s+/g, "").includes("cryptohighway");  // CLAUDE.md §2: I→ı kırığına karşı katlanmış
  const V = useMemo(() => bilinen ? {ad: "CryptoHighway", bilinen: true, ...C_CH} : cGenel(alan), [bilinen, alan.site, alan.magaza, alan.insta, alan.google]);
  const n = V.tarama.length, oz = ozet || V.ozet;
  useEffect(() => {
    if (adim !== 1 || tara >= n) return;
    const t = V.tarama.map((_, i) => setTimeout(() => { setTara(i + 1); haptik(4); }, 500 + i * 620)); return () => t.forEach(clearTimeout);
  }, [adim]);
  useEffect(() => {
    if (adim !== 3 || yaz >= 3) return;
    const t = [1, 2, 3].map(i => setTimeout(() => { setYaz(i); haptik(4); }, 300 + i * 520)); return () => t.forEach(clearTimeout);
  }, [adim]);
  const dolu = Object.values(alan).filter(v => v.trim()).length;
  const bitti = () => { setCik(true); setTimeout(() => bitir({V, ozet: oz}), azHareket ? 0 : 420); };
  const ALT = [
    h`<button className="dg birincil tam" disabled=${!dolu} style=${dolu ? null : {opacity: .45}} onClick=${() => { setTara(0); setOzet(null); setAdim(1); }}><${Ik} ad="ara"/>İşimi tara</button><button className="link-dg" onClick=${bGec}>Hazır işim yok, fikir istiyorum</button>`,
    h`<button className="dg birincil tam" disabled=${tara < n} style=${tara < n ? {opacity: .45} : null} onClick=${() => setAdim(2)}>Ne anladığını göster</button>`,
    h`<button className="dg birincil tam" onClick=${() => { setDuzen(null); setYaz(0); setAdim(3); }}><${Ik} ad="tik"/>Doğru, başla</button><div className="ornek">Sen onaylamadan hiçbir şey başlamaz</div>`,
    h`<button className="dg birincil tam" disabled=${yaz < 3} style=${yaz < 3 ? {opacity: .45} : null} onClick=${bitti}><${Ik} ad="onay"/>Onay'a koy ve başla</button>`
  ];
  const duzelt = (i, metin) => { const y = oz.map(r => [...r]); y[i][1] = metin; y[i][2] = "senin"; y[i][3] = "sen yazdın"; setOzet(y); };
  return h`<${KzKabuk} adim=${adim} toplam=${4} geri=${adim > 0 ? () => setAdim(a => a - 1) : null} kapat=${kapat} alt=${ALT[adim]} cikiyor=${cik} bant=${h`<${IsBant} ad=${V.ad || "İşin"} hedef=${"ilk ödeyen müşteri"}/>`}>
    ${adim === 0 && h`<div className="kz-adim" key="0">
      <h1>İşini bağla, <em>gerisini ben okurum.</em></h1>
      <p className="alt">En az bir tane yeter. Şifre istemem; herkese açık sayfaları okurum.</p>
      ${C_GIRDI.map(([k, ik, et, ph]) => h`<div className="kz-girdi" key=${k}><${Ik} ad=${ik}/><label><small>${et}</small><input id=${"kz-" + k} value=${alan[k]} onInput=${e => setAlan(a => ({...a, [k]: e.target.value}))} placeholder=${ph} autoCapitalize="off" spellCheck="false"/></label>${alan[k].trim() && h`<${Ik} ad="tik" s="dolu"/>`}</div>`)}
      <div className="sonra"><${Ik} ad="kilit"/><span>Bağlantı yalnız okumak içindir. Senin adına paylaşım ya da gönderim yapmaz.</span></div>
    </div>`}
    ${adim === 1 && h`<div className="kz-adim" key="1">
      <div className="c-bas"><${Rh} src=${ui.robot} sinif="kz-robot" hal=${tara < n ? "okuyor" : "bosta"}/><h1>${tara < n ? "İşini okuyorum" : h`<em>Okudum</em>`}</h1></div>
      <div className="tarama-cubuk" aria-hidden="true"><i style=${{width: Math.min(tara, n) / n * 100 + "%"}}></i></div>
      <div className="dusunme">${V.tarama.map(([b, s, e, k], i) => h`<div className="sat" key=${i}>${tara > i ? h`<${Ik} ad="tik"/>` : h`<span className="bekle"></span>`}<span className="c-sat"><b className="c-b">${b}</b>${tara > i ? h`<span className="c-s">${s}</span><span className="c-iz"><span className=${"kaynak-e " + ETK[e]}>${e}</span><span className="kaynak">${k}</span></span>` : h`<span className="c-s">Okunuyor…</span>`}</span></div>`)}</div>
      <div className="ornek">“gerçek” = Recla kaydında ölçülmüş (28 Eyl) · “örnek” = gerçek sürümde robot okur · prototip hiçbir siteye bağlanmaz</div>
    </div>`}
    ${adim === 2 && h`<div className="kz-adim" key="2">
      <h1>İşini <em>böyle anladım</em></h1>
      <p className="alt">Yanlış yer varsa kaleme dokun, düzelt. Sen onaylamadan başlamam.</p>
      <div className="anlama">${oz.map(([b, s, e, k], i) => h`<div className="sat" key=${b}><span>${b}</span><div>
        ${duzen === i ? h`<textarea className="c-duzen" value=${s.startsWith("████") ? "" : s} placeholder=${b + " · sen yaz"} autoFocus aria-label=${b + " · düzelt"} onInput=${ev => duzelt(i, ev.target.value)}></textarea>` : h`<span className=${s.startsWith("████") ? "c-yok" : ""}>${s}</span>`}
        <span className="c-iz"><span className=${"kaynak-e " + (ETK[e] || "")}>${e}</span><span className="kaynak">${k}</span></span></div>
        <button className="c-kalem" aria-label=${b + (duzen === i ? " · bitti" : " · düzelt")} aria-pressed=${duzen === i} onClick=${() => { haptik(4); setDuzen(d => d === i ? null : i); }}><${Ik} ad=${duzen === i ? "tik" : "kalem"}/></button></div>`)}</div>
      ${V.bilinen && h`<div className="ders-not">Oyun ve Web3 için MONEY IN dersi yok; yollar [TÜRETİLDİ] (20260929-APP-ABC-SONUC.md §3 · 4). Kayıtta olmayan ████.</div>`}
    </div>`}
    ${adim === 3 && h`<div className="kz-adim" key="3">
      <div className="c-bas"><${Rh} src=${ui.robot} sinif="kz-robot" hal=${yaz < 3 ? "yazar" : "bosta"}/><h1>${yaz < 3 ? "Taslakları yazıyorum" : h`İlk <em>3 taslak</em> hazır`}</h1></div>
      <p className="alt">Hiçbiri gitmedi. Onay'da tek tek bakacaksın.</p>
      ${V.taslak.slice(0, yaz).map(([kime2, kanal, konu, metin], i) => h`<div className="taslak" key=${i} style=${{animation: "fikirGir .5s var(--zipla) both"}}>
        <div className="taslak-ust"><b>${kime2}</b><span className="kanal"><${Ik} ad=${kanal}/>${KANAL[kanal]}</span></div>
        <div className="konu">${konu}</div><div className="govde" style=${{whiteSpace: "pre-line"}}>${metin}</div></div>`)}
    </div>`}
  <//>`;
}
//@@ AKIS
// S8-2 (SONUC S8 · dogrula:gezinme:3[3] · dogrula:dil-her-yer:3[8] · anayasa yasak 1): "Prototip · akış ve renk" tabakası (A/B/C kartları + renk
//   bölümlüsü + başlat düğmesi) kullanıcıdan seçim istiyordu; adreste akış yokken açılışta kendiliğinden de çıkıyordu (akisSor, 900 ms). Tabaka yok.
//   Akış/renk geçişi yalnız şerit anahtarında (Gezin · Senaryo · #FF0033 · palet) ya da derin bağlantıda (#a · #b · #c) (kural 6); sol panelde A/B/C
//   düğmesi yok (deneme 2). /app'in #FF0033 ↔ Mevcut /app anahtarı (renk şeridi · sol panel) S11-2'nin ölçütü, seçim istemez.
//   Daha › "Prototip: akış ve renk" şeridin Gezin haritasını açar (A · B · C ekranları); #a-prototip Daha'ya iner. Ölçüm: tools/kur/tek_app_akis.mjs
const gezinAc = () => { const g = document.querySelector("[data-rc-gezin]"); if (!g) return false; if (g.getAttribute("aria-expanded") !== "true") g.click(); return true; };
// #a-prototip → Daha: satır ekranın ortasına (yalnız o ekranın .kaydir kutusu kayar; gövde ve cihaz overflow:hidden, kaymaz)
const satiraKaydir = ad => setTimeout(() => { const e = [...document.querySelectorAll(".sekme-kok:not([hidden]) .kaydir .satir")].find(x => x.textContent.includes(ad)), k = e && e.closest(".kaydir"); if (!k) return;
  const r = e.getBoundingClientRect(), kr = k.getBoundingClientRect(); k.scrollTop += r.top - kr.top - (kr.height - r.height) / 2; }, 120);
//@@ BITIR
  // B bitti: seçilen örnek fikir yeni iş olur (3 örnek aday + 3 taslak Onay'da · ilk para 2-6 hafta)
  const bBitir = f => {
    const id = "yeni" + Date.now(), t = Date.now();
    VERI[id] = isKur(id, {ad: f.kisaAd, harf: f.kisaAd[0], renk: "#248A3D", tur: f.ad, ozet: f.teklif, kaynak: "", durum: "yeni kuruldu · 1. gün", durumKaynak: "", odeyenKaynak: "", robot: f.robot,
      sistemler: [{id: id + "-s", ad: f.sistem, ozet: f.kime}], yollar: [{id: "yeni-yol", ad: f.para, metin: f.teklif, ders: "[TÜRETİLDİ] örnek fikir · ilk para 2-6 hafta (BM vtt:244-250)", robot: f.robot}],
      sabah: [`${f.ad} kuruldu. Teklif cümlen: “${f.teklif}”`, "Bugün 1. gün. İlk 3 mesaj taslağı Onay'da; sen bakmadan hiçbiri gitmez. İlk para çoğu işte 2-6 hafta sürer; 7 günün hedefi ilk görüşme."]});
    const is = VERI[id]; is.yol = "yeni-yol";
    is.db.musteri.push(...f.aday.map(([ad, tur], i) => ({id: "a" + t + i, ad: ad + " (örnek)", tur, ilce: f.yer + " · örnek aday", asama: 0, sicak: i === 0, yeni: true, sonraki: "İlk mesaj taslağı Onay'da", sohbet: "k0", not: `Neden bu aday: ${f.neden[i]} (örnek).`, kanal: i === 1 ? "wa" : "posta"})));
    is.db.onay.push(...f.aday.map(([ad], i) => ({id: "o" + t + i, kime: ad + " (örnek)", kanal: i === 1 ? "wa" : "posta", saat: "şimdi", konu: f.konu, metin: f.taslak, neden: f.neden[i] + " · örnek"})));
    is.db.gun.hedef = 3; is.db.kurulum[0].tamam = true;
    is.ciktilar.unshift(["7 günlük plan", "Bugün 1. gün · ilk para 2-6 hafta", "takvim"], ["Teklif cümlesi", f.teklif, "kitap"], ["Aday listesi", "3 örnek aday · bugün", "liste"]);
    setIsler(l => [...l, id]); setKarsilama(null); isSec(id, true);
    setTimeout(() => { setSekme("onay"); bildir(`${f.kisaAd} kuruldu · 3 taslak Onay'da`, {yesil: true}); }, 400);
  };
  // C bitti: CryptoHighway (kayıttan) ya da bağlanan yeni iş · özet onaylandı · 3 taslak Onay'da
  const cBitir = ({V, ozet}) => {
    const t = Date.now();
    const taslak = V.taslak.map(([k, kanal, konu, metin], i) => ({id: "oc" + t + i, kime: k, kanal, saat: "şimdi", konu, metin, neden: V.bilinen ? "İşini bağlarken okuduğum kayıttan · cryptohighway.md:4" : "prototip: gerçek tarama yok · örnek"}));
    const kime = (ozet.find(r => r[0] === "Kime") || [])[1] || "";
    if (V.bilinen) {
      const is = VERI.ch; if (kime && !kime.startsWith("████")) is.kime = kime;
      is.db.onay.unshift(...taslak); is.db.gun.hedef = is.db.gun.onay + is.db.onay.length;  // S14: hedef = Onay'daki taslak (0/3 · Onay 3), B'deki gibi
      is.db.sohbet[0] = {...is.db.sohbet[0], onizleme: "İşini bağladık. 3 taslak Onay'da, sonra MONEY IN yolu."};
      is.ciktilar.unshift(["İş özeti · CryptoHighway", "onaylandı · bugün", "kitap"]);
      setIsler(l => l.includes("ch") ? l : [...l, "ch"]); setKarsilama(null); isSec("ch", true);
      setTimeout(() => { setSekme("onay"); bildir("CryptoHighway bağlandı · 3 taslak Onay'da", {yesil: true}); }, 400);
      return;
    }
    const id = "bag" + t;
    VERI[id] = isKur(id, {ad: V.ad, harf: V.ad[0], renk: "#0A84FF", tur: "Bağlanan iş", ozet: "Özet onaylandı · tarama gerçek sürümde", kaynak: "", durum: "bağlandı · tarama ölçülmedi", durumKaynak: "", odeyenKaynak: "", robot: "marketing", sistemler: [{id: id + "-s", ad: V.ad, ozet: "Bağlanan sayfa"}], yollar: GENEL_YOL});
    const is = VERI[id]; is.db.onay.push(...taslak); is.db.gun.hedef = is.db.gun.onay + is.db.onay.length;  // S14: bağlanan yeni işte de hedef = taslak sayısı
    is.db.musteri.push(...taslak.map((o, i) => ({id: "m" + t + i, ad: o.kime, tur: "örnek işletme", ilce: "örnek aday", asama: 0, sicak: false, yeni: true, sonraki: "İlk mesaj taslağı Onay'da", sohbet: "k0", kanal: "posta"})));
    is.ciktilar.unshift(["İş özeti · " + V.ad, "onaylandı · bugün", "kitap"]);
    setIsler(l => [...l, id]); setKarsilama(null); isSec(id, true);
    setTimeout(() => { setSekme("onay"); bildir(`${V.ad} bağlandı · 3 taslak Onay'da`, {yesil: true}); }, 400);
  };
//@@ ONARIM
// ── TEK · ONARIM 1 (şef 1495f1d1 · 29 Eyl) · anayasa S4 · S6 · S14 ──
// S14 (kullanıcı 28 Eyl 07:03 "projemle MONEY IN yapmak istiyorum"): her ekranda iş adı + MONEY IN hedefi (tek satır, iş değişince değişir)
const paraHedef = is => { if (!is || !is.yollar) return "ilk ödeyen müşteri"; const y = is.yol && is.yollar.find(x => x.id === is.yol); return (y ? y.ad : "ilk ödeyen müşteri") + " · şimdi " + (is.odeyen == null ? YOK : is.odeyen) + " ödeyen"; };
const IsBant = ({ad, hedef}) => h`<div className="is-bant" role="note"><b className="is-bant-ad">${ad}</b><span className="is-bant-para"><${Ik} ad="para"/>MONEY IN hedefi: ${hedef}</span></div>`;
// S11-2 (SONUC S11 · dogrula:dil-her-yer:3[2] · kural 6 "ikisi de gösterilir"): /app iç renk anahtarı sol panel görünmezken (telefon 375 ·
//   dar ya da kısa pencere) sahnenin üstünde. Sol paneldeki iki düğmeyle aynı adlar, aynı işlev (paletDegis); prototip denetimi, şeritle aynı dil.
const RenkSerit = ({palet, degis}) => h`<div className="renk-serit" role="group" aria-label="Renk"><span>Renk</span>
  <button aria-pressed=${palet === "ff"} onClick=${() => degis("ff")}><i style=${{background: "#FF0033"}}></i>#FF0033</button>
  <button aria-pressed=${palet === "mevcut"} onClick=${() => degis("mevcut")}><i style=${{background: "#AE1B39"}}></i>Mevcut /app</button></div>`;
// S4 (28 Eyl 06:47, Üç İlke robotu ya da Recla Move robotuna girmek): sistem robotları da seçilir; seçilenin adı çekmecede "Robot" yerine yazar
const SISTEM_ROBOT = {
  reclamove: {ad: "Recla Move", kisa: "RM", renk: "#242423", motor: "recla-move", ozet: "Seni bekliyor. Açılış sözü: oturumu, robotları ve planı canlandırır.", adimlar: []},
  ucilke: {ad: "Üç İlke robotu", kisa: "Üİ", renk: "var(--kirmizi)", motor: "uc-ilke", ozet: "Log · recla.app · MONEY IN.", adimlar: []},
  tip: {ad: "Tip prototipi robotu", kisa: "TP", renk: "#242423", motor: "tip-prototip", ozet: "Ana sayfa · /app", adimlar: []},
  portfoy: {ad: "Portföy portal robotu", kisa: "PP", renk: "#242423", motor: "portal", ozet: "Seni bekliyor · portal kartı", adimlar: []},
  denetci: {ad: "Bağımsız denetçi", kisa: "BD", renk: "#242423", motor: "denetci", ozet: "PR denetimi", adimlar: []}
};
Object.assign(ROBOTLAR, SISTEM_ROBOT);
const OPERASYON_ANAHTAR = {"Recla Move": "reclamove", "Üç İlke robotu": "ucilke", "Tip prototipi robotu": "tip", "Portföy portal robotu": "portfoy", "Bağımsız denetçi": "denetci"};
// S4 (06:35 "Systems / Robots / Tools · Strategic Marketing / AI Automation / Business Mastery") + 22:34 ("select system … Profit Systems gibi")
function SistemlerSayfa() {
  const ui = useUI(); const [sek, setSek] = useState("sistem");
  const ANA = (KAMPUS.kampus || []).filter(k => (KAMPUS.ana || []).includes(k.klasor));
  const robotAnahtar = {"strategic-marketing": "marketing", "ai-automation": "automation", "business-mastery": "business"};
  return h`<${Sayfa} baslik="Sistemler" sol=${h`<${GeriDugme} etiket="Geri"/>`}>
    <div className="icerik" style=${{gap: 16}}>
      <${Bolumlu} secenekler=${[["sistem", "Sistemler"], ["robot", "Robotlar"], ["arac", "Araçlar"]]} deger=${sek} degis=${setSek}/>
      ${sek === "sistem" && h`<div className="grup"><div className="grup-bas"><span>Recla sistemleri</span><span>${ANA.length}</span></div>
        <div className="liste" style=${{"--girinti": "58px"}}>${ANA.map(k => h`<button className="satir" key=${k.klasor} onClick=${() => { haptik(); robotAnahtar[k.klasor] ? ui.robotAc(robotAnahtar[k.klasor]) : ui.tabakaAc(h`<${SistemTabaka}/>`, "Sistem seç"); }}>
          <span className="ikon-kutu" style=${{background: "var(--ikincil, var(--etiket))", color: "var(--ikincil-yazi, var(--bg))"}}><${Ik} ad="sistem"/></span><span className="orta"><span>${k.ad}</span><span className="alt">${k.ders} ders</span></span><${Ik} ad="ok" s="ok"/></button>`)}</div>
        <div className="grup-alt">Kullanıcı 28 Eyl 22:34: select system. Liste Masters/ klasöründen ölçüldü (${KAMPUS.olcum}).</div></div>
      <div className="grup"><div className="grup-bas"><span>${ui.is.ad} sistemleri</span><span>${ui.is.sistemler.length}</span></div>
        <div className="liste">${ui.is.sistemler.map(s => h`<button className="satir" key=${s.id} aria-current=${ui.sistem === s.id ? "true" : undefined} onClick=${() => { haptik(); ui.sistemSec(s.id); }}>
          <span className="ikon-kutu" style=${{background: ui.sistem === s.id ? "var(--kirmizi)" : "var(--gri)"}}><${Ik} ad="sistem"/></span>
          <span className="orta"><span>${s.ad}</span><span className="alt">${s.ozet}</span></span>${ui.sistem === s.id && h`<${Ik} ad="tik" st=${{color: "var(--kirmizi-metin)", width: 22, height: 22, strokeWidth: 2.6}}/>`}</button>`)}</div></div>
      <div className="liste"><button className="satir" onClick=${() => ui.tabakaAc(h`<${YeniSistemTabaka}/>`, "Yeni sistem")} style=${{color: "var(--kirmizi-metin)"}}><${Ik} ad="arti"/><span className="orta"><span>Yeni sistem kur</span></span></button></div>
      <div className="ornek">Sistemler ${ui.is.ad} kaydından (${ui.is.kaynak || "kurulum"})</div>`}
      ${sek === "robot" && h`<div className="grup"><div className="grup-bas"><span>Robotlar</span></div>
        <div className="liste" style=${{"--girinti": "58px"}}>${[...ROBOT_SIRA, ...Object.keys(SISTEM_ROBOT)].map(k => { const x = ROBOTLAR[k]; return h`<button className="satir" key=${k} onClick=${() => { haptik(12); ui.robotSec(k); }}>
          <span className="ikon-kutu" style=${{background: x.renk, fontSize: 13, fontWeight: 700}}>${x.kisa}</span><span className="orta"><span>${x.ad}</span><span className="alt">${x.adimlar.length ? x.adimlar.length + " adım · " + x.motor : x.ozet.split(".")[0]}</span></span>${ui.aktifRobot === k ? h`<${Ik} ad="tik" st=${{color: "var(--kirmizi-metin)", width: 22, height: 22, strokeWidth: 2.6}}/>` : DURUM_IK.bosta}</button>`; })}</div>
        <div className="grup-alt">Dokun: robot seçilir, çekmecede "Robot" yerine adı yazar.</div></div>`}
      ${sek === "arac" && h`<div className="grup"><div className="grup-bas"><span>Araçlar</span><span>${ARACLAR.length}</span></div>
        <div className="liste" style=${{"--girinti": "58px"}}>${ARACLAR.map(([ik, ad, alt, b]) => h`<button className="satir" key=${ad} onClick=${() => ui.acSayfa({tur: "araclar"})}>
          <span className="ikon-kutu" style=${{background: b ? "var(--yesil)" : "var(--gri)"}}><${Ik} ad=${ik}/></span><span className="orta"><span>${ad}</span><span className="alt">${alt}</span></span><${Ik} ad="ok" s="ok"/></button>`)}</div></div>`}
    </div>
  <//>`;
}
// S14 "mevcuttakileri de koru" (06:35): canlı /app müşteri detayının durum çipleri · "Recla'ya sor (bu lead için)" · Mesajlaşma (main app/index.html:7033-7080)
// S14-2 (SONUC S14 · dogrula:app-kullanici:3[10]): işlev canlıyla aynı (origin/main abf058b app/index.html · ölçüm tools/kur/tek_app_esit.mjs):
//   durum çipi (:7141-7171): aynı durum → değişiklik yok · başka durum → "Durum: <etiket>" bildirimi, çip seçili, üstteki durum ve öne çıkan
//   "Recla'ya sor" çipi değişir · kazanıldı → satış tutarı sorusu (boş geçilebilir; tutarla "Satış: N TL · düzenle", :7239-7249)
//   Recla'ya sor (:7266-7295): lead bağlamı + canlıdaki istemin kendisi sohbette gider. Etiketler canlıdaki gibi küçük harf; emoji yerine yalnız metin (S3).
const LEAD_DURUM = [["yeni", "yeni"], ["kuyruk", "kuyruk"], ["ulasildi", "ulaşıldı"], ["cevap", "cevap geldi"], ["gorusuyor", "görüşüyor"], ["randevu", "randevu"], ["kazanildi", "kazanıldı"], ["kayip", "kayıp"]];
const LEAD_ETIKET = Object.fromEntries(LEAD_DURUM);
const ilkDurum = m => m.asama >= 3 ? "gorusuyor" : m.asama >= 2 ? "cevap" : m.asama >= 1 ? "ulasildi" : "yeni";
const tlOku = v => { const c = String(v).trim().replace(/[^\d.,]/g, "").replace(",", "."); const n = c ? parseFloat(c) : NaN; return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const leadBaglam = m => `Lead: "${(m.ad || "lead").replace(/"/g, "'")}" (id ${m.id}, segment ${m.tur || "-"}, ${m.ilce || "-"}, ${m.site ? "site " + m.site : "site yok"}, ${m.tel ? "tel " + m.tel : ""}${m.eposta ? ", " + m.eposta : ""}).`;
// canlı quickPrompts (app/index.html:7268-7279), metin birebir
const SOR_ISTEM = {
  research: c => `${c} Bu lead için derinlemesine araştırma yap: web_search + web_fetch ile websitesini, sosyal medyasını, müşteri yorumlarını incele. Ürün/menü/fiyat seviyesi, müşteri profili, güçlü/zayıf noktalar. Sonuçları kısa rapor halinde özetle.`,
  angle: c => `${c} Bu lead için EN GÜÇLÜ satış açısını bul. Hangi acı noktasına dokunursak satarız? Recla'nın hangi özelliği bu lead için decisive olur? Tek paragrafla net açı + 1 cümlede neden işe yarayacağı.`,
  email: c => `${c} Bu lead için kişiselleştirilmiş ilk mail taslığı hazırla: tanışma değil, doğrudan satışa götüren bir mail. Onay kuyruğuna bırak.`,
  followup: c => `${c} Bu lead'e bir önceki mesaj atıldı ama cevap gelmedi. Yeni açıyla kısa takip mesajı yaz (örnek: önceki mesajda eksik kalan fiyat/özellik/zaman, ya da yeni bir sebep ekle). Onay kuyruğuna bırak.`,
  reply: c => `${c} Bu lead cevap verdi. Konuşma history'ye bak, son cevabına uygun yanıt taslığı çıkar: satışa götüren, soruyu cevaplayan, açık soru ile biten. Onay kuyruğuna bırak.`,
  close: c => `${c} Bu lead görüşmede / randevuda. Şimdi satış kapama zamanı. Kararı netleştirecek mesaj/script yaz: net fiyat, açık çağrı (örn: "yarın ödeme yapabilirsek bugün başlatırım"), kapanış sorusu. Onay kuyruğuna bırak.`,
  postmortem: (c, d) => `${c} Bu lead ${d === "kazanildi" ? "kazanıldı" : "kaybedildi"}. Hangi mesaj/aksiyon işe yaradı (veya çuvalladı)? Genel pipeline'a yansıtılacak çıkarım nedir? Kısa madde halinde analiz, sonraki lead'lere uygulanacak ipuçlarıyla.`,
  risk: c => `${c} Bu lead'in satışa neden uygun OLMAYABILECEĞINI dürüstçe analiz et. Hangi sinyaller risk gösteriyor? Vakit kaybı mı, devam mı?`
};
function MusteriCanli({m, dur, setDur, setSatis}) {
  const ui = useUI();
  // öne çıkan çip durumdan (canlı :7047-7063); kazanıldı/kayıp çipi vurgusuz
  const one = dur === "cevap" ? ["reply", "Cevap önersin", 1] : dur === "gorusuyor" || dur === "randevu" ? ["close", "Kapama mesajı yaz", 1] : dur === "ulasildi" || dur === "kuyruk" ? ["followup", "Takip mesajı yaz", 1] : dur === "kazanildi" || dur === "kayip" ? ["postmortem", "Post-mortem analiz", 0] : ["email", "İlk mail yaz", 1];
  const SOR = [one, ["research", "Araştır"], ["angle", "Satış açısı"], ["risk", "Risk"], ...(one[0] === "email" ? [] : [["email", "Mail"]])];
  const durumSec = k => {
    if (k === dur) return;
    haptik(4); let tl = null;
    if (k === "kazanildi") { const v = window.prompt(`"${m.ad || "Lead"}" kazanıldı. Satış tutarı (TL)?\n(boş geçilirse atlanır, sonra düzenlenebilir)`, ""); if (v !== null && v.trim()) tl = tlOku(v); }
    setDur(k); if (tl) setSatis(tl);
    ui.bildir(`Durum: ${LEAD_ETIKET[k]}${tl ? " · " + tl.toLocaleString("tr-TR") + " TL" : ""}`, {yesil: true});
  };
  const msj = (db.mesaj[m.sohbet] || []).filter(x => x.metin).slice(-3);
  return h`<${React.Fragment}>
    <div className="grup"><div className="grup-bas"><span>Durum</span></div>
      <div className="durum-cipler" role="radiogroup" aria-label="Durum">${LEAD_DURUM.map(([k, a]) => h`<button key=${k} role="radio" aria-checked=${dur === k} className=${"durum-cip" + (dur === k ? " secik" : "")} onClick=${() => durumSec(k)}>${a}</button>`)}</div></div>
    <div className="grup"><div className="grup-bas"><span>Recla'ya sor (bu lead için)</span></div>
      <div className="durum-cipler">${SOR.map(([k, a, sicak]) => h`<button key=${k} className=${"sor-cip" + (sicak ? " one" : "")} onClick=${() => { haptik(6); ui.yeniSohbet(SOR_ISTEM[k](leadBaglam(m), dur)); }}>${a}</button>`)}</div></div>
    <div className="grup"><div className="grup-bas"><span>Mesajlaşma</span><span>${msj.length}</span></div>
      ${msj.length ? h`<div className="liste">${msj.map((x, i) => h`<div className="satir" key=${i}><span className="orta"><span className="alt">${x.kim === "s" ? "Sen" : x.kim === "r" ? "Recla" : m.ad}</span><span style=${{whiteSpace: "normal"}}>${x.metin}</span></span></div>`)}</div>`
        : h`<div className="bos" style=${{padding: "14px 16px"}}><b>Henüz mesajlaşma yok</b><span>Recla ilk mesajı yazar; sen onaylamadan gitmez.</span></div>`}
      <button className="dg sade tam" style=${{marginTop: 8}} onClick=${() => ui.push({tur: "konusma", id: m.sohbet})}><${Ik} ad="mesaj"/>Mesajlaşmayı aç</button></div>
  <//>`;
}
//@@ ESIT
// ── S14-2 · korunan 4 mevcut /app ekranının canlıyla işlev eşitliği (şef 99c107ce · 29 Eyl · SONUC S14 · dogrula:app-kullanici:3[10]) ──
// Canlı /app = origin/main abf058b app/index.html (sha256 293a927e…, https://recla.app/app ile aynı; ölçüm tools/kur/tek_app_esit.mjs).
// Robot kartı: ad · motor · özet · adımlar [ad, alt, komut] canlı RC_ROBOTLAR'ın kendisi (app/index.html:4765-4828, node ile okundu, elle kopya yok).
const CANLI_ROBOT = {"marketing": {"ad": "Strategic Marketing", "motor": "strategic-marketing", "ozet": "Kime, hangi sözle sesleneceğini söyler. Teşhisten lansman okumasına.", "adimlar": [["§0 Taban metrikler", "Teşhisten önce sayı. Kaç satış geliyor, kaç lazım, kaç kişi görüyor.", "strategic-marketing motorunu çalıştır, §0 TABAN METRİKLER bölümünden başla. Sırayla sor: dönem başına kaç satış, kaç tanesine ihtiyacım var, müşteri başı değer, kaç kişi görüyor, kaç kişi aksiyona geçiyor. Cevabım yoksa [ARAŞTIRILMADI] yaz ve nasıl ölçeceğimi söyle."], ["§1 Teşhis", "Asıl problem erişim mi, teklif mi, kanal mı, mesaj mı? Dört dal sırayla elenir.", "strategic-marketing motorunu çalıştır, §1 TEŞHİS bölümünü uygula. Önce DAL 0 (kısıt gerçekten pazarlama mı), sonra DAL A erişim → B teklif → C kanal → D mesaj. Her dalın kanıtını iste, atlama. Çıkışta tek cümlelik asıl problem ver."], ["§2 Avatar", "Tek gerçek kişiye in. Demografik değil psikografik.", "strategic-marketing motorunu çalıştır, §2 AVATAR bölümünü uygula. En iyi müşterimi sor, satın almadan önceki hâlini sor, cümleleri birebir al. Müşterim yoksa soğuk başlangıç dört yolunu kullan ve çıktıyı [HİPOTEZ + TEST] etiketle."], ["§3 Araştırma", "Pazarın kendi kelimeleri. Altı kutu + söylenmeyeni de ara.", "strategic-marketing motorunu çalıştır, §3 ARAŞTIRMA bölümünü uygula. Altı kutuyu doldur. Her kutuda \"beklediğim ama bulamadığım ne\" sorusunu da sor. Etiketsiz cümle yazma."], ["§4 Müşteri görüşmesi", "CIA yöntemi: karar anının dilini çıkarmak.", "strategic-marketing motorunu çalıştır, §4 GÖRÜŞME (CIA Method) bölümünü uygula. Dönüşmüş müşteri ve dönüşmemiş aday için ayrı soru setleri hazırla. Yanlı kaynak uyarısını ve \"kararı ne belirledi\" sorusunu atlama."], ["§5 Plan", "Huni, farkındalık seviyesi, sofistikasyon, üç eşik.", "strategic-marketing motorunu çalıştır, §5 PLAN bölümünü uygula. İş hedefi → huni parçası → beş soru sırasını izle. Farkındalık ve sofistikasyonu ayrı belirle, üç eşiği mevcut/gereken olarak iki sayıyla ver."], ["§6 Metin yaz", "Kanca ailesi seç, adım-tetikleyici zincirini kur.", "strategic-marketing motorunu çalıştır, §6 YAZIM bölümünü uygula. Önce §5 planını iste; yoksa hangi girdinin eksik olduğunu söyle. Kanca kalıbı seçme. Önce aileyi seç ve nedenini yaz."], ["§7 İncele", "Yazdığım metni motorun denetimlerinden geçir.", "strategic-marketing motorunu çalıştır, §7 İNCELEME bölümünü uygula. Metnimi vereceğim. Dört mekanik taramayı ve iç tutarlılık taramasını uygula."], ["§8 Sonuçları oku", "Yayına aldım, sayılar şöyle. Ne anlama geliyor?", "strategic-marketing motorunu çalıştır, §8 LANSMAN VE OKUMA bölümünü uygula. Sayılarımı vereceğim. Sinyal eşiğini hesapla, tek değişken kuralını kontrol et."], ["§9 Müşteri bul", "Sıcak & yerel erişim, erişim hunisi, günlük tavan.", "strategic-marketing motorunu çalıştır, §9 MÜŞTERİ BULMA bölümünü uygula. Erişim hunisinin yedi sütununu kur, günlük mesaj tavanını ve üç temas kuralını uygula. Her satıra tarih koy."]]}, "automation": {"ad": "AI Automation", "motor": "ai-automation-core", "ozet": "Ne satacağını, kime ve nasıl ulaşacağını söyler. Teklif kilidinden karar görüşmesine.", "adimlar": [["§3 Teklifimi kur", "Sekiz adım: tek alıcı → acı → sonuç → mekanizma → sınır → fiyat → kanıt → 15sn kapısı.", "ai-automation-core motorunu çalıştır, §3 TEKLİF MOTORU bölümünü uygula. Sekiz adımı sırayla sor, her adımın kabul kriterini kontrol et. Mekanizma TAM ÜÇ ADIM olacak. Fiyat tabanı işletme maliyeti × 3. Sonunda 15 saniye kapısını uygula."], ["§4 Hedef liste", "Kaynak sırası, uydurma satır yasağı, DNS ve bounce taraması.", "ai-automation-core motorunu çalıştır, §4 HEDEF LİSTE MOTORU bölümünü uygula. Kaynak sırasını izle, her kayda kaynak URL yaz, uydurma e-posta üretme. Kapsama raporu ver."], ["§5 Outreach dizisi", "Email X / Variable Y, cadence, her takip bir öncekinden kısa.", "ai-automation-core motorunu çalıştır, §5 OUTREACH MOTORU bölümünü uygula. Sabit iskeleti ve kişiye özel gözlemi ayır. Doğrulanmamış gözlemle lead atla. İlk mesaj satış istemez."], ["§6 Karar görüşmesi", "13 aşama, üç kabul edilebilir sonuç, sahte ilerleme sinyalleri.", "ai-automation-core motorunu çalıştır, §6 KARAR GÖRÜŞMESİ MOTORU bölümünü uygula. 13 aşamayı sırala, teşhis bitmeden değer çerçevesine geçme. Altı sahte ilerleme sinyalini kontrol et."], ["§8 Ölç ve düzelt", "Hangi sinyal hangi bölüme gider.", "ai-automation-core motorunu çalıştır, §8 ÖLÇÜM ve DÜZELTME bölümünü uygula. Sayılarımı vereceğim. Kaynak sayı vermiyorsa eşik uydurma."], ["§13 Prototip / araç", "Ne inşa edeceğim, hangi araçla, nasıl yayına alırım.", "ai-automation-core motorunu çalıştır, §13 TEKNİK KATMAN bölümünü uygula. Fırsat çerçevesi, araç seçimi ve ajan yönetişimini sırayla değerlendir."]]}, "business": {"ad": "Business Mastery", "motor": "business-mastery-core", "ozet": "Satışın mekaniği: görüşme, itiraz, kapanış. Satış görüşmesinden zor müşteriye.", "adimlar": [["Satış görüşmesi", "Frame, qualifying, milestone, kapanış, high-ticket.", "business-mastery-core motorunu çalıştır, 01-satis-motoru bölümünü uygula. Görüşmem var. Frame kurulumunu, niteleme sorularını ve kapanış adımlarını sırayla ver. Nitelemeden sunuma geçme."], ["İtiraz geldi", "Genel yöntem + çok pahalı · düşüneyim · bilgi gönder.", "business-mastery-core motorunu çalıştır, 01-satis-motoru §11 İTİRAZLAR bölümünü uygula. İtirazı söyleyeceğim. Önce tiplendir, sonra karşılığı ver."], ["Mesajımı denetle", "Gönderim öncesi kontrol listesi + bar testi.", "business-mastery-core motorunu çalıştır, 02-outreach-motoru bölümünün gönderim öncesi kontrol listesini uygula. Mesajımı vereceğim. Maddeleri tek tek işaretle, bar testini uygula."], ["Teklifi karşı konulmaz yap", "Keskin mesaj, kitleyi tanımak, iki adımlı lead üretimi.", "business-mastery-core motorunu çalıştır, 03-pazarlama-motoru bölümünü uygula. Teklifimi vereceğim. Karşı konulmaz teklif ölçütlerini uygula ve ölçülebilir hâle getir."], ["Sınırsız müşteri", "Beş bölümlük sistem + aç pazar bulma + takip.", "business-mastery-core motorunu çalıştır, 04-isletme-motoru bölümünün SINIRSIZ MÜŞTERİ ve AÇ PAZAR kısımlarını uygula. Sektörümü söyleyeceğim."], ["Zor müşteri / sunum", "Çatışma yönetimi, müşteri davranışı, topluluk önünde konuşma.", "business-mastery-core motorunu çalıştır, 05-iletisim-motoru bölümünü uygula. Durumu anlatacağım. Çatışmayı büyütmeden yönet."]]}};
ROBOT_SIRA.forEach(k => Object.assign(ROBOTLAR[k], CANLI_ROBOT[k]));
YOL.kopya = '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V5.8A2.3 2.3 0 0 0 13.2 3.5H5.8A2.3 2.3 0 0 0 3.5 5.8v7.4a2.3 2.3 0 0 0 2.3 2.3h2.7"/>';
// mesaj geri bildirimi: canlı remix yönergeleri (app/index.html:15318-15330), metin birebir; gönderilen yönerge kullanıcı balonu olur
const YENIDEN_SORU = 'Nasıl yeniden yazsın?\nÖrn: "daha resmi", "fiyat ekle", "kısa cümlelerle", "soru ile bitir"';
const YONERGE = {
  yeniden: (yon, ham) => `Bir önceki cevabını şu direktife göre yeniden yaz: ${yon}. (Kısaltma 'kısalt' butonu, agresifleştirme 'agresif' butonu için ayrı). Cevabın ilk satırı: "${String(ham).slice(0, 200).replace(/\n+/g, " ").replace(/"/g, "'")}…"`,
  kisalt: () => "Bir önceki cevabını YARI uzunluğuna kısalt: anlamı koru, ama gereksiz kelimeyi at. Madde işaretiyle 3-4 satıra sığar.",
  satisci: () => 'Bir önceki cevabını daha SATIŞÇI, karar verdirici, doğrudan yaz. Tanışma değil, kapama. "Müsait olduğunda" / "düşünebilirsin" gibi yumuşatmaları çıkar. Net soru veya çağrı ekle.',
  somut: () => 'Bir önceki cevabını somutlaştır: gerçek sayı, gerçek örnek, gerçek isim ekle. "Bazı işletmeler" yerine "Kadıköy\'de X kuaförü"; "yüksek dönüşüm" yerine "%23". Web search ile destekle.'
};
// robot kartı › Kurallar (canlı rcKurallariGoster app/index.html:5586-5631): motor_kurallari satırları, motor eşlemesi canlıdaki gibi.
// Prototip veritabanına bağlı değil: satırlar /prototip/motor-kurallari.json'dan okunur ({kaynak, satirlar:[{engine, section, heading, ozet, tur}]}).
// Dosya yoksa canlının hata dalı basılır ("Kurallar okunamadı."); uydurma kural yazılmaz (eski prototipteki üç örnek satır kalktı).
// deneme 4: dosya tools/kur/kur_motor_kurallari.py ile canlının kendi çağrısından (motor_kurallari(), anon GET, salt okuma) basılır; kaynak etiketi
//   "canlı veritabanından kopya · <an>". Satırda < > canlıdaki gibi silinir (rcKuralSatiri :5596-5603).
const F5_ALICI = __F5_ALICI__;
function f5Alici(t) { if (typeof t !== "string") return t;
  return t.replace(/([Mm])\u00fc\u015fteri([a-z\u00e7\u011f\u0131\u00f6\u015f\u00fc]*)/g, (z, h, e) => e in F5_ALICI ? (h === "M" ? F5_ALICI[e].charAt(0).toLocaleUpperCase("tr-TR") + F5_ALICI[e].slice(1) : F5_ALICI[e]) : z)
    .replace(/M\u00dc\u015eTER\u0130/g, "ALICI"); }
const MOTOR_ESLEME = {marketing: ["marketing"], business: ["business"], automation: ["offer", "list", "outreach", "call", "legal", "frame", "prototype", "swarm", "meta", "delivery", "measure"]};
async function motorKurallari(anahtar) {
  try {
    const r = await fetch("/prototip/motor-kurallari.json", {cache: "no-store"});
    if (!r.ok || !/json/.test(r.headers.get("content-type") || "")) return {hata: `prototip veritabanına bağlı değil (motor-kurallari.json ${r.status})`};
    const d = await r.json(); const izin = MOTOR_ESLEME[anahtar] || [];
    // F5 (kullanıcı 1 Eki "musteri demicez"): veri canlı veritabanının sha256'lı kopyası, dokunulmaz; GÖRÜNTÜDE kelime eşlenir (kurallardaki müşteri =
    //   Recla kullanıcısının alıcısı → alıcı, tools/kur/f5_kelime.json 'alici')
    const es = x => ({...x, heading: f5Alici(x.heading), ozet: f5Alici(x.ozet)});
    return {kurallar: (d.satirlar || []).filter(x => izin.includes(x.engine)).map(es), kaynak: (d.kaynak || "") + " · görüntüde eşlendi (müşteri → alıcı)"};
  } catch (e) { return {hata: String(e.message || e)}; }
}
function KuralPanel({s}) {
  if (!s || s.yukle) return h`<div className="kr-bos">kurallar okunuyor…</div>`;
  if (s.hata) return h`<div className="kr-bos">Kurallar okunamadı.<br/><code>${String(s.hata).slice(0, 90)}</code></div>`;
  const k = s.kurallar || [];
  if (!k.length) return h`<div className="kr-bos">Bu motorda aktif kapı yok.<br/>Motor yüklenmemiş olabilir; uydurma kural gösterilmez.</div>`;
  const kapi = k.filter(x => x.tur === "kapı").length;
  return h`<div className="kr"><div className="kr-ust"><span>${kapi ? kapi + " kapı: geçilmeden ilerlenmez" : k.length + " bölüm: bu motorda kapı yok, sıra var"}</span><span className="kr-kay">${s.kaynak || "anlık dosya"}</span></div>
    <ul className="kr-liste">${k.map((x, i) => h`<li key=${i}><span className=${"kr-tik" + (x.tur === "kapı" ? " kapi" : "")} aria-hidden="true">${x.tur === "kapı" ? "⛔" : "§"}</span><span className="kr-mt"><b>${(x.heading || x.section || "").replace(/[<>]/g, "")}</b><span>${(x.ozet || "").replace(/[<>]/g, "")}</span></span></li>`)}</ul></div>`;
}
//@@ ESIT_GB
// mesaj geri bildirimi (canlı /app remix çubuğu app/index.html:15253-15335 · S14-2): Kopyala (panoya, "Kopyalandı") · beğen/beğenme bir kez
// (düğme işaretli ve kapalı, "Geri bildirim alındı 👍/👎") · Yeniden yönerge sorar · Kısalt · Daha agresif · Somutlaştır: yönerge kullanıcı balonu olur, robot yeniden yazar
function GeriBildirim({metin, onYeni, sade}) {
  const ui = useUI(); const [oy, setOy] = useState({}); const [kop, setKop] = useState(false);
  const ver = v => { if (oy[v]) return; haptik(6); setOy(o => ({...o, [v]: true})); ui.bildir(v === "up" ? "Geri bildirim alındı 👍" : "Geri bildirim alındı 👎", {yesil: true}); };
  const kopyala = async () => { try { await navigator.clipboard.writeText(String(metin)); setKop(true); ui.bildir("Kopyalandı", {yesil: true}); setTimeout(() => setKop(false), 1400); } catch (e) { ui.bildir("Kopyalanamadı"); } };
  const yeniden = () => { const y = window.prompt(YENIDEN_SORU, ""); if (!y || !y.trim()) return; onYeni("yeniden", YONERGE.yeniden(y.trim(), metin)); };
  return h`<div className="gb" role="group" aria-label="Geri bildirim">
    <button aria-label="Kopyala" title="Kopyala" onClick=${kopyala}><${Ik} ad=${kop ? "tik" : "kopya"}/></button>
    <button className=${oy.up ? "secik" : ""} aria-label="İyi" title="Bu cevap iyiydi" aria-pressed=${!!oy.up} disabled=${!!oy.up} onClick=${() => ver("up")}><${Ik} ad="begen"/>${oy.up && h`<${Ik} ad="tik"/>`}</button>
    <button className=${oy.down ? "secik" : ""} aria-label="Kötü" title="Bu cevap zayıftı" aria-pressed=${!!oy.down} disabled=${!!oy.down} onClick=${() => ver("down")}><${Ik} ad="begenme"/>${oy.down && h`<${Ik} ad="tik"/>`}</button>
    ${!sade && h`<span className="ayir"></span>
    <button title="Direktifle yeniden yaz" onClick=${yeniden}><${Ik} ad="yeniden"/>Yeniden</button>
    <button title="Daha kısa, öze in" onClick=${() => onYeni("kisalt", YONERGE.kisalt())}><${Ik} ad="kisalt"/>Kısalt</button>
    <button title="Daha satışçı, karar verdirici" onClick=${() => onYeni("satisci", YONERGE.satisci())}><${Ik} ad="hiz"/>Daha agresif</button>
    <button title="Somut sayı + örnek ekle" onClick=${() => onYeni("somut", YONERGE.somut())}><${Ik} ad="hedef"/>Somutlaştır</button>`}
  </div>`;
}
//@@ ESIT_RB
// robot kartı (canlı rcRobotAc app/index.html:5500-5555 · S14-2): Adımlar / Kurallar sekmesi · Kurallar'a dokununca motor kuralları okunur ·
// adıma dokununca kart kapanır, 260 ms sonra adımın komutu robota gider (canlı rcRobotaGonder; sohbet açılır, komut kullanıcı balonu olur).
// Alttaki not canlının metni birebir (canlıda da not "kutuya gelir" der, kod gönderir: çelişki canlıda, metin değişikliği ayrı iş · kural 11).
// "Bu robotla çalış" canlıda yok: S4 (28 Eyl 06:47 "seçili robot yazacak") için prototipte kalır.
function RobotTabaka({anahtar}) {
  const ui = useUI(); const r = ROBOTLAR[anahtar]; const [sek, setSek] = useState("adim"); const [kur, setKur] = useState(null);
  const aktif = ui.aktifRobot === anahtar;
  const sekDegis = async s => { setSek(s); if (s === "kural") { setKur({yukle: 1}); setKur(await motorKurallari(anahtar)); } };
  const calistir = a => { haptik(10); ui.tabakaKapat(); setTimeout(() => ui.yeniSohbet(a[2] || komutYap(r, a)), 260); };
  return h`<div className="tabaka-ic">
    <div className="rb-gz">ROBOT</div>
    <p className="rb-ozet">${r.ozet}</p>
    <div className="rb-motor"><span>motor · <code>${r.motor}</code></span><span>${r.adimlar.length} adım</span></div>
    <${Bolumlu} secenekler=${[["adim", "Adımlar"], ["kural", "Kurallar"]]} deger=${sek} degis=${sekDegis}/>
    ${sek === "adim" ? h`<div className="liste">${r.adimlar.map(a => h`<button className="adim" key=${a[0]} onClick=${() => calistir(a)}><b>${a[0]}</b><span>${a[1]}</span></button>`)}</div>`
      : h`<${KuralPanel} s=${kur}/>`}
    <div className="rb-not">Adıma dokun → komut yazma kutusuna gelir. <b>Göndermeden önce okursun.</b><br/>Robot kuralları veritabanındaki motordan okur, kod içinden değil.</div>
    <button className=${"dg tam " + (aktif ? "sade" : "birincil")} onClick=${() => { haptik(12); ui.robotSec(anahtar); ui.tabakaKapat(); }}>${aktif ? h`<${Ik} ad="tik"/>Şu an bu robot çalışıyor` : "Bu robotla çalış"}</button>
  </div>`;
}
//@@ ESIT2
// ── S14-2 deneme 2 (şef 99c107ce · 30 Eyl) · doğrulayıcının bulduğu, ölçülmemiş ve gerekçesiz canlı işlevler (esit_bagimsiz · probe_e1b) ──
// Canlı = origin/main abf058b app/index.html (sha256 293a927e, https://recla.app/app ile aynı). Ölçüm: tools/kur/tek_app_esit.mjs (E1.0-E1.dene, E4.kalici).
// (a) ilk arama komutu (rcIlkAramayiKur :3843-3866, renderHome :3910): ana ekran açılınca kutu boşsa işin kaydından komut kurulur, GÖNDERİLMEZ;
//     Gönder'e basınca bu komut gider. Kural birebir: ne satılıyor + kime + nerede → üç kalıp; "ne" yoksa kutu boş kalır.
//     P kaydında: ne = teklif (yoksa işin türü) · kime = icp · nerede = şehir. CryptoHighway kaydında kime ve şehir yok
//     (C akışı "Kime ████ kayıtta yok"): uydurulmaz, kural "ne" kalıbına düşer.
// (b) test modu bandı (:12315-12323): test modu açıkken karşılamada. P'de test modu varsayılan açık (Ayarlar › Test modu); bant metni P'nin Onay bandı.
// (c) "Durum" çipleri (.rc-welcome__core :12753-12767, tıklama :12843): Mail ✓/⚠ · kendi Gemini anahtarı bağlıysa AI · test modu açıksa Test;
//     hangisine dokunulursa Ayarlar açılır. P'de Gmail ve Gemini Araçlar kaydından (ARACLAR), test modu Ayarlar'dan; Ayarlar'daki Mail satırı Araçlar'a götürür.
// (d) "Şunu dene" dört çip (:12818-12832): dokununca yazma kutusu dolar, gönderilmez. Hedef kitlenin kısa adı canlıdaki gibi "·"dan önceki kısım (:12695 · :12430).
// (e) müşteri durumu kaydedilir (canlı :7141-7171 leads.status PATCH; liste :6506 ve yeniden açılan detay aynı kayıttan okur): P'de işin kaydına
//     (db.musteri) yazılır; liste satırındaki durum, detaydaki seçili çip · üst satır · öne çıkan "Recla'ya sor" aynı kayıttan. P veritabanına bağlı
//     değil: sayfa yeniden yüklenince P'nin bütün kaydı (onay · sohbet · müşteri) örnek hâline döner.
//     Aşama çizgisi (P4) durumla birlikte ilerler (yeni/kuyruk → Bulundu … kazanıldı → Kazanıldı; kayıp aşamayı değiştirmez).
const icpKisa = is => String((is && is.icp) || "").split("·")[0].trim();
const ilkArama = is => {
  const ne = String((is && (is.teklif || is.tur)) || "").trim(), kim = String((is && is.icp) || "").trim(), nerede = String((is && is.sehir) || "").trim();
  if (!ne) return "";
  return kim && nerede ? `${nerede} bölgesindeki ${kim} için 20 yeni lead ara. Onlara ${ne} satıyorum.`
    : kim ? `${kim} için 20 yeni lead ara. Onlara ${ne} satıyorum.` : `${ne}. Bu işi alabilecek 20 yeni lead ara.`;
};
const SUNU_DENE = is => [["Bekleyenleri göster", "Bekleyen lead'leri göster"], ["Yeni müşteri adayı ara", icpKisa(is) ? `${icpKisa(is).replace(/"/g, "'")} segmentinde 10 yeni lead ara` : "Yeni lead ara"],
  ["Bugünün özeti", "Bugün ne oldu? Sayıları ve bekleyen işleri özetle."], ["En sıcak 3 adaya e-posta taslağı", "En sıcak 3 lead'e email taslağı çıkar, onaya bırak."]];
const aracBagli = ad => !!(ARACLAR.find(a => a[1] === ad) || [])[3];
const DURUM_ASAMA = {yeni: 0, kuyruk: 0, ulasildi: 1, cevap: 2, gorusuyor: 3, randevu: 3, kazanildi: 4};
YOL.uyari = '<path d="M12 4.2 2.9 19.5h18.2Z"/><path d="M12 10v4.4M12 16.9v.2"/>';
function KarsilaDurum() {
  const ui = useUI(); const mail = aracBagli("Gmail"), ai = aracBagli("Gemini");
  const ayar = () => { haptik(4); ui.acSayfa({tur: "ayarlar", geri: "Recla"}); };
  return h`<div className="cipler kd-durum" role="group" aria-label="Durum"><span className="et">Durum</span>
    <button className=${"cip " + (mail ? "kd-ok" : "kd-uyari")} title="Mail kanalı" onClick=${ayar}><${Ik} ad=${mail ? "tik" : "uyari"}/>Mail</button>
    ${ai && h`<button className="cip kd-ok" title="Kendi Gemini anahtarın bağlı" onClick=${ayar}><${Ik} ad="tik"/>AI</button>`}
    ${ui.ayar.test && h`<button className="cip kd-test" title="Test modu açık: gerçek gönderim yok" onClick=${ayar}><${Ik} ad="kalkan"/>Test</button>`}</div>`;
}
function SunuDene({doldur}) {
  const ui = useUI();
  return h`<div className="kd-dene"><div className="grup-bas"><span>Şunu dene</span></div>
    <div className="cipler kd-cipler">${SUNU_DENE(ui.is).map(([ad, t]) => h`<button key=${ad} className="cip" onClick=${() => { haptik(4); doldur(t); }}>${ad}</button>`)}</div></div>`;
}
//@@ ESIT3
// ── S14-2 deneme 3 (şef 99c107ce · 30 Eyl · kurtarma) · müşteri detayındaki öteki canlı işlevler P'ye (S14 "mevcuttakileri de koru", 28 Eyl 06:35) ──
// Canlı = origin/main abf058b app/index.html renderLeadDetail (sha256 293a927e = https://recla.app/app). Ölçüm: tools/kur/tek_app_esit.mjs E4.skor · E4.harita ·
// E4.ilkmesaj · E4.sil · E4.not (envanter kapısı E0.E4 her canlı düğmeyi ya bir adıma ya bir gerekçeye bağlar).
// (a) skor ✎ (:7023 · :7227-7237): "score N ✎"; N = kayıttaki skor, yoksa 0 (canlı `lead.score ?? 0`, aynı kural). Dokununca "Skor (0-100):" sorulur,
//     sayı değilse "Sayı değil.", değilse 0-100'e kırpılıp kaydedilir ve "Skor: N" bildirimi çıkar.
// (b) Harita (:6948 · :7033): Google Haritalar araması, sorgu = ad + ilçe (canlının kuralı); yeni sekmede açılır.
// (c) "Recla ilk mesajı atsın (onayla & gönder akışı)" (:7085 · :7358-7370): istem birebir, sohbete gider. Canlıda yalnız giden mesaj kaydı yokken çıkar;
//     deneme 4: P'de de öyle (giden = Onay'daki ya da onaylanan taslak + elle eklenen giden mesaj, leadMesaj). Gelen mesaj varken "Recla cevap önersin"
//     (canlı :7080-7082 · :7297-7310, istem birebir).
// (d) "Bu lead'i sil" (:7087 · :7251-7263): onay sorusu birebir; evet → kayıttan çıkar, "<ad> silindi." bildirimi, müşteri listesine döner. Hayır → hiçbir şey.
// (e) Not (:7102-7106 · :7374-7411): yer tutucu birebir; yazınca "● Kaydetmek için bekleniyor…", 2,5 sn sessizlikte ya da odaktan çıkınca sessiz kaydeder;
//     "Notu kaydet" → "Kaydediliyor…" → "✓ Kaydedildi" + "Not kaydedildi." (2 sn sonra düğme eski adına döner). Kayıt işin kaydında (db.musteri, sayfa belleği).
//     Kaydetme P'nin öteki kayıt işleri gibi kısa bekler (api: bekle): canlıda kayıt sürerken düğme kapalıdır.
const skorOku = v => { const n = parseInt(String(v).replace(/[^\d]/g, ""), 10); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null; };
const haritaAdres = m => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((m.ad || "") + (m.ilce ? " " + m.ilce : ""))}`;
function LeadEylem({m, msj}) {
  const ui = useUI(), q = useQueryClient();
  const ad = String(m.ad || "").replace(/"/g, "'"), l = msj || [];
  const ilk = () => { haptik(6); ui.yeniSohbet(`"${ad}" lead'ine ilk açılış mesajını hazırla, onay kuyruğuna bırak.`); };
  const oner = () => { haptik(6); ui.yeniSohbet(`"${ad}" lead'inin son cevabına Recla bir yanıt taslığı çıkarsın, onaya bıraksın.`); };
  const sil = () => {
    const n = m.ad || "bu lead";
    if (!window.confirm(`"${n}" silinsin mi? Mesajlaşma geçmişi de kalkar, geri alınamaz.`)) return;
    haptik(12); db.musteri = (db.musteri || []).filter(y => y.id !== m.id); ui.pop();
    db.onay = (db.onay || []).filter(o => !taslakAit(o, m)); q.invalidateQueries({queryKey: ["onay"]});  // deneme 4: canlı önce müşterinin mesajlarını siler (:7255)
    setTimeout(() => q.setQueryData(["musteri"], o => (o || []).filter(y => y.id !== m.id)), 360); ui.bildir(`${n} silindi.`, {yesil: true});
  };
  return h`<div className="lead-eylem">
    ${l.some(x => x.yon === "in") && h`<button className="dg sade tam lead-oner" onClick=${oner}><${Ik} ad="cevap"/><span>Recla cevap önersin</span></button>`}
    ${!l.some(x => x.yon === "out") && h`<button className="dg sade tam" onClick=${ilk}><${Ik} ad="yaz"/><span>Recla ilk mesajı atsın (onayla & gönder akışı)</span></button>`}
    <button className="dg sade tam lead-sil" onClick=${sil}><${Ik} ad="sil"/><span>Bu lead'i sil</span></button></div>`;
}
function LeadNot({m, kaydet}) {
  const ui = useUI(); const [v, setV] = useState(m.notlar || ""); const [et, setEt] = useState("Notu kaydet"), [mesgul, setM] = useState(false);
  const ilk = useRef((m.notlar || "").trim()), kirli = useRef(false), deger = useRef(m.notlar || ""), zam = useRef(0), don = useRef([]);
  useEffect(() => () => { clearTimeout(zam.current); don.current.forEach(clearTimeout); }, []);
  const kayit = async sessiz => {
    const t = deger.current.trim();
    if (t === ilk.current && !kirli.current) return;
    setM(true); setEt("Kaydediliyor…"); await bekle(120);
    kaydet({notlar: t || null}); setM(false); setEt("✓ Kaydedildi"); kirli.current = false;
    if (!sessiz) ui.bildir("Not kaydedildi.", {yesil: true});
    don.current.push(setTimeout(() => setEt("Notu kaydet"), 2000));  // canlı gibi: önceki geri dönüş sayacı silinmez (:7395)
  };
  const yaz = e => { setV(e.target.value); deger.current = e.target.value; kirli.current = true; setEt("● Kaydetmek için bekleniyor…"); clearTimeout(zam.current); zam.current = setTimeout(() => kayit(true), 2500); };
  const cik = () => { clearTimeout(zam.current); if (kirli.current) kayit(true); };
  return h`<div className="grup lead-not"><div className="grup-bas"><span>Not</span></div>
    <textarea className="lead-not-yaz" rows="3" value=${v} onInput=${yaz} onBlur=${cik} placeholder="Bu lead için not: kim kimdir, ne dedi, ne zaman aranacak…" aria-label="Not"></textarea>
    <button className="dg sade tam" disabled=${mesgul} onClick=${() => kayit(false)}>${et}</button></div>`;
}
//@@ ESIT4
// ── S14-2 deneme 4 (şef 99c107ce · 30 Eyl · tur 1/2) · kurtarma doğrulayıcılarının bulguları (dogrula:S14-2:k:1 · k:2) ──
// Canlı = origin/main app/index.html (sha256 293a927e = https://recla.app/app). Ölçüm: tools/kur/tek_app_esit.mjs (E1M · E4 · E3.kural · E0 envanter).
// (a) müşterisi olan kullanıcıda karşılama (canlı :12324-12380 · :12533-12735, sıra canlıdaki gibi): Gmail kapısı (müşteri var + Gmail bağlı değil;
//     test bandından sonra, Başlangıç adımlarından önce) · "Son 24 saatte Recla" satırı (+ "N onay bekliyor →" Onay'ı açar) · Son 7 gün · 4 aşamalı huni
//     (≥ 3 müşteri) · en sıcak 3 müşteri (cevap geldi · görüşüyor · randevu, skora göre) ya da boş durum ("İlk batch'i hazırla" / "Takip mesajı yazdır",
//     istemler birebir; sıcak müşteri satırı canlıdaki gibi Müşteriler listesini açar, :12967-12973). Sayılar P'nin kaydından: müşteri · Onay taslakları (paket = bir onay) · elle eklenen mesajlar. P kaydı bu oturumda doğar (zamanı
//     olmayan kayıt bugünün). P'de gönderim yok (test modu, hesap/kanal yok): "mesaj gönderildi" sayısı 0 kalır.
//     "Gmail ile bağla": canlıda Google izin akışı; prototipte hesap/izin yok → Araçlar (E1.5 ile aynı).
// (b) müşteri detayında Mesajlaşma = o müşterinin mesajları (canlı renderLeadDetail :6978-7010): Onay'daki taslak "→ Recla · kanal · saat" satırı,
//     onaylanan taslak, elle eklenen mesajlar (gelen "← müşteri"); gün başlığı ve boş durum metni canlıdaki gibi.
// (c) "Mesaj ekle (elle)" (canlı :7108-7120 · :7412-7465): yön · kanal (bağlı kanal yok → yalnız "Otomatik") · metin · Kaydet; boşsa "Boş mesaj kaydedilmez.";
//     gelen → durum cevap geldi, giden + yeni → ulaşıldı; kayıttan sonra yön "Müşteri cevap verdi"ye döner (canlı detayı yeniden kurar).
// (d) Recla notu = canlı "Recla'nın tavsiyesi" (lead.reader_claud_tip, :7027): "Aktar" canlının istemiyle sohbete gönderir (:7214-7226), yenile düğmesi
//     "Recla düşünüyor…" sonra notu yeniden okur (canlı sunucuda yapay zekâya yeniden yazdırır; P'de yapay zekâ yok, not kayıttan).
// (e) × (canlı data-close): detayı kapatır, ana ekran açılır.
// (f) mesaj satırında ⧉ kopyala · ↩ Yanıtla · kapanış işareti (canlı :6993-6996): canlı detayda bu üç düğmenin dinleyicisi yok (dinleyiciler yalnız
//     Onay kuyruğunda, :8491-8532; ölçüldü: dokunuş sonuçsuz). P canlının kuyruk dinleyicisindeki işi yapar; ölü düğme P'ye kopyalanmadı.
//     Kazanıldı'ya geçince son giden mesaj kapanış olur (canlı :7152-7157 won_from_message_id), satırında "Kapanış" yazar.
const GUN_MS = 864e5;
const sonGun = (t, n = 1) => t == null || Date.now() - t < n * GUN_MS;
const saatYaz = t => new Date(t || Date.now()).toLocaleTimeString("tr-TR", {hour: "2-digit", minute: "2-digit"});
const gunYaz = t => { const d = new Date(t || Date.now()); d.setHours(0, 0, 0, 0); const b = new Date(); b.setHours(0, 0, 0, 0); const f = Math.round((b - d) / GUN_MS);
  return f === 0 ? "Bugün" : f === 1 ? "Dün" : f < 7 ? `${f} gün önce` : d.toLocaleDateString("tr-TR", {day: "2-digit", month: "long"}); };
const taslakAit = (o, m) => o.musteri ? o.musteri === m.id : o.kime === m.ad;
function leadMesaj(m) {
  const bekleyen = (db.onay || []).filter(o => taslakAit(o, m)).map(o => ({id: o.id, yon: "out", metin: o.metin, zaman: o.olusma, durum: "drafted"}));
  const onaylanan = Object.values(db.gecmis || {}).filter(g => g.tur === "onay" && taslakAit(g.o, m)).map(g => ({id: g.o.id, yon: "out", metin: g.o.metin, zaman: g.o.olusma, durum: "approved"}));
  return [...bekleyen, ...onaylanan, ...(m.mesajlar || [])].sort((a, b) => (a.zaman || 0) - (b.zaman || 0));
}
const P_DURUM = m => m.durum || ilkDurum(m);
const SICAK_DURUM = ["cevap", "gorusuyor", "randevu"];
function KarsilaMailKapi() {
  const ui = useUI(); const {data: mus} = useMusteriler();
  if (aracBagli("Gmail") || !(mus || []).length) return null;
  return h`<div className="kd-kapi" role="note"><b><${Ik} ad="posta"/>Lead'lerin hazır, göndermek için Gmail'i bağla</b>
    <span>Aramayı ve yazmayı Gmail olmadan yaptım. Sıra <b>göndermeye</b> geldi; onun için Gmail izni gerekiyor. Giden her mesajı yine <b>sen onaylarsın</b> ve mailler <b>senin Sent klasöründe</b> durur.</span>
    <button className="dg birincil kd-kapi-dg" onClick=${() => { haptik(6); ui.acSayfa({tur: "araclar"}); }}>Gmail ile bağla (5 saniye)</button></div>`;
}
function KarsilaOzet() {
  const ui = useUI(); const {data: mus} = useMusteriler(); const {data: onay} = useOnaylar();
  const m = mus || [], o = onay || [], msj = m.flatMap(leadMesaj), yolla = t => { haptik(6); ui.yeniSohbet(t); };
  const bits = [], yeni = m.filter(x => sonGun(x.olusma)).length, taslak = o.filter(x => sonGun(x.olusma)).length, gelen = msj.filter(x => x.yon === "in" && sonGun(x.zaman)).length;
  if (yeni) bits.push(h`<b>${yeni}</b> yeni lead bulundu`); if (taslak) bits.push(h`<b>${taslak}</b> taslak hazırlandı`); if (gelen) bits.push(h`<b>${gelen}</b> cevap geldi`);
  const paket = new Set(o.map(x => x.paket || "p0")).size;
  const o7 = msj.filter(x => x.yon === "out" && sonGun(x.zaman, 7)).length, i7 = msj.filter(x => x.yon === "in" && sonGun(x.zaman, 7)).length, w7 = m.filter(x => P_DURUM(x) === "kazanildi" && sonGun(x.olusma, 7)).length;
  const hafta = []; if (o7) hafta.push(h`<b>${o7}</b> gönderim`); if (i7) hafta.push(h`<b>${i7}</b> cevap`); if (w7) hafta.push(h`<b>${w7}</b> kazanılan`);
  const say = k => m.filter(x => k.includes(P_DURUM(x))).length, top = m.length, yuz = n => top ? Math.max(2, Math.round(n / top * 100)) : 0;
  const ulasildi = say(["ulasildi", "cevap", "gorusuyor", "randevu", "kazanildi", "kayip"]), cevap = say(["cevap", "gorusuyor", "randevu", "kazanildi"]), kazan = say(["kazanildi"]);
  const sicak = m.filter(x => SICAK_DURUM.includes(P_DURUM(x))).sort((a, b) => (b.skor || 0) - (a.skor || 0)).slice(0, 3);
  const bekleyenLead = say(["ulasildi", "kuyruk"]), cevapli = say(SICAK_DURUM);
  const kat = (...x) => x.reduce((a, b, i) => i ? [...a, " · ", b] : [b], []);
  return h`<${React.Fragment}>
    ${bits.length > 0 && h`<div className="kd-24"><${Ik} ad="hiz"/><span>Son 24 saatte Recla: ${kat(...bits)}${paket > 0 && o.length > 0 && h`<span> · <button className="kd-bekleyen" onClick=${() => { haptik(4); ui.git("onay"); }}>${paket} onay bekliyor →</button></span>`}</span></div>`}
    ${hafta.length > 0 && h`<div className="kd-hafta">Son 7 gün · ${kat(...hafta)}</div>`}
    ${top >= 3 && h`<div className="kd-huni" aria-label="Huni">${[["ara", "Bulundu", top], ["posta", "Ulaşıldı", ulasildi], ["sohbet", "Cevap", cevap], ["hedef", "Kazanıldı", kazan]].map(([ik, ad, n], i) => h`<div className="kd-huni-sat" key=${ad}><span className="kd-huni-ad"><${Ik} ad=${ik}/>${ad}</span><span className="kd-huni-bar"><i className=${i === 3 ? "kazan" : ""} style=${{width: (i ? yuz(n) : 100) + "%"}}></i></span><span className="kd-huni-n">${n}</span></div>`)}</div>`}
    ${sicak.length > 0 ? h`<div className="kd-grup-bas">En sıcak ${sicak.length} lead</div><div className="kd-sicak">${sicak.map(x => { const t = x.not ? (x.not.length > 80 ? x.not.slice(0, 77) + "…" : x.not) : "";
        return h`<button className="kd-sicak-satir" key=${x.id} onClick=${() => { haptik(4); ui.musteriListe(); }}><span className="kd-sicak-ad">${x.ad || "-"}</span><span className="kd-sicak-alt">${LEAD_ETIKET[P_DURUM(x)]} · ${x.ilce || "-"}</span><span className="kd-sicak-skor">${x.skor != null ? x.skor : 0}</span>${t && h`<span className="kd-sicak-not">${t}</span>`}</button>`; })}</div>`
      : top >= 3 && cevapli === 0 && bekleyenLead > 0 ? h`<div className="kd-bos">Cevap bekleyen ${bekleyenLead} lead var, henüz sıcak fırsat yok. <button className="kd-takip" onClick=${() => yolla("Ulaşılmış ama cevap gelmemiş lead'ler için kısa takip mesajları yaz. Her birine BİREYSEL açı (önceki mesajda eksik kalan fiyat/özellik/garanti, ya da yeni bir sebep). Onay kuyruğuna bırak.")}>Takip mesajı yazdır →</button></div>`
      : top >= 3 && bekleyenLead === 0 ? h`<div className="kd-bos">Hiç lead'e ulaşılmamış. <button className="kd-batch" onClick=${() => yolla("En sıcak 10 lead'i bul (skor + iletişim bilgisi + segment uyumu) ve her birine ilk açılış mesajı taslığı çıkar. Onay kuyruğuna bırak.")}>İlk batch'i hazırla →</button></div>` : null}
  <//>`;
}
function LeadThread({m, dur, kaydet, msj}) {
  const ui = useUI(); let gun = "";
  const ad = String(m.ad || "lead").replace(/"/g, "'");
  const kopya = async x => { try { await navigator.clipboard.writeText(String(x.metin || "").trim()); ui.bildir("Mesaj panoya kopyalandı", {yesil: true}); } catch (e) { ui.bildir("Kopyalanamadı"); } };
  const yanitla = x => { haptik(6); ui.yeniSohbet(`"${ad}" (id ${m.id}) lead'inin şu inbound mesajına yanıt taslığı çıkar: "${String(x.metin || "").slice(0, 280)}". Bu cevaba uygun, satışa götüren, açık soru ile biten kısa bir mail/mesaj. Onay kuyruğuna bırak.`); };
  const kapanis = x => { kaydet({kapanis: x.id}); ui.bildir("Bu mesaj kapanış olarak işaretlendi", {yesil: true}); };
  if (!msj.length) return h`<div className="bos" style=${{padding: "14px 16px"}}><b>Henüz mesajlaşma yok</b><span>${m.eposta ? "Aşağıdan direkt yaz, ya da 'Recla ilk mesajı atsın' tuşu ile onay kuyruğu üzerinden hazırlat." : "Lead'in email/telefonu yok. Manuel iletişim için bilgiyi gir veya 'Recla ilk mesajı atsın'."}</span></div>`;
  return h`<div className="ld-thread">${msj.map(x => { const g = gunYaz(x.zaman), bas = g !== gun ? h`<div className="ld-gun">${g}</div>` : null; gun = g; const kap = !!m.kapanis && x.id === m.kapanis;
    return h`<${React.Fragment} key=${x.id}>${bas}<div className=${"ld-msg " + (x.yon === "in" ? "gelen" : "giden") + (kap ? " kapanis" : "")}>
      <div className="ld-msg-ust"><span>${x.yon === "in" ? "← müşteri" : "→ Recla"} · ${x.kanal || "kanal"} · ${saatYaz(x.zaman)}${x.yon === "out" && x.durum === "sent" ? h` · <b className="ld-durum"><${Ik} ad="tik"/>gönderildi</b>` : null}${kap ? h` · <b className="ld-kapanis">Kapanış</b>` : null}</span>
        <span className="ld-msg-eylem">${x.yon === "in" ? h`<button className="ld-yanitla" title="Recla bu mesaja yanıt önersin" onClick=${() => yanitla(x)}>↩ Yanıtla</button>` : null}${x.yon === "out" && dur === "kazanildi" && !kap ? h`<button className="ld-kupa" title="Bu mesaj kapanıştı işaretle" aria-label="Bu mesaj kapanıştı işaretle" onClick=${() => kapanis(x)}><${Ik} ad="hedef"/></button>` : null}<button className="ld-kopya" title="İçeriği kopyala" aria-label="İçeriği kopyala" onClick=${() => kopya(x)}><${Ik} ad="kopya"/></button></span></div>
      <div className="ld-msg-govde">${x.metin}</div></div><//>`; })}</div>`;
}
function LeadMesajEkle({m, dur, kaydet}) {
  const [yon, setYon] = useState("in"), [v, setV] = useState(""), [hata, setHata] = useState(null);
  const yer = yon === "in" ? "Müşteri ne yazdı? (Email/WA/IG'den kopyalayabilirsiniz)" : "Ben ne yazdım? (Kendi attığım mesajı log'lamak için)";
  const kaydetM = () => {
    setHata(null); const t = v.trim(); if (!t) { setHata("Boş mesaj kaydedilmez."); return; }
    const x = {id: "e" + Date.now(), yon, kanal: null, metin: t, zaman: Date.now(), durum: yon === "in" ? "delivered" : "sent"};
    const alan = {mesajlar: [...(m.mesajlar || []), x]};
    if (yon === "in") Object.assign(alan, {durum: "cevap", asama: DURUM_ASAMA.cevap}); else if (dur === "yeni") Object.assign(alan, {durum: "ulasildi", asama: DURUM_ASAMA.ulasildi});
    haptik(6); kaydet(alan); setV(""); setYon("in");
  };
  return h`<div className="grup lead-mesaj-ekle"><div className="grup-bas"><span>Mesaj ekle (elle)</span></div>
    <div className="lead-yon" role="group" aria-label="Yön">${[["in", "← Müşteri cevap verdi"], ["out", "→ Ben mesaj attım"]].map(([k, a]) => h`<button key=${k} data-yon=${k} aria-pressed=${yon === k} className=${yon === k ? "secik" : ""} onClick=${() => setYon(k)}>${a}</button>`)}</div>
    <select className="lead-kanal" aria-label="Kanal"><option value="">Kanal: Otomatik (son kullanılan)</option></select>
    <textarea className="lead-mesaj-yaz" rows="3" value=${v} onInput=${e => setV(e.target.value)} placeholder=${yer} aria-label="Eklenecek mesaj"></textarea>
    <button className="dg sade tam lead-mesaj-kaydet" onClick=${kaydetM}>Kaydet</button>
    ${hata && h`<div className="lead-hata" role="alert">${hata}</div>`}</div>`;
}
// Recla notu (canlı tavsiye yuvası :7027 · Aktar :7214-7226 · yenile :7174-7212): not = müşterinin kayıttaki tavsiyesi; P4 geri bildirim çubuğu yerinde kalır
function MusteriNot({m}) {
  const ui = useUI(); const [not, setNot] = useState(m.not || "Bu müşteri için henüz not yok. Sohbette sorarsan yazarım."); const [yz, setYz] = useState(false), [dus, setDus] = useState(false);
  const yeni = async mod => { haptik(6); setYz(true); await bekle(750); setNot(t => DONUSUM[mod](t)); setYz(false); };
  const ad = String(m.ad || "lead").replace(/"/g, "'");
  const aktar = () => { const t = String(not || "").trim(); if (!t) return; haptik(6); ui.yeniSohbet(`"${ad}" (id ${m.id}) için Recla tavsiyesi: "${t}". Bu tavsiyeyi uygula: gerekli tool çağrısını yap (mesaj draft, lead update, vs). Kullanıcıya sonucu bildir.`); };
  const yenile = async () => { if (dus) return; haptik(4); setDus(true); await bekle(700); setNot(m.not || not); setDus(false); };
  return h`<section className="rc-not" aria-live="polite">
    <div className="rc-not-bas"><img src=${ui.robot} alt=""/><b>Recla notu</b>${yz && h`<span className="zaman">Yazıyor…</span>`}</div>
    <p className=${yz || dus ? "yaziyor" : ""}>${dus ? "Recla düşünüyor…" : not}</p>
    ${m.not && !dus && h`<div className="rc-not-eylem"><button className="dg sade rc-not-aktar" title="Recla chat'e aktar" onClick=${aktar}><${Ik} ad="yukari"/>Aktar</button><button className="nav-dugme rc-not-yenile" title="Yenile" aria-label="Yenile" onClick=${yenile}><${Ik} ad="yenile"/></button></div>`}
    <${GeriBildirim} metin=${not} onYeni=${yeni}/>
  </section>`;
}
// (g) deneme 4b · envanter kapısının müşterili hâllerde bulduğu üç canlı öğe (E0.E1.Y · E0.E1.sicak; ölçüm E1M.Y.toplu · E1M.sicak.zil · E1M.Y.zil):
//     · "Onayla & gönder (N)" (canlı #rc-approve :13378-13473): onay bekleyen paket varken; canlıda yazma kutusunun üstünde yüzer (yazının üstüne biner), P'de karşılama cümlesinin altında, akışta (korunan cümleyi örtmesin); soru "N batch onaylansın ve
//       kanal üstünden gönderilsin mi?" (birebir), evet → bekleyenlerin hepsi onaylanır. Canlı sunucuda kanala gönderir (approve-batch); P'de kanal yok,
//       test modu açıkken "test modunda gitmedi" (tek taslak onayıyla aynı söz, useIsle). N canlıdaki gibi paket sayısı.
//     · üst çubuk zili (canlı #rcBellIcon :10674-10713): durumu "cevap geldi" olan müşteri sayısı; dokununca Müşteriler "cevap geldi" süzgeciyle açılır
//       (canlı showCustomersSheet({initialStatusFilter: "replied"})). Süzgeç P listesinde bölümlünün dördüncü seçeneği, yalnız böyle müşteri varken.
//     · "N mesaj paketi onayını bekliyor ›" bandı (canlı #rc-bell) P'ye taşınmadı: aynı iş alt sekme çubuğundaki Onay (rozetli, S4 "Onay"); gerekçe ölçüm aracında.
const MUSTERI_SUZ = {k: null};  // zil → Müşteriler: bir kez uygulanacak süzgeç (MusteriEkrani okur ve siler)
function KarsilaZil() {
  const ui = useUI(); const {data: mus} = useMusteriler();
  const n = (mus || []).filter(x => P_DURUM(x) === "cevap").length;
  if (!n) return null;
  return h`<button className="nav-dugme kd-zil" aria-label="Cevap bekleyen lead'ler" onClick=${() => { haptik(10); MUSTERI_SUZ.k = "cevap"; ui.musteriListe(); }}><${Ik} ad="zil"/><span className="kd-zil-n">${n > 99 ? "99+" : n}</span></button>`;
}
function KarsilaToplu() {
  const ui = useUI(), q = useQueryClient(); const {data: onay} = useOnaylar(); const [is, setIs] = useState(false);
  const o = onay || [], paket = new Set(o.map(x => x.paket || "p0")).size;
  if (!o.length && !is) return null;
  const hepsi = async () => {
    if (is) return;
    if (!window.confirm(`${paket} batch onaylansın ve kanal üstünden gönderilsin mi?`)) return;
    haptik(14); setIs(true); const n = o.length;
    for (const x of o) await api.isle({id: x.id, tur: "onay"});
    await Promise.all([q.invalidateQueries({queryKey: ["onay"]}), q.invalidateQueries({queryKey: ["gun"]}), q.invalidateQueries({queryKey: ["kurulum"]})]);
    setIs(false); await bekle(120);  // günlük hedef bildirimi (BugunKart) önce; onay sonucu en son ve ekranda kalan
    ui.bildir(ui.ayar.test ? `${n} taslak onaylandı · test modunda gitmedi` : `${n} mesaj kanala gitti`, {yesil: true});
  };
  return h`<button className="dg birincil kd-toplu" disabled=${is} onClick=${hepsi}>${is ? `Gönderiliyor (${paket})…` : `Onayla & gönder (${paket})`}</button>`;
}
//@@ ESIT5
// ── S14-2 tur 2 · deneme 2 (şef 99c107ce · 30 Eyl) · doğrulayıcının bulguları (takip uyarısı · satış bilgisi formu) ──
// Canlı = origin/main app/index.html (sha256 293a927e = https://recla.app/app). Ölçüm: tools/kur/tek_app_esit.mjs (E1D · E1M.takip4 · "form" alanı · KAYNAK kapısı).
// (a) Satış bilgisi formu (canlı rcSatisDnaMiniForm :5113-5162, kapı :16489-16499): kullanıcı İLK KEZ mesaj/taslak istediğinde açılır (arama istemez).
//     Yazma niyeti eşleştiricisi canlınınkiyle aynı (rcTrKatla :4937 · rcTrGovde :4948 · rcTrIcerir :4961 · rcTrNiyet :4978 · RC_YAZMA_SOZLUK :5098-5107):
//     "taslak · draft · batch · onaya bırak · onay kuyru…" tek başına; ya da nesne (mail · e-posta · mesaj · ileti · kampanya · yanıt · cevap · dm) + fiil
//     (yaz · çıkar · hazırla · gönder · at). İlk alan şart (en az 8 harf), üçü isteğe bağlı. Kaydedince tutulan mesajla devam edilir; kapatılırsa mesaj gitmez.
//     Kayıt işin kendi kaydına yazılır (is.satisBilgi); P'de sunucu yok. Canlı formun son cümlesi ("Sonra Ayarlar'dan … değiştirebilirsin") taşınmadı: canlı Ayarlar'da
//     bu dört alanı değiştiren yer yok (kaynakta sales_profile yalnız bu formda yazılıyor; ölçüldü), P doğru olmayan cümleyi taşımaz.
// (b) Takip uyarısı (canlı :12652-12655 · :12851-12880): durumu ulaşıldı/kuyruk olan ve 3+ gündür güncellenmemiş müşteri varken, sıcak müşteri / boş durum
//     satırından sonra, "Şunu dene"den önce. Canlı düğme sohbete gitmeden sunucuya yazdırır (owner/followup-now) ve "N takip taslağı onay kuyruğunda." der;
//     P'de sunucu ve yapay zekâ yok: aynı müşterilere örnek takip taslağı (Konusma "Takip yaz" metni) Onay'a konur, bildirim aynı. Aynı müşteriye bekleyen
//     takip taslağı varken yenisi yazılmaz ("0 taslak", canlının drafts_created === 0 dalı). Müşterinin son güncellenme zamanı: kayıtta `guncel`
//     (her kayıt değişiminde; canlı leads.updated_at), yoksa oluşma zamanı.
const trKatla = m => String(m == null ? "" : m).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").toLowerCase();
const TR_YUMUSAMA = {k: "[kg]", p: "[pb]", t: "[dt]"};
const trKacir = x => x.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
const trGovde = k => { const g = trKatla(k); if (g.length < 4) return trKacir(g); const son = g.slice(-1); return TR_YUMUSAMA[son] ? trKacir(g.slice(0, -1)) + TR_YUMUSAMA[son] : trKacir(g); };
const trIcerir = (metin, govdeler) => { const t = trKatla(metin); if (!t) return false; for (const g of govdeler || []) { if (g instanceof RegExp) { if (g.test(t)) return true; continue; } if (new RegExp(trGovde(g)).test(t)) return true; } return false; };
const YAZMA_SOZLUK = {kesin: ["taslak", "draft", "batch", /onaya\s+(birak|dus|gonder|ver)/, /onay\s+kuyru/], nesne: ["mail", /e-?posta/, "mesaj", "ileti", "kampanya", "yanit", "cevap", /\bdm\b/], fiil: ["yaz", "cikar", "hazirla", "gonder", /\bat\b/, /\batalim\b/]};
const yazmaNiyeti = metin => { const t = trKatla(metin); if (!t) return false; if (trIcerir(t, YAZMA_SOZLUK.kesin)) return true; return trIcerir(t, YAZMA_SOZLUK.nesne) && trIcerir(t, YAZMA_SOZLUK.fiil); };
const satisDnaBos = is => !(is && is.satisBilgi && String(is.satisBilgi.usp || "").trim().length >= 8);
const DNA_BASLIK = "Mesajı senin ağzından yazacağım";
const DNA_ALAN = [["usp", ["Rakipten farkın ne? ", "Tek cümle."], "Örn: 48 saatte teslim, memnun kalmazsan ücret yok", true], ["fiyat", ["Fiyat aralığın"], "Örn: Aylık 4.500₺ / Tek seferlik 25.000₺"],
  ["kanit", ["Bir müşteri başarın: ", "somut, sayılı"], "Örn: Bir müşterimiz 3 ayda 30 yeni müşteri aldı"], ["itiraz", ["En sık duyduğun “ama…”"], "Örn: fiyat yüksek / zamanım yok"]];
function SatisDnaTabaka({is, devam}) {
  const ui = useUI(); const [v, setV] = useState({usp: "", fiyat: "", kanit: "", itiraz: ""}), [kayit, setKayit] = useState(false);
  const ilk = useRef();
  useEffect(() => { const t = setTimeout(() => { try { ilk.current && ilk.current.focus({preventScroll: true}); } catch (e) {} }, 520); return () => clearTimeout(t); }, []);
  const kaydet = () => {
    if (kayit || v.usp.trim().length < 8) return; setKayit(true); haptik(8);
    is.satisBilgi = {usp: v.usp.trim(), fiyat: v.fiyat.trim(), kanit: v.kanit.trim(), itiraz: v.itiraz.trim(), zaman: Date.now()};
    ui.tabakaKapat(); setTimeout(() => { try { devam && devam(); } catch (e) {} }, 60);
  };
  return h`<div className="tabaka-ic dna">
    <p className="dna-ozet">Lead'ler hazır. Mesajı yazmadan önce dört şey soruyorum: <b>ilki şart, üçü isteğe bağlı.</b> Bunlar olmadan yazarsan mesaj yapay zeka kokar ve cevap almaz.</p>
    ${DNA_ALAN.map(([k, et, yer, zor], i) => h`<div className="dna-alan" key=${k}><label htmlFor=${"dna-" + k}>${et[0]}${et[1] && h`<b>${et[1]}</b>`}${zor && h` <span className="dna-zor">zorunlu</span>`}</label>
      <input id=${"dna-" + k} ref=${i === 0 ? ilk : null} data-dna=${k} type="text" autoComplete="off" placeholder=${yer} value=${v[k]} onInput=${e => { const d = e.target.value; setV(x => ({...x, [k]: d})); }}
        onKeyDown=${e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); kaydet(); } }}/></div>`)}
    <button className="dg birincil tam dna-kaydet" disabled=${kayit || v.usp.trim().length < 8} onClick=${kaydet}>${kayit ? "Kaydediliyor…" : "Kaydet ve yazmaya başla"}</button>
  </div>`;
}
const takipZaman = m => m.guncel != null ? m.guncel : m.olusma;
const TAKIP_METIN = is => `Merhaba, geçen hafta ${is.ad} için yazmıştım. 15 dakikalık bir görüşme için bu hafta hangi gün uygun?`;
function KarsilaTakip() {
  const ui = useUI(), q = useQueryClient(); const {data: mus} = useMusteriler(); const [yaziyor, setYaziyor] = useState(false);
  const bayat = (mus || []).filter(x => ["ulasildi", "kuyruk"].includes(P_DURUM(x)) && takipZaman(x) != null && Date.now() - takipZaman(x) >= 3 * GUN_MS).slice(0, 20);
  if (!bayat.length) return null;
  const yazdir = async () => {
    if (yaziyor) return; haptik(8); setYaziyor(true); await bekle(900);
    const t = Date.now(), bekleyen = new Set((db.onay || []).filter(o => o.takip).map(o => o.musteri)), yeni = bayat.filter(m => !bekleyen.has(m.id));
    for (const [i, m] of yeni.entries()) await api.taslakEkle({id: "o" + (t + i), kime: m.ad, musteri: m.id, paket: "p" + t, olusma: t, takip: true, kanal: m.kanal || "posta", saat: "şimdi", konu: "Kısa takip", metin: TAKIP_METIN(ui.is), neden: "3+ gündür cevap yok · örnek"});
    await Promise.all([q.invalidateQueries({queryKey: ["onay"]}), q.invalidateQueries({queryKey: ["gun"]})]);
    setYaziyor(false); ui.bildir(yeni.length ? `${yeni.length} takip taslağı onay kuyruğunda.` : "0 taslak", {yesil: yeni.length > 0});
  };
  return h`<button className="kd-takipuyari" disabled=${yaziyor} onClick=${yazdir}>${yaziyor ? "Recla taslakları yazıyor… (10-30 sn)" : h`<${Ik} ad="yeniden"/><span><b>${bayat.length}</b> lead 3+ gündür cevapsız, Recla şimdi takip taslakları yazsın →</span>`}</button>`;
}

//@@ ESIT6
// ── S14-2 tur 3 (prototip robotu · 1 Eki · fiş 20261001-0615) · doğrulayıcı 1'in bulgusu: robot mesajındaki proaktif düğme kartı ve soru listesi ──
// Canlı = origin/main app/index.html (sha256 293a927e = https://recla.app/app): rcInjectProactiveChips :3573-3682 (her robot cevabı bitince :16723,
//   eski sohbet açılınca :3430) · soru listesi extractQuestionsFromText · updateTasklistForBubble :15404 · renderTasklistInner :15433 ·
//   bindTasklistClicks :15450 · advanceLatestTasklist :15473 (kullanıcı gönderince :16530). Desenler ve sıra BİREBİR; düğme yazıları canlınınki
//   (emoji yok: P'de simge dili, S3). Eylem: fill → aynı istem sohbete gider · approvals → Onay sekmesi · customers → Müşteriler sekmesi ·
//   settings / settings-demo → Ayarlar · systems → Sistemler (P'de alt kart değil itilen sayfa/sekme, P4 gezinme dili).
// Bilerek fark: canlıda seçili sorunun kutusu sonsuz nabız atar (.rc-task.is-current .rc-task__box animation:rcTaskPulse infinite) → P'de durağan
//   vurgu (anayasa kural 12 "sahte canlılık, sonsuz animasyon yok" · S5-1).
const PRO_ONAY1 = /[a-zçğıöşü]+(ay[ıi]m|ey[ıi]m|al[ıi]m|el[ıi]m|y[ıi]m|tay[ıi]m|teyim)\s+m[ıiuü]\??/i;
const PRO_ONAY2 = /(atay[ıia]y[ıi]m|atayım|atalım|göndereyim|gönderelim|gönder[ıie]?y?i?m|onaylar mısın|onayl[ıia]yor musun|tamam mı|hazır mı|onay bekliyorum|onayını|hemen (atıyorum|gönderiyorum)|bas (yeter|geçer)|onay (gerek|şart)|onayla[mr]?\s*mı|çıkartayım|çekeyim|hazırlayayım|yapayım|edeyim|deneyeyim|deneyim|kurayım|tasarlayayım|açayım|başlatayım|bulayım)/i;
function proaktifEylem(raw0) {
  const raw = String(raw0 || "").trim(); if (!raw || raw.length < 6) return [];
  const a = [];
  if (PRO_ONAY1.test(raw) || PRO_ONAY2.test(raw)) { a.push({ad: "Evet, başla", tur: "ana", fill: "evet, başla"}); a.push({ad: "Revize", tur: "ikinci", fill: "revize: "}); a.push({ad: "İptal", tur: "ucuncu", fill: "iptal"}); }
  const foundLeads = /\b\d+\s*lead\b|\blead\s+(buldu[mn]?|hazır|bulundu)|draft\s+(hazır|oluşturdum|yazdım)/i.test(raw);
  const queueReady = /onay\s*kuyruğ|kuyru[ğg]un|bekleyen\s+(batch|mail|draft|taslak)|taslak(lar)?\s+hazır|kuyrukta hazır/i.test(raw);
  if ((foundLeads || queueReady) && !a.some(x => x.sheet === "approvals")) a.push({ad: "Sen Onayla: aç", tur: "ana", sheet: "approvals"});
  if (foundLeads && !a.some(x => x.sheet === "customers")) a.push({ad: "Müşterileri Gör", tur: "ikinci", sheet: "customers"});
  if (/sistemler menüsü|sistemler ekranı|hazır şablon|hazır niş|niş şablon|preset|fizyoterapist|diş klinik|mali müşavir|emlakçı|düğün organizatör|tavukçu kasap|niş seç/i.test(raw) && !a.some(x => x.sheet === "systems")) a.push({ad: "Hazır Niş Şablonları", tur: "ikinci", sheet: "systems"});
  if (/gmail\s+(bağla|kur|yok)|mail\s+kanal[ıi]\s+(yok|kur|bağla|bağlı değil)|kanal\s+bağl|mail kanal[ıi] eks/i.test(raw)) a.push({ad: "Gmail Bağla (Ayarlar)", tur: "ana", sheet: "settings"});
  if (/sandbox|test\s+modu\s*(aç|başlat|kur)?/i.test(raw)) a.push({ad: "Test Modunu Aç", tur: "ikinci", sheet: "settings-demo"});
  if (a.length === 0 && /api\s+kaynak|hunter|gemini key|brave key|google places key/i.test(raw)) a.push({ad: "API Kaynaklarım", tur: "ikinci", sheet: "settings"});
  if (a.length === 0 && /\bayarlar\b|\bayarlardan\b|kurulum/i.test(raw)) a.push({ad: "Ayarları Aç", tur: "ucuncu", sheet: "settings"});
  return a;
}
function soruCikar(src) {  // canlı extractQuestionsFromText birebir
  if (!src) return []; const out = [];
  for (const raw of String(src).split("\n")) { const line = raw.trim(); const m = line.match(/^(?:\d+[.)]|[-*])\s+(.+\?)\s*$/); if (m) out.push(m[1].trim().replace(/\*\*/g, "").replace(/\*/g, "").slice(0, 220)); }
  return out;
}
const soruHal = (m, metin) => { const qs = soruCikar(metin != null ? metin : m.metin);  // tur 5: akan cevapta görünen kısımdan (canlı updateTasklistForBubble her parçada)
  if (qs.length < 3) return null; if (!m.soru) m.soru = {durum: qs.map(() => "bekliyor"), secili: -1};
  else if (m.soru.durum.length !== qs.length) m.soru.durum = qs.map(() => "bekliyor");  // soru sayısı değişince işaretler sıfırlanır (canlı getTasklistState :15376-15384), seçim kalır (tasklistCurrent :15417)
  return {qs, st: m.soru}; };
// kullanıcı gönderince (canlı advanceLatestTasklist): en yeni, bekleyen sorusu olan listede seçili soru (yoksa ilk bekleyen) tamam olur, seçim silinir
const soruIlerlet = liste => { for (let i = liste.length - 1; i >= 0; i--) { const m = liste[i]; if (m.kim !== "r" || !m.metin) continue; const x = soruHal(m); if (!x) continue;
  const st = x.st; if (!st.durum.some(d => d !== "tamam")) continue;
  if (st.secili >= 0 && st.secili < st.durum.length && st.durum[st.secili] !== "tamam") st.durum[st.secili] = "tamam"; else { const k = st.durum.findIndex(d => d !== "tamam"); if (k !== -1) st.durum[k] = "tamam"; }
  st.secili = -1; return true; } return false; };
function RobotEk({m, gonder, akan}) {
  const ui = useUI(); const [, yenile] = useState(0); const [kapali, setKapali] = useState(false);
  const x = (akan != null ? akan : m.metin) ? soruHal(m, akan) : null, eylem = akan == null && m.metin ? proaktifEylem(m.metin) : [];  // düğme kartı canlıda yalnız bitişte (done :16716)
  if (!x && !eylem.length) return null;
  const bas = e => { haptik(4); setKapali(true);
    if (e.fill) { setTimeout(() => gonder(e.fill), 60); return; }
    if (e.sheet === "approvals") ui.git("onay"); else if (e.sheet === "customers") ui.git("musteri");
    else if (e.sheet === "systems") ui.acSayfa({tur: "sistemler"}); else ui.acSayfa({tur: "ayarlar", geri: "Recla"}); };
  const soruBas = i => { const st = x.st; haptik(3); if (st.durum[i] === "tamam") { st.durum[i] = "bekliyor"; if (st.secili === i) st.secili = -1; } else st.secili = i; yenile(n => n + 1); };
  return h`<div className="robot-ek">
    ${x && h`<div className="soru-liste" data-sig=${x.qs.join("|")}><div className="soru-bas"><span>Recla'nın soruları · serbest seç</span><span className="soru-say">${x.st.durum.filter(d => d === "tamam").length}/${x.qs.length}</span></div>
      ${x.qs.map((q, i) => { const tamam = x.st.durum[i] === "tamam", su = i === x.st.secili && !tamam;
        return h`<button key=${i} type="button" className=${"soru" + (tamam ? " tamam" : su ? " secili" : "")} data-soru=${i} title=${tamam ? "Tıkla → cevaplanmadı işaretle" : "Tıkla → bu soruyu cevaplayacağım"} onClick=${() => soruBas(i)}><span className="soru-kutu">${tamam ? "✓" : ""}</span><span className="soru-yazi">${q}</span></button>`; })}</div>`}
    ${eylem.length > 0 && h`<div className=${"pk-kart" + (kapali ? " kapali" : "")}>${eylem.map(e => h`<button key=${e.ad} type="button" className=${"pk pk-" + e.tur} disabled=${kapali} onClick=${() => bas(e)}>${e.ad}</button>`)}</div>`}
  </div>`;
}

// ── tur 3 · doğrulayıcı A: robot balonu markdown (canlı appendBubble :15246 content.innerHTML = rcRenderMarkdown(text)) — bağlantı, kalın, eğik,
//   başlık, liste, satır içi kod, kod bloğu + "⧉ Kopyala" (canlı dinleyici :15201-15212: panoya kod, düğme 1,5 sn "✓ Kopyalandı"), [Görsel: URL].
  function mdHtml(src) {  // canlı rcRenderMarkdown :15503-15576 birebir (betikle alındı)
    if (!src) return '';
    const escHtml = (s) => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    // Code blocks (```lang\n...```) önce — içerdiklerini escape edip <pre> sar
    const codeBlocks = [];
    src = src.replace(/```(\w+)?\n?([\s\S]*?)```/g, (_, lang, code) => {
      codeBlocks.push(`<pre class="rc-md-pre"><button class="rc-md-pre-copy" data-copy-code type="button">⧉ Kopyala</button><code>${escHtml(code)}</code></pre>`);
      return ` CB${codeBlocks.length - 1} `;
    });
    // Inline code (`...`) — aynı koruma
    const inlineCodes = [];
    src = src.replace(/`([^`\n]+)`/g, (_, code) => {
      inlineCodes.push(`<code class="rc-md-code">${escHtml(code)}</code>`);
      return ` IC${inlineCodes.length - 1} `;
    });
    // Şimdi ana metin escape
    let out = escHtml(src);
    // Headings: ### Title / ## Title / # Title (line start)
    out = out.replace(/^###\s+(.+)$/gm, '<h3 class="rc-md-h3">$1</h3>');
    out = out.replace(/^##\s+(.+)$/gm, '<h2 class="rc-md-h2">$1</h2>');
    out = out.replace(/^#\s+(.+)$/gm, '<h1 class="rc-md-h1">$1</h1>');
    // Bold + italic
    out = out.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
    out = out.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<i>$1</i>');
    // [Görsel: URL] → inline thumbnail (Recla cevabında görsel
    // referansı varsa render et)
    out = out.replace(/\[Görsel:\s*(https?:[^\s\]]+)\]/g, (_, url) => {
      return `<a class="rc-md-img" href="${url}" target="_blank" rel="noopener noreferrer"><img src="${url}" alt="" loading="lazy" /></a>`;
    });
    // Links [text](url) — url'yi de escape ettik (escHtml zaten yaptı)
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, txt, url) => {
      // Sadece http(s)/mailto: izinli
      const ok = /^(https?:|mailto:)/i.test(url);
      return ok ? `<a class="rc-md-a" href="${url}" target="_blank" rel="noopener noreferrer">${txt}</a>` : txt;
    });
    // Çıplak URL → otomatik link (href="..." içindekileri atla)
    out = out.replace(/(\bhttps?:\/\/[^\s<>"'()]+[^\s<>"'().,!?;:])/g, (url, _, offset, src) => {
      const before = src.slice(Math.max(0, offset - 8), offset);
      if (/href="$/.test(before) || /src="$/.test(before)) return url;
      return `<a class="rc-md-a" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
    });
    // Lists: blok bazlı işle
    const lines = out.split('\n');
    const result = [];
    let inUL = false, inOL = false;
    for (const line of lines) {
      const ulMatch = line.match(/^\s*[-*]\s+(.+)$/);
      const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
      if (ulMatch) {
        if (!inUL) { result.push('<ul class="rc-md-ul">'); inUL = true; }
        if (inOL) { result.push('</ol>'); inOL = false; }
        result.push(`<li>${ulMatch[1]}</li>`);
      } else if (olMatch) {
        if (!inOL) { result.push('<ol class="rc-md-ol">'); inOL = true; }
        if (inUL) { result.push('</ul>'); inUL = false; }
        result.push(`<li>${olMatch[1]}</li>`);
      } else {
        if (inUL) { result.push('</ul>'); inUL = false; }
        if (inOL) { result.push('</ol>'); inOL = false; }
        result.push(line);
      }
    }
    if (inUL) result.push('</ul>');
    if (inOL) result.push('</ol>');
    out = result.join('\n');
    // Code block & inline code'ları geri yerleştir
    out = out.replace(/ CB(\d+) /g, (_, i) => codeBlocks[+i]);
    out = out.replace(/ IC(\d+) /g, (_, i) => inlineCodes[+i]);
    // Çift newline → paragraf değil, sadece <br> bırak (chat bubble compact)
    out = out.replace(/\n\n+/g, '<br><br>').replace(/\n/g, '<br>');
    // Marka kelimelerini gold ile sar (escape edilmiş HTML üzerine son adım).
    // (canlıdaki rcBrandHtml marka sarmalayıcısı P'de yok: E3 KURAL_MARKA gerekçesi)
    return out;
  }
async function mdKodKopyala(e) { const b = e.target.closest && e.target.closest("[data-copy-code]"); if (!b) return; e.stopPropagation();
  const code = ((b.closest("pre") || {}).querySelector ? b.closest("pre").querySelector("code") : null); const t = code ? code.textContent : ""; if (!t) return;
  try { await navigator.clipboard.writeText(t); const o = b.textContent; b.textContent = "✓ Kopyalandı"; setTimeout(() => { b.textContent = o; }, 1500); } catch (x) {} }
//@@ ESIT7
// ── S14-2 tur 5 (prototip robotu · 1 Eki · fiş 20261001-1745) · tur 4 doğrulayıcı A+B: robot ÇALIŞIRKEN canlının yaptığı her şey ──
// Canlı = origin/main app/index.html (sha256 293a927e = https://recla.app/app). Bu parçadaki her davranış canlı satırından:
//   ilerleme paneli appendProgressPanel :15737-15869 (✻ evre … (süre · token) · İptal · çubuk · araç satırları ▰/✗ · 5'ten çok satırda alt sayaç) ·
//   ensure/drop :15957-15970 · SSE thinking_start / tool_use_start / tool_result :16663-16694 · başarıda "Plan hazır" (… · tamam) 600 ms + 350 ms sönme ·
//   İptal → "İptal ediliyor…" → AbortError → robot balonu "İptal edildi. İstenirse yeniden başlatılabilir." :15763-15784 · :16754-16757 ·
//   meşgulken gönderilen her mesaj kuyruğa (send :16465-16473; DNA kapısından ve geçmişten önce) · renderQueue :16377-16415 (başlık · ↺ Şimdiki işi iptal et ·
//   düzenle → yazma kutusuna alır · ×) · bitişte kuyruk notu :16786-16812 (⏳ N mesajın kuyrukta bekliyor · Sıradakini gönder · Hepsini sil; otomatik gönderim YOK) ·
//   meşgulken yazma kutusu açık, ipucu "Recla çalışıyor… mesaj yaz, sıraya girer", gönder düğmesi kapalı (Enter kuyruğa atar) :16518-16521 · :16541-16542 ·
//   cevap metni parça parça akar (SSE text :16641-16661): balon açılırken en alta iner (appendBubble :15359), sonraki parçalarda kullanıcı yukarıdaysa
//   (alttan > 80 px) inmez, "↓ Yeni mesaj" çıkar; dokununca en alta iner, alta inince kaybolur (:15187-15218) ·
//   / komutları SLASH_COMMANDS :16851-16901 · @ müşteri seçici :16903-16958 (200 ms bekleme · "Aranıyor…" · en çok 8 · ad içerir, harf duyarsız · son güncellenen önce) ·
//   ↑ ↓ geçmiş :16821-16849 · :16996-17011 (en çok 50; boş kutuda ya da imleç başta ↑).
// Bilerek fark (gerekçe SONUC S14-2): canlıda ✻ dönme, çubuk parıltısı ve canlı satır nabzı sonsuz animasyon → P'de durağan (anayasa kural 12 · S5-1);
//   evre/süre/çubuk canlıdaki gibi zamanla değişir (200 ms sayaç, 4 sn evre). Geçmiş ve kuyruk P'de oturum içinde (P'de kalıcı kayıt yok).
const ARAC_ETIKET = {  // canlı RC_TOOL_TASK :15692-15711 birebir; emoji yok (P simge dili, S3)
  web_search: "Pazar taranıyor", code_execution: "Sayılar tartılıyor", bash_code_execution: "Hesap yapılıyor",
  recla_search_leads: "Lead aranıyor (Google Places)", recla_get_leads: "Lead havuzu çekiliyor", recla_get_lead_detail: "Lead detayı inceleniyor",
  recla_enrich_emails: "Hunter ile mail bulunuyor", recla_verify_email: "Mail doğrulanıyor (Hunter)", recla_web_search: "Brave Search ile araştırılıyor",
  recla_draft_reply: "Mesaj demleniyor", recla_send_email: "Tek mail gönderiliyor", recla_send_batch: "Mail draft batch hazırlanıyor",
  recla_send_reply: "Cevap taslığı hazırlanıyor", recla_approve_batch: "Onay işleniyor", recla_get_pending: "Onay kuyruğu okunuyor",
  recla_mark_lead: "Lead durumu güncelleniyor", recla_update_owner: "Profil güncelleniyor", recla_get_stats: "Sayaçlar getiriliyor"};
const aracEtiket = ad => ARAC_ETIKET[ad] || (ad ? `${ad} çalışıyor` : "Araç çalışıyor");  // canlı _rcLabelForTool :15733
const EVRE_PLAN = ["Aiming leads", "Hedef belirleniyor", "Sektör inceleniyor", "Pazar tartılıyor", "Kanal stratejisi kuruluyor", "Mesaj tonu seçiliyor", "Fiyat aralığı hesaplanıyor", "Plan örgütleniyor"];
const EVRE_KESIF = ["Bilgi toplanıyor", "Discovery turu", "Maliyet/marj soruluyor", "Hedef segment netleştiriliyor", "Rekabet ölçülüyor", "Avantaj analiz ediliyor"];
const sureYaz = s => s < 60 ? s.toFixed(1) + "s" : `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s`;  // canlı _rcFmtElapsed :15864
const IPTAL = {iptal: true};
const olcKat = () => Math.max(1, +(window.__olcumKat || 1));  // ölçüm kancası: süreleri uzatır (tek_app_esit.mjs E5); kullanıcı yüzeyi yok
const olcAkis = () => Math.max(1, +(window.__olcumAkis || olcKat()));  // ölçüm kancası: yalnız metin akışını yavaşlatır (E5.asagi)
// tek iş (canlıda tek akış: busy · _reclaActiveAbort): bütün sohbetler ve iki yazma kutusu aynı işi ve aynı kuyruğu görür
const IS = {mesgul: false, aktif: null, paneller: [], kuyruk: [], kuyrukSira: 1, dinle: new Set(), kaydir: {}, yakin: {}};
const isYay = () => IS.dinle.forEach(f => f());
function useIs() { const [, y] = useState(0); useEffect(() => { const f = () => y(n => n + 1); IS.dinle.add(f); return () => IS.dinle.delete(f); }, []); return IS; }
const isBekle = (a, ms) => new Promise((ok, red) => { if (a.iptal) { red(IPTAL); return; }
  const z = setTimeout(() => { a.kes = null; ok(); }, azHareket ? Math.min(ms, 60) : ms * olcKat()); a.kes = () => { clearTimeout(z); a.kes = null; red(IPTAL); }; });
// panel: thinking_start ya da tool_use_start ilk geldiğinde açılır (ensureProgressPanel). Keşif evreleri canlıda yalnız hedef kitle boşken (:15961); o hâlde canlı
//   ana ekranı açmaz, "Üç satır, sonra arıyorum" formu çıkar (E1O.kapi). P'nin açık ana ekranı canlının dolu hâline karşılık → plan evreleri (EVRE_KESIF sözlükte kalır).
function panelAc(a, yer) {
  if (a.panel && !a.panel.bitti) return a.panel;
  const p = {id: "p" + Date.now() + Math.random(), sohbet: a.sohbet, yer, bas: Date.now(), r: Math.floor(Math.random() * 8), kesif: false, gorev: [], canli: null, token: 0, faz: null, bitti: null, kapan: false, iptalEdiliyor: false};
  p.evreler = p.kesif ? EVRE_KESIF : EVRE_PLAN; p.faz = "Düşünüyor…"; p.r = p.r % p.evreler.length;
  a.panel = p; IS.paneller.push(p);
  p.zaman = setInterval(() => { if (p.bitti) { clearInterval(p.zaman); return; } isYay(); }, 200);  // canlı tick 200 ms
  // bağımsız denetim 1 Eki bulgu 11 (kural 12): evre yazısı olay olmadan 4 sn'de bir sabit listeden dönüyordu (canlı EVRE_PLAN döngüsü). P'de evre yalnız olayla
  //   değişir: düşünme başlangıcı "Düşünüyor…", araç olayı aracın adı (gorevEkle). Süre sayacı gerçek geçen süre (200 ms tik, iş bitince durur).
  isYay(); return p;
}
function panelDus(a, basari) {  // dropProgressPanel(success): _collapse
  const p = a.panel; a.panel = null; if (!p || p.bitti) return;
  p.bitti = basari ? "tamam" : "dustu"; p.son = Date.now(); clearInterval(p.zaman); clearInterval(p.evreZaman);
  if (basari) p.faz = "Tamamlandı";  // bulgu 11: canlı her işte "Plan hazır" yazar (aday aramada da); P işin adını uydurmaz
  isYay();
  setTimeout(() => { p.kapan = true; isYay(); setTimeout(() => { IS.paneller = IS.paneller.filter(x => x !== p); isYay(); }, 350); }, basari ? 600 : 0);
}
const gorevEkle = (p, id, etiket) => { if (p.gorev.some(g => g.id === id)) { p.canli = id; p.faz = etiket + "…"; return; } p.gorev.push({id, etiket, hal: "canli"}); p.canli = id; p.faz = etiket + "…"; isYay(); };
const gorevBit = (p, id, hata) => { const g = p.gorev.find(x => x.id === id); if (!g) return; g.hal = hata ? "hata" : "tamam"; if (p.canli === id) p.canli = null; isYay(); };
function isIptal() {  // panel İptal · kuyruk "↺ Şimdiki işi iptal et": ac.abort()
  const a = IS.aktif; if (!a) return false; a.iptal = true; if (a.kes) a.kes(); return true;
}
// iş: canlı send() try/catch/finally :16547-16812. fn(a) içindeki her bekleme isBekle'dir (İptal'de IPTAL fırlatır).
async function isCalis(sohbet, isAnahtar, fn, cikis) {
  const a = {sohbet, is: isAnahtar, kes: null, iptal: false, panel: null, zincir: Promise.resolve()};
  IS.aktif = a; IS.mesgul = true; IPU.metin = "Recla çalışıyor… mesaj yaz, sıraya girer"; isYay();
  try { await fn(a); await a.zincir; if (a.iptal) throw IPTAL; panelDus(a, true); }
  catch (e) { panelDus(a, false); if (e !== IPTAL) throw e; await bekle(0); cikis.robot("İptal edildi. İstenirse yeniden başlatılabilir."); }
  finally {
    if (IS.aktif === a) IS.aktif = null; IS.mesgul = !!IS.aktif; isYay();
    if (IS.kuyruk.length > 0) cikis.not();  // canlı :16786-16812: kuyruk varsa not; kendiliğinden gönderim yok
  }
}
// cevap metni parça parça (canlı SSE text delta): her parça token sayacını artırır; kullanıcı aşağıdaysa iner, yukarıdaysa "↓ Yeni mesaj".
// "Aşağıda mı" parça eklenmeden ÖNCE okunur, karar parça çizildikten sonra uygulanır (canlıda parça birkaç harf, büyüme 80 px eşiğinin altında kalır;
//   P'nin parçası metnin onda biri: önce okumak canlının kullanıcıya görünen davranışını verir).
const cizilince = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
async function metinAkit(a, m, yenile) {
  const n = m.metin.length, adim = Math.max(4, Math.ceil(n / 10));
  if (azHareket) return;
  m.akis = 0; yenile();
  while (m.akis < n) {
    if (a.iptal) { m.metin = m.metin.slice(0, m.akis); delete m.akis; yenile(); return; }
    await new Promise(r => setTimeout(r, 30 * olcAkis()));
    const y = IS.yakin[a.sohbet] ? IS.yakin[a.sohbet]() : true;
    m.akis = Math.min(n, m.akis + adim); if (a.panel) a.panel.token += Math.ceil(adim / 4); yenile();
    await cizilince(); const f = IS.kaydir[a.sohbet]; if (f) f(y);
  }
  delete m.akis; yenile();
}
function IsPaneli({p}) {
  const t = ((p.son || Date.now()) - p.bas) / 1000;
  // bulgu 11 (kural 12): çubuk geçen süreden hesaplanıyordu (%2,8 → bitişte %100 sıçrama), token metin uzunluğundan türetiliyordu. P: çubuk yalnız biten olaylardan
  //   (biten araç / (araç + 1)), bitişte dolar; token yazılmaz (gerçek sayaç yok). Süre gerçek.
  const yuzde = p.bitti === "tamam" ? 100 : p.gorev.length ? (p.gorev.filter(g => g.hal !== "canli").length / (p.gorev.length + 1)) * 100 : 0;
  const meta = p.bitti === "tamam" ? `(${sureYaz(t)} · tamam)` : `(${sureYaz(t)})`;
  const canli = p.gorev.filter(g => g.hal === "canli").length, tamam = p.gorev.filter(g => g.hal === "tamam").length, hata = p.gorev.filter(g => g.hal === "hata").length;
  const iptal = () => { haptik(6); p.iptalEdiliyor = true; p.faz = isIptal() ? "İptal ediliyor…" : "İptal: bağlantı yok, sayfayı yenileyin"; isYay(); };
  return h`<div className=${"is-panel" + (p.kapan ? " kapaniyor" : "")} data-mod=${p.kesif ? "discovery" : "plan"} role="status">
    <div className="is-panel-ust"><span className="is-yildiz" aria-hidden="true">✻</span><span className="is-evre">${p.faz}</span><span className="is-sure">${meta}</span>
      <button type="button" className="is-iptal" aria-label="İptal et" disabled=${p.iptalEdiliyor || !!p.bitti} onClick=${iptal}>İptal</button></div>
    <div className="is-cubuk"><i style=${{width: yuzde.toFixed(1) + "%"}}></i></div>
    <div className="is-gorevler">${p.gorev.map(g => h`<div key=${g.id} className=${"is-gorev " + g.hal}><span className="is-isaret">${g.hal === "hata" ? "✗" : "▰"}</span><span className="is-gorev-ad">${g.etiket}</span></div>`)}</div>
    ${p.gorev.length > 5 && h`<div className="is-alt">… ${canli} çalışıyor, ${tamam} tamam${hata ? ", " + hata + " hata" : ""}</div>`}
  </div>`;
}
// kuyruk (canlı renderQueue :16377-16415): yazma kutusunun üstünde; başlık büyük harf (canlı text-transform)
function Kuyruk({duzenle}) {
  const is = useIs(); if (!is.kuyruk.length) return null;
  const kirp = t => (t || "").slice(0, 60) + ((t || "").length > 60 ? "…" : "");
  return h`<div className="kuyruk" role="region" aria-label="Sıradaki mesajlar">
    <div className="kuyruk-bas"><span>Sırada ${is.kuyruk.length} mesaj · iş bitince “Sıradakini gönder” ile gider</span>
      ${is.mesgul && h`<button type="button" className="kuyruk-atla" title="Şimdiki işi iptal et, sıradakine geç" onClick=${() => { haptik(4); isIptal(); }}>↺ Şimdiki işi iptal et</button>`}</div>
    <div className="kuyruk-ogeler">${is.kuyruk.map(m => h`<div key=${m.id} className="kuyruk-oge">
      <button type="button" className="kuyruk-duzenle" title="Düzenle (composer'a alır)" onClick=${() => { const i = is.kuyruk.findIndex(x => x.id === m.id); if (i === -1) return; const x = is.kuyruk.splice(i, 1)[0]; isYay(); duzenle(x.text); }}>${kirp(m.text)}</button>
      <button type="button" className="kuyruk-sil" aria-label="Sil" onClick=${() => { const i = is.kuyruk.findIndex(x => x.id === m.id); if (i !== -1) is.kuyruk.splice(i, 1); isYay(); }}>×</button></div>`)}</div>
  </div>`;
}
const kuyrugaAt = t => { if (!t.trim()) return; IS.kuyruk.push({id: IS.kuyrukSira++, text: t.trim()}); isYay(); };
// bitişteki kuyruk notu (canlı :16794-16811; DOM'da, kayda yazılmaz). Eski not da çalışır: Sıradakini gönder → ilkini çıkarır, notu kaldırır, gönderir.
function KuyrukNotu({m, gonder, kaldir}) {
  useIs();
  return h`<div className="m r kuyruk-not"><span className="yer-av"></span><div className="balon">⏳ ${m.n} mesajın kuyrukta bekliyor. <button type="button" className="kn-gonder" onClick=${() => { const x = IS.kuyruk.shift(); isYay(); kaldir(); if (x) gonder(x.text); }}>Sıradakini gönder</button> <button type="button" className="kn-sil" onClick=${() => { IS.kuyruk.length = 0; isYay(); kaldir(); }}>Hepsini sil</button></div></div>`;
}
// yazma kutusu ipucu (canlı :15143-15187 · tek yazma kutusu; P'de iki kutu aynı durumu paylaşır): açılıştan 1,5 sn sonra döner (:15187); boş ve boştayken
//   7 sn'de bir sıradaki ipucu, onay bekleyen paket varsa yalnız o (chooseIdleHint :15159); kullanıcı yazınca durur, kendisi silince baştan (:15180-15183);
//   iş başlarken "Recla çalışıyor…", bitince bir kez baştan (:16784; dönüş yeniden başlamaz); robot seçilince o anlık robot cümlesi (rcRobotSec :4853-4855).
//   Canlıda sahip kaydı yüklenince bir kez "Recla'ya yaz..." basılır (:3911-3913; 1,5 sn'lik dönüşle yarışır): P'de yükleme yok; ölçüm ilk değeri karşılaştırmaz.
const IPUCU_ILK = "Ne yapalım? Örn: Kadıköy'deki kuaförleri bul";
const IPUCU = ["Recla ile konuş", "Yeni segment ara: '[şehir] [ICP'in] 50 lead'", "Görsel at: ürün fotoğrafımı analiz et", "Bugünü özetle: sayılar + bekleyen işler", "Sıcak lead'lere takip mesajı yaz", "Plan'ı revize et: WhatsApp yerine Instagram", "Lead'lerin websitelerini araştır + skor ver", "Recla'nın haftalık raporunu göster", "En sıcak 3 lead'e bireysel mail", "Yeni şehre genişle: 'Bursa [ICP'in] 30'", "Mesaj şablonunu daha agresif yap", "Cevap gelen lead'lere yanıt taslakla"];
const IPU = {metin: IPUCU_ILK, idx: -1, zaman: null, deger: "", basladi: false, ezen: null};
// canlıda "Recla'ya sor" ve benzerleri ana ekrana döner (showScreen home → :3911-3913 "Recla'ya yaz..."), sonra kutudan gönderir; meşgulse bu yazı
//   "Recla çalışıyor…" üstünde kalır, iş bitince dönüş ezer. P: IPU.ezen (yeniSohbet meşgulken), iş başlarken ve bitince silinir.
// tur 5 · doğrulayıcı A 6. tur: canlıda ipucu tek değer, SON YAZAN kazanır: gönderim "Recla çalışıyor…" yazar (:16527), robot seçimi (:4853-4855) ve ana ekrana dönüş
//   (:3911) meşgulken de üstüne yazar; dönüş yalnız boşta ve kutu boşken (:15169), iş bitince bir kez baştan (:16784).
const ipuGoster = () => IPU.metin;
const ipuSec = () => { const paket = new Set((db.onay || []).map(o => o.paket || "p0")).size; if (paket > 0) return `${paket} batch onayda, 'Onay kuyruğunu aç' diyebilirsiniz`; IPU.idx = (IPU.idx + 1) % IPUCU.length; return IPUCU[IPU.idx]; };
const ipuDondur = sifirla => { if (IS.mesgul || IPU.deger) return; if (sifirla) IPU.idx = -1; IPU.metin = ipuSec(); isYay(); };
const ipuBaslat = () => { clearInterval(IPU.zaman); ipuDondur(true); IPU.zaman = setInterval(() => ipuDondur(false), 7000); };
const ipuGirdi = v => { IPU.deger = v; if (v && IPU.zaman) { clearInterval(IPU.zaman); IPU.zaman = null; } else if (!v && !IPU.zaman) ipuBaslat(); };  // yalnız kullanıcının yazması (onInput)
function useIpucu(yazi) {
  const is = useIs(), ui = useUI();
  useEffect(() => { IPU.deger = yazi; }, [yazi]);
  useEffect(() => { if (IPU.basladi) return; IPU.basladi = true; setTimeout(ipuBaslat, 1500); }, []);
  const m = useRef(is.mesgul); useEffect(() => { if (m.current && !is.mesgul) ipuDondur(true); m.current = is.mesgul; });
  const r = useRef(ui.aktifRobot); useEffect(() => { if (r.current !== ui.aktifRobot) { IPU.metin = ui.aktifRobot ? ROBOTLAR[ui.aktifRobot].ad + " çalışıyor. Ne sormak istersin?" : "Recla'ya yaz..."; isYay(); } r.current = ui.aktifRobot; });
  return IPU.metin;
}
// geçmiş (canlı _reclaPushHistory :16841-16849): gönderilen mesaj (kuyruğa atılan değil), ardışık aynı tekrar edilmez, en çok 50
const GECMIS = {liste: [], imlec: 0, taslak: ""};
const gecmisEkle = t0 => { const t = (t0 || "").trim(); if (!t) return; if (GECMIS.liste[GECMIS.liste.length - 1] === t) { GECMIS.imlec = GECMIS.liste.length; return; } GECMIS.liste.push(t); if (GECMIS.liste.length > 50) GECMIS.liste = GECMIS.liste.slice(-50); GECMIS.imlec = GECMIS.liste.length; };
const SLASH = [  // canlı SLASH_COMMANDS :16851-16860 birebir (emoji yok)
  {cmd: "/lead", label: "Lead ara", prompt: "Kadıköy'de [SEGMENT] segmentinde 20 yeni lead ara. Websitesi + telefonu olanları önceliklendir."},
  {cmd: "/brief", label: "Bugünü özetle", prompt: "Bugünün özetini ver: dün vs bugün gönderim sayısı, gelen cevap, bekleyen batch, en sıcak lead. Sayılarla, kısa madde."},
  {cmd: "/hot", label: "Sıcaklara mail", prompt: "En sıcak 3 lead'i bul (cevap verdi / yüksek skor / kısa zaman önce ulaşıldı). Her birine bireysel mail taslığı çıkar, onay kuyruğuna bırak."},
  {cmd: "/follow", label: "Takip yaz", prompt: "Cevapsız bekleyen lead'ler için kısa takip mesajları yaz: selam tekrarı değil, yeni açı. Onay kuyruğuna bırak."},
  {cmd: "/revise", label: "Plan revize", prompt: "Planda hangi noktayı değiştirmek istediğimi söyleyeceğim, sonra revize et + kaydet. Hazırsan 'hangi noktayı?' diye sor."},
  {cmd: "/research", label: "Lead araştır", prompt: "Belirteceğim lead için web_search + web_fetch ile derinlemesine araştırma yap: websitesini aç, sosyal medyayı incele, fiyat seviyesini bul. Hangi lead?"},
  {cmd: "/team", label: "Agentic team kur", prompt: "Bu iş için Agentic Team kur. 4-6 lazer focus tag (TEK KELIME, MAX 10 KARAKTER), her tag için 1 cümle ne araştıracak. Otomatik mod, düzeltmek istersem söylerim."},
  {cmd: "/cancel", label: "Mevcut işi iptal", prompt: "Şu an çalıştığın işi iptal et, yeni komuta hazırla."}];
const P2C_DURUM = {yeni: "discovered", kuyruk: "queued", ulasildi: "reached", cevap: "replied", gorusuyor: "in_conversation", randevu: "booked", kazanildi: "won", kayip: "lost"};  // canlı leads.status değeri (seçicide ham yazılır)
// iki yazma kutusunun ortak eki: / komutları · @ müşteri · ↑ ↓ geçmiş. tus(e) true dönerse olay tüketildi.
// Bağımsız denetim 1 Eki bulgu 9: @ seçimi kutuya iç kimliği basıyordu ('"Ad" (id y2179…)'); kutuda yalnız @Ad görünür, gönderilen metin canlıdaki gibi
//   '"Ad" (id …)' (acik(): robot kaydı kimlikle bulur). Esc açık menüyü (eşleşme yokken de) kapatır ve olayı tüketir; genel Esc sohbetten çıkarmaz.
const ANIS = new Map();
function useYazimEk(yazi, setYazi, taRef) {
  const [pal, setPal] = useState(null);  // {tur: "slash"|"mention", liste, i, yukleniyor, bos, bas}
  const zaman = useRef(0);
  const koy = (v, pos) => { setYazi(v); setTimeout(() => { const e = taRef.current; if (!e) return; e.style.height = "auto"; e.style.height = Math.min(120, e.scrollHeight) + "px"; e.focus(); const k = pos == null ? v.length : pos; try { e.setSelectionRange(k, k); } catch (x) {} }, 0); };
  const slashAc = (q, i0) => { const term = trKatla(q || ""); const l = SLASH.filter(c => !term || trKatla(c.cmd).includes(term) || trKatla(c.label).includes(term));  /* canlı rcTrKatla :4934 */ if (!l.length) { setPal(null); return; } setPal({tur: "slash", liste: l, i: i0 != null && i0 < l.length ? i0 : 0}); };
  const mentionAc = (q, bas, i0) => { setPal({tur: "mention", liste: [], i: 0, yukleniyor: true, bas});
    clearTimeout(zaman.current); zaman.current = setTimeout(() => { const t = String(q).toLowerCase(); const l = (db.musteri || []).filter(m => String(m.ad || "").toLowerCase().includes(t))  /* canlı ilike %q% */.sort((x, y) => (y.guncel || y.olusma || 0) - (x.guncel || x.olusma || 0)).slice(0, 8);
      setPal({tur: "mention", liste: l, i: i0 != null && i0 < l.length ? i0 : 0, bos: !l.length, bas}); }, 200); };
  const sec = (p, i) => { const x = p.liste[i]; if (!x) return; if (p.tur === "slash") { setPal(null); koy(x.prompt); return; }
    const e = taRef.current, imlec = e ? e.selectionStart : yazi.length, once = yazi.slice(0, p.bas), sonra = yazi.slice(imlec), gor = `@${x.ad || "?"}`, ek = gor + " "; ANIS.set(gor, `"${x.ad || "?"}" (id ${x.id})`);
    setPal(null); koy(once + ek + sonra, once.length + ek.length); };
  const yazildi = e => { const v = e.target.value;
    if (v.startsWith("/") && !v.includes(" ") && !v.includes("\n")) { slashAc(v); return; }
    const imlec = e.target.selectionStart, m = v.slice(0, imlec).match(/(^|\s)@([^\s@]{0,30})$/);
    if (m) mentionAc(m[2], imlec - m[2].length - 1); else if (pal) setPal(null); };
  const tus = e => {
    if (pal && e.key === "Escape") { e.preventDefault(); setPal(null); return true; }
    if (pal && pal.liste.length) { const n = pal.liste.length;
      if (e.key === "ArrowDown") { e.preventDefault(); const i = (pal.i + 1) % n; pal.tur === "slash" ? slashAc(yazi, i) : setPal({...pal, i}); return true; }
      if (e.key === "ArrowUp") { e.preventDefault(); const i = (pal.i - 1 + n) % n; pal.tur === "slash" ? slashAc(yazi, i) : setPal({...pal, i}); return true; }
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sec(pal, pal.i); return true; }
      if (e.key === "Escape") { e.preventDefault(); setPal(null); return true; } }
    if (e.key === "Enter") return false;
    const ta = e.target, G = GECMIS;
    if (e.key === "ArrowUp" && (ta.value === "" || ta.selectionStart === 0) && G.liste.length > 0) { e.preventDefault(); if (G.imlec === G.liste.length) G.taslak = ta.value; G.imlec = Math.max(0, G.imlec - 1); koy(G.liste[G.imlec]); return true; }
    if (e.key === "ArrowDown" && G.imlec < G.liste.length) { e.preventDefault(); G.imlec = Math.min(G.liste.length, G.imlec + 1); koy(G.imlec === G.liste.length ? G.taslak : G.liste[G.imlec]); return true; }
    return false; };
  const palet = pal && h`<div className="yk-palet" role="listbox" aria-label=${pal.tur === "slash" ? "Komutlar" : "Lead seç"}>
    ${pal.yukleniyor ? h`<div className="yk-bos">Aranıyor…</div>` : pal.bos ? h`<div className="yk-bos">Eşleşen lead yok</div>`
      : pal.liste.map((x, i) => h`<button key=${i} type="button" className=${"yk-satir" + (i === pal.i ? " secili" : "")} data-yk=${pal.tur} onMouseDown=${e => { e.preventDefault(); sec(pal, i); }}>
        <span className="yk-cmd">${pal.tur === "slash" ? x.cmd : x.ad || "?"}</span><span className="yk-etiket">${pal.tur === "slash" ? x.label : `${x.tur || "-"} · ${x.ilce || "-"} · ${LEAD_ETIKET[x.durum || ilkDurum(x)] || ""}`}</span></button>`)}</div>`;
  const acik = t => [...ANIS.keys()].sort((a, b) => b.length - a.length).reduce((v, k) => v.split(k).join(ANIS.get(k)), String(t || ""));
  return {yazildi, tus, palet, acik, kapat: () => setPal(null)};
}

// ── tur 5 · doğrulayıcı B 5. tur: başlangıç kartı (canlı rcBaslangicKarti :5236-5380 · rcRobotSecimHtml :4857-4874). Girişli kullanıcıda akış boşken (Yeni sohbet
//   :17696-17702 sonrası) akışta: robot seçili değilse ROBOT SEÇ (3 robot), seçiliyse ÇALIŞAN ROBOT (değiştir · özet · motor · N adım · kuralları gör/gizle ·
//   Nereden başlayalım? adımları · HIZ çizelgesi). Seçim/değiştir canlıda rcRobotSec (bildirim yok, ipucu robot cümlesi / "Recla'ya yaz..."). Adıma dokununca
//   komut gönderilir (rcRobotaGonder :5372). Çizelge P'de kayıt olmadığı için canlının boş hâli (rcCizelgeGoster :5715-5719); uyum şeridi sunucu cevabı
//   olmadan çıkmaz (rcUyumSeridiGoster :5774-5786; P'de sunucu yok). Akışa başka bir şey girince kart kalkar (:5240-5244 → P: sohbette kullanıcı mesajı yokken).
function BaslangicKarti({gonder}) {
  const ui = useUI(); const [kur, setKur] = useState(null); const k = ui.aktifRobot;
  if (!k) return h`<div className="bas-kart" data-bas="sec"><div className="bas-gz">ROBOT SEÇ</div><div className="bas-baslik">Hangi motorla çalışacağız?</div>
    <div className="bas-sec">${ROBOT_SIRA.map(a => { const r = ROBOTLAR[a]; return h`<button key=${a} type="button" className="bas-sec-kart" data-bas-sec=${a} onClick=${() => { haptik(12); setKur(null); ui.robotSecKart(a); }}>
      <span className="bas-ad">${r.ad}</span><span className="bas-ozet">${r.ozet}</span><span className="bas-alt"><code>${r.motor}</code><i>${r.adimlar.length} adım</i></span></button>`; })}</div>
    <p className="bas-not">Seçtiğin robot bu sohbeti yönetir: kuralları onun motorundan okur. İstediğin an değiştirirsin, değiştirince yeni sohbet açılır.</p></div>`;
  const r = ROBOTLAR[k];
  const kural = async () => { if (kur) { setKur(null); return; } setKur({yukle: 1}); setKur(await motorKurallari(k)); };
  return h`<div className="bas-kart" data-bas="aktif"><div className="bas-gz">ÇALIŞAN ROBOT</div>
    <div className="bas-akt"><div className="bas-akt-ust"><span className="bas-ad">${r.ad}</span><button type="button" className="bas-degis" onClick=${() => { haptik(6); setKur(null); ui.robotSecKart(null); }}>değiştir</button></div>
      <p className="bas-ozet">${r.ozet}</p><div className="bas-kaynak">motor · <code>${r.motor}</code><span>${r.adimlar.length} adım</span></div>
      <button type="button" className="bas-kural" onClick=${kural}>${kur ? "kuralları gizle" : "Bu robotun kurallarını gör"}</button>
      ${kur && h`<div className="bas-kurallar"><${KuralPanel} s=${kur}/></div>`}</div>
    <div className="bas-baslik">Nereden başlayalım?</div>
    <div className="bas-adimlar">${r.adimlar.map((a, i) => h`<button key=${i} type="button" className="bas-adim" data-bas-adim=${i} onClick=${() => { haptik(10); gonder(a[2] || komutYap(r, a)); }}><span className="bas-adimad">${a[0]}</span><span className="bas-adimalt">${a[1]}</span></button>`)}</div>
    <p className="bas-not">Adıma dokun, robot çalışır. Ya da aşağıya kendi cümleni yaz.</p>
    <div className="bas-gz alt">HIZ</div><${Cizelge}/></div>`;
}
// HIZ çizelgesi (tur 5 · doğrulayıcı B 7. tur): canlı zaman_cizelgesi (supabase 0069/0070) P'nin kendi kaydından: her müşteri (leads.created_at) saat başına
//   "Liste çıktı" (ayrıntı ilçe ya da segment), her Onay paketi (batches awaiting_approval, paketin ilk taslağının anı) "Taslak onaya düştü"; Avrupa/İstanbul saati,
//   Bugün · Dün · "GG Ay"; en yeni önce, en çok 60. Ret (channel_suppressions) P'de yok: o satır doğmaz. Görünüm canlı rcCizelgeGoster :5701-5760 ·
//   rcCizelgeSatiri :5689-5699 · son_hareket ("Bugün hareket yok. Son hareket: …"). Satır yoksa canlının boş hâli; kurgu satır yok.
const CZ_IM = {lead: "◇", taslak: "◈", gonderim: "→", onay: "✓", cevap: "←", ret: "×"};
const AY_TR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const istGun = t => new Date(t).toLocaleDateString("en-CA", {timeZone: "Europe/Istanbul"});
const istSaat = t => new Date(t).toLocaleTimeString("tr-TR", {timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hour12: false});
const istEtiket = t => { const g = istGun(t), b = istGun(Date.now()), d = istGun(Date.now() - 864e5); if (g === b) return "Bugün"; if (g === d) return "Dün"; const [, ay, gun] = g.split("-"); return gun + " " + AY_TR[+ay - 1]; };
function cizelgeSatir(test) {
  const simdi = Date.now(), sb = t => Math.floor(t / 36e5) * 36e5, ham = new Map();
  const ekle = (an, tur, baslik, ayr) => { const k = an + "|" + tur; const x = ham.get(k) || {an, tur, baslik, adet: 0, ayr: new Set()}; x.adet++; if (ayr) x.ayr.add(ayr); ham.set(k, x); };
  for (const m of db.musteri || []) ekle(sb(m.olusma || simdi), "lead", "Liste çıktı", m.ilce || m.tur);
  // 8. tur (A + B): onaylanan paket de sayılır (batches 'sent'; test modunda sunucu onayı mesajları 'sent' yapar, index.ts :5956-5984) ve her onaylanan taslak
  //   "Mesaj gitti" olur (messages out sent, anı taslağın anı); müşteri detayında elle kaydedilen gelen mesaj "Cevap geldi" (in), giden "Mesaj gitti" (out sent :7447-7455).
  const onaylanan = Object.values(db.gecmis || {}).filter(g => g.tur === "onay").map(g => g.o);
  const pk = new Map(); for (const o of [...(db.onay || []), ...onaylanan]) { const p = o.paket || "p0", t = o.olusma || simdi; pk.set(p, Math.min(pk.has(p) ? pk.get(p) : t, t)); }
  // bağımsız denetim 1 Eki bulgu 10: taslak satırının alt metni boştu → paketteki taslak sayısı; test modunda onaylanan taslak "Mesaj gitti" değil, onay bildirimiyle
  //   aynı söz "test modunda gitmedi" (canlı test modunda sunucu mesajı sent yapar, HIZ "Mesaj gitti" der; bildirim "gitmedi" der: çelişki).
  const pn = new Map(); for (const o of [...(db.onay || []), ...onaylanan]) { const p = o.paket || "p0"; pn.set(p, (pn.get(p) || 0) + 1); }
  for (const [p, t] of pk) ekle(sb(t), "taslak", "Taslak onaya düştü", pn.get(p) + " taslak");
  for (const o of onaylanan) ekle(sb(o.olusma || simdi), test ? "onay" : "gonderim", test ? "Onaylandı · test modunda gitmedi" : "Mesaj gitti", null);
  for (const m of db.musteri || []) for (const x of m.mesajlar || []) { if (x.yon === "in") ekle(sb(x.zaman || simdi), "cevap", "Cevap geldi", null); else if (x.yon === "out" && x.durum !== "drafted") ekle(sb(x.zaman || simdi), "gonderim", "Mesaj gitti", null); }
  return [...ham.values()].sort((a, b) => b.an - a.an).slice(0, 60).map(x => ({...x, saat: istSaat(x.an), gun: istEtiket(x.an), ayrinti: [...x.ayr].sort().join(" · ") || null}));
}
function Cizelge() {
  const ui = useUI(); const r = cizelgeSatir(ui.ayar.test);
  if (!r.length) return h`<div className="bas-cz">Henüz hiç hareket yok.<br/><span>Robot çalıştığında satırlar burada belirir. <b>Kurgu satır göstermiyoruz.</b></span></div>`;
  const son = r[0], bugun = son.gun === "Bugün";
  const gunOnce = Math.floor((Date.now() - son.an) / 864e5), sonEt = son.gun === "Dün" ? "dün" : (() => { const g = istGun(son.an).split("-"); return g[2] + " " + AY_TR[+g[1] - 1] + " " + g[0]; })();
  const gruplar = []; for (const x of r) { if (!gruplar.length || gruplar[gruplar.length - 1].gun !== x.gun) gruplar.push({gun: x.gun, satir: []}); gruplar[gruplar.length - 1].satir.push(x); }
  return h`<div className="bas-cz dolu">
    ${bugun ? h`<div className="cz-durum canli"><b>Bugün çalışıyor.</b></div>` : h`<div className="cz-durum"><b>Bugün hareket yok.</b> Son hareket: ${sonEt} <span className="cz-gecen">· ${gunOnce} gün önce</span></div>`}
    ${gruplar.map(g => h`<${React.Fragment} key=${g.gun}><div className="cz-gun">${g.gun}</div><ul className="cz-liste">${g.satir.map(x => h`<li key=${x.an + x.tur} className=${"cz-li " + x.tur}><span className="cz-saat">${x.saat}</span><span className="cz-im" aria-hidden="true">${CZ_IM[x.tur] || "·"}</span><span className="cz-mt"><b>${x.baslik}${x.adet > 1 ? h` <span className="cz-adet">${x.adet}</span>` : ""}</b>${x.ayrinti ? h`<span className="cz-ek">${String(x.ayrinti).slice(0, 60)}</span>` : ""}</span></li>`)}</ul><//>`)}
  </div>`;
}

(function () {
  "use strict";
  // /sahne/cekirdek/adimlar · Reader Core içten dışa 12 adım. Kullanıcı 19 Eki 00:50 (şef 3bafcecc'ye, birebir): "bana oyle bir cizim yap ki
  // tek tek her sey tek basina var olsun · sonra en ustte mesela en ic birim · sonra altinda en ic ve 2. birim birlikte olsun ama burada 1. birime
  // tiklanmasin · hicbir seye tiklanmasin zaten saginda direkt AA MONEY IN SM MONEY IN fabrikalari gibi uzerine tiklayinca acilan kartlar olsun …
  // merkezden sistemin ve evrenin tamamina" · 01:17 "mecvut cizimimiz gibi ayni teknolojide ciz · sadece goruntulenmesi kamera falan yok · birim birim sirayla".
  // Teknik: beyin programının (sahne-beyin/sahne.js) noktaları, renkleri ve WebGL2 çizicisi; tek tuval, tek bağlam. Her adım o ana kadarki birimlerle
  // bir kez çizilir ve resme alınır; kamera sabit, merkez çekirdek (hafıza goruntu-merkezi-cekirdek). Çizime dokunulmaz; kartlar yanında.
  // Birim verisi: plan-anlik/20261014-PROBOT-BILGISAYAR-MIMARI/READER-CORE-KATMANLAR.html (B · ADIM_OZET · OK dizileri birebir; görünümü değil).
  var B = window.ReclaBeyin, KK = window.ReclaCekirdekKart;
  var $ = function (s) { return document.querySelector(s); };
  var kok = $("#adimlar");
  if (!B || !KK || !kok) { if (kok) kok.textContent = "Çizim programı yüklenemedi."; return; }
  var KART = KK.KART, SANAT = KK.SANAT;

  // ---- READER-CORE-KATMANLAR.html verisi (birebir) ----
  var BIRIM = [
   {id:'essence', adim:1, ad:'Reader Core Essence', tur:'çekirdeğin ilk sayfası · 5 dosya', renk:'altin', x:160,y:210,w:190,h:80,
    etiket:['READER CORE ESSENCE','1 niyet · 2 mimari · 3 sınırlar','4 risk toleransı · 5 kabul ve durma'],
    durum:'YOK', bugun:'Lockrule 0/5. Taslak READER-CORE.md v4 (Claude yazdı, mühür yok). Madde 1\'in 15 Eki metni 16 Eki kararlarıyla iki noktada çelişir (Claude kalem mi · parmak izi mührü).',
    ne:'Hiç değişmeyen öz. Beş dosya: niyet (amaç · plan · ölçülebilir hedef · girdi/çıktı) · mimari · sınırlar (yazma sınırı · en az yetki · tavanlar · onay listesi) · risk toleransı (para · ileti · veri · canlı için "razıyım / asla") · kabul ve durma (kazanmanın tanımı · tur tavanı · geçti/onar/insana ver · çakışma sırası). Her satır: metin · tarih · dayanak · mühür durumu.',
    nerede:'READER-CORE/ESSENCE/ · aslı Depo\'da, kopyası Max\'te (adım 5).',
    kim:'Yazan yalnız The Reader, yalnız "Lockrule" diyerek. Claude taslak sunar; mühürleyemez, düğme koymaz.',
    K:['15 Eki: "kök güven ve kimlik kutsal olsun"','15 Eki 05:08: "hiç değişmeyen öz ne olacak Reader Core mu? yoksa Reader Core Essence mi?" (adı sen koydun)','16 Eki 13:14: "Reader Core Essence adam gibi planla"','18 Eki 13:37: "niyet, mimari, sınırlar, risk toleransı, kabul ve durma ölçütü diyip geçiştirme, neyin ne olduğunu saatlerce açıklıyor uzman"'],
    U:['Uzmanın karesi 6971: vision · stack · plan (beş başlık UZMAN-BES-BASLIK §7)','AI Agent Skills :4072: talimat md dosyaları'],
    E:['Dosya adları ve numaraları (1-NIYET … 5-KABUL-DURMA)'],
    acik:'İşleyiş kuralları (9) ayrı bir sayfa mı (SABIT-RESIM madde 2), yoksa 00-OKU.md\'nin içi mi (MIMARI-TAM ağacı)? İki belge farklı yazıyor.'},
   {id:'moduller', adim:2, ad:'Kaynak İzi Modülleri', tur:'491 klasör · kaynak başına bir', renk:'mavi', x:90,y:320,w:165,h:120,
    etiket:['KAYNAK İZİ MODÜLLERİ','491 · kaynak başına klasör','KURAL · KAYNAK · DOĞRULAMA · YOKLAMA'],
    durum:'YOK', bugun:'0/491. Yalnız 1 kaynak okundu (AI Graph Engineering: konuşma + kareler, 25 kural 25/25 doğrulandı); konuşma–kare eşleşmesi, yoklama listesi, modül biçimi ve bağımsız denetim eksik.',
    ne:'Her kaynak için bir klasör: KURAL.md (kurallar Reader\'ın kendi cümlesiyle, satır başına kaynak izi: kimlik · dosya · satır/kare) · KAYNAK/ (konuşma metni + kare yazısı, tam ve değişmeden; yalnız merkezde, iş ortağına gitmez) · DOGRULAMA.md (bağımsız denetçi: işaretli satır kuralı söylüyor mu) · YOKLAMA.md (kaynağın her satırı ve slaytı: kurala bağlı ya da "kural yok").',
    nerede:'READER-CORE/MODULLER/<Masters\'taki numaralı adın aynısı>/',
    kim:'Üretir: Reader, en büyük modelle. Mühürler: The Reader, aynı kapıdan (tek halka).',
    K:['15 Eki: "Ders deme, Kaynak İzi Modülleri … Telif yememek için böyle tasarlıcaz … Ders Modülü değil"','15 Eki: "metinin kendisi ve ekran kareleri çok önemli"','15 Eki: "10\'unu da ayrı çekirdekler yapsak … hangi çekirdeğin ne yaptığını daha iyi takip ederiz" (kaynak başına)','15 Eki: "The Run Keyboard (parmak izinden) tüm protokolden geçecek, çekirdeğe giremez öyle hiçbir şey" (tek halka: modül satırı da aynı kapıdan)','15 Eki: "Derslerin sahipleri söyledi bana dersleri kaynak izi olarak kullanabilirsin diye" (telif kapandı)','15 Eki: dört kapsam: AI Graph Engineering · FOCUS yolu · MONEY IN yolu · 521 kalem; kampüs fark etmez'],
    U:['AI Agent Skills :91 :133 :157: modül = beceri klasörü, talimat hepsini değil ilgili olanı yükler','AI Graph Eng :2506 :2530: bağımsız doğrulayıcı','Loops :3415: üretimde en büyük model'],
    E:['Alt dosya adları','Ham metin ve kare biçimi: bir kaynağın karesi 9,3 MB → 491\'de ≈4,6 GB; LFS mi, Masters\'ta kalıp modül yol mu taşır: Lockrule\'suz'],
    acik:'Biçim (4,6 GB) ve "kaynak metni modülün içinde mi" (sürüm 3: içinde, yalnız merkezde) senin sözünle kapanır.'},
   {id:'karar', adim:3, ad:'Kaynak İzi Karar Sistemi', tur:'okuma kapısı · düşünmez', renk:'kapi', x:270,y:320,w:150,h:120,
    etiket:['KAYNAK İZİ','KARAR SİSTEMİ','soru → mühürlü satır → hüküm','düşünmez · yerel model'],
    durum:'YOK', bugun:'Program yok. Öncüller yarım: kaynak_izi.py (Kaynak İzi bulucu), 27-DERS-KARAR-SISTEMI defteri (§ hükümleri), soğuk okur / çürütme okurları. Hepsi Claude oturumu, program değil.',
    ne:'Reader Core\'un içindeki okuma kapısı. Soru gelir (şef, işçi, probot ya da iş ortağının lider probotu) → Essence\'i ve ilgili modülü okur → MÜHÜRLÜ satırı bulur → hüküm + kaynak izi (dosya:satır) → hareket defterine kayıt. Kural yoksa hüküm YOK; The Reader\'a Lockrule sorusu gider. Kendi fikri yoktur. Okuma yerel modelle; metin Max\'ten çıkmaz. Mühürsüz satır okunmaz.',
    nerede:'READER-CORE/KAPI/ (program) · Max\'te çalışır.',
    kim:'Reader (Recla) çalıştırır. Kodunu The Reader okur ve mühürler.',
    K:['15 Eki: "DKS bu evrende öncelikle ismi değiştirilmeli, Kaynak İzi Karar Sistemi olmalı"','15 Eki: "kimse düşünmeyecek artık bu düşünme karar verme tribini sal"','15 Eki: "onların da düşünmesine gerek yok … zaten çekirdeğin dışında hareket etmesinler" (probotlar)','13 Eki 09:36: "Ders Karar Sistemi (Kaynak izi Karar Sistemi) ne gibi motorlara … sahip"'],
    U:['AI Agent Skills :100 :1144 :1183: talimat yüklenir + beceri + doğrulayıcı','Loops :3928 :3937: yerel model, metin dışarı çıkmaz'],
    E:['"Düşünmeyen kapı" tanımı ve programın klasördeki yeri (KAPI/)'],
    acik:'"Reader Core\'un İÇİNDE" senin birebir sözün değil: 15 Eki\'de sordun ("hangisi hangisini kapsıyor, kafam karıştı"), işçi "Reader Core kapsar" dedi, itiraz gelmedi. Yorumdur, Lockrule değil.'},
   {id:'kapi', adim:4, ad:'Kapı · Kanca · Mühür Kaydı', tur:'yazma yolu · Lockrule', renk:'kapi', x:90,y:470,w:330,h:70,
    etiket:['KAPI (Lockrule yazma ekranı) · KANCA (ana dala yazma reddi) · KAYIT (mühür tarihçesi)','satır → ayrı dal → dış denetçi bakar → The Reader birleştirir = Lockrule'],
    durum:'YOK', bugun:'Kapı yok, Kayıt yok. Kanca yalnız Recla kod deposunda var (silme ve merge kancaları); Reader Core deposu yok.',
    ne:'Kapı: Lockrule yazma ekranı, yerel program; The Reader\'ın satırını tarih ve dayanakla ayrı dala koyar. Dış denetçi (ayrı bağlam) bakar: geçerli mi, güvenli mi, çelişiyor mu; yalnız rapor eder, yazmaz. The Reader "Lockrule" der = ana dala birleştirir. Kanca: bir ajan ana dala yazmaya kalkarsa çalışmadan reddedilir. Kayıt: her Lockrule\'un tarihçesi. Claude bu yolda adım değildir; yalnız taslak sunabilir, taslak da aynı yoldan geçer.',
    nerede:'READER-CORE/KAPI/ · .claude/ (kanca ayarı) · READER-CORE/KAYIT/',
    kim:'Kapı\'yı yalnız The Reader kullanır. Kanca ayardır, The Reader onaylar. Kayıt otomatik.',
    K:['16 Eki: "Lockrule yolu için claude\'a gerek yok yerel program yaparım demiştin unuttun mu?"','15 Eki: "claude kendi ayar dosyasını değiştirebilir diyorsun da … o zaman bu çekirdek olmuyor ki claude\'un kendi ayarı olmuş oluyor" (Kanca Reader Core\'un parçası değil, dış koruma)','15 Eki: "Lockrule dediğim kural sayılsın"'],
    U:['AI Agent Skills :202-:256: kanca, "don\'t push to main"','AI Graph Eng :1936 :3649 :2653: insan birleştirir; dış denetçi ajan :2506 :2530','JARVIS :292: git tarihçesi'],
    E:['Parmak izi / çip mührü (Secure Enclave)','İmzalı özet zinciri'],
    acik:'Kanca depo kuralı mı, Claude ayarı mı · parmak izi mührü senin kararın · Lockrule\'un teknik karşılığının adı (ana dala birleştirme).'},
   {id:'yer', adim:5, ad:'Depo (GitHub, aslı) · Kopya (Max) · yerel model', tur:'Reader Core nerede durur', renk:'soluk', x:40,y:40,w:430,h:565, kap:true,
    etiket:['DEPO · GitHub özel depo · ASLI · ana dala yalnız The Reader'],
    durum:'YOK', bugun:'Depo yok, kopya yok, yerel model yok (ollama yok), FileVault kapalı. Max (M4 Max 128 GB) ve Air VAR. 24 sır Mac\'te.',
    ne:'Aslı özel GitHub deposunda: bütün değişiklik kaydı orada. Çalışan kopyası Max\'in diskinde, aynı ağaç. Max\'te yerel model Reader Core\'u okur; metin dışarı çıkmaz. Air: uzaktan erişim (Remote Control). Çalışma ve okuma Max\'te, aslı ve yedeği depoda: "sadece Max" ile "GitHub tek kaynak" böyle uzlaştı.',
    nerede:'github.com/<özel>/reader-core (ad öneri) · Max: READER-CORE/ klasörü',
    kim:'Ana dala yalnız The Reader. Claude oturumları kopyaya yazamaz.',
    K:['15 Eki: "Recla Core sadece Macbook m4max 128GB içinde çalışacak dış dünyaya bağlı"','16 Eki 14:00: "tamam zaten githubta olmalı, yerel model githubta nasıl çalışacak"','15 Eki (soru): "çekirdek Max\'te çalışsa ama The Run Keyboard … Air\'de olsa bu mümkün mü?"'],
    U:['JARVIS :292 · AI Agent Skills :4024 · :1366: tek kaynak özel depo','Loops :3928 :3937: yerel model'],
    E:['FileVault (disk şifresi) · ayrı Mac hesabı: uzman söylemiyor; senin kararın'],
    acik:'Hangi yerel model · ayrı Mac hesabı gerek mi · FileVault.'},
   {id:'reader', adim:6, ad:'The Reader · The Run Keyboard', tur:'tek yazar · tek giriş', renk:'altin', x:500,y:40,w:240,h:80,
    etiket:['THE READER (Yusuf İslam Aydın)','THE RUN KEYBOARD · tek giriş · iki doğrulama'],
    durum:'YARIM', bugun:'The Reader VAR. The Run Keyboard YOK: bugün Claude ile aynı Mac hesabı; ayrı giriş, iki doğrulama, mühür yok.',
    ne:'The Reader: tek hedef koyucu, tek yazar, tek birleştirici, durdurma düğmesinin sahibi. The Run Keyboard: The Reader\'ın Reader\'a yazdığı klavye; Reader Core\'a tek giriş; iki doğrulamalı. "The"li ile "The"siz asla eşitlenmez: Run Keyboard iş ortağının /app klavyesidir (adım 11), Reader Core\'a ulaşamaz.',
    nerede:'Fiziksel yeri Lockrule\'suz: Max\'in klavyesi ("galiba") · Air\'den uzaktan · GitHub hesabı.',
    kim:'Yalnız The Reader.',
    K:['15 Eki 04:12: "The Run Keyboard ile Run keyboard farklı şeyler. Reader ile The Reader da farklı."','15 Eki: "bu klavye sadece The Reader tarafından ulaşılabilir"','14 Eki: "her zaman güncelleyeceğim ama kimse değiştiremez"','16 Eki 19:08 (soru): "The Run Keyboard macbooktan bağımsız yukarıda havada uçuyor, bilinçli mi yaptın?"','27 Eyl kimlik cümlesi: "I am The Reader of True Mind Education. I have teamed up with The Run Keyboard …"'],
    U:['Loops :2752 :3364: iki doğrulamalı yönetici girişi','AI Graph Eng :2029 :3430: hedefi insan koyar, insan birleştirir'],
    E:['Parmak izi halkası · çip mührü'],
    acik:'Fiziksel yer: Max\'in klavyesi mi, Air mi, GitHub hesabı mı.'},
   {id:'recla', adim:7, ad:'Reader (Recla)', tur:'işletim sistemi · Claude oturumları + probotlar', renk:'mavi', x:500,y:140,w:240,h:220,
    etiket:['READER · RECLA','Claude oturumları: şef · işçiler','probotlar: 18 adlı + lider Recla','Bilinç (orkestra · plan · devir)','hareket defteri (log everything)'],
    durum:'VAR', bugun:'18 adlı probot, 241 bin kayıtlı çağrı, 52 bekleyen oturum. Bilinç 11 GB. Sorar, uygular; yazamaz kuralı bugün yalnız alışkanlık (Kapı yok).',
    ne:'Recla bir işletim sistemidir; Reader Core onun çekirdeğidir. Reader = Claude oturumları (şef + işçiler) ve probotlar (Pre Organized Bots). Sorar, uygular, yazamaz: "kalemdir, mühür değil". Kendi yorumuyla karar vermez; Karar Sistemi\'nin hükmüyle çalışır. Bilinç (orkestra · plan · devir) ve hareket defteri çekirdek değil, işletim sisteminin defteridir.',
    nerede:'Bugün Max\'te. Nihai: iş ortağı için kendi sunucusunda kopya (adım 11).',
    kim:'The Reader yönetir.',
    K:['14 Eki: "bunlara artık robot değil probot diyeceğiz çünkü bunlar Pre Organized Bots (agents)"','14 Eki: "Öncelikle herkese bir lider Probot (Recla) lazım"','15 Eki: "Tamam A diyorum Recla o rolü üstlenecek" (AI Automator rolü)','28 Eyl: "Reader Claude\'un adı Recla olsun, açılış sözü Recla Move"','15 Eki: Reader = Recla; adını The Reader\'dan alır'],
    U:['AI Agent Skills :85 :88: talimat dosyası her oturumda yüklenir','Loops :1039-:1183: parça listesi','Kare 7567: log everything'],
    E:['Bilinç ve devir dosyalarının biçimi'],
    acik:'Reader "kalemdir": Lockrule yolunda taslak sunar mı sunmaz mı (15 Eki metni ile 16 Eki "Claude yok" çelişir).'},
   {id:'masters', adim:8, ad:'Masters (491 kaynak)', tur:'hammadde · okunur, yazılmaz', renk:'soluk', x:500,y:510,w:240,h:90,
    etiket:['MASTERS · 491 numaralı kaynak klasörü','konuşma vtt + kare OCR · okunur, yazılmaz'],
    durum:'VAR', bugun:'491 güncel numaralı klasör (AA 308 · SM 183; Live Call hariç). Modüle dönüşen 0.',
    ne:'Kaynak İzi Modüllerinin hammaddesi: başında sıra numarası olan güncel klasörler; konuşma metni ve ekran kareleri. Reader Core\'un dışında durur; modül üretiminde Reader tarafından okunur.',
    nerede:'Max · Masters/',
    kim:'Okunur, yazılmaz.',
    K:['15 Eki: "ders söylersem direkt klasör ismi … artık güncel olanlar, başında rakam olan (sıralama) klasörler"','15 Eki: dört kapsamdan birine yarayan her kaynak girer; kampüs fark etmez'],
    U:['AI Agent Skills :91: beceri = kaynak kapsamı'],
    E:['Live Call kayıtları dışarıda (9 Eki ölçümü)'],
    acik:'—'},
   {id:'fabrika', adim:9, ad:'Fabrika programları (SM + AA · 521 kalem)', tur:'uygulamalar · döngü kartlı', renk:'yesil', x:500,y:390,w:240,h:100,
    etiket:['FABRİKA · SM 162 + AA 359 = 521 kalem','robot 147 · tool 106 · skill 89 · engine 72 · loop 40 …','her kalem: tetik · işlem · sınır · başarı · tur'],
    durum:'YARIM', bugun:'VAR 170 · YARIM 163 · YOK 188. m1 (1. evre: SM Prospect + AA Lead Finder) taslak, n8n pasif.',
    ne:'Uygulamalar: Strategic Marketing (nişan) ve AI Automation (makine) derslerinden çıkan 521 kalem; probotlar çalıştırır; kuralı Reader Core\'dan alır. Her probot döngüsü: tetik → işlem → sınırlar (tur ≤ 3 · jeton · süre · para) → sına → incele → geçti / onar / insana ver ve çık.',
    nerede:'Bilinc/motor-ders/fabrika · /sahne/fabrika · Robotlar/',
    kim:'Probotlar; kural Reader Core\'dan.',
    K:['4 Eki: "Recla bir MONEY IN fabrikasıdır … Bu fabrikanın iki parçası var. Strategic Marketing ve AI Automation."','14 Eki: "SM ve AA MONEY IN fabrikasındaki sistemleri robotları motorları her şeyi recla.app/app üzerinden onlara (B2B) kurulu sistem ve sonuç hizmeti olarak sattığımız mobil yürütülebilir sistem"'],
    U:['Loops slayt 5/18 · :1567-:1660 · :1888: döngü ve tavanlar','uretim-hatti.json: kalemlerin ders kaynakları'],
    E:['"Fabrika" adı 4 Eki\'de şef artifact\'inde doğdu, sen aynı gün tanımı yazdın'],
    acik:'Tur tavanı 3 (uzman) mı 8 (devir becerisi) mi.'},
   {id:'ekran', adim:10, ad:'recla.app · /app (PWA) · Recla kod deposu', tur:'ekran · tek kod', renk:'yesil', x:770,y:140,w:210,h:160,
    etiket:['RECLA.APP · /APP (PWA)','Recla kod deposu · Vercel · Supabase','tek kod herkeste aynı · main\'e yalnız "birleştir #N"'],
    durum:'VAR', bugun:'recla.app 200 · /app 200 (satış robotu kabuğu, gerçek giriş #171) · /sahne/beyin · /sahne/fabrika 200. Son birleşme #178, 14 Eki 13:33; açık PR 4 (#180 #181 #182 #183).',
    ne:'Tek kod herkeste aynı. /app iş ortağının ekranı: PWA, mağaza yok. Recla kod deposu uzayzihin/Recla; canlı Vercel; veri Supabase (hareket defteri kopyası, claude-proxy). Satın alınmayan parçalar da baştan kurulu ve bağlı, kapalı; açmak = üyelik.',
    nerede:'github.com/uzayzihin/Recla · recla.app · Supabase · Vercel',
    kim:'Recla (PR ile); main\'e yalnız senin "birleştir #N" sözünle.',
    K:['14 Eki 16:42: "tamam pwa olsun" · "boşver app store\'u"','14 Eki 16:33: "baştan aşağı bütün kodlar aynı olması gerekiyor … kopyalayıp adama özel sunucu"','12 Eki 07:57: "focus yolu işlerini recla.app/app üzerinden yapmayı becermek zorundayım, binlerce müşteri böyle kendi işini kendisi yaptırtacak"','5 Eki: "Recla.app/app, PCS Yazılım … için B2B MONEY IN yapmaya yarar"'],
    U:['01M0YYWE:272 · 01M080C5:613 · XWobK9US:141: tek kod, kurulu sistem + sonuç'],
    E:['—'],
    acik:'Ödeme yolu (K94·2) açık.'},
   {id:'isortagi', adim:11, ad:'İş ortağı · sunucusu · telefonu (Run Keyboard)', tur:'kendi sunucusunda Recla kopyası', renk:'yesil', x:770,y:330,w:210,h:200,
    etiket:['İŞ ORTAĞI','bulut sunucusu: Recla KOD kopyası · kimlik kartı','kendi anahtarları · lider probot (Recla)','telefon: /app · Run Keyboard','yalnız HÜKÜM gelir; Reader Core gitmez'],
    durum:'YOK', bugun:'İş ortağı kopyası yok. m1 kodu Mac\'te (tek kod ilkesine uymuyor, 14 Eki ölçümü). İlk adaylar: Recla\'nın kendisi ve CryptoHighway, /app\'in iki iş ortağı gibi (19 Eki sözün).',
    ne:'İş ortağı telefondan /app\'e kendi hesabıyla girer. Kendi bulut sunucusunda Recla kodunun aynısı (kopyala-yapıştır) + kimlik kartı (kim · hesaplar · açık parçalar · nişan) + kendi anahtarları + lider probot (Recla). Probot "nasıl davranayım" diye Max\'teki Karar Sistemi\'ne sorar (A: canlı, tek kapı, kimlikli) ya da önceden imzalı hüküm paketini kullanır (C). Yalnız hüküm döner; modül, metin, kare, Reader Core gitmez. Sonuç telefonda. Kayıt.',
    nerede:'İş ortağının bulut sunucusu + telefonu. Reader Core\'a hiç dokunmaz.',
    kim:'İş ortağı (telefondan) ve onun lider probotu.',
    K:['14 Eki: "kimse benim apimi kullanmayacak" (anahtar iş ortağının)','14 Eki: iş ortağına "bilgisayarı" denmez, telefon kullanır; robotlar buluttaki sunucusunda','15 Eki: "herkes … çekirdeğimizden faydalanacaklar" (içini göremez)','14 Eki 11:10: "lider probot nerede yaşayacak? … ücretsiz apilerle olursa onu araştır"','19 Eki: "recla.app ve cryptohighway.app\'ı sanki recla.app/app\'ın B2B müşterisi gibi … recla.app/app üzerinden koşturmak istiyorum"'],
    U:['AI Agent Skills :154 · :4123 · Loops :3937: yalıtım, sır adıyla, yerel'],
    E:['Hüküm paketi tasarımı; A (canlı sor) / C (önceden paket) seçimi Lockrule\'suz'],
    acik:'A mı C mi · kimlik kartı biçimi · ilk iş ortağı (Recla + CryptoHighway, Fetih4).'},
   {id:'moneyin', adim:12, ad:'MONEY IN · Authenticity Protocol · aylık abonelik', tur:'evren · sonuç ve para', renk:'altin', x:770,y:555,w:210,h:50,
    etiket:['MONEY IN · dikkat · aday · randevu · gerçek para','aylık abonelik · Authenticity is True Power'],
    durum:'YOK', bugun:'Ödeyen dış iş ortağı 0. Plan S1: 13 Kas 2026\'ya 1.000 $ (K97). Supervise pilotu ücretsiz (12 Eki\'den beri sessiz; "sal supervise\'ı", 19 Eki).',
    ne:'Sattığımız şey kurulu sistem + sonuç; aylık abonelik; iş ortağı para verir. Para = yakalanan dikkat ve işletmenin önemsediği sonuç: dikkat · indirme · tıklama · aday · randevu · izlenme · site trafiği · gerçek para. Recla gerçekte Stratejik Nişan alır (SM); AA makineyi kurar. Beyin sahnesindeki halkanın adı Authenticity Protocol.',
    nerede:'İş ortağının işinde ve hesabında; ölçüm /app ve hareket defterinde.',
    kim:'İş ortağı öder; Recla (PCS) alır.',
    K:['8 Eki 04:52: "hizmet olarak kurulmuş sistem ve sonuç hizmeti veriyoruz onlar da bize para verecek"','5 Eki: "Recla gerçekte Stratejik Nişan alıyor." · "SM\'nin amacı: MONEY IN" · "AA\'nın amacı: kaosa girip düzen kurmak"','17 Eki 05:14: "bunun ismi Money in halkası değil, bunun ismi Authenticity Protocol çünkü Authenticity is True Power - MONEY IN"','26 Eyl: "ilk müşterimiz recla.app ikinci supervise.com.tr üçüncü timeturk.com"'],
    U:['SM TIdZTx9l: paranın akışını anla, konumlan, kontrol et · AA KSM5bWrT: paranın sızdığı yeri bul · jwarKBxg: "Leads first, prototype second, sales third"'],
    E:['—'],
    acik:'Ölçülebilir hedef (ilk ödeme mi) Essence 1-NIYET\'e Lockrule ile girer.'},
  ];
  var ADIM_OZET = {
   1:'En iç birim tek başına. Çekirdeğin ilk sayfası; başka hiçbir şey yok.',
   2:'Essence\'in yanına 491 modül gelir; ikisi birlikte Reader Core klasörünün içeriğidir. Klasör çizgisi burada doğar.',
   3:'Okuma kapısı eklenir: içeriği okuyup hüküm veren tek program. Düşünmez.',
   4:'Yazma yolu eklenir: Kapı, Kanca, Kayıt. Reader Core klasörü tamamlanır.',
   5:'Klasörün yeri: aslı GitHub\'da özel depoda, çalışanı Max\'te; yerel model Max\'te okur.',
   6:'Kim yazar: The Reader, The Run Keyboard\'dan. Lockrule yolu çizilir.',
   7:'Kim okur ve çalıştırır: Reader (Recla) = Claude oturumları + probotlar; işletim sistemi.',
   8:'Hammadde: Masters, 491 numaralı kaynak; modüller buradan üretilir.',
   9:'Uygulamalar: SM + AA fabrikasının 521 kalemi; probotlar çalıştırır.',
   10:'Ekran: recla.app ve /app (PWA), Recla kod deposu, Vercel, Supabase. Tek kod.',
   11:'İş ortağı: telefonu, kendi sunucusundaki Recla kopyası; Max\'ten yalnız hüküm alır.',
   12:'Evren: sonuç ve para. MONEY IN, aylık abonelik, Authenticity Protocol.'
  };
  var AKIS = [
   {adim:6, from:'reader', to:'kapi', renk:'altin', ad:'A · Lockrule yolu: satır → Kapı → ayrı dal → Depo ana dal → Kopya', yol:[[620,120],[620,135],[480,135],[480,505],[420,505]]},
   {adim:6, from:'reader', to:'yer', renk:'altin', ad:'Lockrule = ana dala birleştirme (Depo)', yol:[[500,70],[470,70]]},
   {adim:7, from:'recla', to:'karar', renk:'mavi', ad:'C · soru → hüküm (kaynak izli)', yol:[[500,250],[455,250],[455,380],[420,380]]},
   {adim:8, from:'masters', to:'recla', renk:'soluk', ad:'B · modül üretimi: kaynak → Reader okur → Kapı → MODULLER', yol:[[620,510],[620,490]]},
   {adim:9, from:'fabrika', to:'recla', renk:'yesil', ad:'programlar → probotlar çalıştırır', yol:[[620,390],[620,360]]},
   {adim:10, from:'recla', to:'ekran', renk:'yesil', ad:'PR → "birleştir #N" → canlı', yol:[[740,220],[770,220]]},
   {adim:11, from:'isortagi', to:'ekran', renk:'yesil', ad:'telefon → /app', yol:[[875,330],[875,300]]},
   {adim:11, from:'isortagi', to:'karar', renk:'kapi', ad:'D · "nasıl davranayım?" → Karar Sistemi → yalnız hüküm', yol:[[770,430],[755,430],[755,620],[345,620],[345,440]]},
   {adim:12, from:'isortagi', to:'moneyin', renk:'altin', ad:'sonuç → para', yol:[[875,530],[875,555]]},
  ];
  var RENK_HEX = { altin: "#ffc53d", kapi: "#ffd180", mavi: "#5c9eff", yesil: "#34c759", soluk: "#9aa3b2" };   // KATMANLAR R

  var SON = BIRIM.length;   // 12
  var CEK = [0, 0.05, 0];   // Reader Core: beynin ortası (sahne.js CEKIRDEK.p)

  /* ---------- geometri: her parça bir adıma ait (adım ilerledikçe görünür olur) ---------- */
  var adim = 0;
  var PC = [], PCL = [], PAD = [];        // ek noktalar: konum · lob · adım
  var HS = [], HAD = [];                  // çizgi parçaları (16 sayı: iki uç × [x,y,z,alfa,r,g,b,a]) · adım
  var ISIK = [];                          // ışıklar: [adım, x, y, z, boy, r, g, b, a]
  function ek(x, y, z, l) { PC.push(x, y, z); PCL.push(l); PAD.push(adim); }
  function cz(a, b, c, al) { HS.push(a[0], a[1], a[2], 1, c[0], c[1], c[2], al, b[0], b[1], b[2], 1, c[0], c[1], c[2], al); HAD.push(adim); }
  function isik(p, boy, c, a) { ISIK.push([adim, p[0], p[1], p[2], boy, c[0], c[1], c[2], a]); }
  function kutuC(c, w, h, d, col, al) {
    var x0 = c[0] - w / 2, x1 = c[0] + w / 2, y0 = c[1] - h / 2, y1 = c[1] + h / 2, z0 = c[2] - d / 2, z1 = c[2] + d / 2;
    var K = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { cz(K[e[0]], K[e[1]], col, al); });
  }
  function halkaC(c, r, n, duzlem, col, al) {
    var P = []; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; P.push(duzlem === "xy" ? [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2]] : duzlem === "xz" ? [c[0] + Math.cos(t) * r, c[1], c[2] + Math.sin(t) * r] : [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * Math.sin(0.35), c[2] + Math.sin(t) * r * Math.cos(0.35)]); }
    for (var j = 0; j < n; j++) cz(P[j], P[(j + 1) % n], col, al);
  }
  function kesikC(pts, col, al, dash, gap) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = 0;
      while (t < L) { var t2 = Math.min(L, t + dash); cz([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L, a[2] + (b[2] - a[2]) * t / L], [a[0] + (b[0] - a[0]) * t2 / L, a[1] + (b[1] - a[1]) * t2 / L, a[2] + (b[2] - a[2]) * t2 / L], col, al); t += dash + gap; }
    }
  }
  function altigenC(c, r, h, col, al) { var U = [], A = []; for (var i = 0; i < 6; i++) { var t = i / 6 * Math.PI * 2; U.push([c[0] + Math.cos(t) * r, c[1] + h / 2, c[2] + Math.sin(t) * r]); A.push([c[0] + Math.cos(t) * r, c[1] - h / 2, c[2] + Math.sin(t) * r]); } for (var j = 0; j < 6; j++) { cz(U[j], U[(j + 1) % 6], col, al); cz(A[j], A[(j + 1) % 6], col, al); cz(A[j], U[j], col, al * 0.7); } }
  function silindirC(c, r, h, col, al) { halkaC([c[0], c[1] + h / 2, c[2]], r, 40, "xz", col, al); halkaC([c[0], c[1] - h / 2, c[2]], r, 40, "xz", col, al); for (var i = 0; i < 8; i++) { var t = i / 8 * Math.PI * 2; cz([c[0] + Math.cos(t) * r, c[1] - h / 2, c[2] + Math.sin(t) * r], [c[0] + Math.cos(t) * r, c[1] + h / 2, c[2] + Math.sin(t) * r], col, al * 0.6); } }
  function duzlemP(m, a, x, y) { return [m[0] + x * Math.cos(a), m[1] + y, m[2] - x * Math.sin(a)]; }
  function duzlemDortgen(m, a, x0, y0, x1, y1, col, al) { var P = [duzlemP(m, a, x0, y0), duzlemP(m, a, x1, y0), duzlemP(m, a, x1, y1), duzlemP(m, a, x0, y1)]; for (var i = 0; i < 4; i++) cz(P[i], P[(i + 1) % 4], col, al); }

  var C_MAX = [0.46, 0.56, 0.80], C_ALTIN = [1, 0.77, 0.24], C_KAPI = [1, 0.82, 0.5], C_YESIL = [0.204, 0.78, 0.349], C_ACIKY = [0.62, 0.9, 0.69], C_ACIKM = [0.62, 0.82, 1], C_KIRMIZI = [1, 0.27, 0.23], C_BEYAZ = [0.9, 0.95, 1], C_MAVI = [0.36, 0.62, 1];
  var ZEMIN = -1.2;
  // dış dünya yerleri: /sahne/cekirdek ile aynı (Fable'ın sahnesi); 7–12'nin parçaları 16 Eki evren eskizinden, aynı ölçekte
  var MAX = [0, -1.16, 0], KLAVYE = [0, -1.1, 0.55], PARMAK = [0.84, -1.07, 0.25], DEPO = [0, 3.4, 0], LOCK_ARA = [-2.4, 1.5, 0.9];
  var ORTAK = [[4.0, -0.62, -1.6], [4.6, -0.5, 0], [4.0, -0.62, 1.6]], TELEFON = ORTAK.map(function (p) { return [p[0] + 0.55, p[1] - 0.25, p[2] + 0.25]; });
  var OKUR = [0, -0.72, 2.1], AIR = [-2.6, -1.2, 1.6];
  var DEPO_KOD = [2.7, 3.4, -1.1], DEPO_BILINC = [-2.7, 3.4, -1.1], BIL = [1.25, -1.08, -0.3], DEF = [2.25, ZEMIN + 0.15, -0.45];
  var MAS = [-6.4, ZEMIN + 0.95, 1.44], MAS_A = -0.35, FAB = [-5.3, ZEMIN, -2.7], FAB_W = 4.3, FAB_D = 3.2;
  var SITE = [3.7, 0.0, -3.7], SITE_A = -0.4, SUPA = [6.4, ZEMIN + 0.36, -3.6], MONEYIN = [6.8, ZEMIN + 0.37, 0], YEREL = [0.95, -1.1, -0.55];
  var OKUYUCU = [CEK[0] + Math.cos(0.7) * 0.069, CEK[1] + Math.sin(0.7) * 0.069 * Math.sin(0.35), CEK[2] + Math.sin(0.7) * 0.069 * Math.cos(0.35)];

  adim = 2; halkaC(CEK, 0.041, 90, "xz", C_KAPI, 0.8);                                    // İşleyiş halkası (00-OKU ile birlikte; açık nokta kartta)
  adim = 3; halkaC(CEK, 0.069, 120, "egik", C_ACIKM, 0.75); isik(OKUYUCU, 9, C_ACIKM, 0.9); // Kaynak İzi Karar Sistemi: okuyucu halka + kafa
  adim = 4; (function () {                                                                // yazma yolu: Mühür sarmalı (altın) + Kanca kafesi (kırmızı)
    var onceki = null; for (var i = 0; i <= 300; i++) { var t = i / 300, an = t * Math.PI * 2 * 2.6, q = [CEK[0] + Math.cos(an) * 0.074, CEK[1] - 0.05 + t * 0.1, CEK[2] + Math.sin(an) * 0.074]; if (onceki) cz(onceki, q, C_ALTIN, 0.55); onceki = q; }
    var ph = (1 + Math.sqrt(5)) / 2, V = [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]];
    [[0, 1], [0, 5], [0, 7], [0, 10], [0, 11], [1, 5], [1, 7], [1, 8], [1, 9], [2, 3], [2, 4], [2, 6], [2, 10], [2, 11], [3, 4], [3, 6], [3, 8], [3, 9], [4, 5], [4, 9], [4, 11], [5, 9], [5, 11], [6, 7], [6, 8], [6, 10], [7, 8], [7, 10], [8, 9], [10, 11]].forEach(function (ed) { var A = V[ed[0]], Bq = V[ed[1]], la = Math.hypot(A[0], A[1], A[2]), lb = Math.hypot(Bq[0], Bq[1], Bq[2]); cz([CEK[0] + A[0] / la * 0.082, CEK[1] + A[1] / la * 0.082, CEK[2] + A[2] / la * 0.082], [CEK[0] + Bq[0] / lb * 0.082, CEK[1] + Bq[1] / lb * 0.082, CEK[2] + Bq[2] / lb * 0.082], C_KIRMIZI, 0.5); });
  })();
  adim = 5;                                                                               // yer: Depo (aslı) · Kopya (Max) · yerel model · Air
  altigenC(DEPO, 0.5, 0.28, C_ALTIN, 0.9); isik(DEPO, 60, C_ALTIN, 0.35);
  kutuC(MAX, 3.2, 0.08, 2.2, C_MAX, 0.85); kutuC([0, -0.14, -1.12], 3.2, 2.0, 0.03, C_MAX, 0.85);
  cz([-1.5, 0.78, -1.1], [1.5, 0.78, -1.1], C_MAX, 0.35); cz([-1.5, -1.06, -1.1], [1.5, -1.06, -1.1], C_MAX, 0.35);
  kutuC(YEREL, 0.24, 0.04, 0.16, C_ACIKM, 0.95); isik([YEREL[0], YEREL[1] + 0.03, YEREL[2]], 16, C_ACIKM, 0.5);
  kutuC(AIR, 1.7, 0.05, 1.2, C_MAX, 0.8); kutuC([-2.6, -0.6, 1.0], 1.7, 1.15, 0.03, C_MAX, 0.8);
  adim = 6;                                                                               // The Reader · The Run Keyboard · Lockrule yolu (A)
  kutuC(KLAVYE, 1.9, 0.02, 0.72, C_MAX, 0.7);
  for (var r = 0; r < 6; r++) for (var c = 0; c < 15; c++) ek(KLAVYE[0] - 0.84 + c * 0.12, KLAVYE[1] + 0.02, KLAVYE[2] - 0.3 + r * 0.115, 25);
  halkaC(PARMAK, 0.07, 40, "xz", C_ALTIN, 0.95); halkaC(PARMAK, 0.045, 28, "xz", C_ALTIN, 0.7); isik(PARMAK, 22, C_ALTIN, 0.6);
  halkaC(OKUR, 0.22, 72, "xy", C_BEYAZ, 0.9); halkaC(OKUR, 0.19, 60, "xy", C_ALTIN, 0.6); isik(OKUR, 40, [0.95, 0.97, 1], 0.3);
  kesikC([OKUR, PARMAK], C_ALTIN, 0.5, 0.05, 0.04); kesikC([OKUR, [AIR[0], AIR[1] + 0.3, AIR[2]]], C_ALTIN, 0.4, 0.05, 0.05);
  kesikC([PARMAK, LOCK_ARA, DEPO, [0, 0.78, 0]], C_ALTIN, 0.7, 0.05, 0.035);
  adim = 7;                                                                               // Reader (Recla): beyin + probotlar (motor açılırken) · Bilinç · hareket defteri
  for (var bi = 0; bi < 3; bi++) kutuC([BIL[0] + (bi % 2) * 0.03, BIL[1] + bi * 0.09, BIL[2] - (bi % 2) * 0.03], 0.48, 0.07, 0.35, C_ACIKY, 0.85);
  silindirC(DEF, 0.2, 0.3, C_ACIKM, 0.85);
  altigenC(DEPO_BILINC, 0.45, 0.24, C_ACIKY, 0.9); isik(DEPO_BILINC, 50, C_YESIL, 0.3); kesikC([DEPO_BILINC, [-2.7, -0.4, -1.1], BIL], C_ACIKY, 0.4, 0.06, 0.05);
  adim = 8;                                                                               // Masters: 491 kaynak sırtı (AA 308 mavi · SM 183 altın) · B: kaynak → çekirdek
  duzlemDortgen(MAS, MAS_A, -1.32, -0.8, 1.32, 0.8, C_ALTIN, 0.8);
  [-1.1, 1.1].forEach(function (x) { cz(duzlemP(MAS, MAS_A, x, -0.8), duzlemP(MAS, MAS_A, x, ZEMIN - MAS[1]), C_ALTIN, 0.45); });
  for (var ki = 0; ki < 491; ki++) { var raf = Math.floor(ki / 62), sut = ki % 62, kx = -1.18 + sut * 0.0385, ky = 0.66 - raf * 0.184; cz(duzlemP(MAS, MAS_A, kx, ky - 0.06), duzlemP(MAS, MAS_A, kx, ky + 0.06), ki < 308 ? C_MAVI : C_ALTIN, 0.95); }
  kesikC([duzlemP(MAS, MAS_A, 1.32, 0), [0, 0.05, 0]], C_ALTIN, 0.45, 0.06, 0.05);
  adim = 9;                                                                               // Fabrika zemini (521 kalem motor açılırken hat.json'dan) · programlar → probotlar
  kutuC([FAB[0], ZEMIN + 0.02, FAB[2]], FAB_W, 0.04, FAB_D, C_KAPI, 0.7);
  kesikC([[FAB[0] + FAB_W / 2, ZEMIN + 0.05, FAB[2] + 0.6], [-0.4, -0.2, -0.3]], C_KAPI, 0.4, 0.06, 0.05);
  adim = 10;                                                                              // recla.app · /app paneli (8 karo) · Supabase · Recla kod deposu
  duzlemDortgen(SITE, SITE_A, -1.85, -1.05, 1.85, 1.05, C_ACIKM, 0.85);
  [-1.5, 1.5].forEach(function (x) { cz(duzlemP(SITE, SITE_A, x, -1.05), duzlemP(SITE, SITE_A, x, ZEMIN - SITE[1]), C_ACIKM, 0.5); });
  [C_ACIKM, C_YESIL, C_ACIKM, C_ACIKM, C_KAPI, C_ALTIN, C_ACIKM, C_ACIKM].forEach(function (col, i) { var cx = i % 2 ? 0.88 : -0.88, cy = 0.68 - Math.floor(i / 2) * 0.46; duzlemDortgen(SITE, SITE_A, cx - 0.78, cy - 0.17, cx + 0.78, cy + 0.17, col, 0.95); });
  silindirC(SUPA, 0.35, 0.7, C_YESIL, 0.85); isik(SUPA, 34, C_YESIL, 0.25);
  altigenC(DEPO_KOD, 0.45, 0.24, C_ACIKM, 0.9); isik(DEPO_KOD, 50, C_MAVI, 0.3);
  kesikC([DEPO_KOD, duzlemP(SITE, SITE_A, 0, 1.05)], C_ACIKM, 0.5, 0.06, 0.05); kesikC([duzlemP(SITE, SITE_A, 1.85, -0.5), SUPA], C_YESIL, 0.5, 0.06, 0.05);
  adim = 11;                                                                              // iş ortağı: sunucu + telefon (Run Keyboard) · D: hüküm yolu · telefon → /app
  ORTAK.forEach(function (p, i) {
    kutuC(p, 0.55, 0.9, 0.45, C_YESIL, 0.9); kutuC(TELEFON[i], 0.17, 0.34, 0.03, C_ACIKY, 0.9); cz(TELEFON[i], p, C_ACIKY, 0.5);
    kesikC([p, [0.09, 0.05, 0]], C_YESIL, 0.45, 0.06, 0.05); kesikC([TELEFON[i], duzlemP(SITE, SITE_A, 1.85, -0.9)], C_ACIKY, 0.22, 0.05, 0.07);
  });
  adim = 12;                                                                              // MONEY IN · Authenticity Protocol · aylık abonelik
  halkaC(CEK, 0.09, 120, "xy", C_ALTIN, 0.5); for (var mb = 0; mb < 24; mb++) { var mbb = mb / 24 * Math.PI * 2; isik([Math.cos(mbb) * 0.09, 0.05 + Math.sin(mbb) * 0.09, 0], 4, C_ALTIN, 0.22); }
  kutuC(MONEYIN, 0.72, 0.72, 0.72, C_ALTIN, 1); kutuC(MONEYIN, 0.5, 0.5, 0.5, C_ALTIN, 0.5); isik(MONEYIN, 80, C_ALTIN, 0.45);
  TELEFON.forEach(function (t) { cz(t, MONEYIN, C_ALTIN, 0.3); });
  kesikC([MONEYIN, [MONEYIN[0], ZEMIN + 0.05, 2.6], [0, ZEMIN + 0.05, 2.6], OKUR], C_ALTIN, 0.55, 0.08, 0.06);

  // birim → çizimdeki parçalar (kartın altında "çizimde" bölümü; mevcut KART verisi)
  var CIZIMDE = {
    essence: ["essenceButun"], moduller: ["modul", "modulAI", "isleyis", "cekirdek"], karar: ["kiks"], kapi: ["kanca", "muhur", "cekirdek"],
    yer: ["depo", "kopya", "ekran", "air"], reader: ["okur", "klavye", "lockYolu"], recla: ["reader"], masters: [], fabrika: [], ekran: [],
    isortagi: ["ortak", "telefon", "hukumYolu"], moneyin: ["authenticity"]
  };
  var SANAT_AD = { essence: "essence", moduller: "modul", karar: "kiks", kapi: "kanca", yer: "depo", reader: "okur", recla: "sef", masters: "modul", fabrika: "akis", ekran: "kopya", isortagi: "ortak", moneyin: "authenticity" };

  /* ---------- sayfa iskeleti: 12 adım, her biri çizim + kartlar ---------- */
  var DURUM_AD = { VAR: "VAR", YARIM: "YARIM", YOK: "YOK" };
  function el(tag, cls, metin) { var e = document.createElement(tag); if (cls) e.className = cls; if (metin != null) e.textContent = metin; return e; }
  var resimler = [];
  for (var k = 1; k <= SON; k++) (function (k) {
    var sec = el("section", "adim"); sec.id = "adim-" + k;
    var ciz = el("div", "adim-cizim"); var img = el("img"); img.alt = "Adım " + k + ": " + BIRIM[k - 1].ad + " (çizim; dokunulmaz)"; img.decoding = "async";
    var yuk = el("span", "adim-yuk", "çiziliyor…"); ciz.appendChild(img); ciz.appendChild(yuk); resimler.push({ img: img, yuk: yuk });
    var yan = el("div", "adim-yan");
    var bas = el("div", "adim-bas"); bas.appendChild(el("span", "adim-no", "Adım " + k + " / " + SON)); bas.appendChild(el("span", "adim-lock", "Lockrule 0")); yan.appendChild(bas);
    yan.appendChild(el("h2", null, BIRIM[k - 1].ad));
    yan.appendChild(el("p", "adim-ozet", ADIM_OZET[k]));
    var kl = el("div", "adim-kartlar");
    for (var j = k; j >= 1; j--) (function (b, yeni) {
      var t = el("button", "birim" + (yeni ? " yeni" : "")); t.type = "button"; t.style.setProperty("--renk", RENK_HEX[b.renk] || RENK_HEX.soluk);
      var ust = el("span", "birim-ust"); ust.appendChild(el("span", "birim-no", String(b.adim))); if (yeni) ust.appendChild(el("span", "birim-yeni", "yeni"));
      var dc = el("span", "durum", DURUM_AD[b.durum] || b.durum); dc.setAttribute("data-d", b.durum); ust.appendChild(dc); t.appendChild(ust);
      t.appendChild(el("span", "birim-ad", b.ad)); t.appendChild(el("span", "birim-tur", b.tur));
      t.addEventListener("click", function () { kartAc(b); }); kl.appendChild(t);
    })(BIRIM[j - 1], j === k);
    yan.appendChild(kl);
    var ak = AKIS.filter(function (a) { return a.adim === k; });
    if (ak.length) { var ul = el("ul", "adim-akis"); ak.forEach(function (a) { var li = el("li", null, a.ad); li.style.setProperty("--renk", RENK_HEX[a.renk] || RENK_HEX.soluk); ul.appendChild(li); }); yan.appendChild(ul); }
    sec.appendChild(ciz); sec.appendChild(yan); kok.appendChild(sec);
  })(k);

  /* ---------- kart (Pokémon kartı): KATMANLAR verisi + çizimdeki parçaların mevcut KART verisi ---------- */
  function liste(baslik, arr, cls) { if (!arr || !arr.length) return null; var d = el("div", "pk-blok " + (cls || "")); d.appendChild(el("h3", null, baslik)); var ul = el("ul", "pk-liste"); arr.forEach(function (t) { ul.appendChild(el("li", null, t)); }); d.appendChild(ul); return d; }
  function kartAc(b) {
    var k = $("#ck-kart"), ic = $("#ck-pk-govde"); k.hidden = false; k.style.setProperty("--renk", RENK_HEX[b.renk] || RENK_HEX.soluk);
    $("#ck-pk-ad").textContent = b.ad; $("#ck-pk-tur").textContent = "Adım " + b.adim + " · " + b.tur;
    $("#ck-pk-sanat").innerHTML = SANAT[SANAT_AD[b.id]] || "";
    ic.textContent = "";
    ic.appendChild(el("p", "pk-ne", b.ne));
    if (b.nerede) ic.appendChild(el("p", "pk-satir", "Nerede: " + b.nerede));
    if (b.kim) ic.appendChild(el("p", "pk-satir", "Kim dokunur: " + b.kim));
    var bg = el("div", "pk-alt"); var du = el("span", "pk-durum", b.durum); du.setAttribute("data-d", b.durum); bg.appendChild(du); bg.appendChild(el("span", null, b.bugun)); ic.appendChild(bg);
    [liste("Senin sözün (K)", b.K, "K"), liste("Uzman · Kaynak İzi (U)", b.U, "U"), liste("Bizim ekimiz, uzman söylemiyor (E)", b.E, "E")].forEach(function (x) { if (x) ic.appendChild(x); });
    if (b.acik && b.acik !== "—") { var ac = el("div", "pk-blok acik"); ac.appendChild(el("h3", null, "Lockrule'suz açık nokta")); ac.appendChild(el("p", null, b.acik)); ic.appendChild(ac); }
    var parca = (CIZIMDE[b.id] || []).map(function (a) { return KART[a]; }).filter(Boolean);
    if (parca.length) {
      var cd = el("div", "pk-blok cizimde"); cd.appendChild(el("h3", null, "Çizimdeki parçalar (/sahne/cekirdek kartları)"));
      parca.forEach(function (p) {
        var pb = el("div", "pk-parca"); pb.appendChild(el("b", null, p.ad)); if (p.ne) pb.appendChild(el("p", null, p.ne));
        if (p.yapar && p.yapar.length) { var u1 = el("ul", "pk-liste"); p.yapar.forEach(function (t) { u1.appendChild(el("li", null, t)); }); pb.appendChild(u1); }
        if (p.yapamaz && p.yapamaz.length) { var u2 = el("ul", "pk-liste yok"); p.yapamaz.forEach(function (t) { u2.appendChild(el("li", null, t)); }); pb.appendChild(u2); }
        if (p.iz) pb.appendChild(el("p", "pk-iz", "Kaynak İzi · " + [p.iz[0], p.iz[1]].filter(Boolean).join(" · ") + " · “" + p.iz[2] + "”"));
        cd.appendChild(pb);
      });
      ic.appendChild(cd);
    }
    ic.appendChild(el("p", "pk-muhur", "Lockrule 0: bu kartın hiçbir satırı mühürlü değil."));
    k.scrollTop = 0;
  }
  function kartKapat() { $("#ck-kart").hidden = true; }
  $("#ck-kart-kapat").addEventListener("click", kartKapat);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") kartKapat(); });
  $("#ck-kart").addEventListener("click", function (e) { if (e.target === e.currentTarget) kartKapat(); });

  /* ---------- çizim: veriyi yükle, her adımı bir kez çiz, resme al ---------- */
  Promise.all([
    B.al("/robots/hareket.json").catch(function () { return null; }),
    B.al("/robots/anlik.json").catch(function () { return null; }),
    B.al(B.KOK + "kadro.json").catch(function () { return null; }),
    B.al(B.KOK + "odul.json").catch(function () { return null; }),
    B.al("/assets/sahne-fabrika/hat.json").catch(function () { return null; })
  ]).then(function (v) {
    var veri = { hareket: v[0], anlik: v[1], kadro: v[2], odul: v[3], tam: null };
    if (!veri.hareket) { resimler.forEach(function (r) { r.yuk.textContent = "veri okunamadı"; }); return; }
    var S = B.sahneKur(veri);
    // Fabrika'nın 521 kalemi (adım 9): huni sıraları, tür rengi
    adim = 9; (function (hat) {
      if (!hat || !hat.kalem) return; var a = hat.alanlar || [], ti = a.indexOf("tur"), hi = a.indexOf("huni"), say = {};
      var TR = { robot: [0.204, 0.78, 0.349], tool: [0.36, 0.62, 1], skill: [1, 0.82, 0.5], engine: [1, 0.77, 0.24], loop: [0.61, 0.77, 1], system: [1, 0.62, 0.04], workflow: [0.75, 0.52, 0.99], swarm: [1, 0.42, 0.38], belirsiz: [0.42, 0.45, 0.5] };
      hat.kalem.forEach(function (kl) { var h = kl[hi] || 0, c = (say[h] = (say[h] || 0) + 1), x = FAB[0] - FAB_W / 2 + 0.1 + (c - 1) * 0.038, z = FAB[2] - FAB_D / 2 + 0.2 + h * 0.4; cz([x, ZEMIN + 0.04, z], [x, ZEMIN + 0.2, z], TR[(hat.turler || [])[kl[ti]]] || TR.belirsiz, 1); });
    })(v[4]);
    // C · soru → hüküm (adım 7): bir probottan Kaynak İzi Karar Sistemi'ne mavi kesik çizgi; probot haleleri
    adim = 7; if (S.dugumler.length) kesikC([S.dugumler[0].p, [0.07, 0.05, 0]], C_MAVI, 0.6, 0.02, 0.02);
    S.dugumler.forEach(function (d) { isik(d.p, d.lider ? 26 : 16, d.lider ? [0.9, 0.95, 1] : B.YESIL, 0.35); });
    // çekirdek noktaları (sahne.js sırası): altın 0–519 · Essence 520–819 · İşleyiş 820–909 · modül 910–1400 · Kanca 1401–1730 · sarmal 1731–1911 · okuyucu 1912–2051
    var cekAdim = new Uint8Array(S.CL.length);
    for (var i = 0; i < S.CL.length; i++) cekAdim[i] = i < 520 ? 2 + (i % 3) : i < 820 ? 1 : i < 910 ? 2 : i < 1401 ? 2 : i < 1731 ? 4 : i < 1912 ? 4 : 3;   // altın küre 2'de belirir, 4'te tamamlanır
    var lob = new Float32Array(B.LOB_SAYISI * 4);
    S.loblar.forEach(function (l) { var j = B.sinifNo(l.h), c = B.RENK[l.h]; lob[j * 4] = c[0]; lob[j * 4 + 1] = c[1]; lob[j * 4 + 2] = c[2]; lob[j * 4 + 3] = 0.18; });
    var LOB_EK = { 19: [1, 0.77, 0.24, 1.0], 20: [1, 0.60, 0.0, 1.0], 21: [0.36, 0.62, 1.0, 0.32], 22: [1, 0.27, 0.23, 0.42], 23: [0.62, 0.82, 1.0, 1.0], 24: [1, 0.82, 0.5, 0.85], 25: [0.46, 0.56, 0.80, 0.9] };
    Object.keys(LOB_EK).forEach(function (kk) { var c = LOB_EK[kk], o = kk * 4; lob[o] = c[0]; lob[o + 1] = c[1]; lob[o + 2] = c[2]; lob[o + 3] = c[3]; });
    var tuval = document.createElement("canvas"), BOY = 1080; tuval.width = BOY; tuval.height = BOY;
    // açı her adımda sabit (yaw 0.9, Fable'ın): çekirdek adımları (1–4) pitch 0.62, Reader Core Essence'in beş kristali üst üste binmesin; dış adımlarda (5–12) pitch 0.55, evren kareyi doldursun
    var yaw = 0.9, pitch = 0.3, fov = 0.7, PR = B.perspektif(fov, 1, 0.004, 300), isikT = new Float32Array(4096 * 8);
    var beyinOrnek = []; for (var bi2 = 0; bi2 < S.N; bi2 += 37) beyinOrnek.push([S.P[bi2 * 3], S.P[bi2 * 3 + 1], S.P[bi2 * 3 + 2]]);
    function kameraUzak(noktalar) {   // merkez çekirdekte sabit; adımın bütün parçaları kareye sığana kadar geri çekil
      var f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
      for (var D = 0.04; D < 200; D *= 1.03) {
        var g = [CEK[0] + f[0] * D, CEK[1] + f[1] * D, CEK[2] + f[2] * D], M2 = B.carp(PR, B.bak(g, CEK, [0, 1, 0])), sigdi = true;
        for (var q = 0; q < noktalar.length && sigdi; q++) { var cc = B.yansit(M2, noktalar[q]); if (cc[3] <= 0 || Math.abs(cc[0] / cc[3]) > 0.9 || Math.abs(cc[1] / cc[3]) > 0.9) sigdi = false; }
        if (sigdi) return D;
      }
      return 200;
    }
    var cizici = null, sira = 0, ozet = [];
    function adimCiz(k) {
      // adımın sahnesi: o ana kadarki birimler
      var C = [], CL = [], nok = [];
      for (var i = 0; i < S.CL.length; i++) if (cekAdim[i] <= k) { C.push(S.C[i * 3], S.C[i * 3 + 1], S.C[i * 3 + 2]); CL.push(S.CL[i]); nok.push([S.C[i * 3], S.C[i * 3 + 1], S.C[i * 3 + 2]]); }
      for (var j = 0; j < PCL.length; j++) if (PAD[j] <= k) { C.push(PC[j * 3], PC[j * 3 + 1], PC[j * 3 + 2]); CL.push(PCL[j]); nok.push([PC[j * 3], PC[j * 3 + 1], PC[j * 3 + 2]]); }
      var H = []; for (var h = 0; h < HAD.length; h++) if (HAD[h] <= k) { for (var x = 0; x < 16; x++) H.push(HS[h * 16 + x]); nok.push([HS[h * 16], HS[h * 16 + 1], HS[h * 16 + 2]], [HS[h * 16 + 8], HS[h * 16 + 9], HS[h * 16 + 10]]); }
      var beyin = k >= 7; pitch = k >= 5 ? 0.55 : 0.62;
      if (beyin) nok = nok.concat(beyinOrnek);
      var Sk = { N: beyin ? S.N : 0, P: S.P, Lob: S.Lob, R: beyin ? S.R : new Float32Array(0), C: new Float32Array(C), CL: new Float32Array(CL), H2: new Float32Array(H), hatlar: beyin ? S.hatlar : [] };
      var D = kameraUzak(nok);
      var f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
      var M = B.carp(PR, B.bak([CEK[0] + f[0] * D, CEK[1] + f[1] * D, CEK[2] + f[2] * D], CEK, [0, 1, 0]));
      var nI = 0;
      function koy(p, boy, c, a) { if (nI >= 4096) return; var o = nI * 8; isikT[o] = p[0]; isikT[o + 1] = p[1]; isikT[o + 2] = p[2]; isikT[o + 3] = boy; isikT[o + 4] = c[0]; isikT[o + 5] = c[1]; isikT[o + 6] = c[2]; isikT[o + 7] = a; nI++; }
      if (k >= 2) koy(CEK, 26, [1, 0.9, 0.62], 0.5 * Math.min(1, (k - 1) / 3));   // çekirdek ışıltısı: altın küreyle birlikte büyür
      ISIK.forEach(function (s) { if (s[0] <= k) koy([s[1], s[2], s[3]], s[4], [s[5], s[6], s[7]], s[8]); });
      cizici = B.gl2Cizici(tuval, Sk);
      if (!cizici) throw new Error("WebGL2 yok");
      cizici.ciz(new Float32Array(M), new Float32Array([BOY / 400 * 1.1, 1, D, 0]), lob, isikT, nI, beyin ? 0.12 : 0);
      ozet.push({ adim: k, uzak: +D.toFixed(3), pitch: pitch, nokta: cizici.nokta, cizgi: H.length / 8 / 2 });
      return tuval.toDataURL("image/jpeg", 0.9);
    }
    function sonraki() {
      if (sira >= SON) { window.__adimlar = { ozet: ozet }; return; }
      var k = ++sira, r = resimler[k - 1];
      try { r.img.src = adimCiz(k); r.img.onload = function () { r.yuk.hidden = true; }; }
      catch (e) { console.error("adimlar", e); r.yuk.textContent = "çizilemedi (WebGL2)"; }
      setTimeout(sonraki, 0);   // sayfa donmasın: adımlar sırayla
    }
    sonraki();
  });
})();

#!/usr/bin/env node
// Recla Paylaşım · yerel MCP sunucusu (stdio, JSON-RPC 2.0, bağımlılık yok).
// Claude bu araçlarla hesapları, tarzları, takvimi, onay kuyruğunu yönetir; Higgsfield'da üretir; Meta'da paylaşır.
// Geri dönüşü olmayan ya da kredi harcayan araçlar (onayla, paylas, paylasim_kipi, uretimi_yeniden_gonder) _meta
// "anthropic/requiresUserInteraction" taşır: otomatik kiplerde de her çağrıda insan onayı istenir (ölçüm: olcum/OZET.md §4).
// 0.5.0 (18 Kas, depoda): başsız kip izin listesi (sunucudaki claude -p), sınırsız yol (video_uret yol sinirsiz + disaridan_al).
// 0.4.3 (bağımsız son denetim DZ-1, DZ-4, DZ-7): video_uret takvim_saati (sohbetten takvim saatinin videosu yuvaya bağlanır), onayi_geri_al,
// aciklama_degistir, saati_degistir, tarz_duraklat, gunleri_ayarla; gün tavanı doğrudan 1080p'ye göre 960.
// Üretim akışı (prototip 3.2, KOPRU_FARK D1): her hesapta video_uret ve takvimIsle doğrudan 1080p üretir; onaylanan dosya yayına giden dosyadır.
// Taslak seçeneği video_uret'in giriş şemasında yok (şefin kararı, denetim 0.4 K9-D1): taslağın son hâlle aynı çekim olduğu canlıda
// ölçülene dek. 480p taslak iç işlevi (onayla aynı çekimi 1080p'ye kesinleştirir) ölçüm için duruyor; araçtan yalnız sınamada (PAYLASIM_SINAMA=1). Onaydan sonra zamanlanır (Facebook: Meta'da SCHEDULED, UYARLAMALAR.md:29; Instagram: yerel takvim).
// Eşzamanlılık (denetim K02): durum dosyası süreçler arası kilitle ve yazım sayacıyla yazılır (ortak.mjs). Uzun işler (üretim, kesinleştirme,
// Meta yükleme ve kaldırma) üç adımdır: (1) kilitle, oku, öğeye sahiplik işareti yaz; (2) kilit dışında dış işi yap; (3) yeniden kilitle,
// yeniden oku, yalnız o öğeyi güncelle. Başka süreçte verilen ret, uzun işin sonunda ezilmez.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { KopruHatasi, SINAMA, VERI, canli, durumIslem, durumOku, gunluk, jetonAl, kilitleriBirak, kimlik, maskele, ortanca, KAYNAK, yerelGun } from './ortak.mjs'
import { FB_ZAMAN, metaIstemci } from './meta.mjs'
import { VARSAYILAN, higgsfield, sureSinirla } from './higgsfield.mjs'
import { bilgi, kareCikar, reelsUygun } from './video.mjs'
import { kanalCoz, kanalTara, ytAnahtar } from './youtube.mjs'
import { BULUNAN_KARE, GORSEL_UZANTI, YUKLEME, bicimKartiYaz, gorselBilgi, bulunanKareleri, bulunanlar, geciciSupur, izlenenEkle, izlenenKaldir, taramaIsle, taramaTopla, tarzaCevir, reddedilenBuda, yuklenenDizini, yuklenenEkle } from './bulucu.mjs'

const SURUMLER = ['2025-06-18', '2025-03-26', '2024-11-05']
const ONAY = { 'anthropic/requiresUserInteraction': true }
// Başsız kip (sunucuda `claude -p`, K4 kararı 18 Kas): yalnız bu izin listesindeki araçlar görünür ve çağrılır; listede olmayan
// (yeni araçlar dahil) kapalıdır (#245 denetimi, bulgu 3). Kapalı: insan onayı isteyen 6 araç (_meta ONAY) ve takvimi_isle
// (takvimi işçinin kendi zamanlayıcısı işler). Başsızda kural aşma (zorla) yok, video her hesapta Onay'a düşer, onaysız (otomatik)
// paylaşan hesabın takvimi açılmaz (bulgu 1). Paylaşım yalnız ekrandaki insan onayından sonra olur.
const BASSIZ = process.env.PAYLASIM_BASSIZ === '1'
const BASSIZ_ACIK = new Set(['hesaplari_listele', 'tarzlari_listele', 'tarz_ekle', 'takvimi_goster', 'saat_ekle', 'hesabi_incele', 'kare_cikar',
  'video_uret', 'disaridan_al', 'onay_kuyrugu', 'onayi_geri_al', 'aciklama_degistir', 'tarz_duraklat', 'gunleri_ayarla', 'reddet', 'revize_iste',
  'hangisi_tutuyor', 'izlenen_ekle', 'izlenen_kaldir', 'bulucu_tara', 'bulunanlari_listele', 'bulunan_kareleri', 'bicim_karti_yaz', 'bulunandan_tarz'])
const HESAP = { type: 'string', description: 'Hesap, ör. @recla.app' }
// Kurulum tohumunun sınama kimlikleri (ortak.mjs TOHUM): bu kimlikli hesaplar gerçek değildir; takvim onlar için üretmez.
const ORNEK_KIMLIK = /^(17841400000000001|17841400000000002|100000000000001|100000000000002)$/
const ornekHesap = h => !!h && (ORNEK_KIMLIK.test(String(h.ig_kimlik || '')) || ORNEK_KIMLIK.test(String(h.sayfa_kimlik || '')))
const KUNDUZ = path.join(KAYNAK, 'recla-kunduz-isaret.png')
const DENEME_ILK = 3 // yeni tarzın ilk 3 videosu deneme Reels olarak gider (UYARLAMALAR.md:37), tarz başına sayaç `ig_paylasim`
const ACILIS = { kendisi: 'SS_PERFORMANCE', elle: 'MANUAL' }
const URETIM_DENEME = 3 // takvim saatinde iş açılmadan düşen üretim en çok 3 kez denenir
const DENEME = { type: 'boolean', description: 'Instagram deneme Reels: önce takip etmeyenlere gösterilir. Verilmezse tarzın ilk 3 videosunda açık, sonra kapalı.' }
const DENEME_ACILIS = { type: 'string', enum: ['kendisi', 'elle'], description: 'kendisi: iyi giderse Instagram herkese açar (SS_PERFORMANCE, varsayılan) · elle: yalnız Instagram uygulamasından açılır (MANUAL)' }
const KAPAK = { type: 'integer', minimum: 0, description: 'Kapak karesi, videonun başından milisaniye (Instagram thumb_offset). Verilmezse son 3 karenin ortancası (kapak son karelere konur).' }
// `simdi` (sahte saat) yalnız sınamada: PAYLASIM_SINAMA=1 değilse şemada yok ve verilirse reddedilir (denetim K08).
const SIMDI = () => (SINAMA() ? { simdi: { type: 'string', description: 'ISO zaman (yalnız sınama, PAYLASIM_SINAMA=1)' } } : {})

const ARACLAR = [
  { name: 'hesaplari_listele', title: 'Hesapları listele', description: 'Bağlı hesapları, platformlarını, paylaşım kipini (onay ister ya da otomatik) ve tarz sayısını verir.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: 'hesap_ekle', title: 'Hesap ekle', description: 'Gerçek Instagram ve Facebook hesabını kimlikleriyle ekler ya da kimliklerini günceller (ekrandaki Bağlantılar formu). Örnek kimlikli hesaplar kaldırılır. Meta anahtarı varsa kimlikler Meta\'dan doğrulanır.', inputSchema: { type: 'object', properties: { hesap: { type: 'string', description: 'Hesap adı, @ ile (ör. @recla.app)' }, ig_kimlik: { type: 'string', description: 'Instagram işletme hesabı kimliği (rakam)' }, sayfa_kimlik: { type: 'string', description: 'Facebook Sayfa kimliği (rakam)' }, platformlar: { type: 'array', items: { type: 'string', enum: ['instagram', 'facebook'] } }, onay_iste: { type: 'boolean' } }, required: ['hesap', 'platformlar'], additionalProperties: false } },
  { name: 'hesap_kaldir', title: 'Hesabı kaldır', description: 'Hesabı bağlantılardan kaldırır; kuyrukta sonuçlanmamış videosu varsa kaldırmaz.', inputSchema: { type: 'object', properties: { hesap: HESAP }, required: ['hesap'], additionalProperties: false } },
  { name: 'tarzlari_listele', title: 'Tarzları listele', description: 'Bir hesabın tarzlarını ve altına yazılan notları verir.', inputSchema: { type: 'object', properties: { hesap: HESAP }, required: ['hesap'], additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: 'tarz_ekle', title: 'Tarz ekle', description: 'Hesaba yeni bir tarz ekler (ad, not, süre). Görselden tarz eklerken notu görselin tarifinden yaz.', inputSchema: { type: 'object', properties: { hesap: HESAP, ad: { type: 'string', minLength: 2, maxLength: 40 }, not: { type: 'string', maxLength: 1000 }, sure: { type: 'integer', minimum: 3, maximum: 30 } }, required: ['hesap', 'ad'], additionalProperties: false } },
  { name: 'takvimi_goster', title: 'Takvimi göster', description: 'Hesabın paylaşım günlerini ve saatlerini (saat başına tarzlar) verir; takvim saatine bağlı olmayan tek seferlik saatli videolar ayrı listede (tek_seferlik).', inputSchema: { type: 'object', properties: { hesap: HESAP }, required: ['hesap'], additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: 'saat_ekle', title: 'Takvime saat ekle', description: 'Takvime bir saat ekler. Birden çok tarz verilirse günde biri gider (sırayla ya da Recla seçer). Instagram kuralı: günde en çok 2 video, aralarında en az 6 saat.', inputSchema: { type: 'object', properties: { hesap: HESAP, saat: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' }, tarzlar: { type: 'array', items: { type: 'string' }, minItems: 1 }, secim: { type: 'string', enum: ['sirayla', 'recla_secsin'] }, yerler: { type: 'array', items: { type: 'string', enum: ['instagram', 'facebook'] }, minItems: 1 }, zorla: { type: 'boolean', description: 'Kuralı bilerek aşmak için true' } }, required: ['hesap', 'saat', 'tarzlar', 'yerler'], additionalProperties: false } },
  { name: 'saat_kaldir', title: 'Takvimden saat kaldır', description: 'Takvimden bir saati kaldırır; o saatte artık video üretilmez. O saatin üretilmiş, henüz paylaşılmamış videosu takvimden kopar: Onay\'da "saat kaldırıldı" olarak kalır, takvimle paylaşılmaz (Facebook\'ta Meta\'da zamanlıysa önce Meta\'dan kaldırılır). Sonra onaylarsan saatsiz onaylanır ve yalnız paylas ile elle gider; istemezsen reddet. Meta\'dan kaldırma düşerse saat yine kalkar; kaldırmayı yeniden denemek için kuyruk_kimligi ile çağır.', inputSchema: { type: 'object', properties: { hesap: HESAP, saat: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' }, kuyruk_kimligi: { type: 'string', description: 'Yalnız yeniden deneme: saati zaten kalkmış videonun Meta\'daki Facebook zamanlamasını yeniden kaldırmayı dener (saat verilmez).' } }, required: ['hesap'], additionalProperties: false }, annotations: { destructiveHint: true }, _meta: ONAY },
  { name: 'paylasim_kipi', title: 'Paylaşım kipini değiştir', description: 'Hesabın "paylaşmadan önce onay iste" ayarını açar ya da kapatır. Kapatınca bundan sonraki videolar saatinde onaysız paylaşılır. Kapatırken Onay\'da bekleyen videolar için seçim (bekleyenler): kalsin (varsayılan; yine onayını bekler, onaylanmazsa saatinde atlanır) ya da onaylanmis_say (her biri onaylanır ve saatinde paylaşılır; bunu seçmek onları onaylamaktır). Biçimi değişmiş video ikisinde de gözle onay bekler.', inputSchema: { type: 'object', properties: { hesap: HESAP, onay_iste: { type: 'boolean' }, bekleyenler: { type: 'string', enum: ['kalsin', 'onaylanmis_say'], description: 'Yalnız kapatırken: Onay\'da bekleyen videolar ne olsun. Varsayılan kalsin.' } }, required: ['hesap', 'onay_iste'], additionalProperties: false }, _meta: ONAY },
  { name: 'hesabi_incele', title: 'Hesabı incele', description: 'Herkese açık bir profesyonel Instagram hesabının son gönderilerini resmî Business Discovery ile okur; hit videoları izlenmenin hesabın ortancasına oranıyla sıralar. Tarayıcıyla profil gezilmez. Ham veri yalnız yanıtta döner, diske yazılmaz.', inputSchema: { type: 'object', properties: { hesap: { ...HESAP, description: 'Sorguyu yapan kendi hesabımız' }, kullanici: { type: 'string', description: 'İncelenecek hesabın kullanıcı adı (@ olmadan)' }, adet: { type: 'integer', minimum: 10, maximum: 100 } }, required: ['hesap', 'kullanici'], additionalProperties: false }, annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: 'kare_cikar', title: 'Videodan kare çıkar', description: 'Kuyruktaki kendi videomuzdan eşit aralıklı küçük kareler çıkarır ve görsel olarak döndürür (Claude videoyu karelerden görür).', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' }, adet: { type: 'integer', minimum: 1, maximum: 8 } }, required: ['kuyruk_kimligi'], additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: 'video_uret', title: 'Video üret', description: 'Hesabın bir tarzında, Recla kunduzuyla Higgsfield\'da video üretir (en yüksek kaliteli model, 9:16). Her hesapta doğrudan 1080p, en yüksek kalite: onaylanan dosya yayına giden dosyadır (taslak seçeneği yok). İş ve gün başına kredi tavanı aşılırsa gönderilmez. Higgsfield biçimi (oran, çözünürlük, süre) değiştirirse video kipten bağımsız onay bekler. Saatli (tek seferlik) video hemen üretilir ve Onay\'a düşer (kredi o an düşer); takvimdeki bir saatin videosuysa takvim_saati ile üretilir (tek seferlik sayılmaz); Instagram kuralı kredi düşmeden önce denetlenir; saatine kadar onaylanmazsa atlanır. Yarıda kalan üretim yeniden gönderilmez, takvimi_isle sürdürür.', inputSchema: { type: 'object', properties: { hesap: HESAP, tarz: { type: 'string' }, istem: { type: 'string', maxLength: 2000, description: 'Bu videoya özel sahne tarifi' }, sure: { type: 'integer', minimum: 3, maximum: 30 }, altyazi: { type: 'string', maxLength: 2200 }, yerler: { type: 'array', items: { type: 'string', enum: ['instagram', 'facebook'] }, description: 'Hesabın bağlı olduğu platformlardan' }, saat: { type: 'string', description: 'ISO zaman; yoksa onaylanınca hemen paylaşılabilir. takvim_saati ile verilirse yalnız günü okunur.' }, takvim_saati: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', description: 'Takvimdeki bu saatin o günkü videosu olarak üret (sohbetten "bugünkü 19:30 videosunu üret"). Video o saatin takvim yuvasına bağlanır: takvimi_isle o saati ikinci kez üretmez (kredi bir kez düşer), saat_kaldir onu da koparır, Instagram kuralı kendi takvim saatine çarptırılmaz. Gün: saat verilirse onun günü, verilmezse bugün; tarz o saatin tarzlarından olmalı, yerler verilmezse o saatin yerleri.' }, zorla: { type: 'boolean', description: 'Saatli videoda Instagram kuralını (günde en çok 2, aralarında en az 6 saat; takvim saatleri ve öbür tek seferlik videolarla) bilerek aşmak için true. Verilmezse kural bozulunca video yalnız Facebook\'a gider (hesap bağlıysa) ya da üretilmez (KURAL).' }, yol: { type: 'string', enum: ['kredi', 'sinirsiz'], description: 'kredi (varsayılan): köprü Higgsfield CLI ile üretir, kredi düşer. sinirsiz: köprü üretmez, kredi düşmez; kuyrukta sinirsiz_bekliyor satırı ve Cowork ya da Claude sohbetindeki Higgsfield bağlayıcısı (sınırsız paket) için tarif döner; video orada üretilince disaridan_al ile gelir. Yalnız insan isteğiyle; takvim bu yolu kendiliğinden seçmez.' }, deneme: DENEME, deneme_acilis: DENEME_ACILIS, kapak_ms: KAPAK }, required: ['hesap', 'tarz'], additionalProperties: false } },
  { name: 'disaridan_al', title: 'Dışarıda üretileni al', description: 'Higgsfield\'da köprü dışında (Cowork ya da Claude sohbeti, sınırsız paket; ya da web) üretilmiş videoyu kuyruğa alır: video_uret yol sinirsiz satırına (kuyruk_kimligi) bağlar ya da hesap ve tarzla yeni satır açar. Video Higgsfield adresinden indirilir, Reels uygunluğu ölçülür; her hesapta Onay\'a düşer (kip otomatik olsa da). Köprü kredi harcamaz. Aynı Higgsfield işi (aynı adres ya da verilmişse aynı iş kimliği) iki kez alınmaz.', inputSchema: { type: 'object', properties: { url: { type: 'string', description: 'Higgsfield sonuç mp4 adresi (show_generations ya da üretim sonucu)' }, uretim_kimligi: { type: 'string', description: 'Higgsfield iş kimliği; isteğe bağlı (ekrandan yalnız bağlantı gelir)' }, kuyruk_kimligi: { type: 'string', description: 'video_uret yol sinirsiz ile açılan satır' }, hesap: HESAP, tarz: { type: 'string' }, altyazi: { type: 'string', maxLength: 2200 }, yerler: { type: 'array', items: { type: 'string', enum: ['instagram', 'facebook'] } }, saat: { type: 'string', description: 'ISO zaman (yeni satırda)' }, model: { type: 'string', description: 'Higgsfield model kimliği; yalnız kayıt için' } }, required: ['url'], additionalProperties: false }, annotations: { openWorldHint: true } },
  { name: 'uretimi_yeniden_gonder', title: 'Üretimi yeniden gönder', description: 'Gönderimi belirsiz kalan (Higgsfield cevap vermedi, mutabakatta iş bulunamadı) ya da hata veren üretimi yeniden gönderir. Yeni iş açılır ve kredi yeniden düşebilir; bu yüzden insan onayı ister.', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' } }, required: ['kuyruk_kimligi'], additionalProperties: false }, _meta: ONAY },
  { name: 'onay_kuyrugu', title: 'Onay kuyruğu', description: 'Onay bekleyen, üretimde, sorunlu, zamanlanan ve sonuçlanan videoları verir (taslak mı, çözünürlük, süre, uyarılar, taslak ve son hâl kredisi, Facebook Meta\'da zamanlandı mı).', inputSchema: { type: 'object', properties: { hesap: HESAP }, additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: 'onayla', title: 'Videoyu onayla', description: 'Kuyruktaki videoyu onaylar. Taslaksa aynı çekimi 1080p\'ye kesinleştirir (son hâl kredisi bu adımda düşer; tahmini kuyrukta yazılı), sonra zamanlar: saati 10 dk-29 gün ilerideyse Facebook videosu Meta\'da zamanlanır (SCHEDULED; Mac kapalıyken de çıkar); Instagram saatinde yerel takvimle paylaşılır. Saat yoksa hemen paylaşılabilir hâle gelir. Kesinleşen videoda Higgsfield biçimi değiştirdiyse zamanlanmaz, ikinci onay ister.', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' }, kapak_ms: KAPAK, deneme: DENEME, deneme_acilis: DENEME_ACILIS, yeniden_gonder: { type: 'boolean', description: 'Kesinleştirme gönderimi belirsiz kaldıysa ve mutabakatta iş bulunamadıysa yeni iş açmak için true (kredi yeniden düşebilir).' } }, required: ['kuyruk_kimligi'], additionalProperties: false }, _meta: ONAY },
  { name: 'onayi_geri_al', title: 'Onayı ya da reddi geri al', description: 'Onaylanmış (ya da otomatik kipte zamanlanmış) veya reddedilmiş, henüz paylaşılmamış videoyu yeniden Onay\'a döndürür: yine onay bekler. Facebook\'ta Meta\'da zamanlıysa önce Meta\'dan kaldırılır. Saati takvimden kalkmış video yine "saat kaldırıldı" olarak döner, takvimle gitmez (şefin kararı K8). Saati geçmiş reddedilen video geri alınmaz.', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' } }, required: ['kuyruk_kimligi'], additionalProperties: false } },
  { name: 'aciklama_degistir', title: 'Açıklamayı değiştir', description: 'Paylaşılmamış videonun açıklamasını (altyazı) değiştirir; en çok 5 etiket. Onaylanmış videoda onay düşer, yeniden onay ister; Facebook\'ta Meta\'da zamanlıysa önce Meta\'dan kaldırılır (yeni onayda yeni açıklamayla yeniden zamanlanır).', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' }, aciklama: { type: 'string', maxLength: 2200 } }, required: ['kuyruk_kimligi', 'aciklama'], additionalProperties: false } },
  { name: 'saati_degistir', title: 'Videonun saatini değiştir', description: 'Yalnız bu videonun paylaşım saatini değiştirir; takvim değişmez. Takvim videosunda yeni saat aynı gün olmalı. Instagram kuralı (günde en çok 2, aralarında en az 6 saat) videonun kendi saati dışarıda tutularak denetlenir; bozulursa değişmez (KURAL; bilerek aşmak için zorla). Onaylı videonun Facebook zamanlaması Meta\'da yeni saate taşınır (önce kaldırılır, sonra yeniden zamanlanır).', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' }, saat: { type: 'string', description: 'ISO zaman' }, zorla: { type: 'boolean' }, ...SIMDI() }, required: ['kuyruk_kimligi', 'saat'], additionalProperties: false }, _meta: ONAY },
  { name: 'tarz_duraklat', title: 'Tarzı duraklat', description: 'Tarzı duraklatır ya da yeniden açar. Duraklatılan tarzdan takvim video üretmez; o saatin öbür tarzları sırayla gider, saatte başka tarz yoksa o saat boş geçer. Tarz silinmez.', inputSchema: { type: 'object', properties: { hesap: HESAP, tarz: { type: 'string' }, duraklat: { type: 'boolean' } }, required: ['hesap', 'tarz', 'duraklat'], additionalProperties: false } },
  { name: 'gunleri_ayarla', title: 'Paylaşım günlerini ayarla', description: 'Takvimin paylaşım günlerini yazar (1 = Pazartesi … 7 = Pazar; en az bir gün). Seçilmeyen günde takvim video üretmez.', inputSchema: { type: 'object', properties: { hesap: HESAP, gunler: { type: 'array', items: { type: 'integer', minimum: 1, maximum: 7 }, minItems: 1 } }, required: ['hesap', 'gunler'], additionalProperties: false } },
  { name: 'reddet', title: 'Videoyu reddet', description: 'Videoyu reddeder; o saatte paylaşım olmaz, takvim değişmez. Facebook videosu Meta\'da zamanlıysa önce Meta\'dan kaldırılır; kaldırılamazsa ret tamamlanmaz ve yanıt bunu açıkça yazar.', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' }, neden: { type: 'string' } }, required: ['kuyruk_kimligi'], additionalProperties: false } },
  { name: 'revize_iste', title: 'Revize iste', description: 'Videoya revize notu düşer; yeni sürüm video_uret ile bu notla üretilir. Facebook videosu Meta\'da zamanlıysa önce Meta\'dan kaldırılır.', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' }, ne_degissin: { type: 'string', minLength: 3 } }, required: ['kuyruk_kimligi', 'ne_degissin'], additionalProperties: false } },
  { name: 'paylas', title: 'Paylaş', description: 'Onaylanmış videoyu Instagram ve/veya Facebook\'ta yapay zekâ etiketiyle paylaşır. Onay isteyen hesapta onaysız video paylaşılmaz; biçimi değişmiş video onaysız paylaşılmaz.', inputSchema: { type: 'object', properties: { kuyruk_kimligi: { type: 'string' }, yeniden_dene: { type: 'boolean', description: 'Önceki gönderimi yarıda kalmış (süreç kapanmış) platformu yeniden göndermek için true; yayınlanmış olabilir, önce hesaptan bak.' } }, required: ['kuyruk_kimligi'], additionalProperties: false }, annotations: { destructiveHint: true, openWorldHint: true }, _meta: ONAY },
  { name: 'hangisi_tutuyor', title: 'Hangisi tutuyor', description: 'Hesabın kendi Instagram paylaşımlarının iç görülerini okur (izlenme, erişim, ortalama izleme, kaldı % = 100 − ilk 3 sn atlama oranı, paylaşım, kaydetme) ve tarz başına izlenme katını (hesabın kendi ortancasına göre) sıralar. Meta verisi 48 saate dek gecikebilir; boş ölçü null döner, 0 sayılmaz.', inputSchema: { type: 'object', properties: { hesap: HESAP }, required: ['hesap'], additionalProperties: false }, annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: 'takvimi_isle', title: 'Takvimi işle', description: 'Zamanı gelen saatler için videoyu üretir ve kipe göre Onay\'a koyar ya da paylaşır; saati geçen onaysız videoyu atlar. Takvim saatine bağlı olmayan, saati gelmiş onaylı videoları da paylaşır. Yarıda kalan üretimleri yeniden göndermeden sürdürür. Zamanlanmış görev bunu çağırır; aynı saat iki kez işlenmez; bir saatin hatası turu durdurmaz.', inputSchema: { type: 'object', properties: { ...SIMDI() }, additionalProperties: false } },
  { name: 'izlenen_ekle', title: 'İzlenen hesap ekle', description: 'Bulucunun düzenli tarayacağı hesabı ekler: herkese açık profesyonel bir Instagram hesabı ya da bir YouTube kanalı (@kanal, kanal bağlantısı ya da UC… kimliği; resmî YouTube Data API ile, YouTube API anahtarı gerekir). Her platformda hesap başına en çok 25. LinkedIn taranamaz (girişsiz erişim yok, 18 Kas ölçümü HTTP 403).', inputSchema: { type: 'object', properties: { hesap: HESAP, kullanici: { type: 'string', description: 'Instagram kullanıcı adı ya da YouTube @kanal / kanal bağlantısı / UC… kimliği' }, platform: { type: 'string', enum: ['instagram', 'youtube'], description: 'Varsayılan instagram' } }, required: ['hesap', 'kullanici'], additionalProperties: false } },
  { name: 'izlenen_kaldir', title: 'İzlenen hesabı çıkar', description: 'Trend için izlenen hesabı listeden çıkarır; ondan bulunan videolar ve biçim kartları kalır.', inputSchema: { type: 'object', properties: { hesap: HESAP, kullanici: { type: 'string', description: 'Kullanıcı adı ya da YouTube kanal kimliği, @ ile ya da @ olmadan' }, platform: { type: 'string', enum: ['instagram', 'youtube'], description: 'Aynı ad iki platformda izleniyorsa gerekir' } }, required: ['hesap', 'kullanici'], additionalProperties: false } },
  { name: 'bulucu_tara', title: 'Bulucuyu çalıştır', description: 'İzlenen hesapları tarar: Instagram resmî Business Discovery ile (Meta jetonu gerekir), YouTube resmî Data API v3 ile (son 50 video, YouTube API anahtarı; Shorts = süre ≤ 180 sn, Shorts ve uzun video ayrı ortancayla). Bir platformun anahtarı yoksa yalnız o platformun kayıtları hata verir, öteki yine taranır. Instagram\'da 7 günden eski hit Reels\'i (izlenme / hesabın ortancası ≥3) katıyla, 0-7 günlük olanları "erken" (kat yazılmaz, 7. günde yazılır) bulunanlara ekler. Yaşam evresi (yükseliyor, zirvede, düşüyor) en az 3 taramadan sonra 3 anlıkla yazılır; daha azında veri_az. Açıklama metni tutulmaz; medya başına yalnız son 3 anlık sayı, 7 güne dek.', inputSchema: { type: 'object', properties: { hesap: HESAP, adet: { type: 'integer', minimum: 10, maximum: 100 }, ...SIMDI() }, required: ['hesap'], additionalProperties: false }, annotations: { openWorldHint: true } },
  { name: 'bulunanlari_listele', title: 'Bulunanlar', description: 'Bulucunun bulduğu hit videoları yükselenler önde, kata göre sıralar; "erken" (0-7 gün, kat yok; erkenlik yayın tarihinden) olanlar sonda. evre veri_az: 3 taramadan az.', inputSchema: { type: 'object', properties: { ...SIMDI(), hesap: HESAP, en_az_kat: { type: 'number' }, evreler: { type: 'array', items: { type: 'string', enum: ['veri_az', 'yukseliyor', 'zirvede', 'dusuyor'] } }, erken: { type: 'boolean', description: 'Erken (0-7 günlük, katı yazılmamış) videolar listeye girsin mi; varsayılan true' }, adet: { type: 'integer', minimum: 1, maximum: 50 } }, additionalProperties: false }, annotations: { readOnlyHint: true } },
  { name: 'bulunan_kareleri', title: 'Bulunan videoya bak', description: `Bulunan videodan ${BULUNAN_KARE.adet} küçük kareyi (${BULUNAN_KARE.genislik} px) görsel olarak döndürür. Video geçici indirilir; video da kareler de köprünün diskinden silinir, yeniden yayınlanmaz. Görseller yanıtla birlikte Claude oturum dökümüne yazılır (Claude Code araç sonuçlarını dökümde tutar).`, inputSchema: { type: 'object', properties: { kimlik: { type: 'string' }, adet: { type: 'integer', minimum: 1, maximum: Math.max(BULUNAN_KARE.enCok, YUKLEME.kare.enCok), description: `Bulunan videoda en çok ${BULUNAN_KARE.enCok}; ekrandan yüklenen videoda (kimlik yuklenen-…) varsayılan ${YUKLEME.kare.adet}, en çok ${YUKLEME.kare.enCok} kare (${YUKLEME.kare.genislik} px), video köprüde kalır.` } }, required: ['kimlik'], additionalProperties: false }, annotations: { readOnlyHint: true, openWorldHint: true } },
  { name: 'yuklenen_ekle', title: 'Yüklenen videoyu al', description: 'Ekrandan yüklenen videoyu ya da görseli (jpg, png, webp; işçinin indirdiği dosya) bulunanlara ekler: ölçer (videoda süre, çözünürlük, ses; görselde çözünürlük) ve istem çıkarmak için kimlik verir; sonra bulunan_kareleri ile bakılır (görsel tek karedir), bicim_karti_yaz ile biçim yazılır. Yalnız ekrandan (işçi eylemi); başsız kipte kapalı.', inputSchema: { type: 'object', properties: { dosya: { type: 'string', description: 'Köprünün yükleme klasöründeki dosya (işçi indirir)' }, hesap: HESAP }, required: ['dosya'], additionalProperties: false } },
  { name: 'bicim_karti_yaz', title: 'Biçim kartı yaz', description: 'Karelere bakıp bulunan videonun biçimini yazar: kanca, kurgu, süre, ses türü, metin kalıbı, neden tuttu. Kaynağın metni ve görüntüsü kopyalanmaz.', inputSchema: { type: 'object', properties: { kimlik: { type: 'string' }, kanca: { type: 'string' }, kurgu: { type: 'string' }, sure: { type: 'string' }, ses: { type: 'string' }, metin_kalibi: { type: 'string' }, neden_tuttu: { type: 'string' } }, required: ['kimlik', 'kurgu'], additionalProperties: false } },
  { name: 'bulunandan_tarz', title: 'Biçimden tarz yap', description: 'Biçim kartından hesaba kunduzlu bir tarz ekler (kendi sahnemiz; başkasının görüntüsü, metni, sesi kullanılmaz). Aynı kaynak biçimden ikinci tarz yapılmaz (ad farklı olsa da; denetim kaynak biçim kimliğiyle). Tarza çevrilince kaynağın anlık sayıları silinir.', inputSchema: { type: 'object', properties: { kimlik: { type: 'string' }, hesap: HESAP, ad: { type: 'string', minLength: 2, maxLength: 40 } }, required: ['kimlik', 'hesap', 'ad'], additionalProperties: false } },
]

const metaYap = () => metaIstemci()
const hfYap = () => higgsfield({ ciktiDizini: path.join(VERI(), 'uretim') })
const simdiIso = () => new Date().toISOString()
const kopya = o => structuredClone(o)

// ---- Sahiplik işaretleri (uzun işin 1. adımında öğeye yazılır) ----
// {pid, baslangic, belirtec}. Başka sürecinki: süreç yaşıyorsa ve en çok süreyi aşmadıysa etkin. Bu sürecinki: yalnız iş sürüyorsa (ETKIN).
// Etkin değilse yetimdir (süreç kapanmış ya da iş yarıda kalmış): yetimTemizle öğeyi güvenli duruma alır.
const ETKIN = new Set()
const EN_COK_MS = { uretim: 60 * 60000, kesinlestirme: 60 * 60000, paylasim: 30 * 60000, zamanlama: 30 * 60000, kaldirma: 10 * 60000 }
function isaret() { const belirtec = kimlik('is'); ETKIN.add(belirtec); return { pid: process.pid, baslangic: simdiIso(), belirtec } }
function sahipCanli(s, tur = 'uretim') {
  if (!s || !s.pid) return false
  if (Date.now() - Date.parse(s.baslangic || 0) > EN_COK_MS[tur]) return false
  return s.pid === process.pid ? ETKIN.has(s.belirtec) : canli(s.pid)
}
function yetimTemizle(o) {
  const n = []
  if (o.durum === 'kesinlesiyor' && !sahipCanli(o.kesinlestirme, 'kesinlestirme')) {
    o.durum = (o.kesinlestirme && o.kesinlestirme.onceki_durum) || 'onay_bekliyor'
    delete o.kesinlestirme
    o.kesinlestirme_hatasi = { kod: 'YARIM', ileti: 'Kesinleştirme yarıda kaldı (süreç kapandı); onayla yeniden çağrılınca yeni iş açılmadan beklenir.', zaman: simdiIso() }
    n.push('kesinlestirme')
  }
  if (o.paylasim && !sahipCanli(o.paylasim, 'paylasim')) {
    if (o.paylasim.suren) o.paylasim_belirsiz = [...new Set([...(o.paylasim_belirsiz || []), o.paylasim.suren])]
    delete o.paylasim; n.push('paylasim')
  }
  if (o.zamanlama && !sahipCanli(o.zamanlama, 'zamanlama')) {
    if (o.zamanlama.video) o.facebook_belirsiz = { video: o.zamanlama.video, baslangic: o.zamanlama.baslangic }
    delete o.zamanlama; n.push('zamanlama')
  }
  if (o.kaldirma && !sahipCanli(o.kaldirma, 'kaldirma')) {
    o.kaldirma_hatasi = { kod: 'YARIM', ileti: 'Facebook kaldırması yarıda kaldı (süreç kapandı); reddet ya da revize_iste yeniden çağrılmalı.', zaman: simdiIso() }
    delete o.kaldirma; n.push('kaldirma')
  }
  return n
}

function hesapAl(d, hesap) {
  const h = d.hesaplar[hesap]
  if (!h) throw new KopruHatasi('GIRDI', `Hesap bulunamadı: ${hesap}. Bağlı hesaplar: ${Object.keys(d.hesaplar).join(', ')}`)
  return h
}
function ogeAl(d, k) {
  const o = d.kuyruk.find(x => x.kimlik === k)
  if (!o) throw new KopruHatasi('GIRDI', `Kuyrukta yok: ${k}`)
  return o
}
const dk = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b }
function simdiAl(simdi) {
  if (simdi == null) return new Date()
  if (!SINAMA()) throw new KopruHatasi('GIRDI', 'simdi yalnız sınamada (PAYLASIM_SINAMA=1) kabul edilir; takvim gerçek saatle işler.')
  const t = new Date(simdi)
  if (!isFinite(t.getTime())) throw new KopruHatasi('GIRDI', `simdi okunamadı: ${simdi}`)
  return t
}

function saatKurali(saatler, yeni) {
  const ig = saatler.filter(s => s.yerler.includes('instagram')).map(s => s.saat)
  if (yeni.yerler.includes('instagram')) ig.push(yeni.saat)
  if (ig.length > 2) return 'Instagram\'da günde en çok 2 video olmalı.'
  const sirali = ig.map(dk).sort((a, b) => a - b)
  for (let i = 1; i < sirali.length; i++) if (sirali[i] - sirali[i - 1] < 360) return 'Instagram\'da iki video arasında en az 6 saat olmalı.'
  return null
}

// Tek seferlik saatli videoda Instagram kuralı (KOPRU_FARK D3; prototip igZamanlar + saatCevap aynı ölçüyle, denetim DZ-3): o gün (ve komşu günler, gece yarısı
// aşımı için) takvimin Instagram saatleri ve öbür tek seferlik Instagram videoları. Günde en çok 2, aralarında en az 6 saat.
const ALTI_SAAT = 6 * 3600000
const SONUCLANMIS = ['paylasildi', 'reddedildi', 'atlandi']
const hhmm = ms => { const t = new Date(ms); return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` }
function igZamanlari(d, hesap, ms, haric = null) {
  const out = []
  const tk = d.takvim[hesap]
  for (const k of [-1, 0, 1]) {
    const g = new Date(ms); g.setDate(g.getDate() + k)
    if (!tk || !tk.gunler.includes(((g.getDay() + 6) % 7) + 1)) continue
    for (const s of tk.saatler) {
      if (!s.yerler.includes('instagram')) continue
      const [hh, mm] = s.saat.split(':').map(Number)
      const a = new Date(g); a.setHours(hh, mm, 0, 0)
      // Yuvanın videosu (takvim_saati ya da takvimi_isle ile bağlı): kendisi denetleniyorsa sayılmaz; saati değiştiyse yeni saatiyle sayılır.
      const bagliKim = (d.islenen_saatler || {})[`${hesap}|${yerelGun(a)}|${s.saat}`]
      if (haric && bagliKim === haric) continue
      const bo = bagliKim && d.kuyruk.find(x => x.kimlik === bagliKim)
      const zt = bo && bo.saat && isFinite(Date.parse(bo.saat)) ? Date.parse(bo.saat) : a.getTime()
      out.push({ ms: zt, ne: zt === a.getTime() ? `takvim ${s.saat}` : `takvim ${s.saat} → ${hhmm(zt)}` })
    }
  }
  const bagli = new Set(Object.values(d.islenen_saatler || {}))
  for (const o of d.kuyruk) {
    if (o.kimlik === haric || o.hesap !== hesap || !o.saat || bagli.has(o.kimlik) || o.kaynak === 'takvim' || o.saat_kaldirildi || SONUCLANMIS.includes(o.durum) || !(o.yerler || []).includes('instagram')) continue
    const z = Date.parse(o.saat)
    if (isFinite(z)) out.push({ ms: z, ne: `tek seferlik ${hhmm(z)}` })
  }
  return out
}
function igKurali(zamanlar, ms) {
  const gun = yerelGun(new Date(ms))
  const ayni = zamanlar.filter(z => yerelGun(new Date(z.ms)) === gun)
  if (ayni.length >= 2) return `Instagram'da o gün 2 video dolu (${ayni.map(z => z.ne).join(', ')}).`
  const yakin = zamanlar.find(z => Math.abs(z.ms - ms) < ALTI_SAAT)
  if (yakin) return `Instagram'da iki video arasında en az 6 saat olmalı; ${yakin.ne} var (${Math.round(Math.abs(yakin.ms - ms) / 60000)} dk).`
  return null
}
// Paylaşım kapısı (takvimle paylaşımda): son 24 saatin gerçekleşen Instagram paylaşımları (ig_zamani). 6 saatten yakın ya da o gün 2 → Instagram gitmez.
function igKapisi(d, o, ms) {
  const onceki = d.kuyruk.filter(x => x.kimlik !== o.kimlik && x.hesap === o.hesap && x.ig_zamani).map(x => Date.parse(x.ig_zamani)).filter(t => t <= ms && ms - t < 24 * 3600000)
  const yakin = onceki.find(t => ms - t < ALTI_SAAT)
  if (yakin != null) return `Instagram'da son paylaşım ${hhmm(yakin)}'de; iki video arasında en az 6 saat olmalı.`
  if (onceki.filter(t => yerelGun(new Date(t)) === yerelGun(new Date(ms))).length >= 2) return 'Instagram\'da bugün 2 video paylaşıldı (günde en çok 2).'
  return null
}

const tarzAl = (d, o) => (d.tarzlar[o.hesap] || []).find(x => x.ad === o.tarz) || null
const bir = x => (x == null ? null : Math.round(x * 10) / 10)
// Tarzın Instagram'a giden video sayısı: sayaç yoksa (eski durum dosyası) kuyruktaki önceki Instagram paylaşımlarından sayılır.
const igSayaci = (d, t, o) => t.ig_paylasim ?? d.kuyruk.filter(x => x.kimlik !== o.kimlik && x.hesap === o.hesap && x.tarz === o.tarz && x.sonuc && x.sonuc.instagram).length
function secenekDenetle({ deneme_acilis, kapak_ms }, sure) {
  if (deneme_acilis != null && !ACILIS[deneme_acilis]) throw new KopruHatasi('GIRDI', `deneme_acilis "${deneme_acilis}" geçersiz (kendisi | elle).`)
  if (kapak_ms != null && (!Number.isInteger(kapak_ms) || kapak_ms < 0)) throw new KopruHatasi('GIRDI', `Kapak anı geçersiz: ${kapak_ms} (milisaniye, 0 ya da üstü).`)
  if (kapak_ms != null && sure && kapak_ms >= sure * 1000) throw new KopruHatasi('GIRDI', `Kapak anı ${kapak_ms} ms videonun süresinden (${sure * 1000} ms) uzun.`)
}
// Üretim istemi. Son satır: kapak son 3 karede (UYARLAMALAR.md:38; ders öncüsü jVK4fajK; denetim K07) → thumb_offset varsayılanı oraya bakar.
const tamIstem = (t, h, istem) => [
  'Recla kunduzu: düz, iki boyutlu, turuncu kare kafalı kunduz maskotu (referans görsel).',
  `Tarz: ${t.ad}. ${t.not || ''}`,
  `Hesabın notu: ${h.not || ''}`,
  istem,
  '9:16 dikey, ilk 3 saniyede kanca.',
  'Son 3 kare kapak karesidir: kunduz ortada, hareketsiz, kısa üst metinle (Reel kapağı bu karelerden seçilir).',
].filter(Boolean).join('\n')

// Tarz başına: kat (izlenme / hesabın kendi ortancası) ve iç görü ortancaları; veri yoksa null, sonda.
function tutanlar(d, hesap) {
  const sonuc = (d.tarzlar[hesap] || []).map(t => {
    const ps = d.paylasilanlar.filter(p => p.hesap === hesap && p.tarz === t.ad)
    const katlar = ps.filter(p => typeof p.kat === 'number').map(p => p.kat)
    const orta = alan => bir(ortanca(ps.map(p => p.icgoru && p.icgoru[alan])))
    return {
      tarz: t.ad, video: ps.length, kat: katlar.length ? bir(ortanca(katlar)) : null,
      izlenme: orta('izlenme'), kaldi_yuzde: orta('kaldi_yuzde'), ortalama_izleme_sn: orta('ortalama_izleme_sn'), paylasim: orta('paylasim'), kaydetme: orta('kaydetme'),
      videolar: ps.map(p => ({ kimlik: p.kimlik, medya: (p.sonuc && p.sonuc.instagram && p.sonuc.instagram.medya) || null, kat: p.kat ?? null, deneme: p.deneme ?? null, izlenme: p.icgoru ? p.icgoru.izlenme : null, kaldi_yuzde: p.icgoru ? p.icgoru.kaldi_yuzde : null, ortalama_izleme_sn: p.icgoru ? p.icgoru.ortalama_izleme_sn : null })),
    }
  })
  sonuc.sort((a, b) => (b.kat ?? -1) - (a.kat ?? -1))
  return sonuc
}

// ---- Üretim: (1) kilitli kuyruk öğesi 'uretiliyor' (+ takvim anahtarı) → (2) Higgsfield → (3) kilitli yalnız bu öğe ----
const YENIDEN_DENENIR = new Set(['HF_OTURUM', 'HF_CALISMA_ALANI', 'HF_GECICI', 'HF_CLI_YOK', 'HF_HATA', 'HF_ZAMAN', 'YARIM'])
function uretimHazirla(d, girdi, takvimAnahtari) {
  const { hesap, tarz, istem = '', sure, altyazi = '', yerler, saat = null, kaynak = 'sohbet', taslak, deneme, deneme_acilis, kapak_ms, zorla = false, yol = 'kredi' } = girdi
  const h = hesapAl(d, hesap)
  const t = (d.tarzlar[hesap] || []).find(x => x.ad === tarz)
  if (!t) throw new KopruHatasi('GIRDI', `${hesap} hesabında "${tarz}" tarzı yok.`)
  const s = sureSinirla(sure || t.sure || 8)
  secenekDenetle({ deneme_acilis, kapak_ms }, s) // kredi harcanmadan önce
  if (saat != null && !isFinite(Date.parse(saat))) throw new KopruHatasi('GIRDI', `Saat okunamadı: ${saat} (ISO zaman, ör. 2026-11-19T18:00:00+03:00).`)
  let yer = yerler && yerler.length ? [...new Set(yerler)] : [...h.platformlar]
  const yanlis = yer.filter(y => !h.platformlar.includes(y)) // denetim K12
  if (yanlis.length) throw new KopruHatasi('GIRDI', `${hesap} şu platformlara bağlı değil: ${yanlis.join(', ')}`)
  if (takvimAnahtari && d.islenen_saatler[takvimAnahtari]) return null // başka tur ya da süreç bu saati aldı
  // Tek seferlik saatli video: Instagram kuralı kredi düşmeden önce (denetim K2-D3; prototip igZamanlar, DZ-3). Hesap Facebook'a da
  // bağlıysa video yalnız Facebook'a gider; değilse KURAL ("başka bir saat yaz"). zorla: kuralı bilerek aşmak (saat_ekle ile aynı).
  let igKural = null
  if (kaynak === 'takvim' && zorla) igKural = { sonuc: 'zorla', ileti: 'Takvim saati Instagram kuralına karşı (zorla) eklendi.' }
  else if (saat != null && kaynak !== 'takvim' && yer.includes('instagram')) {
    const ms = Date.parse(saat)
    const kural = igKurali(igZamanlari(d, hesap, ms), ms)
    if (kural && zorla) igKural = { sonuc: 'zorla', ileti: kural }
    else if (kural) {
      const fbVar = h.platformlar.includes('facebook') && (!yerler || !yerler.length || yerler.includes('facebook'))
      if (!fbVar) throw new KopruHatasi('KURAL', `${kural} ${h.platformlar.includes('facebook') ? 'Instagram\'a' : `${hesap} yalnız Instagram'a bağlı;`} bu saatte olmaz. Başka bir saat yaz (bilerek aşmak için zorla: true).`, { kural })
      igKural = { sonuc: 'yalniz_facebook', ileti: `${kural} Yalnız Facebook'a gider.`, yerler_once: yer }
      yer = ['facebook']
    }
  }
  const o = {
    kimlik: kimlik('video'), hesap, tarz, dosya: null, cozunurluk: null, model: null, sure: null, uretim_kipi: hfYap().kip,
    istem: tamIstem(t, h, istem), altyazi, yerler: yer, saat, kaynak,
    taslak: null, kredi: null, deneme: deneme ?? null, deneme_acilis: deneme_acilis || null, kapak_ms: kapak_ms ?? null,
    // onay_iste: üretim başındaki kip (denetim K1-D2). İş bitince durum buna (ve o anki kipe) göre yazılır; kip sonradan kapansa da onay gereği düşmez.
    durum: 'uretiliyor', uretim: { ...isaret(), deneme: 1, taslak: !!h.onay_iste && taslak === true, istenen_sure: s, onay_iste: !!h.onay_iste || BASSIZ || yol === 'sinirsiz' }, olusturma: simdiIso(),
    denetim: [{ madde: 'Yapay zekâ etiketiyle paylaşılır', sonuc: 'tamam' }],
  }
  if (igKural) { o.ig_kurali = igKural; if (igKural.sonuc === 'yalniz_facebook') o.uyarilar = [igKural.ileti] }
  if (BASSIZ && !h.onay_iste) o.denetim.push({ madde: 'Sunucu sohbetinden üretildi: hesap otomatik kipte olsa da onay ister', sonuc: 'bekliyor' })
  if (takvimAnahtari) o.takvim_yuvasi = takvimAnahtari
  d.kuyruk.push(o)
  if (takvimAnahtari) d.islenen_saatler[takvimAnahtari] = o.kimlik // iş açılmadan önce: aynı saat ikinci kez üretilmez
  return kopya(o)
}
async function sonTahmini(hf, o, u) {
  if (!u || u.bitmedi || !o.uretim.taslak) return {}
  try { return { sonTahmin: (await hf.maliyet({ sure: u.sure, istem: o.istem, referanslar: [KUNDUZ] })).kredi } } // iş açmaz
  catch (e) { return { tahminHatasi: e } } // hata taslağı sahipsiz bırakmaz (denetim K03)
}
async function uretimiYurut(o) {
  const hf = hfYap()
  let u = null, hata = null
  try {
    const is = { istem: o.istem, sure: o.uretim.istenen_sure, etiket: o.tarz, referanslar: [KUNDUZ], anahtar: o.kimlik }
    u = o.uretim.taslak ? await hf.taslak(is) : await hf.uret(is)
  } catch (e) { hata = e }
  return kipOnayi(uretimiBitir(o.kimlik, o.uretim.belirtec, { u, hata, ...(await sonTahmini(hf, o, u)) }))
}
// Kip "onaylanmış say" ile kapatılırken üretimde olan video (denetim K1-D2): iş bitince onayla ile onaylanır (Facebook zamanlaması dahil).
async function kipOnayi(o) {
  if (!o || o.durum !== 'onay_bekliyor' || !o.uretim || !o.uretim.kip_onayi) return o
  try {
    await IS.onayla({ kuyruk_kimligi: o.kimlik })
    durumIslem(d => { const x = ogeAl(d, o.kimlik); x.onay_kaynagi = 'paylasim_kipi' })
  } catch (e) { durumIslem(d => { const x = ogeAl(d, o.kimlik); x.kip_onayi_hatasi = { kod: e.kod || 'HATA', ileti: e.message, zaman: simdiIso() } }) }
  return kopya(ogeAl(durumOku(), o.kimlik))
}
function uretimiBitir(kim, belirtec, { u, hata, sonTahmin = null, tahminHatasi = null }) {
  ETKIN.delete(belirtec)
  const o = durumIslem(d => {
    const o = ogeAl(d, kim)
    const h = d.hesaplar[o.hesap]
    o.uretim = { ...o.uretim, pid: null, belirtec: null, bitis: simdiIso() }
    if (hata) {
      const a = hata.ayrinti || {}
      o.uretim.hata = { kod: hata.kod || 'HATA', ileti: hata.message, asama: a.asama || null, is: a.is || null, zaman: simdiIso() }
      if (o.durum !== 'uretiliyor') return kopya(o) // bu arada başka durum (ör. reddedildi): korunur
      if (a.asama === 'sonra' && !a.bitti) o.uretim.surdurulecek = true // iş açık: yeniden gönderilmez, sonra sürdürülür
      else if (a.asama === 'belirsiz') o.durum = 'uretim_belirsiz' // insan onayı ister (uretimi_yeniden_gonder)
      else { o.durum = 'uretim_hatasi'; o.uretim.yeniden = a.asama === 'once' && YENIDEN_DENENIR.has(hata.kod) }
      return kopya(o)
    }
    delete o.uretim.hata; delete o.uretim.surdurulecek
    Object.assign(o, { dosya: u.dosya, cozunurluk: u.cozunurluk, model: u.model, sure: u.sure })
    o.uretim.is_kimligi = u.is_kimligi
    if (o.uretim.taslak) {
      o.taslak = { kimlik: u.taslak_kimligi, gecerlilik: u.gecerlilik, kesinlesti: null }
      o.kredi = { taslak: u.kredi, son: null, son_tahmini: sonTahmin, toplam: u.kredi }
      if (!o.denetim.some(x => /480p taslak/.test(x.madde))) o.denetim.push({ madde: '480p taslak paylaşılmaz; onaylanınca aynı çekim 1080p\'ye kesinleşir', sonuc: 'bekliyor' })
    } else o.kredi = { taslak: null, son: u.kredi, toplam: u.kredi }
    const uyarilar = [...(u.uyarilar || [])]
    if (tahminHatasi) uyarilar.push(`Son hâl kredi tahmini alınamadı (${tahminHatasi.kod || 'HATA'}); onayda generate cost yeniden sorulur.`)
    if (uyarilar.length) o.uyarilar = [...new Set([...(o.uyarilar || []), ...uyarilar])]
    if (o.durum !== 'uretiliyor') return kopya(o) // üretim sürerken reddedildi: video kayda geçer, ret korunur
    if (u.bicim_degisti && u.bicim_degisti.length) { // HF-16, denetim K05: kipten bağımsız onay
      o.durum = 'bicim_degisti'
      o.denetim.push({ madde: `Higgsfield biçimi değiştirdi (${u.bicim_degisti.join(', ')}): otomatik paylaşılmaz, onay ister`, sonuc: 'bekliyor' })
    } else o.durum = o.uretim.onay_iste || (h && h.onay_iste) ? 'onay_bekliyor' : 'zamanlandi' // üretim başındaki kip ya da şimdiki: onay isteyen hiçbiri onaysız gitmez
    if (o.saat_kaldirildi && o.saat) o.durum = 'saat_kaldirildi' // üretim sürerken saati takvimden kalktı (B-D6): takvimle paylaşılmaz
    return kopya(o)
  })
  if (hata) throw new KopruHatasi(hata.kod || 'HATA', hata.message, { ...(hata.ayrinti || {}), kuyruk_kimligi: kim, kuyruk_durumu: o.durum })
  return o
}
// Sohbetten takvim saatinin videosu (video_uret takvim_saati; denetim DZ-1): yuva anahtarı takvimi_isle'ninkiyle aynı (hesap|gün|saat).
function takvimYuvasi(d, girdi, takvimSaati) {
  const { hesap, tarz } = girdi
  hesapAl(d, hesap)
  const tk = d.takvim[hesap]
  const sl = tk && tk.saatler.find(s => s.saat === takvimSaati)
  if (!sl) throw new KopruHatasi('GIRDI', `${takvimSaati} ${hesap} takviminde yok. Takvimde: ${tk ? tk.saatler.map(s => s.saat).join(', ') || 'saat yok' : 'takvim yok'}. Takvime bağlı olmayan video için saat ile üret (tek seferlik).`)
  if (!sl.tarzlar.includes(tarz)) throw new KopruHatasi('GIRDI', `${takvimSaati} saatinin tarzları: ${sl.tarzlar.join(', ')}; "${tarz}" bu saatte yok.`)
  const gun = girdi.saat != null ? new Date(girdi.saat) : new Date()
  if (!isFinite(gun.getTime())) throw new KopruHatasi('GIRDI', `Saat okunamadı: ${girdi.saat}`)
  const [hh, mm] = takvimSaati.split(':').map(Number)
  const an = new Date(gun); an.setHours(hh, mm, 0, 0)
  if (!tk.gunler.includes(((an.getDay() + 6) % 7) + 1)) throw new KopruHatasi('GIRDI', `${yerelGun(an)} ${hesap} için paylaşım günü değil.`)
  if (an.getTime() <= Date.now() && !SINAMA()) throw new KopruHatasi('GIRDI', `${yerelGun(an)} ${takvimSaati} geçti; başka bir gün ver.`)
  const yanlis = (girdi.yerler || []).filter(y => !sl.yerler.includes(y))
  if (yanlis.length) throw new KopruHatasi('GIRDI', `${takvimSaati} saati ${sl.yerler.join(' + ')} için; ${yanlis.join(', ')} bu saatte yok.`)
  return { anahtar: `${hesap}|${yerelGun(an)}|${sl.saat}`, girdi: { ...girdi, yerler: girdi.yerler && girdi.yerler.length ? girdi.yerler : sl.yerler, saat: an.toISOString(), kaynak: 'takvim', zorla: !!sl.zorla } }
}
async function uretIc(girdi, { takvimAnahtari = null } = {}) {
  const o = durumIslem(d => uretimHazirla(d, girdi, takvimAnahtari))
  if (!o) return null
  return uretimiYurut(o)
}
// ---- Sınırsız yol (The Reader, 18 Kas: «higsfield in sınırsız paketinide aldık biz ama cowork yada duz chatten kullanabilirsin o şekilde
// yapıyo kur yani gerektiğinde sınırsızıda kullanabilelim») ----
// Köprü Higgsfield'a göndermez, kredi düşmez: kuyrukta 'sinirsiz_bekliyor' satırı açılır, Cowork ya da Claude sohbetindeki Higgsfield
// bağlayıcısı için tarif döner; video orada üretilince disaridan_al satıra bağlar ve video her hesapta Onay'a düşer. Takvim bu yolu
// kendiliğinden seçmez: Higgsfield yardım merkezi (2026-10-24) sınırsız kullanımın el ile kullanım için olduğunu, otomatik üretim için
// olmadığını yazıyor. Katalogda supports_unlim: seedance_2_5 ve seedance_2_0 (models_get, 18 Kas 2026).
const BEKLEYEN_ATLANIR = ['onay_bekliyor', 'revize', 'bicim_degisti', 'sinirsiz_bekliyor']
const atlamaNedeni = o => (o.durum === 'sinirsiz_bekliyor' ? 'sınırsız üretim saatine kadar gelmedi' : 'saatine kadar onaylanmadı')
function sinirsizAc(girdi, takvimAnahtari = null) {
  return durumIslem(d => {
    const o0 = uretimHazirla(d, { ...girdi, yol: 'sinirsiz' }, takvimAnahtari)
    if (!o0) return null
    const o = d.kuyruk.find(x => x.kimlik === o0.kimlik)
    ETKIN.delete(o.uretim.belirtec)
    o.durum = 'sinirsiz_bekliyor'
    o.uretim_kipi = 'sinirsiz'
    o.uretim = { ...o.uretim, pid: null, belirtec: null, yol: 'sinirsiz' }
    o.denetim.push({ madde: 'Sınırsız yol: Cowork ya da Claude sohbetinde üretilir, disaridan_al ile gelir; her hesapta onay ister', sonuc: 'bekliyor' })
    return kopya(o)
  })
}
function sinirsizTarif(o) {
  return {
    nerede: 'Cowork ya da Claude sohbeti, Higgsfield bağlayıcısı (sınırsız paket)',
    model: VARSAYILAN.model, mode: 'omni_reference', aspect_ratio: VARSAYILAN.oran, resolution: VARSAYILAN.cozunurluk,
    duration: (o.uretim && o.uretim.istenen_sure) || null, generate_audio: VARSAYILAN.ses, bitrate_mode: VARSAYILAN.bitrate,
    image_references: [KUNDUZ], prompt: o.istem,
    sonra: `disaridan_al { kuyruk_kimligi: "${o.kimlik}", url: "<Higgsfield sonuç mp4 adresi>", uretim_kimligi: "<Higgsfield iş kimliği; varsa>" }`,
    not: 'Higgsfield bu işi sınırsız saymazsa (model, süre, çözünürlük ya da paket sınırı) kredi düşer; üretmeden önce Cowork\'te sınırsız olduğunu gör.',
  }
}
const DIS_BOYUT = 300 * 1024 * 1024
function disAdresDenetle(url) {
  let u
  try { u = new URL(String(url)) } catch { throw new KopruHatasi('GIRDI', `Adres okunamadı: ${url}`) }
  const izinli = (process.env.HIGGSFIELD_CDN || 'd8j0ntlcm91z4.cloudfront.net').split(',').map(x => x.trim()).filter(Boolean)
  const yerel = SINAMA() && ['127.0.0.1', 'localhost'].includes(u.hostname) // yalnız sınamada yerel sahte sunucu
  if (!yerel && u.protocol !== 'https:') throw new KopruHatasi('GIRDI', 'Yalnız https adresi alınır.')
  if (!yerel && !izinli.some(h => (h.startsWith('.') ? u.hostname.endsWith(h) : u.hostname === h))) throw new KopruHatasi('GIRDI', `${u.hostname} Higgsfield adresi değil (izinli: ${izinli.join(', ')}; HIGGSFIELD_CDN ile genişler).`)
  return u
}
const DIS_SURE = () => +(process.env.DIS_INDIRME_SURE || 10 * 60000) // takılan indirme sunucuyu bekletmez (#245 denetimi C)
const indirmeHatasi = e => (e instanceof KopruHatasi ? e : new KopruHatasi('INDIRME', `Video indirilemedi (${e && e.name === 'TimeoutError' ? 'zaman aşımı' : e && e.message}).`))
const adresOzu = u => crypto.createHash('sha256').update(u.origin + u.pathname).digest('hex').slice(0, 32) // aynı video başka kimlikle de alınmaz (D)
function reddedileneTasi(dosya) { // silinmez, taşınır
  try { if (dosya && fs.existsSync(dosya)) { const k = path.join(path.dirname(dosya), 'reddedilen'); fs.mkdirSync(k, { recursive: true }); fs.renameSync(dosya, path.join(k, path.basename(dosya))) } } catch {}
}
async function disIndir(u, hedef) {
  let r
  try { r = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(DIS_SURE()) }) } catch (e) { throw indirmeHatasi(e) }
  if (!r.ok) throw new KopruHatasi('INDIRME', `Video indirilemedi (HTTP ${r.status}).`)
  const tur = r.headers.get('content-type') || ''
  if (tur && !/^(video\/|application\/octet-stream|binary\/octet-stream)/.test(tur)) throw new KopruHatasi('INDIRME', `Adres video vermiyor (${tur}).`)
  if (+(r.headers.get('content-length') || 0) > DIS_BOYUT) throw new KopruHatasi('INDIRME', 'Video 300 MB\'tan büyük.')
  fs.mkdirSync(path.dirname(hedef), { recursive: true })
  const gecici = `${hedef}.iniyor-${process.pid}`
  const yaz = fs.createWriteStream(gecici)
  let n = 0
  try {
    for await (const parca of r.body) {
      n += parca.length
      if (n > DIS_BOYUT) throw new KopruHatasi('INDIRME', 'Video 300 MB\'tan büyük.')
      if (!yaz.write(parca)) await new Promise(c => yaz.once('drain', c))
    }
    await new Promise((c, red) => yaz.end(e => (e ? red(e) : c())))
  } catch (e) { yaz.destroy(); fs.rmSync(gecici, { force: true }); throw indirmeHatasi(e) } // yarım inen geçici dosya
  fs.renameSync(gecici, hedef)
  return n
}
// Takvim turunda: sahibi olmayan 'uretiliyor' ya da 'uretim_belirsiz' öğe yeniden gönderilmeden sürdürülür (tek sorgu ya da mutabakat).
async function uretimiSurdur(kim) {
  const o = durumIslem(d => {
    const o = ogeAl(d, kim)
    if (!((o.durum === 'uretiliyor' && !sahipCanli(o.uretim, 'uretim')) || o.durum === 'uretim_belirsiz')) return null
    o.durum = 'uretiliyor'
    o.uretim = { ...(o.uretim || {}), ...isaret(), surdurme: simdiIso() }
    return kopya(o)
  })
  if (!o) return null
  const hf = hfYap()
  let r = null, hata = null
  try { r = await hf.surdur({ anahtar: kim }) } catch (e) { hata = e }
  if (!hata && r && r.bitmedi) {
    ETKIN.delete(o.uretim.belirtec)
    durumIslem(d => { const x = ogeAl(d, kim); x.uretim = { ...x.uretim, pid: null, belirtec: null, son_bakis: simdiIso(), son_durum: r.durum || null } })
    return { olay: 'uretim_suruyor', durum: 'uretiliyor' }
  }
  if (!hata && r === null) hata = new KopruHatasi('YARIM', 'Üretim gönderilmeden kesildi (süreç kapandı); iş açılmadı, kredi düşmedi.', { asama: 'once' })
  try { const x = await kipOnayi(uretimiBitir(kim, o.uretim.belirtec, { u: r, hata, ...(await sonTahmini(hf, o, hata ? null : r)) })); return { olay: 'uretim_surduruldu', durum: x.durum } }
  catch (e) { return { olay: 'uretim_hatasi', durum: e.ayrinti && e.ayrinti.kuyruk_durumu, kod: e.kod, ileti: e.message } }
}
// Yeniden üretim: takvimde iş açılmadan düşmüş üretim (yeniden: true), ya da insan onayıyla belirsiz/hatalı üretim.
async function uretimiYenidenBaslat(kim, { insan = false } = {}) {
  const o = durumIslem(d => {
    const o = ogeAl(d, kim)
    const izinli = insan ? ['uretim_belirsiz', 'uretim_hatasi'].includes(o.durum) : (o.durum === 'uretim_hatasi' && o.uretim && o.uretim.yeniden)
    if (!izinli) throw new KopruHatasi('DURUM', `Bu video yeniden üretilemez (durum: ${o.durum}).`)
    const belirsizdi = o.durum === 'uretim_belirsiz'
    o.durum = 'uretiliyor'
    o.uretim = { ...o.uretim, ...isaret(), deneme: ((o.uretim && o.uretim.deneme) || 1) + 1, hata: null, yeniden: false, surdurulecek: false, belirsizdi, insan_onayi: insan ? simdiIso() : null }
    return kopya(o)
  })
  if (o.uretim.belirsizdi) hfYap().vazgec({ anahtar: kim }) // insan onayı: belirsiz ön kayıt bırakılır, yeni iş açılır
  return uretimiYurut(o)
}

// ---- Paylaşım: (1) kilitli denetim + işaret → (2) platform platform, her başarı hemen kayda → (3) kilitli son durum ----
// kuralZamani (yalnız takvimle paylaşımda, takvimin saati): Instagram kapısı (igKapisi). Kapı kapalıysa Instagram gitmez: Facebook varsa
// yalnız Facebook'a, yoksa video atlanır (prototip: kural bozulunca "yalnız Facebook" ya da o saat olmaz; denetim K2-D3).
async function paylasIc(kim, { yenidenDene = false, kuralZamani = null } = {}) {
  const on = durumIslem(d => {
    const o = ogeAl(d, kim)
    yetimTemizle(o)
    const h = hesapAl(d, o.hesap)
    if (o.durum === 'paylasildi') return { zaten: true, durum: o.durum, sonuc: kopya(o.sonuc) }
    if (o.paylasim) throw new KopruHatasi('DURUM', 'Bu video şu an paylaşılıyor (başka bir işlem); ikinci kez gönderilmedi.')
    if (o.durum === 'saat_kaldirildi') throw new KopruHatasi('SAAT_KALDIRILDI', `Bu videonun saati (${o.saat_kaldirildi && o.saat_kaldirildi.saat}) takvimden kaldırıldı; paylaşılmaz. Paylaşmak istersen önce onayla (saatsiz onaylanır), sonra paylas.`)
    if (o.durum === 'bicim_degisti') throw new KopruHatasi('BICIM_DEGISTI', 'Higgsfield videonun biçimini değiştirdi (oran, çözünürlük ya da süre); onaysız paylaşılmaz. Kareye bak, uygunsa onayla.')
    if (h.onay_iste && !['onaylandi', 'kismen'].includes(o.durum)) throw new KopruHatasi('ONAY_YOK', `${o.hesap} paylaşmadan önce onay istiyor; bu video onaylanmadı (durum: ${o.durum}).`)
    if (!h.onay_iste && !['zamanlandi', 'onaylandi', 'kismen'].includes(o.durum)) throw new KopruHatasi('DURUM', `Bu video paylaşılamaz (durum: ${o.durum}).`)
    o.sonuc = o.sonuc || {}
    const belirsiz = (o.paylasim_belirsiz || []).filter(y => !o.sonuc[y])
    if (belirsiz.length && !yenidenDene) throw new KopruHatasi('PAYLASIM_BELIRSIZ', `${belirsiz.join(', ')} gönderimi yarıda kaldı (süreç kapandı); yayınlanmış olabilir, otomatik yeniden gönderilmez. Hesaptan bak; yeniden göndermek için paylas yeniden_dene: true (insan onayıyla).`)
    let kalan = o.yerler.filter(y => !o.sonuc[y]) // kısmi başarıda ya da Meta'da zamanlanmışsa yalnız kalan platform
    if (kuralZamani != null && kalan.includes('instagram') && !(o.ig_kurali && o.ig_kurali.sonuc === 'zorla')) {
      const n = igKapisi(d, o, kuralZamani)
      if (n) {
        o.ig_kurali = { sonuc: 'instagram_gitmedi', ileti: n, yerler_once: o.yerler, zaman: simdiIso() }
        o.yerler = o.yerler.filter(y => y !== 'instagram')
        kalan = kalan.filter(y => y !== 'instagram')
        o.uyarilar = [...new Set([...(o.uyarilar || []), `${n} Instagram'a gitmedi.`])]
        if (!o.yerler.length) { o.durum = 'atlandi'; o.neden = n; gunluk('paylas', { kimlik: kim, durum: 'atlandi', kural: n }); return { zaten: true, durum: 'atlandi', sonuc: kopya(o.sonuc), kural: n } }
      }
    }
    const t = tarzAl(d, o)
    o.paylasim = { ...isaret(), suren: null }
    return { o: kopya(o), h: kopya(h), kalan, sayac: t ? igSayaci(d, t, o) : DENEME_ILK }
  })
  if (on.zaten) return on.kural ? { durum: on.durum, sonuc: on.sonuc, kural: on.kural } : { zaten: true, durum: on.durum, sonuc: on.sonuc }
  const belirtec = on.o.paylasim.belirtec
  const hatalar = []
  try {
    const b = await bilgi(on.o.dosya)
    const u = reelsUygun(b, { platformlar: on.o.yerler })
    if (!u.uygun) throw new KopruHatasi('VIDEO_UYGUN_DEGIL', `Video Reels'e uygun değil: ${u.sorunlar.join('; ')}`)
    if (on.o.kapak_ms != null && b.sure && on.o.kapak_ms >= b.sure * 1000) throw new KopruHatasi('GIRDI', `Kapak anı ${on.o.kapak_ms} ms videonun süresinden (${Math.round(b.sure * 1000)} ms) uzun.`)
    const meta = metaYap()
    for (const yer of on.kalan) {
      durumIslem(d => { const o = ogeAl(d, kim); if (o.paylasim) o.paylasim.suren = yer }) // süreç burada kapanırsa bu platform belirsiz sayılır
      try {
        let r
        if (yer === 'instagram') {
          const token = jetonAl(on.o.hesap, 'kullanici')
          const s = await meta.yayinSiniri({ igId: on.h.ig_kimlik, token })
          if (s.toplam != null && s.kullanilan >= s.toplam) throw new KopruHatasi('META_KOTA', `Bu hesabın 24 saatlik yayın sınırı dolu (${s.kullanilan}/${s.toplam}); yükleme yapılmadı.`)
          const deneme = on.o.deneme ?? on.sayac < DENEME_ILK // yeni tarzın ilk 3 videosu deneme
          r = await meta.igReels({ igId: on.h.ig_kimlik, token, dosya: on.o.dosya, altyazi: on.o.altyazi || '', yzEtiketi: true, deneme, denemeStratejisi: ACILIS[on.o.deneme_acilis || 'kendisi'], kapakMs: on.o.kapak_ms ?? null, sure: b.sure, fps: b.fps })
        } else {
          const token = jetonAl(on.o.hesap, 'sayfa')
          r = await meta.fbReels({ sayfaId: on.h.sayfa_kimlik, sayfaToken: token, dosya: on.o.dosya, aciklama: on.o.altyazi || '', yzEtiketi: true })
        }
        durumIslem(d => {
          const o = ogeAl(d, kim)
          o.sonuc = o.sonuc || {}
          o.sonuc[yer] = r
          if (o.paylasim) o.paylasim.suren = null
          if (o.paylasim_belirsiz) o.paylasim_belirsiz = o.paylasim_belirsiz.filter(y => y !== yer)
          if (yer === 'instagram') { const t = tarzAl(d, o); if (t) t.ig_paylasim = igSayaci(d, t, o) + 1; o.ig_zamani = new Date(kuralZamani ?? Date.now()).toISOString() } // tarz başına sayaç; kapı için yayın anı
        })
      } catch (e) {
        hatalar.push({ yer, kod: e.kod || 'HATA', ileti: e.message })
        durumIslem(d => { const o = ogeAl(d, kim); if (o.paylasim) o.paylasim.suren = null })
      }
    }
  } catch (e) {
    ETKIN.delete(belirtec)
    durumIslem(d => { delete ogeAl(d, kim).paylasim })
    throw e
  }
  ETKIN.delete(belirtec)
  const son = durumIslem(d => {
    const o = ogeAl(d, kim)
    delete o.paylasim
    const tamam = o.yerler.filter(y => o.sonuc && o.sonuc[y])
    if (tamam.length === o.yerler.length) {
      o.durum = 'paylasildi'
      o.paylasim_zamani = simdiIso()
      d.paylasilanlar.push({ kimlik: o.kimlik, hesap: o.hesap, tarz: o.tarz, zaman: o.paylasim_zamani, yerler: o.yerler, sonuc: o.sonuc, kat: null, deneme: o.sonuc.instagram ? o.sonuc.instagram.deneme : null })
    } else if (tamam.length) o.durum = 'kismen'
    o.hatalar = hatalar
    return { durum: o.durum, sonuc: kopya(o.sonuc || {}), tamam: tamam.length }
  })
  gunluk('paylas', { kimlik: kim, durum: son.durum, hatalar })
  if (hatalar.length && !son.tamam) throw new KopruHatasi(hatalar[0].kod, hatalar[0].ileti, { hatalar })
  return { durum: son.durum, sonuc: son.sonuc, hatalar }
}

// ---- Facebook zamanlaması (onaydan sonra; üç adım) ----
// Facebook Sayfa Reels Meta'nın kendi zamanlayıcısına (SCHEDULED, 10 dk-29 gün; UYARLAMALAR.md:29); Instagram API zamanlama vermez → yerel takvim.
async function metaZamanla(kim, simdi = Date.now()) {
  const on = durumIslem(d => {
    const o = ogeAl(d, kim)
    yetimTemizle(o)
    if (!o.saat) return { z: { not: 'saat yok: paylas aracıyla hemen paylaşılabilir' } }
    const z = {}
    if (o.yerler.includes('instagram')) z.instagram = 'yerel takvim: saatinde takvimi_isle paylaşır (Instagram API zamanlama vermez; Mac uyanık olmalı)'
    if (!o.yerler.includes('facebook')) return { z }
    if (o.sonuc && o.sonuc.facebook) { z.facebook = o.sonuc.facebook.durum === 'SCHEDULED' ? `zaten Meta'da zamanlı: ${o.sonuc.facebook.zaman}` : 'zaten paylaşıldı'; return { z } }
    if (o.durum !== 'onaylandi') { z.facebook = `durum ${o.durum}: Meta'da zamanlanmadı`; return { z } }
    if (o.zamanlama) { z.facebook = 'zamanlama başka bir işlemde sürüyor'; return { z } }
    const fark = Date.parse(o.saat) - simdi
    if (!isFinite(fark)) { z.facebook = `saat okunamadı (${o.saat}): Meta'da zamanlanmadı`; return { z } }
    if (!(fark >= FB_ZAMAN.enErken && fark <= FB_ZAMAN.enGec)) {
      z.facebook = fark < FB_ZAMAN.enErken ? 'saatine 10 dakikadan az: saatinde yerel paylaşılır' : '29 günden uzak: Meta zamanlaması almaz, saatinde yerel paylaşılır'
      return { z }
    }
    o.zamanlama = { ...isaret(), video: null }
    return { z, gonder: true, o: kopya(o), h: kopya(hesapAl(d, o.hesap)) }
  })
  const z = on.z
  if (!on.gonder) return z
  const belirtec = on.o.zamanlama.belirtec
  let r = null, hata = null
  try {
    const b = await bilgi(on.o.dosya)
    const u = reelsUygun(b, { platformlar: ['facebook'] })
    if (!u.uygun) throw new KopruHatasi('VIDEO_UYGUN_DEGIL', `Video Reels'e uygun değil: ${u.sorunlar.join('; ')}`)
    const token = jetonAl(on.o.hesap, 'sayfa')
    r = await metaYap().fbReels({
      sayfaId: on.h.sayfa_kimlik, sayfaToken: token, dosya: on.o.dosya, aciklama: on.o.altyazi || '', yzEtiketi: true, zaman: on.o.saat, simdi,
      baslatildi: video => durumIslem(d => { const o = ogeAl(d, kim); if (o.zamanlama) o.zamanlama.video = video }),
    })
  } catch (e) { hata = e }
  ETKIN.delete(belirtec)
  const sonra = durumIslem(d => {
    const o = ogeAl(d, kim)
    const video = o.zamanlama && o.zamanlama.video
    delete o.zamanlama
    if (hata) {
      o.zamanlama_hatasi = { kod: hata.kod || 'HATA', ileti: hata.message }
      if (video) o.facebook_belirsiz = { video, baslangic: simdiIso() } // başlatıldı, bitmedi: reddette yine kaldırılır
      return { durum: o.durum }
    }
    o.sonuc = o.sonuc || {}
    o.sonuc.facebook = r
    delete o.zamanlama_hatasi
    return { durum: o.durum, kaldir: o.durum !== 'onaylandi' }
  })
  if (hata) z.facebook = `Meta'da zamanlanamadı (${hata.kod || 'HATA'}: ${hata.message}); saatinde yerel paylaşılır`
  else if (sonra.kaldir) {
    try { await durumuDegistir(kim, sonra.durum, {}, { yalniz: [sonra.durum] }); z.facebook = `Meta'da zamanlandı ama video bu arada ${sonra.durum} oldu; zamanlama Meta'dan kaldırıldı` }
    catch (e) { z.facebook = `UYARI: video ${sonra.durum} ama Meta'daki zamanlama kaldırılamadı (${e.kod || 'HATA'}): ${e.message}` }
  } else z.facebook = `Meta'da zamanlandı (SCHEDULED): ${r.zaman}`
  gunluk('zamanla', { kimlik: kim, facebook: r ? r.durum : null, hata: hata ? hata.kod || 'HATA' : null })
  return z
}

// ---- Ret, revize ve takvimdeki atlama (denetim K01) ----
// Facebook videosu Meta'da zamanlıysa (saati gelmemiş) önce Meta'dan kaldırılır (DELETE /{video-id}); kaldırılamazsa durum değişmez
// ve hata açıkça döner. Saati geçmiş SCHEDULED video Meta'da yayına çıkmıştır: ret onu yayından kaldırmaz, yanıtta "yayinda" yazar.
async function durumuDegistir(kim, yeniDurum, alanlar = {}, { yalniz = null } = {}) {
  const on = durumIslem(d => {
    const o = ogeAl(d, kim)
    yetimTemizle(o)
    if (yalniz && !yalniz.includes(o.durum)) return { degismedi: true, o: kopya(o) }
    if (o.durum === 'paylasildi') throw new KopruHatasi('DURUM', `Paylaşılmış video ${yeniDurum === 'revize' ? 'revize edilemez' : 'reddedilemez'}.`)
    if (o.paylasim) throw new KopruHatasi('DURUM', 'Bu video şu an paylaşılıyor; bitince yeniden dene.')
    if (o.zamanlama) throw new KopruHatasi('DURUM', 'Facebook zamanlaması sürüyor (yükleme); bitince yeniden dene.')
    if (o.kaldirma) throw new KopruHatasi('DURUM', 'Facebook zamanlaması kaldırılıyor; bitince yeniden dene.')
    const fb = o.sonuc && o.sonuc.facebook
    const yayinda = o.sonuc && o.sonuc.instagram ? ['instagram'] : []
    let video = null
    if (fb && fb.durum === 'SCHEDULED' && Date.parse(fb.zaman) > Date.now()) video = fb.video
    else if (fb) yayinda.push('facebook')
    if (!video && o.facebook_belirsiz && o.facebook_belirsiz.video) video = o.facebook_belirsiz.video
    if (!video) { o.durum = yeniDurum; Object.assign(o, alanlar); return { bitti: true, o: kopya(o), yayinda } }
    o.kaldirma = { ...isaret(), video }
    return { video, o: kopya(o), yayinda }
  })
  if (on.degismedi) return on.o
  if (on.bitti) return { ...on.o, yayinda: on.yayinda }
  const belirtec = on.o.kaldirma.belirtec
  try {
    await metaYap().fbVideoSil({ videoId: on.video, sayfaToken: jetonAl(on.o.hesap, 'sayfa') })
  } catch (e) {
    ETKIN.delete(belirtec)
    durumIslem(d => { const o = ogeAl(d, kim); delete o.kaldirma; o.kaldirma_hatasi = { kod: e.kod || 'HATA', ileti: e.message, zaman: simdiIso() } })
    if (yeniDurum === 'saat_kaldirildi') throw new KopruHatasi('META_KALDIRMA', `Saat takvimden kalktı ve video takvimden koptu (takvimle hiçbir yerde paylaşılmaz); ama Facebook'ta Meta'da zamanlanmış video (${on.video}) kaldırılamadı (${e.kod || 'HATA'}: ${e.message}): Meta onu saatinde Facebook'ta yayınlar. Yeniden denemek için saat_kaldir (hesap ve kuyruk_kimligi: ${kim}); istemezsen reddet (o da kaldırmayı dener) ya da Sayfa'nın zamanlanmış içeriğinden elle sil.`, { video: on.video })
    const is = yeniDurum === 'atlandi' ? 'Atlama' : yeniDurum === 'revize' ? 'Revize' : 'Ret'
    throw new KopruHatasi('META_KALDIRMA', `Facebook'ta Meta'da zamanlanmış video (${on.video}) kaldırılamadı (${e.kod || 'HATA'}: ${e.message}). ${is} tamamlanmadı, durum değişmedi: video saatinde Facebook'ta yayınlanabilir. Yeniden dene ya da Sayfa'nın zamanlanmış içeriğinden elle sil.`, { video: on.video })
  }
  ETKIN.delete(belirtec)
  return durumIslem(d => {
    const o = ogeAl(d, kim)
    delete o.kaldirma; delete o.kaldirma_hatasi
    const fb = o.sonuc && o.sonuc.facebook
    o.kaldirilanlar = [...(o.kaldirilanlar || []), { platform: 'facebook', video: on.video, zaman: (fb && fb.zaman) || null, kaldirilma: simdiIso() }]
    if (fb && fb.video === on.video) delete o.sonuc.facebook
    if (o.facebook_belirsiz && o.facebook_belirsiz.video === on.video) delete o.facebook_belirsiz
    if (!yalniz || yalniz.includes(o.durum)) { o.durum = yeniDurum; Object.assign(o, alanlar) }
    gunluk('facebook-kaldir', { kimlik: kim, video: on.video, durum: o.durum })
    return { ...kopya(o), facebook_kaldirildi: on.video, yayinda: on.yayinda }
  })
}

// ---- Takvim ----
async function yarimIsler(olaylar) {
  const d = durumOku()
  for (const o of d.kuyruk) {
    if (!((o.durum === 'uretiliyor' && !sahipCanli(o.uretim, 'uretim')) || o.durum === 'uretim_belirsiz')) continue
    try { const r = await uretimiSurdur(o.kimlik); if (r) olaylar.push({ anahtar: `${o.hesap}|surdur`, kimlik: o.kimlik, ...r }) }
    catch (e) { olaylar.push({ anahtar: `${o.hesap}|surdur`, olay: 'hata', kimlik: o.kimlik, kod: e.kod || 'HATA', ileti: e.message }) }
  }
  const yetimler = durumIslem(dd => dd.kuyruk.map(o => ({ kimlik: o.kimlik, hesap: o.hesap, isaretler: yetimTemizle(o) })).filter(x => x.isaretler.length))
  for (const y of yetimler) olaylar.push({ anahtar: `${y.hesap}|yetim`, olay: 'yetim_isaret', kimlik: y.kimlik, isaretler: y.isaretler })
}

async function takvimIsle(simdi) {
  const olaylar = []
  await yarimIsler(olaylar)
  const d0 = durumOku()
  const isoGun = ((simdi.getDay() + 6) % 7) + 1 // Pazartesi 1 … Pazar 7
  const gunNo = Math.floor(simdi.getTime() / 86400000)
  for (const [hesap, tk] of Object.entries(d0.takvim)) {
    const h = d0.hesaplar[hesap]
    if (!h || (!SINAMA() && ornekHesap(h)) || !tk.gunler.includes(isoGun)) continue // canlıda örnek kimlikli hesap için üretim yok
    for (const sl of tk.saatler) {
      const [hh, mm] = sl.saat.split(':').map(Number)
      const an = new Date(simdi); an.setHours(hh, mm, 0, 0)
      const fark = (simdi - an) / 60000 // dk; eksi: saat gelmedi
      const anahtar = `${hesap}|${yerelGun(an)}|${sl.saat}`
      let kim = durumOku().islenen_saatler[anahtar] || null
      try { // bir saatin hatası (ör. Higgsfield oturumu düştü) turu durdurmaz (denetim K04)
        if (!kim && fark >= -60 && fark < 30) {
          // Duraklatılan tarz sırası gelince üretilmez (tarz_duraklat): öbür tarzlar sırayla; hepsi duraklatıldıysa o saat boş geçer.
          const aktif = sl.tarzlar.filter(a => !((d0.tarzlar[hesap] || []).find(t => t.ad === a) || {}).duraklatildi)
          if (!aktif.length) { olaylar.push({ anahtar, olay: 'duraklatildi', tarzlar: sl.tarzlar }); continue }
          let tarz = aktif[gunNo % aktif.length]
          if (sl.secim === 'recla_secsin') { const s = tutanlar(durumOku(), hesap).filter(x => aktif.includes(x.tarz) && x.kat != null); if (s.length) tarz = s[0].tarz }
          let o
          try { o = await uretIc({ hesap, tarz, yerler: sl.yerler, saat: an.toISOString(), kaynak: 'takvim', zorla: !!sl.zorla }, { takvimAnahtari: anahtar }) }
          catch (e) { kim = (e.ayrinti && e.ayrinti.kuyruk_kimligi) || null; throw e }
          kim = o ? o.kimlik : (durumOku().islenen_saatler[anahtar] || null)
          if (o) olaylar.push({ anahtar, olay: 'uretildi', kimlik: o.kimlik, tarz, durum: o.durum })
        }
        if (!kim) continue
        let o = durumOku().kuyruk.find(x => x.kimlik === kim)
        if (!o) continue
        // iş açılmadan düşmüş üretim (ör. oturum, geçici hata): pencere içinde aynı öğe yeniden denenir; belirsizde asla (insan onayı)
        if (o.durum === 'uretim_hatasi' && o.uretim && o.uretim.yeniden && fark >= -60 && fark < 30 && (o.uretim.deneme || 1) < URETIM_DENEME) {
          o = await uretimiYenidenBaslat(kim)
          olaylar.push({ anahtar, olay: 'yeniden_uretildi', kimlik: kim, durum: o.durum })
        }
        // Paylaşım ve atlama videonun kendi saatinde (saati_degistir ile yalnız bu video taşınmış olabilir; takvim değişmez).
        const vz = o.saat && isFinite(Date.parse(o.saat)) ? Date.parse(o.saat) : an.getTime()
        if (simdi.getTime() < vz) continue
        if (BEKLEYEN_ATLANIR.includes(o.durum)) {
          if ((h.gec_onay || 'atla') === 'atla') {
            const r = await durumuDegistir(kim, 'atlandi', { neden: atlamaNedeni(o) }, { yalniz: BEKLEYEN_ATLANIR })
            if (r.durum === 'atlandi') olaylar.push({ anahtar, olay: 'atlandi', kimlik: kim, neden: atlamaNedeni(o), ...(r.facebook_kaldirildi ? { facebook_kaldirildi: r.facebook_kaldirildi } : {}) })
          }
          continue
        }
        if (['onaylandi', 'zamanlandi', 'kismen'].includes(o.durum)) {
          const r = await paylasIc(kim, { kuralZamani: simdi.getTime() })
          olaylar.push({ anahtar, olay: r.durum === 'atlandi' ? 'atlandi' : 'paylasildi', kimlik: kim, durum: r.durum, ...(r.kural ? { kural: r.kural } : {}) })
        }
      } catch (e) {
        olaylar.push({ anahtar, olay: 'hata', kimlik: kim, kod: e.kod || 'HATA', ileti: e.message })
      }
    }
  }
  // Takvim saatine bağlı olmayan, saati gelmiş onaylı videolar (sohbetten saatli üretilenler): her durumda çalışır.
  const d1 = durumOku()
  const bagli = new Set(Object.values(d1.islenen_saatler))
  // Saatine kadar onaylanmayan tek seferlik video da takvim videosu gibi atlanır (gec_onay; denetim K3-D3, prototip "onaylamazsan saatinde atlanır").
  for (const o of d1.kuyruk) {
    const zt = o.saat ? Date.parse(o.saat) : NaN
    if (bagli.has(o.kimlik) || o.saat_kaldirildi || !isFinite(zt) || simdi.getTime() < zt) continue // saati takvimden kalkan video takvimle paylaşılmaz (B-D6)
    const anahtar = `${o.hesap}|${o.saat}`
    try {
      if (BEKLEYEN_ATLANIR.includes(o.durum)) {
        const h = d1.hesaplar[o.hesap]
        if (((h && h.gec_onay) || 'atla') !== 'atla') continue
        const r = await durumuDegistir(o.kimlik, 'atlandi', { neden: atlamaNedeni(o) }, { yalniz: BEKLEYEN_ATLANIR })
        if (r.durum === 'atlandi') olaylar.push({ anahtar, olay: 'atlandi', kimlik: o.kimlik, neden: atlamaNedeni(o), ...(r.facebook_kaldirildi ? { facebook_kaldirildi: r.facebook_kaldirildi } : {}) })
        continue
      }
      if (!['onaylandi', 'zamanlandi', 'kismen'].includes(o.durum)) continue
      const r = await paylasIc(o.kimlik, { kuralZamani: simdi.getTime() })
      olaylar.push({ anahtar, olay: r.durum === 'atlandi' ? 'atlandi' : 'paylasildi', kimlik: o.kimlik, durum: r.durum, ...(r.kural ? { kural: r.kural } : {}) })
    } catch (e) { olaylar.push({ anahtar, olay: 'hata', kimlik: o.kimlik, kod: e.kod || 'HATA', ileti: e.message }) }
  }
  return olaylar
}

function kuyrukSatiri(o) {
  return {
    kimlik: o.kimlik, hesap: o.hesap, tarz: o.tarz, saat: o.saat, yerler: o.yerler, durum: o.durum, cozunurluk: o.cozunurluk || null, sure: o.sure ?? null,
    taslak: !!(o.taslak && !o.taslak.kesinlesti), taslak_gecerlilik: o.taslak && !o.taslak.kesinlesti ? o.taslak.gecerlilik : null,
    kredi: o.kredi, facebook_meta_zamanli: !!(o.sonuc && o.sonuc.facebook && o.sonuc.facebook.durum === 'SCHEDULED'), uyarilar: o.uyarilar || [],
    ...(o.uretim && o.uretim.hata ? { uretim_hatasi: o.uretim.hata } : {}),
    ...(o.kesinlestirme_hatasi ? { kesinlestirme_hatasi: o.kesinlestirme_hatasi } : {}),
    ...(o.kaldirma_hatasi ? { kaldirma_hatasi: o.kaldirma_hatasi } : {}),
    ...(o.paylasim_belirsiz && o.paylasim_belirsiz.length ? { paylasim_belirsiz: o.paylasim_belirsiz } : {}),
    ...(o.facebook_belirsiz ? { facebook_belirsiz: o.facebook_belirsiz } : {}),
    ...(o.kaldirilanlar ? { kaldirilanlar: o.kaldirilanlar } : {}),
    // Saati kalkmış ve henüz saatsiz onaylanmamış her video işaretli (Meta'dan kaldırma düşüp onaylı kalan da; denetim K6-B-D6)
    ...(o.saat_kaldirildi ? { saat_kaldirildi: o.saat_kaldirildi, isaret: o.saat ? 'saat kaldırıldı' : null } : {}),
    ...(o.ig_kurali ? { ig_kurali: o.ig_kurali } : {}),
    ...(o.dis_uretim ? { dis_uretim: o.dis_uretim } : {}),
    ...(o.durum === 'sinirsiz_bekliyor' ? { tarif: sinirsizTarif(o) } : {}),
  }
}
// Takvim saatine bağlı olmayan, henüz sonuçlanmamış saatli videolar (sohbetten tek seferlik; KOPRU_FARK D3). Saati takvimden kalkanlar Onay'dadır.
// Not videonun durumundan kurulur (denetim K3-D3): onay isteyen video saatine kadar onaylanmazsa atlanır.
const ONAY_BEKLER = ['onay_bekliyor', 'revize', 'bicim_degisti']
function tekNotu(o, h) {
  if (o.durum === 'sinirsiz_bekliyor') return "tek sefer · sınırsız üretim bekliyor (Cowork ya da sohbet) · gelince Onay'a düşer; saatine kadar gelmezse atlanır"
  if (ONAY_BEKLER.includes(o.durum)) return "tek sefer · onay bekliyor · onaylamazsan paylaşılmaz, saatinde atlanır"
  if (['uretiliyor', 'uretim_belirsiz', 'uretim_hatasi'].includes(o.durum)) return (o.uretim && o.uretim.onay_iste) || (h && h.onay_iste) ? "tek sefer · üretimde · hazır olunca Onay'a düşer; onaylamazsan paylaşılmaz, saatinde atlanır" : 'tek sefer · üretimde · saatinde onaysız paylaşılır'
  if (['onaylandi', 'kesinlesiyor'].includes(o.durum)) return 'tek sefer · onaylandı · saatinde paylaşılır'
  if (o.durum === 'kismen') return 'tek sefer · bir platformda yayında; kalan platform saatinde gider'
  return 'tek sefer · saatinde onaysız paylaşılır'
}
function tekSeferlikler(d, hesap) {
  const bagli = new Set(Object.values(d.islenen_saatler || {}))
  const h = d.hesaplar[hesap]
  return d.kuyruk
    .filter(o => o.hesap === hesap && o.saat && isFinite(Date.parse(o.saat)) && !bagli.has(o.kimlik) && o.kaynak !== 'takvim' && !o.saat_kaldirildi && !SONUCLANMIS.includes(o.durum))
    .sort((a, b) => Date.parse(a.saat) - Date.parse(b.saat))
    .map(o => ({ kimlik: o.kimlik, saat: o.saat, tarz: o.tarz, yerler: o.yerler, durum: o.durum, not: tekNotu(o, h) + (o.ig_kurali && o.ig_kurali.sonuc === 'yalniz_facebook' ? ` · ${o.ig_kurali.ileti}` : '') }))
}

const IS = {
  async hesaplari_listele() {
    const d = durumOku()
    return Object.entries(d.hesaplar).map(([ad, h]) => ({ hesap: ad, platformlar: h.platformlar, kip: h.onay_iste ? 'onay ister' : 'otomatik', tarz: (d.tarzlar[ad] || []).length, baglanti: h.baglanti }))
  },
  async hesap_ekle({ hesap, ig_kimlik, sayfa_kimlik, platformlar, onay_iste = true }) {
    hesap = String(hesap || '').trim()
    if (!/^@[A-Za-z0-9._]{1,30}$/.test(hesap)) throw new KopruHatasi('GIRDI', 'Hesap adı @ ile başlamalı; harf, rakam, nokta ve alt çizgi (ör. @recla.app).')
    const yerler = [...new Set((Array.isArray(platformlar) ? platformlar : []).filter(x => x === 'instagram' || x === 'facebook'))]
    if (!yerler.length) throw new KopruHatasi('GIRDI', 'En az bir yer seç: Instagram ya da Facebook.')
    const ig = ig_kimlik == null ? '' : String(ig_kimlik).trim(), sayfa = sayfa_kimlik == null ? '' : String(sayfa_kimlik).trim()
    for (const [ad, v] of [['Instagram hesap kimliği', ig], ['Facebook Sayfa kimliği', sayfa]]) if (v && !/^[0-9]{5,25}$/.test(v)) throw new KopruHatasi('GIRDI', `${ad} yalnız rakamlardan oluşur.`)
    if (yerler.includes('instagram') && !ig) throw new KopruHatasi('GIRDI', 'Instagram için Instagram hesap kimliği gerekli.')
    if (yerler.includes('facebook') && !sayfa) throw new KopruHatasi('GIRDI', 'Facebook için Sayfa kimliği gerekli.')
    if (ORNEK_KIMLIK.test(ig) || ORNEK_KIMLIK.test(sayfa)) throw new KopruHatasi('GIRDI', 'Bu bir sınama kimliği; gerçek kimliği gir.')
    let jeton = null
    try { jeton = jetonAl(hesap, 'kullanici') } catch {}
    const dogrulama = {}
    if (jeton) {
      const meta = metaYap()
      if (ig) { const r = await meta.hesapBilgisi({ igId: ig, token: jeton }); dogrulama.instagram = r && r.username ? '@' + r.username : 'bulundu' }
      if (sayfa) { const r = await meta.sayfaBilgisi({ sayfaId: sayfa, token: jetonAl(hesap, 'sayfa') }); dogrulama.facebook = r && r.name ? r.name : 'bulundu' }
    }
    return durumIslem(d => {
      const kaldirilan = Object.keys(d.hesaplar).filter(a => a !== hesap && ornekHesap(d.hesaplar[a]) && !d.kuyruk.some(o => o.hesap === a))
      for (const a of kaldirilan) { delete d.hesaplar[a]; delete d.tarzlar[a]; delete d.takvim[a] }
      // Aynı adlı örnek kayıt (kurulum tohumu) devralınmaz: tarzları ve takvimi örnektir; devralınırsa canlıda ücretli üretim kendiliğinden başlar.
      const ornekten = ornekHesap(d.hesaplar[hesap])
      const eski = ornekten ? {} : (d.hesaplar[hesap] || {})
      d.hesaplar[hesap] = { ...eski, platformlar: yerler, ig_kimlik: ig || null, sayfa_kimlik: sayfa || null, onay_iste: onay_iste !== false, eklendi: eski.eklendi || simdiIso(), guncellendi: simdiIso() }
      if (ornekten) { d.tarzlar[hesap] = []; d.takvim[hesap] = { gunler: [], saatler: [] } }
      d.tarzlar[hesap] = d.tarzlar[hesap] || []
      d.takvim[hesap] = d.takvim[hesap] || { gunler: [], saatler: [] }
      return { hesap, platformlar: yerler, dogrulama: jeton ? dogrulama : 'Meta anahtarı yok: kimlikler doğrulanmadı', kaldirilan_ornek: kaldirilan, ornek_sifirlandi: ornekten }
    })
  },
  async hesap_kaldir({ hesap }) {
    return durumIslem(d => {
      hesapAl(d, hesap)
      const bekleyen = d.kuyruk.filter(o => o.hesap === hesap && !SONUCLANMIS.includes(o.durum)).length
      if (bekleyen) throw new KopruHatasi('GIRDI', `${hesap} hesabının kuyrukta sonuçlanmamış ${bekleyen} videosu var; önce onları reddet ya da paylaş.`)
      delete d.hesaplar[hesap]; delete d.tarzlar[hesap]; delete d.takvim[hesap]
      return { hesap, kaldirildi: true }
    })
  },
  async tarzlari_listele({ hesap }) { const d = durumOku(); hesapAl(d, hesap); return d.tarzlar[hesap] || [] },
  async tarz_ekle({ hesap, ad, not = '', sure = 8 }) {
    return durumIslem(d => {
      hesapAl(d, hesap)
      d.tarzlar[hesap] = d.tarzlar[hesap] || []
      if (d.tarzlar[hesap].some(t => t.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))) throw new KopruHatasi('GIRDI', `"${ad}" tarzı zaten var.`)
      const t = { ad, not, sure, olusturma: simdiIso() }
      d.tarzlar[hesap].push(t)
      return t
    })
  },
  async takvimi_goster({ hesap }) { const d = durumOku(); hesapAl(d, hesap); return { ...(d.takvim[hesap] || { gunler: [], saatler: [] }), tek_seferlik: tekSeferlikler(d, hesap) } },
  // Takvimden saat kaldırma (KOPRU_FARK B-D6): saat silinir; o saatin sonuçlanmamış videosu takvimden kopar (islenen_saatler bağı kalkar),
  // Onay'da 'saat_kaldirildi' olarak kalır ve takvimle paylaşılmaz. Meta'da zamanlı Facebook videosu önce kaldırılır (durumuDegistir, K01).
  // Üretilmekte ya da kesinleşmekte olan video işaretle bırakılır; iş bitince saat_kaldirildi olur.
  async saat_kaldir({ hesap, saat, kuyruk_kimligi = null }) {
    if (!saat && !kuyruk_kimligi) throw new KopruHatasi('GIRDI', 'saat ya da kuyruk_kimligi gerekli.')
    // Bir videonun takvimden kopma hâli: canlı yayını var mı (Instagram yayında ya da Facebook yayına çıkmış), Facebook Meta'da zamanlı mı.
    const hal = o => {
      const fb = o.sonuc && o.sonuc.facebook
      const fbZamanli = !!(fb && fb.durum === 'SCHEDULED' && Date.parse(fb.zaman) > Date.now())
      return { kimlik: o.kimlik, durum: o.durum, canli: !!(o.sonuc && (o.sonuc.instagram || (fb && !fbZamanli))), fbZamanli }
    }
    const on = durumIslem(d => {
      hesapAl(d, hesap)
      if (kuyruk_kimligi) { // yeniden deneme (denetim K6): saati zaten kalkmış, Meta'daki kaldırması düşmüş video
        const o = ogeAl(d, kuyruk_kimligi)
        if (o.hesap !== hesap || !o.saat_kaldirildi || !o.saat) throw new KopruHatasi('GIRDI', `${kuyruk_kimligi} saati takvimden kalkmış bir ${hesap} videosu değil.`)
        return { silinen: null, kopan: SONUCLANMIS.includes(o.durum) ? [] : [hal(o)] }
      }
      const tk = d.takvim[hesap]
      const i = tk ? tk.saatler.findIndex(s => s.saat === saat) : -1
      if (i < 0) throw new KopruHatasi('GIRDI', `${saat} ${hesap} takviminde yok.`)
      const [silinen] = tk.saatler.splice(i, 1)
      const kopan = []
      for (const [anahtar, kim] of Object.entries(d.islenen_saatler)) {
        const p = anahtar.split('|')
        if (p[0] !== hesap || p[p.length - 1] !== saat) continue
        const o = d.kuyruk.find(x => x.kimlik === kim)
        if (!o || SONUCLANMIS.includes(o.durum)) continue // sonuçlanmış (paylaşıldı, reddedildi, atlandı): kayıt olarak bağlı kalır
        delete d.islenen_saatler[anahtar]
        o.saat_kaldirildi = { saat, anahtar, zaman: simdiIso() }
        kopan.push(hal(o))
      }
      return { silinen, kopan }
    })
    const KOPAR = ['onay_bekliyor', 'revize', 'bicim_degisti', 'onaylandi', 'zamanlandi']
    const videolar = []
    for (const k of on.kopan) {
      if (['uretiliyor', 'kesinlesiyor', 'uretim_belirsiz', 'uretim_hatasi'].includes(k.durum)) { videolar.push({ kimlik: k.kimlik, durum: k.durum, not: 'üretimde: iş bitince Onay\'a "saat kaldırıldı" olarak düşer' }); continue }
      // kismen (denetim K4-B-D6): Facebook Meta'da zamanlıysa önce Meta'dan kaldırılır. Hiçbir platformda yayında değilse saat_kaldirildi olur.
      const yeni = k.durum === 'kismen' && k.canli ? 'kismen' : 'saat_kaldirildi'
      if (k.durum === 'kismen' && yeni === 'kismen' && !k.fbZamanli) { videolar.push({ kimlik: k.kimlik, durum: k.durum, not: 'bir platformda yayında; kalan platform takvimle gönderilmez, yalnız paylas ile' }); continue }
      if (k.durum !== 'kismen' && !KOPAR.includes(k.durum)) { videolar.push({ kimlik: k.kimlik, durum: k.durum }); continue }
      try {
        const o = await durumuDegistir(k.kimlik, yeni, {}, { yalniz: k.durum === 'kismen' ? ['kismen'] : KOPAR })
        videolar.push({ kimlik: k.kimlik, durum: o.durum, ...(o.facebook_kaldirildi ? { facebook_kaldirildi: o.facebook_kaldirildi } : {}), ...(o.durum === 'kismen' ? { not: 'bir platformda yayında; Facebook zamanlaması Meta\'dan kaldırıldı; kalan platform takvimle gönderilmez, yalnız paylas ile' } : {}) })
      } catch (e) { videolar.push({ kimlik: k.kimlik, durum: k.durum, hata: e.kod || 'HATA', ileti: e.message }) }
    }
    gunluk('saat-kaldir', { hesap, saat: saat || null, kuyruk_kimligi, kopan: videolar.map(v => v.kimlik) })
    // Genel not yalnız gerçekten olanı yazar (denetim K4, K6).
    const say = f => videolar.filter(f).length
    const n = { kalkti: say(v => v.durum === 'saat_kaldirildi'), hata: say(v => v.hata), uretim: say(v => /üretimde/.test(v.not || '')), kismen: say(v => v.durum === 'kismen') }
    const not = [on.silinen ? `${saat} takvimden kalktı; bu saatte artık video üretilmez.` : 'Saat zaten takvimden kalkmıştı; Meta\'dan kaldırma yeniden denendi.']
    if (n.kalkti) not.push(`${n.kalkti} video Onay'da “saat kaldırıldı” olarak kaldı; takvimle paylaşılmaz. Onaylarsan saatsiz onaylanır, paylas ile elle gider; istemezsen reddet.`)
    if (n.hata) not.push(`${n.hata} videonun Facebook zamanlaması Meta'dan kaldırılamadı: video takvimle paylaşılmaz, ama Meta onu saatinde Facebook'ta yayınlar. Yeniden denemek için saat_kaldir (kuyruk_kimligi ile) ya da reddet.`)
    if (n.uretim) not.push(`${n.uretim} video üretimde; bitince Onay'a “saat kaldırıldı” olarak düşer.`)
    if (n.kismen) not.push(`${n.kismen} video bir platformda yayında; kalan platform takvimle gönderilmez.`)
    return { hesap, kaldirildi: on.silinen, videolar, not: not.join(' ') }
  },
  async saat_ekle({ hesap, saat, tarzlar, secim = 'sirayla', yerler, zorla = false }) {
    return durumIslem(d => {
      const h = hesapAl(d, hesap)
      const adlar = (d.tarzlar[hesap] || []).map(t => t.ad)
      const yok = tarzlar.filter(t => !adlar.includes(t))
      if (yok.length) throw new KopruHatasi('GIRDI', `Bu tarzlar ${hesap} hesabında yok: ${yok.join(', ')}`)
      const yanlisYer = yerler.filter(y => !h.platformlar.includes(y))
      if (yanlisYer.length) throw new KopruHatasi('GIRDI', `${hesap} şu platformlara bağlı değil: ${yanlisYer.join(', ')}`)
      d.takvim[hesap] = d.takvim[hesap] || { gunler: [1, 2, 3, 4, 5, 6, 7], saatler: [] }
      if (d.takvim[hesap].saatler.some(s => s.saat === saat)) throw new KopruHatasi('GIRDI', `${saat} zaten takvimde.`)
      const kural = saatKurali(d.takvim[hesap].saatler, { saat, yerler })
      if (kural && !zorla) throw new KopruHatasi('KURAL', `${kural} Yine de eklemek için zorla: true ver.`)
      const s = { saat, tarzlar, secim, yerler, ...(kural && zorla ? { zorla: true } : {}) }
      d.takvim[hesap].saatler.push(s); d.takvim[hesap].saatler.sort((a, b) => dk(a.saat) - dk(b.saat))
      return { eklendi: s, uyari: kural || null }
    })
  },
  // Kip kapatılırken Onay'da bekleyen videolar (KOPRU_FARK D2; prototip "kip-bekleyen"): kalsin = yine onay bekler, saatinde onaylanmazsa atlanır;
  // onaylanmis_say = her biri onayla ile onaylanır (araç insan onaylı). Biçimi değişmiş video ikisinde de gözle onay bekler (K05).
  async paylasim_kipi({ hesap, onay_iste, bekleyenler: secim = 'kalsin' }) {
    if (!['kalsin', 'onaylanmis_say'].includes(secim)) throw new KopruHatasi('GIRDI', `bekleyenler "${secim}" geçersiz (kalsin | onaylanmis_say).`)
    const on = durumIslem(d => {
      const h = hesapAl(d, hesap)
      const kapaniyor = !!h.onay_iste && onay_iste === false
      h.onay_iste = onay_iste
      const k = kapaniyor ? d.kuyruk.filter(o => o.hesap === hesap) : []
      // Üretimde olanlar da bekleyendir (denetim K1-D2): onay gereği öğede kalır; onaylanmis_say'de iş bitince onayla ile onaylanır.
      const uret = k.filter(o => ['uretiliyor', 'uretim_belirsiz', 'uretim_hatasi'].includes(o.durum))
      for (const o of uret) {
        o.uretim = { ...(o.uretim || {}), onay_iste: true }
        if (secim === 'onaylanmis_say') o.uretim.kip_onayi = simdiIso(); else delete o.uretim.kip_onayi
      }
      return { kapaniyor, bek: k.filter(o => ['onay_bekliyor', 'revize'].includes(o.durum)).map(o => o.kimlik), bicim: k.filter(o => o.durum === 'bicim_degisti').map(o => o.kimlik), uret: uret.map(o => o.kimlik), kes: k.filter(o => o.durum === 'kesinlesiyor').map(o => o.kimlik) }
    })
    const r = { hesap, kip: onay_iste ? 'onay ister' : 'otomatik' }
    if (!on.kapaniyor) return r
    r.bekleyenler = secim
    if (on.uret.length) r.uretimde = on.uret
    if (on.kes.length) r.kesinlesiyor = on.kes // onayla ile zaten onaylandı; kesinleşince saatinde gider
    if (secim === 'kalsin') r.kalan = [...on.bek, ...on.uret]
    else {
      r.onaylanan = []; r.hatalar = []
      for (const kim of on.bek) {
        try {
          const o = await IS.onayla({ kuyruk_kimligi: kim })
          durumIslem(d => { const x = ogeAl(d, kim); x.onay_kaynagi = 'paylasim_kipi' })
          r.onaylanan.push({ kimlik: kim, durum: o.durum })
        } catch (e) { r.hatalar.push({ kimlik: kim, kod: e.kod || 'HATA', ileti: e.message }) }
      }
    }
    if (on.bicim.length) r.bicim_degisti = on.bicim
    const n = on.bek.length, u = on.uret.length
    r.not = 'Bundan sonraki videolar onaysız, saatinde paylaşılır.' + (n ? (secim === 'kalsin' ? ` Bekleyen ${n} video Onay'da kaldı; onaylamazsan saatinde atlanır.` : ` Bekleyen ${n} videonun ${r.onaylanan.length} tanesi onaylandı; saatinde paylaşılır.`) : '') + (u ? (secim === 'kalsin' ? ` Üretimdeki ${u} video bitince Onay'a düşer; sen onaylamadan paylaşılmaz.` : ` Üretimdeki ${u} video bitince onaylanır ve saatinde paylaşılır.`) : '') + (on.bicim.length ? ` Biçimi değişen ${on.bicim.length} video gözle onay bekliyor.` : '')
    gunluk('kip', { hesap, kip: r.kip, bekleyenler: secim, sayi: n, uretimde: u })
    return r
  },
  // Ham veri yalnız yanıtta döner, diske yazılmaz (BT:9 "ham sayılar iş bitince silinir", Meta Platform Terms 3.d; denetim K13).
  async hesabi_incele({ hesap, kullanici, adet = 60 }) {
    const h = hesapAl(durumOku(), hesap)
    if (!h.platformlar.includes('instagram')) throw new KopruHatasi('GIRDI', `${hesap} Instagram'a bağlı değil.`)
    const r = await metaYap().incele({ igId: h.ig_kimlik, token: jetonAl(hesap, 'kullanici'), kullanici: kullanici.replace(/^@/, ''), adet })
    gunluk('inceleme', { hesap, okunan: r.okunan, hit: r.hitler.length })
    return { ...r, saklama: 'Ham veri yalnız bu yanıtta; diske yazılmadı.' }
  },
  async kare_cikar({ kuyruk_kimligi, adet = 4 }) {
    const o = ogeAl(durumOku(), kuyruk_kimligi)
    if (!o.dosya) throw new KopruHatasi('GIRDI', `Bu videonun dosyası henüz yok (durum: ${o.durum}).`)
    const yollar = await kareCikar({ dosya: o.dosya, adet, cikti: path.join(VERI(), 'kareler', o.kimlik) })
    return { _icerik: yollar.map(y => ({ type: 'image', data: fs.readFileSync(y).toString('base64'), mimeType: 'image/jpeg' })), kareler: yollar.map(y => path.basename(y)) }
  },
  async video_uret(girdi) {
    // Taslak şemada yok (K9-D1); iç işlev yalnız sınamada ölçülür. Üretimde taslak verilirse kredi düşmeden reddedilir.
    if (girdi && girdi.taslak !== undefined && !SINAMA()) throw new KopruHatasi('GIRDI', 'video_uret taslak seçeneği almaz: her video doğrudan 1080p üretilir, onaylanan dosya yayına giden dosyadır.')
    const sinirsiz = !!girdi && girdi.yol === 'sinirsiz'
    if (girdi && girdi.takvim_saati != null) { // takvimdeki saatin o günkü videosu (denetim DZ-1): takvim yuvasına bağlanır
      const { takvim_saati, ...kalan } = girdi
      const y = takvimYuvasi(durumOku(), kalan, takvim_saati)
      const o = sinirsiz ? sinirsizAc(y.girdi, y.anahtar) : await uretIc(y.girdi, { takvimAnahtari: y.anahtar })
      if (!o) { const kim = durumOku().islenen_saatler[y.anahtar]; throw new KopruHatasi('YINELENME', `${y.anahtar.split('|').slice(1).join(' ')} ${kalan.hesap} takvim videosu zaten var (${kim}); ikinci kez üretilmedi, kredi düşmedi.`, { kuyruk_kimligi: kim }) }
      return sinirsiz ? { ...o, tarif: sinirsizTarif(o) } : o
    }
    if (sinirsiz) { const o = sinirsizAc(girdi); return { ...o, tarif: sinirsizTarif(o) } }
    return uretIc(girdi)
  },
  // Dışarıda (Cowork, Claude sohbeti ya da web; sınırsız paket) üretilmiş Higgsfield videosunu kuyruğa alır (sınırsız yol).
  async disaridan_al({ url, uretim_kimligi, kuyruk_kimligi, hesap, tarz, altyazi, yerler, saat, model = null }) {
    const u = disAdresDenetle(url)
    // İş kimliği isteğe bağlı: ekrandan yalnız bağlantı gelir. Higgsfield sonuç adı iş kimliğini taşır
    // (18 Kas ölçümü, show_generations 24/24: …/user_<k>/hf_<YYYYMMDD>_<HHMMSS>_<iş kimliği>.mp4); verilmezse addan çıkarılır.
    const isId = String(uretim_kimligi || '').trim() || (u.pathname.match(/\/hf_\d{8}_\d{6}_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.mp4$/i) || [])[1] || null
    const oz = adresOzu(u)
    const ayni = d => d.kuyruk.find(o => o.dis_uretim && ((isId && o.dis_uretim.kimlik === isId) || o.dis_uretim.adres_ozu === oz))
    const once = ayni(durumOku())
    if (once) throw new KopruHatasi('YINELENME', `Bu Higgsfield videosu zaten kuyrukta (${once.kimlik}); ikinci kez alınmadı.`, { kuyruk_kimligi: once.kimlik })
    const d0 = durumOku()
    let yer
    if (kuyruk_kimligi) {
      const o = ogeAl(d0, kuyruk_kimligi)
      if (o.durum !== 'sinirsiz_bekliyor') throw new KopruHatasi('DURUM', `Bu satır sınırsız üretim beklemiyor (durum: ${o.durum}).`)
      yer = o.yerler
    } else { // satır, video inip ölçülmeden açılmaz (başarısız alım yetim satır bırakmaz; #245 denetimi E)
      if (!hesap || !tarz) throw new KopruHatasi('GIRDI', 'kuyruk_kimligi verilmezse hesap ve tarz gerekir.')
      const h = d0.hesaplar[hesap]
      if (!h) throw new KopruHatasi('GIRDI', `${hesap} hesabı yok.`)
      if (!(d0.tarzlar[hesap] || []).some(t => t.ad === tarz)) throw new KopruHatasi('GIRDI', `${hesap} hesabında "${tarz}" tarzı yok.`)
      yer = yerler && yerler.length ? yerler : h.platformlar
    }
    const ayr = kuyruk_kimligi ? { kuyruk_kimligi, kuyruk_durumu: 'sinirsiz_bekliyor' } : {}
    let dosya = path.join(VERI(), 'uretim', `disaridan-${kimlik('al')}.mp4`)
    let b, boyut
    try {
      boyut = await disIndir(u, dosya)
      b = await bilgi(dosya)
    } catch (e) { reddedileneTasi(dosya); throw new KopruHatasi(e.kod || 'INDIRME', e.message, ayr) }
    const uy = reelsUygun(b, { platformlar: yer })
    if (!uy.uygun) { reddedileneTasi(dosya); throw new KopruHatasi('VIDEO', `Video Reels'e uygun değil: ${uy.sorunlar.join('; ')}.${kuyruk_kimligi ? ' Satır bekliyor; uygun videoyla yeniden al.' : ''}`, ayr) }
    let kim = kuyruk_kimligi, hedef = null, baglandi = false
    try {
      if (!kim) kim = sinirsizAc({ hesap, tarz, altyazi, yerler, saat, kaynak: 'disaridan' }).kimlik
      hedef = path.join(VERI(), 'uretim', `${kim}-disaridan.mp4`)
      const o = durumIslem(d => {
        const x = ogeAl(d, kim)
        if (x.durum !== 'sinirsiz_bekliyor') throw new KopruHatasi('DURUM', `Bu arada satır ${x.durum} oldu; video bağlanmadı.`, { kuyruk_kimligi: kim, kuyruk_durumu: x.durum })
        const baska = ayni(d)
        if (baska) throw new KopruHatasi('YINELENME', `Bu Higgsfield videosu bu arada kuyruğa alındı (${baska.kimlik}).`, { kuyruk_kimligi: baska.kimlik })
        // Kilit içinde ve denetimden sonra: aynı satıra eşzamanlı alım öbürünün bağlanmış dosyasını ezemez (#245 denetimi F).
        fs.renameSync(dosya, hedef)
        Object.assign(x, { dosya: hedef, cozunurluk: `${b.en}x${b.boy}`, sure: b.sure, model: model || 'higgsfield (dışarıda)' })
        if (kuyruk_kimligi && altyazi != null) x.altyazi = altyazi
        x.dis_uretim = { kimlik: isId, adres: u.hostname, adres_ozu: oz, alinma: simdiIso(), boyut }
        x.kredi = { taslak: null, son: null, toplam: null, not: 'Dışarıda üretildi; köprü kredi harcamadı (sınırsız mı krediyle mi, Higgsfield hesabında görülür).' }
        x.uretim = { ...x.uretim, bitis: simdiIso() }
        x.durum = x.saat_kaldirildi && x.saat ? 'saat_kaldirildi' : 'onay_bekliyor'
        return kopya(x)
      })
      baglandi = true
      gunluk('disaridan_al', { kimlik: kim, is: isId, boyut })
      return { kimlik: kim, durum: o.durum, cozunurluk: o.cozunurluk, sure: o.sure, yerler: o.yerler, saat: o.saat, not: 'Onay\'da: her hesapta onay ister (kip otomatik olsa da).' }
    } catch (e) {
      if (baglandi) throw e // bağlanmış dosyaya dokunulmaz (#245 denetimi G)
      reddedileneTasi(dosya)
      try { if (hedef && fs.existsSync(hedef) && ogeAl(durumOku(), kim).dosya !== hedef) reddedileneTasi(hedef) } catch {} // yeniden adlandırılıp yazılamadıysa
      if (!kuyruk_kimligi && kim) { try { await durumuDegistir(kim, 'reddedildi', { neden: `dışarıdan alım tamamlanmadı: ${e.message}` }, { yalniz: ['sinirsiz_bekliyor'] }) } catch {} }
      throw e
    }
  },
  async uretimi_yeniden_gonder({ kuyruk_kimligi }) { return uretimiYenidenBaslat(kuyruk_kimligi, { insan: true }) },
  async onay_kuyrugu({ hesap } = {}) {
    const k = durumOku().kuyruk.filter(o => !hesap || o.hesap === hesap)
    // Saati kalkmış ama Meta'daki kaldırması düştüğü için onaylı kalan video (K6): zamanlananda değil, Onay'da "saat kaldırıldı".
    const kopuk = o => !!(o.saat_kaldirildi && o.saat && ['onaylandi', 'zamanlandi', 'kismen'].includes(o.durum))
    const g = durumlar => k.filter(o => durumlar.includes(o.durum)).map(kuyrukSatiri)
    return {
      bekleyen: k.filter(o => ['onay_bekliyor', 'revize', 'bicim_degisti', 'saat_kaldirildi'].includes(o.durum) || kopuk(o)).map(kuyrukSatiri), uretimde: g(['uretiliyor', 'kesinlesiyor', 'sinirsiz_bekliyor']), sorunlu: g(['uretim_hatasi', 'uretim_belirsiz']),
      zamanlanan: k.filter(o => ['onaylandi', 'zamanlandi', 'kismen'].includes(o.durum) && !kopuk(o)).map(kuyrukSatiri), sonuclanan: g(['paylasildi', 'reddedildi', 'atlandi']),
    }
  },
  // Onay → (taslaksa) aynı çekimi 1080p'ye kesinleştir → (biçim değişmediyse) zamanla (FB Meta'da SCHEDULED, IG yerel takvim).
  async onayla({ kuyruk_kimligi: kim, kapak_ms, deneme, deneme_acilis, yeniden_gonder = false }) {
    const on = durumIslem(d => {
      const o = ogeAl(d, kim)
      yetimTemizle(o)
      if (o.durum === 'kesinlesiyor') throw new KopruHatasi('DURUM', 'Bu video şu an kesinleşiyor (başka bir işlem); bitince sonucu kuyrukta görünür.')
      if (!['onay_bekliyor', 'revize', 'bicim_degisti', 'saat_kaldirildi'].includes(o.durum)) throw new KopruHatasi('DURUM', `Bu video onay beklemiyor (durum: ${o.durum}).`)
      if (!o.dosya) throw new KopruHatasi('DURUM', 'Videosu olmayan satır onaylanamaz.')
      if (o.durum === 'saat_kaldirildi') { // saati takvimden kalkan video saatsiz onaylanır: takvim paylaşmaz, yalnız paylas ile elle (B-D6)
        o.saat_kaldirildi = { ...o.saat_kaldirildi, onceki_saat: o.saat }
        o.saat = null
        if (!o.bicim_onayi && (o.denetim || []).some(x => /biçimi değiştirdi/.test(x.madde))) o.bicim_onayi = simdiIso() // değişmiş biçim bu onayla gözden geçti
        o.durum = 'onay_bekliyor'
      }
      secenekDenetle({ deneme_acilis, kapak_ms }, o.sure) // kesinleştirme kredisi düşmeden önce
      if (kapak_ms != null) o.kapak_ms = kapak_ms
      if (deneme != null) o.deneme = deneme
      if (deneme_acilis) o.deneme_acilis = deneme_acilis
      if (o.taslak && !o.taslak.kesinlesti) {
        o.kesinlestirme = { ...isaret(), onceki_durum: o.durum }
        o.durum = 'kesinlesiyor'
        return { kesinlestir: true, o: kopya(o) }
      }
      if (o.durum === 'bicim_degisti') o.bicim_onayi = simdiIso() // değişmiş biçim insan gözüyle onaylandı
      o.durum = 'onaylandi'; o.onay_zamani = simdiIso()
      return { o: kopya(o) }
    })
    let kesinlestirme = null
    if (on.kesinlestir) {
      const belirtec = on.o.kesinlestirme.belirtec
      let k
      try { k = await hfYap().kesinlestir({ taslakKimligi: on.o.taslak.kimlik, yenidenGonder: !!yeniden_gonder }) }
      catch (e) {
        ETKIN.delete(belirtec)
        durumIslem(d => {
          const o = ogeAl(d, kim)
          if (o.durum === 'kesinlesiyor') o.durum = (o.kesinlestirme && o.kesinlestirme.onceki_durum) || 'onay_bekliyor'
          delete o.kesinlestirme
          o.kesinlestirme_hatasi = { kod: e.kod || 'HATA', ileti: e.message, zaman: simdiIso() }
        })
        throw e
      }
      ETKIN.delete(belirtec)
      const s3 = durumIslem(d => {
        const o = ogeAl(d, kim)
        o.taslak = { ...o.taslak, kesinlesti: simdiIso(), dosya: o.dosya, son_is: k.is_kimligi }
        o.dosya = k.dosya
        o.cozunurluk = k.cozunurluk
        const tk = o.kredi ? o.kredi.taslak : null
        o.kredi = { taslak: tk, son: k.kredi, toplam: (tk || 0) + (k.kredi || 0) }
        if (k.uyarilar && k.uyarilar.length) o.uyarilar = [...new Set([...(o.uyarilar || []), ...k.uyarilar])]
        delete o.kesinlestirme_hatasi
        delete o.kesinlestirme
        if (o.durum !== 'kesinlesiyor') return { arada: o.durum } // kesinleşirken reddedildi ya da revizeye düştü: zamanlanmaz
        if (o.saat_kaldirildi && o.saat) { o.durum = 'saat_kaldirildi'; return { arada: o.durum } } // kesinleşirken saati takvimden kalktı (B-D6)
        if (k.bicim_degisti && k.bicim_degisti.length) { // HF-16, denetim K05: zamanlama yok, ikinci onay
          o.durum = 'bicim_degisti'
          o.denetim.push({ madde: `Kesinleşen 1080p'de Higgsfield biçimi değiştirdi (${k.bicim_degisti.join(', ')}): zamanlanmadı, ikinci onay ister`, sonuc: 'bekliyor' })
          return { bicim: k.bicim_degisti }
        }
        o.durum = 'onaylandi'; o.onay_zamani = simdiIso()
        return {}
      })
      kesinlestirme = { cozunurluk: k.cozunurluk, kredi: k.kredi, zaten: !!k.zaten, bicim_degisti: k.bicim_degisti || [] }
      if (s3.arada || s3.bicim) {
        const o = ogeAl(durumOku(), kim)
        const not = s3.arada ? `Kesinleşme sürerken video ${s3.arada} oldu; zamanlanmadı.` : `Higgsfield kesinleşen videonun biçimini değiştirdi (${s3.bicim.join(', ')}); zamanlanmadı. Videoya bak; uygunsa onayla yeniden çağır (ikinci onay).`
        gunluk('onay', { kimlik: kim, kesinlesti: true, durum: o.durum })
        return { kimlik: kim, durum: o.durum, dosya: o.dosya, cozunurluk: o.cozunurluk, kredi: o.kredi, kesinlestirme, zamanlama: { not }, uyarilar: o.uyarilar || [] }
      }
    }
    const zamanlama = await metaZamanla(kim)
    const o = ogeAl(durumOku(), kim)
    gunluk('onay', { kimlik: kim, kesinlesti: !!kesinlestirme, facebook: o.sonuc && o.sonuc.facebook ? o.sonuc.facebook.durum : null })
    return { kimlik: kim, durum: o.durum, dosya: o.dosya, cozunurluk: o.cozunurluk, kredi: o.kredi, kesinlestirme, zamanlama, uyarilar: o.uyarilar || [] }
  },
  // Onayı ya da reddi geri al (prototip geriAl; denetim DZ-7): yine onay bekler. Saati kalkmış video yine saat_kaldirildi (şefin kararı K8).
  async onayi_geri_al({ kuyruk_kimligi: kim }) {
    const o0 = ogeAl(durumOku(), kim)
    const GERI = ['onaylandi', 'zamanlandi', 'reddedildi']
    if (!GERI.includes(o0.durum)) throw new KopruHatasi('DURUM', `Geri alınacak onay ya da ret yok (durum: ${o0.durum}).`)
    const saat = o0.saat || (o0.saat_kaldirildi && o0.saat_kaldirildi.onceki_saat) || null
    if (o0.durum === 'reddedildi' && saat && Date.parse(saat) <= Date.now()) throw new KopruHatasi('DURUM', `Saati (${saat}) geçti; reddedilen video geri alınmaz.`)
    const yeni = o0.saat_kaldirildi ? 'saat_kaldirildi' : 'onay_bekliyor'
    const r = await durumuDegistir(kim, yeni, {}, { yalniz: GERI })
    if (r.durum !== yeni) throw new KopruHatasi('DURUM', `Bu arada video ${r.durum} oldu; geri alınmadı.`)
    const o = durumIslem(d => {
      const x = ogeAl(d, kim)
      if (x.saat_kaldirildi && x.saat_kaldirildi.onceki_saat) { x.saat = x.saat_kaldirildi.onceki_saat; delete x.saat_kaldirildi.onceki_saat } // saatsiz onay geri alındı: yine "saat kaldırıldı"
      delete x.onay_zamani; delete x.onay_kaynagi; delete x.neden
      x.geri_alindi = simdiIso()
      return kopya(x)
    })
    gunluk('geri-al', { kimlik: kim, durum: o.durum })
    return { kimlik: kim, durum: o.durum, facebook_kaldirildi: r.facebook_kaldirildi || null, not: o.durum === 'saat_kaldirildi' ? "Geri alındı: saati takvimden kalktığı için Onay'da “saat kaldırıldı” olarak bekliyor; takvimle gitmez." : "Geri alındı: yine onay bekliyor; saatine kadar onaylanmazsa atlanır." }
  },
  // Açıklama (prototip Düzenle → Kaydet; denetim DZ-7): onaylı videoda onay düşer; Meta'daki Facebook zamanlaması kaldırılır.
  async aciklama_degistir({ kuyruk_kimligi: kim, aciklama }) {
    const metin = String(aciklama == null ? '' : aciklama).trim()
    const etiket = (metin.match(/#[^\s#]+/g) || []).length
    if (etiket > 5) throw new KopruHatasi('GIRDI', `${etiket} etiket: Instagram en çok 5 etikete izin veriyor.`)
    const o0 = ogeAl(durumOku(), kim)
    const IZIN = ['onay_bekliyor', 'revize', 'bicim_degisti', 'saat_kaldirildi', 'onaylandi', 'zamanlandi']
    if (!IZIN.includes(o0.durum)) throw new KopruHatasi('DURUM', `Bu videonun açıklaması değiştirilemez (durum: ${o0.durum}).`)
    if ((o0.altyazi || '') === metin) return { kimlik: kim, durum: o0.durum, degisti: false, not: 'Değişiklik yok.' }
    const onayli = o0.durum === 'onaylandi'
    const yeni = onayli ? (o0.saat_kaldirildi ? 'saat_kaldirildi' : 'onay_bekliyor') : o0.durum
    const r = await durumuDegistir(kim, yeni, { altyazi: metin }, { yalniz: [o0.durum] })
    if (r.altyazi !== metin) throw new KopruHatasi('DURUM', `Bu arada video ${r.durum} oldu; açıklama değişmedi.`)
    if (onayli) durumIslem(d => { const x = ogeAl(d, kim); delete x.onay_zamani; if (x.saat_kaldirildi && x.saat_kaldirildi.onceki_saat) { x.saat = x.saat_kaldirildi.onceki_saat; delete x.saat_kaldirildi.onceki_saat } })
    gunluk('aciklama', { kimlik: kim, onay_dustu: onayli })
    return { kimlik: kim, durum: yeni, degisti: true, onay_dustu: onayli, facebook_kaldirildi: r.facebook_kaldirildi || null, not: onayli ? 'Açıklama değişti; onay düştü, yeniden onayla.' : 'Açıklama kaydedildi.' }
  },
  // Yalnız bu videonun saati (prototip Saati değiştir; denetim DZ-7). Takvim değişmez; takvim videosu aynı gün kalır.
  async saati_degistir({ kuyruk_kimligi: kim, saat, zorla = false, simdi }) {
    const an = simdiAl(simdi).getTime()
    const ms = Date.parse(saat)
    if (!isFinite(ms)) throw new KopruHatasi('GIRDI', `Saat okunamadı: ${saat} (ISO zaman).`)
    if (ms <= an) throw new KopruHatasi('GIRDI', 'Geçmiş saat seçilemez.')
    const IZIN = ['onay_bekliyor', 'revize', 'bicim_degisti', 'onaylandi', 'zamanlandi']
    const on = durumIslem(d => {
      const o = ogeAl(d, kim)
      if (!IZIN.includes(o.durum)) throw new KopruHatasi('DURUM', `Bu videonun saati değiştirilemez (durum: ${o.durum}).`)
      if (!o.saat) throw new KopruHatasi('DURUM', 'Saatsiz video: paylas ile elle gider; saat verilemez.')
      const yuva = Object.entries(d.islenen_saatler || {}).find(([, k]) => k === kim)
      if (yuva && yerelGun(new Date(ms)) !== yerelGun(new Date(o.saat))) throw new KopruHatasi('GIRDI', `Takvim videosu aynı gün kalır (${yerelGun(new Date(o.saat))}); takvim değişmez. Başka güne taşımak için reddet ve o günün saatine üret.`)
      let kural = null
      if (o.yerler.includes('instagram')) kural = igKurali(igZamanlari(d, o.hesap, ms, kim), ms)
      if (kural && !zorla) throw new KopruHatasi('KURAL', `${kural} Saat değişmedi; başka bir saat yaz (bilerek aşmak için zorla: true).`, { kural })
      return { o: kopya(o), kural, yuva: yuva ? yuva[0] : null }
    })
    const onceki = on.o.saat
    const r = await durumuDegistir(kim, on.o.durum, { saat: new Date(ms).toISOString() }, { yalniz: [on.o.durum] }) // Meta'da zamanlı Facebook videosu önce kaldırılır
    if (r.durum !== on.o.durum || Date.parse(r.saat) !== ms) throw new KopruHatasi('DURUM', `Bu arada video ${r.durum} oldu; saat değişmedi.`)
    durumIslem(d => { const x = ogeAl(d, kim); x.saat_degisti = { onceki, zaman: simdiIso() }; if (on.kural) x.ig_kurali = { sonuc: 'zorla', ileti: on.kural } })
    const zamanlama = on.o.durum === 'onaylandi' ? await metaZamanla(kim) : null
    gunluk('saat-degistir', { kimlik: kim, onceki, saat: new Date(ms).toISOString() })
    return { kimlik: kim, durum: r.durum, saat: new Date(ms).toISOString(), onceki, takvim_yuvasi: on.yuva, facebook_kaldirildi: r.facebook_kaldirildi || null, zamanlama, not: 'Yalnız bu video; takvim değişmez.' + (on.kural ? ` Kural bilerek aşıldı: ${on.kural}` : '') }
  },
  async tarz_duraklat({ hesap, tarz, duraklat }) {
    return durumIslem(d => {
      hesapAl(d, hesap)
      const t = (d.tarzlar[hesap] || []).find(x => x.ad === tarz)
      if (!t) throw new KopruHatasi('GIRDI', `${hesap} hesabında "${tarz}" tarzı yok.`)
      if (duraklat) t.duraklatildi = t.duraklatildi || simdiIso(); else delete t.duraklatildi
      const saatler = ((d.takvim[hesap] || {}).saatler || []).filter(s => s.tarzlar.includes(tarz)).map(s => ({ saat: s.saat, aktif: s.tarzlar.filter(a => !((d.tarzlar[hesap] || []).find(x => x.ad === a) || {}).duraklatildi) }))
      return { hesap, tarz, duraklatildi: !!t.duraklatildi, saatler, not: duraklat ? 'Sırası gelince bu tarzdan üretilmez; tarz silinmez.' + (saatler.some(s => !s.aktif.length) ? ' Başka tarzı olmayan saat boş geçer.' : '') : 'Yeniden üretimde.' }
    })
  },
  async gunleri_ayarla({ hesap, gunler }) {
    const g = [...new Set(gunler || [])].sort((a, b) => a - b)
    if (!g.length || g.some(x => !Number.isInteger(x) || x < 1 || x > 7)) throw new KopruHatasi('GIRDI', 'Günler 1 (Pazartesi) … 7 (Pazar) arası, en az bir gün.')
    return durumIslem(d => {
      hesapAl(d, hesap)
      d.takvim[hesap] = d.takvim[hesap] || { gunler: [1, 2, 3, 4, 5, 6, 7], saatler: [] }
      d.takvim[hesap].gunler = g
      return { hesap, gunler: g }
    })
  },
  async reddet({ kuyruk_kimligi, neden = '' }) {
    const o = await durumuDegistir(kuyruk_kimligi, 'reddedildi', { neden })
    const not = ['O saatte paylaşım olmaz; takvim değişmez. Video silinmez, arşivde kalır.']
    if (o.facebook_kaldirildi) not.push(`Facebook'ta Meta'da zamanlanmış video kaldırıldı (${o.facebook_kaldirildi}).`)
    if (o.yayinda && o.yayinda.length) not.push(`Zaten yayında: ${o.yayinda.join(', ')}; reddetmek yayından kaldırmaz.`)
    return { kimlik: o.kimlik, durum: o.durum, facebook_kaldirildi: o.facebook_kaldirildi || null, yayinda: o.yayinda || [], not: not.join(' ') }
  },
  async revize_iste({ kuyruk_kimligi, ne_degissin }) {
    if (ogeAl(durumOku(), kuyruk_kimligi).durum === 'sinirsiz_bekliyor') throw new KopruHatasi('DURUM', 'Sınırsız satırın henüz videosu yok: revize edilemez. Tarifi değiştirmek için reddet ve video_uret yol sinirsiz ile yeniden aç.')
    const o = await durumuDegistir(kuyruk_kimligi, 'revize', { revize: ne_degissin })
    return { kimlik: o.kimlik, durum: o.durum, facebook_kaldirildi: o.facebook_kaldirildi || null, yayinda: o.yayinda || [], sonraki: 'video_uret ile aynı tarzda, bu notla yeni sürüm üret' }
  },
  async paylas({ kuyruk_kimligi, yeniden_dene = false }) { const r = await paylasIc(kuyruk_kimligi, { yenidenDene: yeniden_dene }); return { kimlik: kuyruk_kimligi, ...r } },
  // Kendi Instagram paylaşımlarının iç görüleri → kat. "Tuttu mu" kararını kendi Insights verimiz verir (BULUCU-TASARIM.md:6, :17).
  // Meta istekleri kilit dışında; sonuçlar kısa kilitte yazılır.
  async hangisi_tutuyor({ hesap }) {
    const d0 = durumOku()
    const h = hesapAl(d0, hesap)
    const kendi = d0.paylasilanlar.filter(p => p.hesap === hesap && p.sonuc && p.sonuc.instagram && p.sonuc.instagram.medya)
    const ozet = { video: kendi.length, okunan: 0, ortanca_izlenme: null, hata: null }
    const okunan = {}
    if (kendi.length && h.platformlar.includes('instagram')) {
      let token = null
      try { token = jetonAl(hesap, 'kullanici') } catch (e) { ozet.hata = { kod: e.kod || 'HATA', ileti: e.message } }
      const meta = metaYap()
      if (token) for (const p of kendi) {
        try { okunan[p.kimlik] = await meta.icgoruler({ medya: p.sonuc.instagram.medya, token }); ozet.okunan++ }
        catch (e) { ozet.hata = { kod: e.kod || 'HATA', ileti: e.message }; if (['META_JETON', 'META_HIZ', 'META_IZIN'].includes(e.kod)) break }
      }
    }
    return durumIslem(d => {
      const benim = d.paylasilanlar.filter(p => p.hesap === hesap && p.sonuc && p.sonuc.instagram && p.sonuc.instagram.medya)
      for (const p of benim) if (okunan[p.kimlik]) p.icgoru = okunan[p.kimlik]
      const ort = ortanca(benim.map(p => p.icgoru && p.icgoru.izlenme))
      ozet.ortanca_izlenme = ort
      for (const p of benim) if (p.icgoru && typeof p.icgoru.izlenme === 'number' && ort) p.kat = bir(p.icgoru.izlenme / ort)
      gunluk('icgoru', { hesap, video: ozet.video, okunan: ozet.okunan, hata: ozet.hata && ozet.hata.kod })
      return { hesap, tarzlar: tutanlar(d, hesap), icgoru: ozet, not: 'Kat: izlenme, hesabın kendi videolarının ortancasına göre (1 kat = her zamanki). Kaldı %: ilk 3 saniyede kaydırmayanlar (100 − reels_skip_rate). Meta verisi 48 saate dek gecikebilir; boş ölçü null, 0 sayılmaz.' }
    })
  },
  async izlenen_ekle({ hesap, kullanici, platform = 'instagram' }) {
    hesapAl(durumOku(), hesap) // olmayan hesap için ağa çıkılmaz
    let ek = {}
    if (platform === 'youtube') { const c = await kanalCoz(kullanici); ek = { kanal_kimligi: c.kanal_kimligi, yuklemeler: c.yuklemeler }; kullanici = c.kullanici } // resmî API, kilit dışında
    return durumIslem(d => { hesapAl(d, hesap); return izlenenEkle(d, hesap, kullanici, { platform, ...ek }) })
  },
  async izlenen_kaldir({ hesap, kullanici, platform = null }) { return durumIslem(d => { hesapAl(d, hesap); return izlenenKaldir(d, hesap, kullanici, platform) }) },
  async bulucu_tara({ hesap, adet = 60, simdi }) {
    const zaman = simdiAl(simdi)
    const d0 = durumOku()
    const h = hesapAl(d0, hesap)
    const liste = (d0.izlenenler && d0.izlenenler[hesap]) || []
    if (!liste.length) throw new KopruHatasi('GIRDI', `${hesap} için izlenen hesap yok. Önce izlenen_ekle ile ekle.`)
    let token = null, jetonHata = null
    if (liste.some(iz => (iz.platform || 'instagram') === 'instagram')) { try { token = jetonAl(hesap, 'kullanici') } catch (e) { jetonHata = e } }
    let ytAnahtari = null, ytHata = null
    if (liste.some(iz => iz.platform === 'youtube')) { try { ytAnahtari = ytAnahtar() } catch (e) { ytHata = e } }
    const toplanan = await taramaTopla({ liste, metaIstemci: metaYap(), token, igId: h.ig_kimlik, adet, jetonHata, ytHata, ytTara: (iz, o) => kanalTara(iz, { ...o, anahtar: ytAnahtari }), simdi: zaman.getTime() })
    return durumIslem(d => taramaIsle(d, { hesap, toplanan, simdi: zaman }))
  },
  async bulunanlari_listele({ simdi, ...girdi } = {}) { return bulunanlar(durumOku(), { ...girdi, simdi: simdiAl(simdi) }) },
  async bulunan_kareleri({ kimlik: kim, adet }) {
    const r = await bulunanKareleri(durumOku(), kim, { adet }) // kareler bellekte döner; bulunan videoda video ve kare klasörü silinmiş olur
    if (!r.kareler) return r
    return { _icerik: r.kareler.map(k => ({ type: 'image', data: k.veri.toString('base64'), mimeType: k.mime || 'image/jpeg' })), kareler: r.kareler.map(k => k.ad), saklama: r.saklama || 'Video ve kareler köprünün diskinden silindi; görseller bu yanıtla Claude oturum dökümüne yazılır (Claude Code araç sonuçlarını dökümde tutar).' }
  },
  // Ekrandan yüklenen video (hedef 4): işçi depodan indirip yükleme klasörüne koyar; köprü yalnız o klasörün doğrudan
  // içindeki düz dosyayı alır (yol dışarıdan gelmez), ölçer ve bulunanlara ekler. Video değilse ya da sınırı aşarsa taşınır.
  async yuklenen_ekle({ dosya, hesap = null }) {
    const kok = path.resolve(yuklenenDizini())
    const uzanti = (path.extname(String(dosya || '')).slice(1) || '').toLowerCase()
    const yolu = path.resolve(kok, String(dosya || ''))
    if (path.dirname(yolu) !== kok) throw new KopruHatasi('GIRDI', 'Yüklenen video yalnız köprünün yükleme klasöründen alınır.')
    let st = null; try { st = fs.lstatSync(yolu) } catch {}
    if (!st || !st.isFile()) throw new KopruHatasi('VIDEO_YOK', 'Yüklenen video bulunamadı.')
    const red = (kod, ileti) => { reddedileneTasi(yolu); reddedilenBuda(path.join(kok, 'reddedilen')); return new KopruHatasi(kod, ileti) }
    if (hesap) { try { hesapAl(durumOku(), hesap) } catch (e) { throw red(e.kod || 'GIRDI', e.message) } }
    // Görsel (recla-bilinc#390 madde 15): türü ve boyu dosyanın başından okunur; adı ne derse desin içi jpg, png ya da webp ise alınır
    // (birçok site webp'yi .jpg adıyla verir) ve kayda içteki tür yazılır. En ve boy sınırlı: Claude 8000 pikselden büyüğünü reddeder
    // (reddedilen görsel sohbet geçmişinde kalıp sohbeti tıkar), çok pikselli görseli küçültmek de ortak sunucuda çok bellek ister.
    if (GORSEL_UZANTI[uzanti]) {
      if (st.size > YUKLEME.gorselEnCok) throw red('GORSEL', `Görsel ${Math.round(st.size / 1048576)} MB; en çok ${YUKLEME.gorselEnCok / 1048576} MB.`)
      let g = null; try { g = gorselBilgi(yolu) } catch {}
      if (!g || !g.en || !g.boy || !Object.values(GORSEL_UZANTI).includes(g.mime)) throw red('GORSEL', 'Dosya görsel değil ya da okunamadı (jpg, png ya da webp olmalı).')
      if (g.en > YUKLEME.gorselEnCokKenar || g.boy > YUKLEME.gorselEnCokKenar || g.en * g.boy > YUKLEME.gorselEnCokPiksel) {
        throw red('GORSEL', `Görsel çok büyük (${g.en}×${g.boy} piksel). Her kenarı en çok ${YUKLEME.gorselEnCokKenar} piksel, toplamı en çok ${YUKLEME.gorselEnCokPiksel / 1e6} milyon piksel olmalı; küçültüp yeniden yükle.`)
      }
      const r = durumIslem(d => yuklenenEkle(d, { dosya: yolu, hesap, gorsel: g }))
      gunluk('yuklenen_ekle', { kimlik: r.kimlik, tur: 'gorsel', cozunurluk: r.cozunurluk })
      return r
    }
    if (st.size > YUKLEME.enCokBoyut) throw red('VIDEO', `Video ${Math.round(st.size / 1048576)} MB; en çok ${YUKLEME.enCokBoyut / 1048576} MB.`)
    let b
    try { b = await bilgi(yolu) } catch (e) { throw red('VIDEO', `Video okunamadı (${e.message}).`) }
    if (!b.sure || !b.en || !b.boy) throw red('VIDEO', 'Dosya video değil ya da okunamadı.')
    if (b.sure > YUKLEME.enCokSure) throw red('VIDEO', `Video ${Math.round(b.sure)} sn; en çok ${YUKLEME.enCokSure / 60} dakikalık video çözümlenir.`)
    const r = durumIslem(d => yuklenenEkle(d, { dosya: yolu, hesap, b }))
    gunluk('yuklenen_ekle', { kimlik: r.kimlik, sure: r.sure, cozunurluk: r.cozunurluk })
    return r
  },
  async bicim_karti_yaz({ kimlik: kim, ...kart }) { return durumIslem(d => bicimKartiYaz(d, kim, kart)) },
  async bulunandan_tarz({ kimlik: kim, hesap, ad }) { return durumIslem(d => { hesapAl(d, hesap); return tarzaCevir(d, kim, { hesap, ad }) }) },
  async takvimi_isle({ simdi } = {}) { return { olaylar: await takvimIsle(simdiAl(simdi)) } },
}

// ---- JSON-RPC (stdio, satır başına bir ileti) ----
const yaz = o => process.stdout.write(JSON.stringify(o) + '\n')
let zincir = Promise.resolve()

const GORUNEN = BASSIZ ? ARACLAR.filter(a => BASSIZ_ACIK.has(a.name) && !a._meta) : ARACLAR
function bassizRed(ad, g) {
  if (!BASSIZ_ACIK.has(ad) || ARACLAR.some(a => a.name === ad && a._meta)) return `${ad} başsız kipte kapalı: insan onayı ister ya da işçinin kendi işidir; ekrandan yapılır.`
  if (g.zorla) return 'Kuralı bilerek aşmak (zorla) başsız kipte yok: ekrandan yapılır.'
  if (ad === 'saat_ekle' || ad === 'gunleri_ayarla' || (ad === 'tarz_duraklat' && g.duraklat === false)) {
    const h = durumOku().hesaplar[g.hesap]
    if (h && !h.onay_iste) return `${g.hesap} onaysız (otomatik) paylaşıyor: başsız kipte takvimi açılmaz, ekrandan yapılır.`
  }
  return null
}
async function cagir(ad, girdi) {
  if (BASSIZ) {
    const red = bassizRed(ad, girdi || {})
    if (red) { gunluk('bassiz-red', { ad }); return { content: [{ type: 'text', text: JSON.stringify({ hata: 'BASSIZ', ileti: red }) }], isError: true } }
  }
  const is = IS[ad]
  if (!is) return { content: [{ type: 'text', text: `Bilinmeyen araç: ${ad}` }], isError: true }
  try {
    const sonuc = await is(girdi || {})
    gunluk('arac', { ad, girdi: girdi || {} })
    // Yanıtın her parçası (metin ve structuredContent) maskeden geçer (denetim K09).
    if (sonuc && sonuc._icerik) {
      const { _icerik, ...kalan } = sonuc
      return { content: [{ type: 'text', text: maskele(JSON.stringify(kalan)) }, ..._icerik] }
    }
    const metin = maskele(JSON.stringify(sonuc ?? null))
    const nesne = JSON.parse(metin)
    return { content: [{ type: 'text', text: metin }], structuredContent: Array.isArray(nesne) ? { liste: nesne } : (nesne && typeof nesne === 'object' ? nesne : { deger: nesne }) }
  } catch (e) {
    gunluk('arac-hata', { ad, kod: e.kod || 'HATA', ileti: e.message })
    const govde = { hata: e.kod || 'HATA', ileti: e.message }
    if (e.ayrinti && e.ayrinti.kuyruk_kimligi) Object.assign(govde, { kuyruk_kimligi: e.ayrinti.kuyruk_kimligi, kuyruk_durumu: e.ayrinti.kuyruk_durumu || null })
    if (e.ayrinti && e.ayrinti.video) govde.video = e.ayrinti.video
    return { content: [{ type: 'text', text: maskele(JSON.stringify(govde)) }], isError: true }
  }
}

async function isle(m) {
  if (m.jsonrpc !== '2.0') return m.id != null && yaz({ jsonrpc: '2.0', id: m.id, error: { code: -32600, message: 'Invalid Request' } })
  if (m.method === 'initialize') {
    const istenen = m.params && m.params.protocolVersion
    return yaz({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: SURUMLER.includes(istenen) ? istenen : SURUMLER[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'recla-paylasim', title: 'Recla Paylaşım', version: '0.5.0' }, instructions: 'Hesap başına tarzlar, takvim ve onay kuyruğu. Paylaşmadan önce onay isteyen hesapta onaysız video paylaşılmaz; video her hesapta doğrudan 1080p üretilir, onaylanan dosya yayına giden dosyadır (taslak seçeneği yok). Reddedilen videonun Meta\'daki Facebook zamanlaması kaldırılır. Başkasının videosu ve ondan çıkan kareler köprünün diskinde saklanmaz, yeniden yayınlanmaz; kareler Claude oturum dökümünde kalır; incelemeden yalnız tarz alınır.' } })
  }
  if (m.method && m.method.startsWith('notifications/')) return
  if (m.method === 'ping') return yaz({ jsonrpc: '2.0', id: m.id, result: {} })
  if (m.method === 'tools/list') return yaz({ jsonrpc: '2.0', id: m.id, result: { tools: GORUNEN } })
  if (m.method === 'tools/call') return yaz({ jsonrpc: '2.0', id: m.id, result: await cagir(m.params && m.params.name, m.params && m.params.arguments) })
  if (m.id != null) yaz({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: `Method not found: ${m.method}` } })
}

// Açılışta: önceki (kapanmış) süreçlerin geçici artığı süpürülür. Sinyalle kapanışta: bu sürecin geçicileri ve kilitleri (denetim K10).
try { geciciSupur() } catch {}
function kapan(sinyal, kod) {
  try { geciciSupur({ yalnizBenim: true }) } catch {}
  try { kilitleriBirak() } catch {}
  try { gunluk('kapanis', { sinyal }) } catch {}
  process.exit(kod)
}
process.on('SIGTERM', () => kapan('SIGTERM', 143))
process.on('SIGINT', () => kapan('SIGINT', 130))

const rl = readline.createInterface({ input: process.stdin })
rl.on('line', satir => {
  if (!satir.trim()) return
  let m
  try { m = JSON.parse(satir) } catch { return yaz({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) }
  zincir = zincir.then(() => isle(m)).catch(e => { process.stderr.write(`hata: ${maskele(String(e && e.stack))}\n`); if (m && m.id != null) yaz({ jsonrpc: '2.0', id: m.id, error: { code: -32603, message: 'Internal error' } }) })
})
rl.on('close', () => { zincir.finally(() => process.exit(0)) })

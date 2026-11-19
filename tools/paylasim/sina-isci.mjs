// İşçi sınaması (isci.mjs): sahte Supabase + sahte claude + köprü (sahte Higgsfield). Gerçek Supabase, Claude, Higgsfield ve Meta yok.
// Koşu: node sina-isci.mjs  → rapor/isci-<zaman>/
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { KOK, TOHUM } from './ortak.mjs'
import { sahteSupabase } from './sahte-supabase.mjs'
import { sahteVideo } from './video.mjs'
import { jpegBaslik, pngYap } from './sahte-gorsel.mjs'

const zaman = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const KOSU = path.join(KOK, 'rapor', `isci-${zaman}`)
const VERI_KOK = path.join(KOSU, 'veri')
const OWNER = '00000000-0000-0000-0000-0000000000aa'
const VERI = path.join(VERI_KOK, OWNER) // işletmenin kendi veri klasörü (çok kiracı)
fs.mkdirSync(VERI, { recursive: true })
const GIZLI = { sb: 'sb-gizli-anahtar-sinama-1234', claude: 'claude-gizli-jeton-sinama-5678', meta: 'meta-gizli-jeton-sinama-9012', yt: 'AIza-yt-gizli-anahtar-sinama-3456789012', ortam: 'ortam-meta-jetonu-hicbir-isletmeye-gecmez-77', metaB: 'meta-b-isletmesi-gizli-jeton-4455',
  meta2: 'meta-yenilenen-gizli-jeton-sinama-6677', metaB2: 'meta-b-yenilenen-gizli-jeton-8899' }
const OWNER_B = '00000000-0000-0000-0000-0000000000bb'
const sonuclar = []
async function sina(ad, fn) {
  try { const not = await fn(); sonuclar.push({ ad, gecti: true, not }); console.log(`GEÇTİ · ${ad}${not ? ` · ${not}` : ''}`) }
  catch (e) { sonuclar.push({ ad, gecti: false, hata: e.message }); console.log(`KALDI · ${ad} · ${e.message}`) }
}
const dogru = (k, m) => { if (!k) throw new Error(m) }
const bekle = async (fn, ms = 20000, ad = 'koşul') => { const son = Date.now() + ms; while (Date.now() < son) { const v = await fn(); if (v) return v; await new Promise(r => setTimeout(r, 50)) } throw new Error(`zaman aşımı: ${ad}`) }
const durum = () => JSON.parse(fs.readFileSync(path.join(VERI, 'durum.json'), 'utf8'))
const oge = kim => durum().kuyruk.find(o => o.kimlik === kim)

// bulut: takvimsiz bir durum (gerçek saatte takvim üretmesin), yazım 7
const sb = sahteSupabase({ anahtar: GIZLI.sb })
const adres = await sb.baslat()
const bulut = JSON.parse(JSON.stringify(TOHUM))
for (const h of Object.keys(bulut.takvim)) bulut.takvim[h].saatler = []
bulut.yazim_no = 7
// önceki işçinin bağlantı sonucu: meta bugünkü anahtarın (son4 tutar) → korunur; youtube başka bir anahtarın (son4 tutmaz) → taşınmaz
const ONCEKI_BAGLANTI = { meta: { durum: 'calisiyor', ozet: 'önceki işçinin sonucu', zaman: '2026-11-18T10:00:00.000Z', son4: GIZLI.meta.slice(-4) },
  youtube: { durum: 'hata', ozet: 'başka anahtarın eski sonucu', zaman: '2026-11-18T10:00:00.000Z', son4: 'zzzz' } }
sb.s.durumlar[OWNER] = { durum: { ...bulut, onizleme: { eski: { adres: 'x' } }, isci: { ad: 'eski' }, baglanti: ONCEKI_BAGLANTI }, yazim_no: 7 }
sb.s.anahtarlar[OWNER] = { meta: GIZLI.meta, youtube: GIZLI.yt } // işletmenin ekrandan kaydettiği anahtarlar (ortamdan değil)
sb.s.anahtarZamanlari[OWNER] = { meta: '2026-11-19T07:00:00.123456+00:00', youtube: '2026-11-19T07:00:01.123456+00:00' } // kaydın zamanı (icerik_baglanti.guncellendi_at)

// sahte resmî YouTube Data API (başsız köprünün anahtarı ve adresi mcp-bassiz.json'dan almasını sınamak için; denetçi #258 r2 B1)
const YT_KANAL = 'UCabcdefghijklmnopqrstuv'
const ytIstekler = []
let ytAriza = false // true iken YouTube geçici arıza verir (503 backendError)
const ytSunucu = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x')
  ytIstekler.push({ yol: u.pathname, anahtar: q.headers['x-goog-api-key'] || '' })
  if (ytAriza) { r.writeHead(503, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ error: { code: 503, message: 'The service is currently unavailable.', errors: [{ reason: 'backendError' }] } })) }
  r.writeHead(q.headers['x-goog-api-key'] === GIZLI.yt ? 200 : 400, { 'content-type': 'application/json' })
  if (q.headers['x-goog-api-key'] !== GIZLI.yt) return r.end(JSON.stringify({ error: { code: 400, errors: [{ reason: 'badRequest' }], details: [{ reason: 'API_KEY_INVALID' }] } }))
  if (u.pathname === '/i18nLanguages') return r.end(JSON.stringify({ items: [{ id: 'tr', snippet: { hl: 'tr', name: 'Türkçe' } }] }))
  r.end(JSON.stringify(u.pathname === '/channels' ? { items: [{ id: YT_KANAL, contentDetails: { relatedPlaylists: { uploads: 'UU' + YT_KANAL.slice(2) } } }] } : { items: [] }))
})
await new Promise(c => ytSunucu.listen(0, '127.0.0.1', c))
// sahte resmî Graph API (bağlantı doğrulaması: GET /v21.0/me/accounts, anahtar başlıkta). Bilinmeyen anahtarda Meta gibi 190 döner ve
// anahtarı iletide yankılar (maske sınaması). grafAriza 'ag' iken bağlantı yanıtsız kesilir.
const grafIstekler = []
let grafAriza = null
const grafSunucu = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x')
  const jeton = String(q.headers.authorization || '').replace(/^Bearer\s+/, '')
  grafIstekler.push({ yol: u.pathname, sorgu: u.search, jeton, yontem: q.method })
  if (grafAriza === 'ag') return q.socket.destroy()
  const yanit = (kod, govde) => { r.writeHead(kod, { 'content-type': 'application/json' }); r.end(JSON.stringify(govde)) }
  if (grafAriza === 'sinir') return yanit(400, { error: { message: 'Application request limit reached', type: 'OAuthException', code: 4 } })
  if (grafAriza === 'gecici') return yanit(500, { error: { message: 'Service temporarily unavailable', type: 'OAuthException', code: 2, is_transient: true } })
  if (q.method !== 'GET' || u.pathname !== '/v21.0/me/accounts') return yanit(404, { error: { message: 'bilinmeyen uç', code: 803 } })
  if (jeton === GIZLI.meta) return yanit(200, { data: [{ name: 'Recla Sayfa', id: '111', instagram_business_account: { username: 'recla.app', id: '222' } }, { name: 'Yan Sayfa', id: '333' }] })
  if (jeton === GIZLI.meta2) return yanit(200, { data: [] })
  yanit(400, { error: { message: `Invalid OAuth access token - Cannot parse access token ${jeton}`, type: 'OAuthException', code: 190 } })
})
await new Promise(c => grafSunucu.listen(0, '127.0.0.1', c))
const KAYIT = path.join(KOSU, 'claude.jsonl')
const SARGI = path.join(KOSU, 'claude')
fs.writeFileSync(SARGI, `#!/bin/sh\nexec '${process.execPath}' '${path.join(KOK, 'sahte-claude.mjs')}' "$@"\n`, { mode: 0o755 })
const AYAR = path.join(KOSU, 'mcp-bassiz.json')
const kap = JSON.parse(fs.readFileSync(path.join(KOK, 'isci', 'mcp-bassiz.json'), 'utf8'))
kap.mcpServers['recla-paylasim'].args = [path.join(KOK, 'mcp-sunucu.mjs')] // kapsayıcıdaki /motor yerine bu klasör; env genişletmesi aynı
fs.writeFileSync(AYAR, JSON.stringify(kap))
const env = {
  PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C',
  SUPABASE_URL: adres, SUPABASE_SERVICE_ROLE_KEY: GIZLI.sb, ICERIK_ISCI: 'isci-sinama', ICERIK_KIRACI_MS: '500',
  ICERIK_CLAUDE: SARGI, ICERIK_MCP_BASSIZ: AYAR, ICERIK_SAHTE_CLAUDE_KAYIT: KAYIT, CLAUDE_CODE_OAUTH_TOKEN: GIZLI.claude,
  PAYLASIM_VERI: VERI_KOK, PAYLASIM_TOKEN: GIZLI.ortam, HIGGSFIELD_KIP: 'sahte', YOUTUBE_API_TABAN: `http://127.0.0.1:${ytSunucu.address().port}`,
  ICERIK_ARALIK_MS: '100', ICERIK_TAKVIM_MS: '1000', ICERIK_ONAY_MS: '300', ICERIK_NABIZ_MS: '1500', ICERIK_SOHBET_SINIRI_MS: '3000', ICERIK_IMZA_SN: '3600',
  ICERIK_SUPUR_MS: '1500', ICERIK_SUPUR_ESIK_MS: '60000', ICERIK_SUPUR_KOVA_ESIK_MS: '60000',
  META_TABAN: `http://127.0.0.1:${grafSunucu.address().port}`, ICERIK_ANAHTAR_MS: '500', ICERIK_DOGRULAMA_YENIDEN_MS: '1000',
}
if (process.env.FFMPEG) env.FFMPEG = process.env.FFMPEG
const isci = spawn(process.execPath, [path.join(KOK, 'isci.mjs')], { env, stdio: ['ignore', 'pipe', 'pipe'] })
let gunluk = '', hata = ''
isci.stdout.on('data', d => { gunluk += d }); isci.stderr.on('data', d => { hata += d })
const cikis = new Promise(c => isci.on('exit', (kod, sinyal) => c({ kod, sinyal })))
const claudeKayitlari = () => (fs.existsSync(KAYIT) ? fs.readFileSync(KAYIT, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [])
const bitmis = id => { const x = sb.is(id); return x && ['passed', 'failed'].includes(x.durum) ? x : null }
const sohbet = async (mesaj, oturum) => { const id = sb.ekle('icerik_sohbet', { mesaj }, oturum); return bekle(() => bitmis(id), 30000, `sohbet ${mesaj.slice(0, 20)}`) }
const eylem = async (arac, girdi) => { const id = sb.ekle('icerik_eylem', { arac, girdi }); return bekle(() => bitmis(id), 30000, `eylem ${arac}`) }
const uretim = async oturum => {
  const x = await sohbet(`ARAC:${JSON.stringify({ ad: 'video_uret', girdi: { hesap: '@recla.app', tarz: 'Neon gece', altyazi: 'Gece mesaisi' } })}`, oturum)
  const kim = (x.cikti.metin.match(/"kimlik":"(video-[^"]+)"/) || [])[1]
  dogru(x.durum === 'passed' && kim, `video üretilmedi: ${x.cikti && x.cikti.metin}`)
  return kim
}

await sina('Açılış: disk boşken durum buluttan geri yüklenir (önizleme ve işçi alanları düşer)', async () => {
  await bekle(() => fs.existsSync(path.join(VERI, 'durum.json')), 15000, 'geri yükleme')
  const d = durum()
  dogru(d.yazim_no >= 7 && !('onizleme' in d) && !('isci' in d) && d.hesaplar['@recla.app'], `geri yüklenen: ${JSON.stringify(Object.keys(d))}`)
  return `yazım ${d.yazim_no}`
})

let ilkOturum
await sina('Sohbet: başsız claude -p doğru bayraklarla açılır; Supabase anahtarı geçmez; köprü başsız (paylas, onayla yok); akış parça parça yazılır', async () => {
  const x = await sohbet('merhaba', 'oturum-1')
  dogru(x.durum === 'passed', `sohbet: ${x.durum} ${x.sebep}`)
  const k = claudeKayitlari()[0]
  const a = k.argv, deger = b => a[a.indexOf(b) + 1]
  for (const b of ['-p', '--strict-mcp-config', '--mcp-config', '--output-format', '--tools', '--allowedTools', '--disallowedTools', '--permission-mode', '--max-turns', '--append-system-prompt']) dogru(a.includes(b), `bayrak yok: ${b}`)
  dogru(deger('--tools') === '' && deger('--permission-mode') === 'dontAsk' && deger('--allowedTools') === 'mcp__recla-paylasim__*' && deger('--output-format') === 'stream-json', `bayrak değerleri: ${JSON.stringify(a)}`)
  dogru(['Bash', 'Read', 'WebFetch'].every(t => deger('--disallowedTools').split(',').includes(t)), 'yerleşik araçlar yasaklı değil')
  dogru(!a.includes('--resume'), 'ilk mesajda --resume var')
  dogru(!k.ortam.some(e => e.startsWith('SUPABASE_')) && k.ortam.includes('CLAUDE_CODE_OAUTH_TOKEN') && k.ortam.includes('PAYLASIM_BASSIZ'), `claude ortamı: ${k.ortam.join(',')}`)
  dogru(k.cwd.endsWith('claude-calisma'), `çalışma klasörü: ${k.cwd}`)
  const tur = (sb.s.parcalar[x.id] || []).map(p => p && p.type)
  dogru(tur[0] === 'system' && tur.includes('assistant') && tur.at(-1) === 'result', `parçalar: ${tur}`)
  dogru(/paylas yok; onayla yok/.test(x.cikti.metin) && x.cikti.claude_oturumu, `sonuç: ${x.cikti.metin}`)
  ilkOturum = x.cikti.claude_oturumu
  return `${tur.length} parça · ${x.cikti.metin}`
})

await sina('Sohbet sürer: aynı oturumun ikinci mesajı --resume ile aynı claude oturumunda; eski oturum bulunamazsa bir kez yenisiyle', async () => {
  const x = await sohbet('ikinci mesaj', 'oturum-1')
  const a = claudeKayitlari().at(-1).argv
  dogru(x.durum === 'passed' && a[a.indexOf('--resume') + 1] === ilkOturum, `resume: ${JSON.stringify(a.slice(-2))}`)
  const o = JSON.parse(fs.readFileSync(path.join(VERI, 'isci-oturumlar.json'), 'utf8')); o['oturum-9'] = 'yok-boyle'
  fs.writeFileSync(path.join(VERI, 'isci-oturumlar.json'), JSON.stringify(o))
  const n = claudeKayitlari().length
  const y = await sohbet('eski oturum', 'oturum-9')
  const son = claudeKayitlari().slice(n)
  dogru(y.durum === 'passed' && son.length === 2 && son[0].argv.includes('--resume') && !son[1].argv.includes('--resume'), `yeniden: ${son.length} koşu, ${y.durum}`)
  return 'resume aynı oturum · bulunamayan oturumda yeni oturum'
})

let K1
await sina('Sohbet YouTube: başsız köprü YouTube anahtarını ve adresini mcp-bassiz.json\'dan alır; sohbetten kanal eklenir (anahtar başlıkta)', async () => {
  const once = ytIstekler.length
  const x = await sohbet(`ARAC:${JSON.stringify({ ad: 'izlenen_ekle', girdi: { hesap: '@recla.app', kullanici: '@deneme.kanal', platform: 'youtube' } })}`, 'oturum-yt')
  dogru(x.durum === 'passed' && /izlenen_ekle: tamam/.test(x.cikti.metin) && x.cikti.metin.includes(YT_KANAL), `sohbetten YouTube: ${x.cikti && x.cikti.metin}`)
  dogru(ytIstekler.length > once && ytIstekler.slice(once).every(r => r.anahtar === GIZLI.yt), 'başsız köprü anahtarı göndermedi')
  dogru(durum().izlenenler['@recla.app'].some(z => z.platform === 'youtube' && z.kanal_kimligi === YT_KANAL), 'izlenen YouTube kaydı yok')
  return 'başsız köprü YOUTUBE_ANAHTAR ve YOUTUBE_API_TABAN aldı · kanal sohbetten eklendi'
})

await sina('Başsız Claude video üretir (Onay\'a düşer) ama paylaşamaz; araç sonucundaki görsel verisi parçaya girmez', async () => {
  K1 = await uretim('oturum-2')
  dogru(oge(K1).durum === 'onay_bekliyor', `durum: ${oge(K1).durum}`)
  const p = await sohbet(`ARAC:${JSON.stringify({ ad: 'paylas', girdi: { kuyruk_kimligi: K1 } })}`, 'oturum-2')
  dogru(/paylas: hata .*BASSIZ/.test(p.cikti.metin), `paylas: ${p.cikti.metin}`)
  const tum = JSON.stringify(sb.s.parcalar)
  dogru(!tum.includes('A'.repeat(300)) && tum.includes('[görsel kaldırıldı]'), 'görsel verisi parçada')
  return `${K1} onay_bekliyor · paylas BASSIZ`
})

await sina('Onay: işçi 0095 onay_iste açar; ekip onaylayınca onay_tuket (o anki içerikle) → köprü onaylar; mühür tek kullanımlık', async () => {
  const o = await bekle(() => sb.s.onaylar.find(x => x.payload.kuyruk_kimligi === K1), 15000, 'onay isteği')
  dogru(o.subject_type === 'dis_eylem:icerik_paylas' && o.owner_id === OWNER && o.payload.dosya_sha256 && o.payload.altyazi === 'Gece mesaisi', `onay: ${JSON.stringify(o.payload)}`)
  await new Promise(r => setTimeout(r, 800))
  dogru(oge(K1).durum === 'onay_bekliyor' && sb.s.onaylar.filter(x => x.payload.kuyruk_kimligi === K1).length === 1, 'onaysız ilerledi ya da ikinci istek açıldı')
  sb.karar(o.id, 'approved')
  await bekle(() => oge(K1).durum === 'onaylandi', 15000, 'onaylandı')
  dogru(o.tuketildi_at, 'mühür tüketilmedi')
  return `${o.id.slice(0, 8)} → onaylandi`
})

await sina('İçerik değişince eski onay tutmaz: açıklama değişir → onay_tuket icerik_degisti → yeni onay istenir; yenisiyle onaylanır', async () => {
  const K2 = await uretim('oturum-3')
  const o1 = await bekle(() => sb.s.onaylar.find(x => x.payload.kuyruk_kimligi === K2), 15000, 'ilk istek')
  const e = await eylem('aciklama_degistir', { kuyruk_kimligi: K2, aciklama: 'Yeni açıklama' })
  dogru(e.durum === 'passed', `açıklama: ${e.sebep}`)
  sb.karar(o1.id, 'approved')
  const o2 = await bekle(() => sb.s.onaylar.find(x => x.payload.kuyruk_kimligi === K2 && x.id !== o1.id), 15000, 'yeni istek')
  dogru(!o1.tuketildi_at && oge(K2).durum === 'onay_bekliyor' && o2.payload.altyazi === 'Yeni açıklama', `eski mühür kullanıldı ya da durum ${oge(K2).durum}`)
  sb.karar(o2.id, 'approved')
  await bekle(() => oge(K2).durum === 'onaylandi', 15000, 'yeni onay')
  return 'eski onay tüketilmedi · yeni içerikle onaylandı'
})

await sina('Ret: ekip onay sisteminde reddedince köprü videoyu reddeder', async () => {
  const K3 = await uretim('oturum-4')
  const o = await bekle(() => sb.s.onaylar.find(x => x.payload.kuyruk_kimligi === K3), 15000, 'istek')
  sb.karar(o.id, 'rejected')
  await bekle(() => oge(K3).durum === 'reddedildi', 15000, 'reddedildi')
  return `${K3} reddedildi`
})

await sina('Eylem: ekrandan onayla ve takvimi_isle istenemez (işçi de denetler); izinli eylem köprüde koşar', async () => {
  const a = await eylem('onayla', { kuyruk_kimligi: K1 })
  const b = await eylem('takvimi_isle', {})
  const c = await eylem('paylasim_kipi', { hesap: '@recla.app', onay_iste: false, bekleyenler: 'onaylanmis_say' })
  dogru(a.durum === 'failed' && /istenemez/.test(a.sebep) && b.durum === 'failed' && c.durum === 'failed' && /toplu/.test(c.sebep), `${a.sebep} · ${b.sebep} · ${c.sebep}`)
  const d = await eylem('tarz_ekle', { hesap: '@recla.app', ad: 'Sınama tarzı', not: 'işçi sınaması', sure: 8 })
  dogru(d.durum === 'passed' && durum().tarzlar['@recla.app'].some(t => t.ad === 'Sınama tarzı'), `tarz_ekle: ${d.sebep}`)
  const iz = await eylem('izlenen_ekle', { hesap: '@recla.app', kullanici: '@Sinama.Hesap' })
  const izk = await eylem('izlenen_kaldir', { hesap: '@recla.app', kullanici: 'sinama.hesap' })
  dogru(iz.durum === 'passed' && izk.durum === 'passed' && !(durum().izlenenler['@recla.app'] || []).some(z => z.kullanici === 'sinama.hesap'), `izlenen ekle/kaldır: ${iz.sebep} ${izk.sebep}`)
  return 'onayla, takvimi_isle, toplu onay reddedildi · tarz_ekle koştu · izlenen ekle ve kaldır koştu'
})

await sina('Video yükleme (hedef 4): işçi yalnız isteyenin klasöründeki nesneyi indirir, köprüye yerel dosya verir (ekranın girdisi geçmez), kovadan kaldırır; başsız Claude karelere bakar, yükleyemez', async () => {
  const UID = '00000000-0000-0000-0000-0000000000b1', BASKA = '00000000-0000-0000-0000-0000000000b2'
  const nesne = `${UID}/11111111-2222-3333-4444-555555555555.mp4`
  const v = await sahteVideo({ cikti: path.join(KOSU, 'yukleme.mp4'), sure: 5, zemin: '0x506070' })
  sb.s.yuklemeler[nesne] = fs.readFileSync(v)
  const bitir = async girdi => { const id = sb.ekle('icerik_eylem', girdi); return bekle(() => bitmis(id), 30000, `eylem ${girdi.arac}`) }
  const okumaSay = () => sb.s.kayit.filter(k => k.yontem === 'GET' && k.yol.startsWith('/storage/v1/object/icerik-yukleme/')).length
  const o0 = okumaSay()
  const a = await bitir({ arac: 'yuklenen_ekle', girdi: { nesne }, isteyen: BASKA })
  dogru(a.durum === 'failed' && /isteyenin klasöründe değil/.test(a.sebep) && okumaSay() === o0 && sb.s.yuklemeler[nesne], `başkasının nesnesi: ${a.sebep}`)
  const b = await bitir({ arac: 'yuklenen_ekle', girdi: { nesne: `${UID}/../x.mp4` }, isteyen: UID })
  dogru(b.durum === 'failed' && okumaSay() === o0, `yol kaçışı: ${b.sebep}`)
  const c = await bitir({ arac: 'yuklenen_ekle', girdi: { nesne, dosya: '/etc/hosts' }, isteyen: UID })
  const k = c.cikti && c.cikti.sonuc
  dogru(c.durum === 'passed' && k && /^yuklenen-/.test(k.kimlik) && k.cozunurluk === '1080x1920', `yükleme: ${c.sebep} ${JSON.stringify(c.cikti)}`)
  const kayit = durum().bulunanlar.find(x => x.kimlik === k.kimlik)
  dogru(kayit && kayit.dosya === path.join(VERI, 'yuklenen', '11111111-2222-3333-4444-555555555555.mp4') && fs.existsSync(kayit.dosya), `köprüye giden dosya: ${kayit && kayit.dosya}`)
  await bekle(() => sb.s.kaldirilan.includes(nesne), 10000, 'kovadan kaldırma')
  dogru(!sb.s.yuklemeler[nesne], 'kovada kopya kaldı')
  const yok = await bitir({ arac: 'yuklenen_ekle', girdi: { nesne: `${UID}/22222222-3333-4444-5555-666666666666.mp4` }, isteyen: UID })
  dogru(yok.durum === 'failed' && /indirilemedi/.test(yok.sebep), `kovada olmayan nesne: ${yok.sebep}`)
  const g = await sohbet(`ARAC:${JSON.stringify({ ad: 'bulunan_kareleri', girdi: { kimlik: k.kimlik } })}`, 'oturum-yukleme')
  dogru(g.durum === 'passed' && /bulunan_kareleri: tamam/.test(g.cikti.metin) && /kare-06\.jpg/.test(g.cikti.metin), `başsız kareler: ${g.cikti && g.cikti.metin}`)
  const y = await sohbet(`ARAC:${JSON.stringify({ ad: 'yuklenen_ekle', girdi: { dosya: kayit.dosya } })}`, 'oturum-yukleme')
  dogru(/yuklenen_ekle: hata .*BASSIZ/.test(y.cikti.metin), `başsız yükleme: ${y.cikti.metin}`)
  dogru(!JSON.stringify(sb.s.parcalar).includes('A'.repeat(300)), 'görsel verisi parçada')
  return 'başkasının klasörü ve yol kaçışı indirmeden reddedildi · ekranın dosya alanı köprüye geçmedi · 1080x1920 kayıt, yerel dosya işçinin yükleme klasöründe · kovadan kaldırıldı · olmayan nesne failed · başsız Claude 6 kareye baktı, yuklenen_ekle BASSIZ'
})

await sina('Görsel yükleme ("bu tarzda"): işçi görseli (png, jpg, webp) aynı kovadan indirir, köprü tek kare kaydeder (ffmpeg gerekmez); 15 MB üstü görsel indirilirken durur; köprüye yerel dosya gider, kovadan kaldırılır', async () => {
  const UID = '00000000-0000-0000-0000-0000000000b1'
  const nesne = `${UID}/33333333-4444-5555-6666-777777777777.png`
  sb.s.yuklemeler[nesne] = pngYap(40, 30)
  const bitir = async girdi => { const id = sb.ekle('icerik_eylem', girdi); return bekle(() => bitmis(id), 30000, `eylem ${girdi.arac}`) }
  const a = await bitir({ arac: 'yuklenen_ekle', girdi: { nesne }, isteyen: UID })
  const k = a.cikti && a.cikti.sonuc
  dogru(a.durum === 'passed' && k && k.tur === 'gorsel' && k.cozunurluk === '40x30' && k.mime === 'image/png', `görsel: ${a.sebep} ${JSON.stringify(a.cikti)}`)
  const kayit = durum().bulunanlar.find(x => x.kimlik === k.kimlik)
  dogru(kayit && kayit.dosya === path.join(VERI, 'yuklenen', '33333333-4444-5555-6666-777777777777.png') && fs.existsSync(kayit.dosya), `köprüye giden dosya: ${kayit && kayit.dosya}`)
  await bekle(() => sb.s.kaldirilan.includes(nesne), 10000, 'kovadan kaldırma')
  const buyuk = `${UID}/44444444-5555-6666-7777-888888888888.jpg`
  sb.s.yuklemeler[buyuk] = Buffer.concat([jpegBaslik(100, 100), Buffer.alloc(15 * 1024 * 1024 + 10)])
  const b = await bitir({ arac: 'yuklenen_ekle', girdi: { nesne: buyuk }, isteyen: UID })
  dogru(b.durum === 'failed' && /görsel 15 MB/.test(b.sebep) && !fs.existsSync(path.join(VERI, 'yuklenen', '44444444-5555-6666-7777-888888888888.jpg')), `15 MB üstü görsel: ${b.sebep}`)
  delete sb.s.yuklemeler[buyuk]
  const c = await bitir({ arac: 'yuklenen_ekle', girdi: { nesne: `${UID}/55555555-6666-7777-8888-999999999999.gif` }, isteyen: UID })
  dogru(c.durum === 'failed' && /adı geçersiz/.test(c.sebep), `gif: ${c.sebep}`)
  const g = await sohbet(`ARAC:${JSON.stringify({ ad: 'bulunan_kareleri', girdi: { kimlik: k.kimlik } })}`, 'oturum-gorsel')
  dogru(g.durum === 'passed' && /bulunan_kareleri: tamam/.test(g.cikti.metin), `başsız görsel: ${g.cikti && g.cikti.metin}`)
  return '40x30 png tek kare kaydı, yerel dosya işçinin yükleme klasöründe, kovadan kaldırıldı · 15 MB üstü jpg indirilirken durdu, dosya kalmadı · gif adı reddedildi · başsız Claude görsele baktı'
})

await sina('Süpürge: kovada eşikten eski nesne ve yuklenen/ altında kayda bağlı olmayan eski dosya silinir; yenisine ve kayda bağlı dosyaya dokunulmaz', async () => {
  const UID = '00000000-0000-0000-0000-0000000000b1'
  const eski = `${UID}/33333333-4444-5555-6666-777777777777.mp4`, yeni = `${UID}/44444444-5555-6666-7777-888888888888.mp4`
  const iki = new Date(Date.now() - 2 * 3600e3)
  sb.s.yuklemeler[eski] = Buffer.from('eski'); sb.s.yuklemeZamani[eski] = iki.toISOString()
  sb.s.yuklemeler[yeni] = Buffer.from('yeni')
  const dz = path.join(VERI, 'yuklenen')
  const yetim = path.join(dz, 'yetim.mp4'), taze = path.join(dz, 'taze.mp4')
  fs.writeFileSync(yetim, 'x'); fs.utimesSync(yetim, iki, iki); fs.writeFileSync(taze, 'x')
  const bagli = durum().bulunanlar.find(b => b.kaynak === 'yukleme' && b.dosya)
  dogru(bagli && fs.existsSync(bagli.dosya), 'kayda bağlı yükleme yok')
  fs.utimesSync(bagli.dosya, iki, iki)
  await bekle(() => sb.s.kaldirilan.includes(eski) && !fs.existsSync(yetim), 15000, 'süpürge')
  dogru(sb.s.yuklemeler[yeni] && fs.existsSync(taze) && fs.existsSync(bagli.dosya), 'süpürge yeniye ya da kayda bağlı dosyaya dokundu')
  dogru(/yukleme-supurge/.test(gunluk), 'süpürge günlükte yok')
  delete sb.s.yuklemeler[yeni]
  // göreli PAYLASIM_VERI: kayda bağlı dosya yine korunur (denetçi #257 b); kova eşiği varsayılan 24 saat
  const gk = path.join(KOSU, 'goreli'), gy = path.join(gk, 'veri-goreli', OWNER, 'yuklenen')
  fs.mkdirSync(gy, { recursive: true })
  const bagliG = path.join(gy, 'bagli.mp4'), yetimG = path.join(gy, 'yetim.mp4')
  for (const y of [bagliG, yetimG]) { fs.writeFileSync(y, 'x'); fs.utimesSync(y, iki, iki) }
  fs.writeFileSync(path.join(gk, 'veri-goreli', OWNER, 'durum.json'), JSON.stringify({ kuyruk: [], bulunanlar: [{ kimlik: 'yuklenen-g', kaynak: 'yukleme', dosya: bagliG }] }))
  const sb2 = sahteSupabase({ anahtar: GIZLI.sb }), adres2 = await sb2.baslat()
  const onDokuz = `${UID}/55555555-6666-7777-8888-999999999999.mp4`
  sb2.s.yuklemeler[onDokuz] = Buffer.from('x'); sb2.s.yuklemeZamani[onDokuz] = new Date(Date.now() - 19 * 3600e3).toISOString()
  const kod = `import { yuklemeSupur } from ${JSON.stringify(new URL('./isci.mjs', import.meta.url).href)}; console.log(JSON.stringify(await yuklemeSupur()))`
  const c = spawn(process.execPath, ['--input-type=module', '-e', kod], { cwd: gk, env: { PATH: process.env.PATH, SUPABASE_URL: adres2, SUPABASE_SERVICE_ROLE_KEY: GIZLI.sb, PAYLASIM_VERI: 'veri-goreli' }, stdio: ['ignore', 'pipe', 'pipe'] })
  let cik = '', ch = ''; c.stdout.on('data', x => { cik += x }); c.stderr.on('data', x => { ch += x })
  await new Promise(r => c.on('exit', r))
  await sb2.kapat()
  const sg = (() => { try { return JSON.parse(cik.trim().split('\n').pop()) } catch { return null } })()
  dogru(sg && sg.yerel === 1 && sg.kova === 0 && fs.existsSync(bagliG) && !fs.existsSync(yetimG) && sb2.s.yuklemeler[onDokuz], `göreli yol: ${cik} ${ch.slice(0, 300)}`)
  return 'eski nesne kovadan, kayıtsız eski dosya yuklenen/ altından silindi · yeni nesne, taze dosya ve kayda bağlı dosya kaldı · göreli PAYLASIM_VERI ile kayda bağlı dosya kaldı, kayıtsız silindi · 19 saatlik nesne varsayılan 24 saat eşiğinde kaldı'
})

await sina('Anlık görüntü: durum yazım sayacıyla buluta gider; onaylı videonun önizlemesi özel bucket\'a yüklenir, imzalı adres görüntüde', async () => {
  await bekle(() => sb.s.durumlar[OWNER] && sb.s.durumlar[OWNER].yazim_no === durum().yazim_no && sb.s.durumlar[OWNER].durum.onizleme && sb.s.durumlar[OWNER].durum.onizleme[K1], 15000, 'görüntü')
  const g = sb.s.durumlar[OWNER].durum
  dogru(/\/storage\/v1\/object\/sign\/icerik-video\/video-/.test(g.onizleme[K1].adres) && sb.s.depo[`${OWNER}/${K1}.mp4`] > 1000 && g.isci.ad === 'isci-sinama', `önizleme: ${JSON.stringify(g.onizleme[K1])}`)
  return `yazım ${g.yazim_no} · ${Object.keys(g.onizleme).length} önizleme`
})

await sina('Nabız: events\'e işçi adı ve kuyruk sayısıyla düşer', async () => {
  const n = await bekle(() => sb.s.nabizlar.at(-1), 10000, 'nabız')
  dogru(n.p_isci === 'isci-sinama' && n.p_owner_id === OWNER && typeof n.p_ozet.kuyruk === 'number', JSON.stringify(n))
  return `${sb.s.nabizlar.length} nabız`
})

await sina('Takılan sohbet zaman aşımıyla düşer (claude öldürülür), işçi sürer', async () => {
  const x = await sohbet('UYU', 'oturum-5')
  dogru(x.durum === 'failed' && /zaman aşımı/.test(x.sebep), `${x.durum} ${x.sebep}`)
  const y = await sohbet('sonra', 'oturum-6')
  dogru(y.durum === 'passed', 'zaman aşımından sonra sohbet koşmadı')
  return 'zaman aşımı → failed · sonraki sohbet koştu'
})

await sina('Araç koştuktan sonra çöken sohbet yeniden koşulmaz (yan etki iki kez olmaz)', async () => {
  const n = claudeKayitlari().length
  const x = await sohbet('COK', 'oturum-1')
  dogru(x.durum === 'failed' && claudeKayitlari().length === n + 1, `${x.durum} · ${claudeKayitlari().length - n} koşu`)
  return 'tek koşu · failed'
})

await sina('Uzun sohbet sürerken eylem kendi yuvasında hemen koşar (alınmış iş beklemez)', async () => {
  const sid = sb.ekle('icerik_sohbet', { mesaj: 'UYU' }, 'oturum-7')
  await bekle(() => sb.is(sid).durum === 'calisiyor', 10000, 'sohbet başladı')
  const bas = Date.now()
  const e = await eylem('tarz_duraklat', { hesap: '@recla.app', tarz: 'Sınama tarzı', duraklat: false })
  dogru(e.durum === 'passed' && sb.is(sid).durum === 'calisiyor', `eylem ${e.durum}, sohbet ${sb.is(sid).durum}`)
  await bekle(() => bitmis(sid), 15000, 'uzun sohbet bitti')
  return `eylem ${Date.now() - bas} ms'de bitti, sohbet sürerken`
})

await sina('Köprü kendiliğinden çökerse (bellek gibi) işçi yeniden açar (hızlı hemen, eylem köprüsü sonraki eylemde); sonraki eylem koşar', async () => {
  const { execFileSync } = await import('node:child_process')
  const pidler = execFileSync('pgrep', ['-P', String(isci.pid), '-f', 'mcp-sunucu.mjs']).toString().trim().split('\n').filter(Boolean)
  dogru(pidler.length >= 2, `köprü süreçleri: ${pidler}`)
  for (const p of pidler) process.kill(+p, 'SIGKILL')
  const once = (gunluk.match(/"olay":"kopru-yenilendi","ad":"hizli"/g) || []).length
  await bekle(() => (gunluk.match(/"olay":"kopru-yenilendi","ad":"hizli"/g) || []).length > once, 10000, 'yenileme')
  // eylem köprüsü (uzun) gerektiğinde açılır: öldürülen köprünün yerine sonraki eylemde yenisi açılır
  const e = await eylem('tarz_duraklat', { hesap: '@recla.app', tarz: 'Sınama tarzı', duraklat: true })
  dogru(e.durum === 'passed', `eylem: ${e.durum} ${e.sebep}`)
  return `${pidler.length} köprü öldürüldü · hızlı köprü yenilendi · eylem yeni köprüde koştu`
})

await sina('DUR: motor durdurulunca iş alınmaz; açılınca sürer', async () => {
  sb.s.acik = false
  await new Promise(r => setTimeout(r, 300))
  const id = sb.ekle('icerik_eylem', { arac: 'tarz_duraklat', girdi: { hesap: '@recla.app', tarz: 'Sınama tarzı', duraklat: true } })
  await new Promise(r => setTimeout(r, 1200))
  dogru(sb.is(id).durum === 'open', `dur iken iş alındı: ${sb.is(id).durum}`)
  sb.s.acik = true
  await bekle(() => bitmis(id), 15000, 'açılınca iş')
  return 'dur iken open kaldı · açılınca bitti'
})

await sina('Çok kiracı: ikinci işletmenin sohbeti kendi veri klasöründe ve yalnız kendi anahtarıyla koşar; ortamdaki anahtar hiçbir işletmeye geçmez; durumlar ayrı yazılır', async () => {
  const parmak = v => crypto.createHash('sha256').update(v).digest('hex').slice(0, 12)
  const bB = JSON.parse(JSON.stringify(bulut)); bB.yazim_no = 3
  sb.s.durumlar[OWNER_B] = { durum: bB, yazim_no: 3 }
  sb.s.anahtarlar[OWNER_B] = { meta: GIZLI.metaB }
  sb.s.kiracilar.push(OWNER_B) // bulutta durumu olan işletme kiracı listesindedir (gerçek kiracı listesiyle aynı); yoksa iş bitince bırakılır ve durum yazımı yarışa kalır
  const aOnce = sb.s.durumlar[OWNER].yazim_no
  const id = sb.ekle('icerik_sohbet', { mesaj: 'merhaba b' }, 'oturum-b', OWNER_B)
  const x = await bekle(() => bitmis(id), 30000, 'b sohbeti')
  dogru(x.durum === 'passed', `b sohbeti: ${x.durum} ${x.sebep}`)
  const k = claudeKayitlari().at(-1)
  const VERI_B = path.join(VERI_KOK, OWNER_B)
  dogru(k.veri === VERI_B && k.cwd.startsWith(VERI_B), `b veri klasörü: ${k.veri} · ${k.cwd}`)
  dogru(k.meta === parmak(GIZLI.metaB) && k.youtube === null, `b anahtarları: meta ${k.meta} youtube ${k.youtube}`)
  const hepsi = claudeKayitlari()
  dogru(hepsi.filter(r => r.veri === VERI).every(r => r.meta === parmak(GIZLI.meta)), 'a işletmesinin sohbetine başka anahtar geçti')
  dogru(!hepsi.some(r => r.meta === parmak(GIZLI.ortam)), 'ortamdaki anahtar bir işletmeye geçti')
  const oA = JSON.parse(fs.readFileSync(path.join(VERI, 'isci-oturumlar.json'), 'utf8')), oB = JSON.parse(fs.readFileSync(path.join(VERI_B, 'isci-oturumlar.json'), 'utf8'))
  dogru(oB['oturum-b'] && !oA['oturum-b'], 'oturum kaydı işletmeye ayrılmadı')
  await bekle(() => sb.s.durumlar[OWNER_B] && sb.s.durumlar[OWNER_B].durum.isci, 15000, 'b durumu')
  dogru(sb.s.durumlar[OWNER].yazim_no >= aOnce && !sb.s.durumlar[OWNER].durum.hesaplar_b, 'a durumu ezildi')
  dogru(sb.s.anahtarOkumalari.includes(OWNER_B) && sb.s.anahtarOkumalari.includes(OWNER), 'anahtarlar işletmeyle okunmadı')
  return 'b: kendi klasörü, kendi meta anahtarı, youtube yok · a: kendi anahtarı · ortam anahtarı geçmedi · durumlar ayrı'
})

await sina('Harcama dökümü: işletmenin Higgsfield defteri özetlenip anlık görüntüye gider (yalnız sayı; istem ve dosya yolu yok); deneme kipi ayrı; başka işletmeye karışmaz', async () => {
  const VERI_B = path.join(VERI_KOK, OWNER_B)
  const simdi = new Date(), once = g => new Date(simdi.getTime() - g * 86400e3).toISOString()
  const ucGun = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() - 3, 12)
  const ayni = ucGun.getMonth() === simdi.getMonth() && ucGun.getFullYear() === simdi.getFullYear()
  const gizli = { istem: 'GIZLI-ISTEM-dokum-sinama', dosya: '/gizli/yol/dokum.mp4', bayrak: ['--prompt', 'GIZLI-ISTEM-dokum-sinama'] }
  const defter = {
    'is-gercek-1': { ...gizli, tur: 'son', model: 'seedance_2_5', kredi: 160, durum: 'tamam', gonderim: once(0), on_kayit: 'yerel-hf-1' },
    'yerel-hf-1': { ...gizli, tur: 'son', kredi: 160, yerel: true, durum: 'eslesti', gonderim: once(0), is: 'is-gercek-1' }, // iki kez sayılmaz
    'yerel-hf-2': { ...gizli, tur: 'taslak', kredi: 48, yerel: true, durum: 'gonderiliyor', gonderim: once(0) },
    'yerel-hf-3': { ...gizli, tur: 'son', kredi: 500, yerel: true, durum: 'gonderilmedi', gonderim: once(0) }, // gönderilmedi: sayılmaz
    'sahte-hf-1': { ...gizli, tur: 'son', kredi: 128, durum: 'tamam', gonderim: once(0) }, // deneme kipi: tahmin
    'is-gercek-2': { ...gizli, tur: 'son', kredi: 32, durum: 'failed', gonderim: ucGun.toISOString() },
    'is-gercek-3': { ...gizli, tur: 'son', kredi: 999, durum: 'tamam', gonderim: once(40) },
  }
  fs.mkdirSync(path.join(VERI_B, 'uretim'), { recursive: true })
  fs.writeFileSync(path.join(VERI_B, 'uretim', 'isler.json'), JSON.stringify(defter))
  const h = await bekle(() => { const x = sb.s.durumlar[OWNER_B]; return x && x.durum.harcama && x.durum.harcama.son_isler.length === 5 && x.durum.harcama }, 15000, 'b harcaması')
  const metin = JSON.stringify(h)
  dogru(!/GIZLI-ISTEM|\/gizli\/|--prompt|uretim|isler\.json/.test(metin), `özette iç ayrıntı: ${metin.slice(0, 300)}`)
  dogru(h.gercek.bugun.kredi === 208 && h.gercek.bugun.is === 2 && h.deneme.bugun.kredi === 128 && h.deneme.bugun.is === 1, `bugün: ${JSON.stringify(h.gercek.bugun)} · deneme ${JSON.stringify(h.deneme.bugun)}`)
  dogru(h.gercek.hafta.kredi === 240 && h.gercek.ay.kredi === 208 + (ayni ? 32 : 0), `hafta ${h.gercek.hafta.kredi} · ay ${h.gercek.ay.kredi}`)
  dogru(h.pay_bugun === 336 && h.tavan && h.tavan.gun === 240 && h.tavan.platform === 960 && h.kaynak === 'karisik', `pay ${h.pay_bugun} · tavan ${JSON.stringify(h.tavan)} · ${h.kaynak}`)
  dogru(h.son_isler.every(x => Object.keys(x).sort().join() === 'deneme,durum,kredi,tur,zaman') && h.son_isler.filter(x => x.deneme).length === 1, `son işler: ${JSON.stringify(h.son_isler[0])}`)
  const a = sb.s.durumlar[OWNER].durum.harcama
  dogru(a && a.gercek.bugun.kredi === 0 && a.gercek.ay.is === 0, `a işletmesine b'nin harcaması karıştı: ${JSON.stringify(a && a.gercek)}`)
  return `bugün 208 gerçek + 128 deneme · hafta 240 · pay 336/240 · eşleşmiş ve gönderilmemiş sayılmadı · istem ve yol yok`
})

await sina('Bağlantı doğrulaması: anahtar yenilenince her işletmenin anahtarı kendi başına Meta ve YouTube\'da salt okumayla sınanır; sonuç anlık görüntüde; anahtar adreste ve sonuçta yok; ağ hatası işçiyi durdurmaz', async () => {
  const bag = o => (sb.s.durumlar[o] && sb.s.durumlar[o].durum.baglanti) || {}
  const a = await bekle(() => { const x = bag(OWNER); return x.meta && x.youtube && x }, 15000, 'a bağlantısı')
  dogru(a.meta.durum === 'calisiyor' && a.meta.ozet === 'Recla Sayfa → @recla.app · Yan Sayfa → Instagram bağlı değil' && Date.parse(a.meta.zaman), `a meta: ${JSON.stringify(a.meta)}`)
  dogru(a.youtube.durum === 'calisiyor' && /çalışıyor/.test(a.youtube.ozet), `a youtube: ${JSON.stringify(a.youtube)}`)
  dogru(a.meta.son4 === GIZLI.meta.slice(-4) && a.youtube.son4 === GIZLI.yt.slice(-4), `son4 yok ya da yanlış: ${a.meta.son4} · ${a.youtube.son4}`) // ekran sonucu kendi kaydına bununla bağlar
  dogru(a.meta.kayit === sb.s.anahtarZamanlari[OWNER].meta && a.youtube.kayit === sb.s.anahtarZamanlari[OWNER].youtube, `kayıt zamanı yok: ${a.meta.kayit} · ${a.youtube.kayit}`)
  // yeniden başlayan işçi buluttaki önceki sonucu boşla ezmedi: a'nın her yazımında meta var; başka anahtarın youtube sonucu taşınmadı
  const aYazim = sb.s.baglantiYazimlari.filter(x => x.owner === OWNER)
  dogru(aYazim.length && aYazim.every(x => x.baglanti && x.baglanti.meta && x.baglanti.meta.son4 === GIZLI.meta.slice(-4)), `önceki bağlantı ezildi: ${JSON.stringify(aYazim[0])}`)
  dogru(aYazim[0].baglanti.meta.ozet === ONCEKI_BAGLANTI.meta.ozet || aYazim[0].baglanti.meta.ozet === a.meta.ozet, `ilk yazım: ${JSON.stringify(aYazim[0])}`)
  dogru(!aYazim.some(x => x.baglanti.youtube && x.baglanti.youtube.son4 === 'zzzz') && a.meta.ozet !== ONCEKI_BAGLANTI.meta.ozet, 'başka anahtarın eski sonucu taşındı ya da yeni sonuç yerine geçmedi')
  const b = await bekle(() => bag(OWNER_B).meta, 15000, 'b bağlantısı')
  dogru(b.durum === 'hata' && /^Meta bu anahtarı geçersiz sayıyor ya da süresi dolmuş\. Meta'nın sebebi: Invalid OAuth .*Cannot parse/.test(b.ozet) && !b.ozet.includes(GIZLI.metaB) && /████/.test(b.ozet) && !bag(OWNER_B).youtube, `b meta: ${JSON.stringify(bag(OWNER_B))}`)
  dogru(grafIstekler.length >= 2 && grafIstekler.every(x => x.yontem === 'GET' && x.yol === '/v21.0/me/accounts' && !/access_token/.test(x.sorgu) && /instagram_business_account/.test(decodeURIComponent(x.sorgu))), `graph istekleri: ${JSON.stringify(grafIstekler.map(x => x.yol + x.sorgu))}`)
  dogru(new Set(grafIstekler.map(x => x.jeton)).size === 2 && grafIstekler.every(x => [GIZLI.meta, GIZLI.metaB].includes(x.jeton)), 'graph\'a işletmenin kendisinden başka anahtar gitti')
  dogru(ytIstekler.some(x => x.yol === '/i18nLanguages' && x.anahtar === GIZLI.yt), 'youtube doğrulaması yok')
  // a anahtarını yeniler: yeniden sorulur (Sayfasız anahtar), b değişmez
  const aZaman = a.meta.zaman, bZaman = b.zaman, nOnce = grafIstekler.length
  sb.s.anahtarlar[OWNER].meta = GIZLI.meta2
  sb.s.anahtarZamanlari[OWNER].meta = '2026-11-19T08:00:00.000000+00:00'
  const a2 = await bekle(() => { const x = bag(OWNER).meta; return x && x.zaman !== aZaman && x }, 15000, 'a yenilenen anahtar')
  dogru(a2.durum === 'calisiyor' && /bağlı bir Facebook Sayfası görünmüyor/.test(a2.ozet), `a2: ${JSON.stringify(a2)}`)
  dogru(a2.son4 === GIZLI.meta2.slice(-4) && a2.son4 !== a.meta.son4, `a2 son4: ${a2.son4}`)
  dogru(grafIstekler.slice(nOnce).every(x => x.jeton === GIZLI.meta2) && bag(OWNER_B).meta.zaman === bZaman, 'yenileme başka işletmeyi sordu')
  // aynı anahtar yeniden kaydedilir ("yeniden dene"): kaydın zamanı değişir, işçi yeniden sorar; sonuç yeni kayda bağlanır
  const nAyni = grafIstekler.length
  sb.s.anahtarZamanlari[OWNER].meta = '2026-11-19T08:30:00.000000+00:00'
  const a3 = await bekle(() => { const x = bag(OWNER).meta; return x && x.kayit === '2026-11-19T08:30:00.000000+00:00' && x }, 15000, 'aynı anahtar yeniden kaydı')
  dogru(a3.son4 === a2.son4 && grafIstekler.slice(nAyni).some(x => x.jeton === GIZLI.meta2), `aynı anahtar yeniden sorulmadı: ${JSON.stringify(a3)}`)
  // YouTube geçici arızası (503 backendError): 'hata' değil 'sorulamadi'; arıza geçince yeniden sorulur
  ytAriza = true
  sb.s.anahtarZamanlari[OWNER].youtube = '2026-11-19T08:31:00.000000+00:00'
  const y1 = await bekle(() => { const x = bag(OWNER).youtube; return x && x.kayit === '2026-11-19T08:31:00.000000+00:00' && x }, 15000, 'youtube geçici arıza')
  ytAriza = false
  dogru(y1.durum === 'sorulamadi' && /geçici/.test(y1.ozet), `youtube geçici arıza: ${JSON.stringify(y1)}`)
  const y2 = await bekle(() => { const x = bag(OWNER).youtube; return x && x.durum === 'calisiyor' && x }, 15000, 'youtube arıza sonrası')
  dogru(y2.kayit === y1.kayit, `youtube y2: ${JSON.stringify(y2)}`)
  // ağ kesik: işçi durmaz, 'ulaşılamadı' yazar, sonra yeniden sorar
  grafAriza = 'ag'
  sb.s.anahtarlar[OWNER_B].meta = GIZLI.metaB2
  const b2 = await bekle(() => { const x = bag(OWNER_B).meta; return x && x.zaman !== bZaman && x }, 15000, 'b ağ hatası')
  dogru(b2.durum === 'sorulamadi' && /ulaşılamadı/.test(b2.ozet) && b2.son4 === GIZLI.metaB2.slice(-4), `b ağ: ${JSON.stringify(b2)}`) // 'hata' değil: anahtar hakkında bir şey söylemez
  const s = await sohbet('ağ kesikken merhaba', 'oturum-ag')
  dogru(s.durum === 'passed' && isci.exitCode === null, `ağ kesikken işçi: ${s.durum}`)
  // Meta istek sınırı (kod 4): yine 'sorulamadi', sonra yeniden sorulur
  grafAriza = 'sinir'
  const bs = await bekle(() => { const x = bag(OWNER_B).meta; return x && /çok fazla istek/.test(x.ozet) && x }, 15000, 'b istek sınırı')
  dogru(bs.durum === 'sorulamadi', `b sınır: ${JSON.stringify(bs)}`)
  // Meta geçici arızası (500, kod 2, is_transient): yine 'sorulamadi'
  grafAriza = 'gecici'
  const bg = await bekle(() => { const x = bag(OWNER_B).meta; return x && /geçici bir arıza/.test(x.ozet) && x }, 15000, 'b geçici arıza')
  dogru(bg.durum === 'sorulamadi', `b geçici: ${JSON.stringify(bg)}`)
  grafAriza = null
  const b3 = await bekle(() => { const x = bag(OWNER_B).meta; return x && /geçersiz sayıyor/.test(x.ozet) && x }, 15000, 'b yeniden soru')
  dogru(!b3.ozet.includes(GIZLI.metaB2) && grafIstekler.some(x => x.jeton === GIZLI.metaB2), `b3: ${JSON.stringify(b3)}`)
  dogru(/"olay":"baglanti-dogrulandi"/.test(gunluk), 'günlükte doğrulama yok')
  return 'a: Recla Sayfa → @recla.app · YouTube çalışıyor · önceki sonuç ezilmedi · b: Meta reddetti (maskeli) · yenileme yalnız a · aynı anahtar yeniden kaydı yeniden soruldu · ağ kesikken, istek sınırında ve Meta/YouTube geçici arızasında sorulamadı, işçi sürdü, sonra yeniden sordu'
})

await sina('Sır: Supabase anahtarı, Claude, Meta ve YouTube anahtarı işçi günlüğünde, veri klasöründe ve buluta giden parça/çıktılarda açık görünmez; yetkisiz istek yok', async () => {
  const dosyalar = []
  const gez = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const y = path.join(d, f.name); if (f.isDirectory()) gez(y); else if (!/\.mp4$/.test(f.name)) dosyalar.push(y) } }
  gez(KOSU)
  const metinler = [gunluk, hata, JSON.stringify(sb.s.parcalar), JSON.stringify(sb.s.isler), JSON.stringify(sb.s.durumlar), ...dosyalar.map(f => fs.readFileSync(f, 'utf8'))]
  for (const [ad, g] of Object.entries(GIZLI)) dogru(!metinler.some(m => m.includes(g)), `${ad} sızdı`)
  dogru(sb.s.yetkisiz === 0, `${sb.s.yetkisiz} yetkisiz istek`)
  return `${dosyalar.length} dosya + günlük + bulut tarandı`
})

await sina('Kapanış: SIGTERM ile işçi temiz durur; çalışan claude da durdurulur', async () => {
  const sid = sb.ekle('icerik_sohbet', { mesaj: 'UYU' }, 'oturum-8')
  await bekle(() => sb.is(sid).durum === 'calisiyor' && claudeKayitlari().some(k => k.argv.includes('UYU')), 10000, 'sohbet başladı')
  await new Promise(r => setTimeout(r, 300))
  isci.kill('SIGTERM')
  const c = await Promise.race([cikis, new Promise(r => setTimeout(() => r(null), 15000))])
  dogru(c && c.kod === 0 && /isci-durdu/.test(gunluk), `çıkış: ${JSON.stringify(c)} ${hata.slice(-300)}`)
  dogru(sb.is(sid).durum === 'failed' && /sinyal/.test(sb.is(sid).sebep), `sohbet: ${sb.is(sid).durum} ${sb.is(sid).sebep}`)
  return 'isci-durdu · çalışan sohbet sinyalle kapandı'
})

if (!isci.killed) isci.kill('SIGKILL')
await sb.kapat()
ytSunucu.closeAllConnections(); ytSunucu.close()
grafSunucu.closeAllConnections(); grafSunucu.close()
fs.writeFileSync(path.join(KOSU, 'rapor.json'), JSON.stringify({ sonuclar }, null, 1))
fs.writeFileSync(path.join(KOSU, 'isci-gunlugu.jsonl'), gunluk)
const gecen = sonuclar.filter(x => x.gecti).length
console.log(`\n${gecen}/${sonuclar.length} geçti · rapor: ${path.relative(path.resolve(KOK, '..'), path.join(KOSU, 'rapor.json'))}`)
process.exit(gecen === sonuclar.length ? 0 : 1)

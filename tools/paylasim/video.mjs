// Video yardımcıları: sahte (mock) video üretimi, video bilgisi, Reels uygunluğu, kare çıkarma.
// ffmpeg sırası: FFMPEG ortam değişkeni · imageio_ffmpeg ikilisi (Mac'te sistem ffmpeg'i yok) · PATH'teki ffmpeg (sunucu).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { KopruHatasi, KAYNAK } from './ortak.mjs'

const calistir = promisify(execFile)
const IMAGEIO_FFMPEG = path.join(os.homedir(), 'Library/Python/3.9/lib/python/site-packages/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v7.1')
export const FFMPEG = () => process.env.FFMPEG || (fs.existsSync(IMAGEIO_FFMPEG) ? IMAGEIO_FFMPEG : 'ffmpeg')
const KUNDUZ = path.join(KAYNAK, 'recla-kunduz-isaret.png')

async function ffmpeg(args) {
  try {
    return await calistir(FFMPEG(), ['-hide_banner', ...args], { maxBuffer: 32 * 1024 * 1024 })
  } catch (e) {
    if (e.code === 'ENOENT') throw new KopruHatasi('FFMPEG_YOK', 'ffmpeg bulunamadı (FFMPEG ortam değişkeniyle yolu verilebilir).')
    throw e
  }
}

// Sahte video: 1080x1920 (9:16), 30 fps, H.264 + AAC, ortada kunduz, renkli zemin, kısa ton.
export async function sahteVideo({ cikti, sure = 8, en = 1080, boy = 1920, zemin = '0x1a1030', ton = 440 }) {
  fs.mkdirSync(path.dirname(cikti), { recursive: true })
  const kunduzEn = Math.round(en * 0.55)
  await ffmpeg([
    '-y',
    '-f', 'lavfi', '-i', `color=c=${zemin}:s=${en}x${boy}:d=${sure}:r=30`,
    '-loop', '1', '-i', KUNDUZ,
    '-f', 'lavfi', '-i', `sine=frequency=${ton}:sample_rate=48000:duration=${sure}`,
    '-filter_complex', `[1:v]scale=${kunduzEn}:-1[k];[0:v][k]overlay=(W-w)/2:(H-h)/2:shortest=1,format=yuv420p[v]`,
    '-map', '[v]', '-map', '2:a',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', '30',
    '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
    '-movflags', '+faststart', '-t', String(sure), cikti,
  ])
  return cikti
}

// Video bilgisi: ffmpeg -i çıktısından süre, çözünürlük, kodekler, fps, boyut
export async function bilgi(dosya) {
  if (!fs.existsSync(dosya)) throw new KopruHatasi('VIDEO_YOK', `Video bulunamadı: ${path.basename(dosya)}`)
  let stderr = ''
  try { await ffmpeg(['-i', dosya]) } catch (e) { stderr = e.stderr || '' }
  const sureM = stderr.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/)
  const vM = stderr.match(/Stream #\S+.*Video:\s*(\w+)[^\n]*?,\s*(\d{2,5})x(\d{2,5})[^\n]*?(?:,\s*([\d.]+)\s*fps)?/)
  const aM = stderr.match(/Stream #\S+.*Audio:\s*(\w+)/)
  const fpsM = stderr.match(/([\d.]+)\s*fps/)
  return {
    dosya,
    boyut: fs.statSync(dosya).size,
    sure: sureM ? (+sureM[1]) * 3600 + (+sureM[2]) * 60 + parseFloat(sureM[3]) : null,
    vkodek: vM ? vM[1] : null,
    en: vM ? +vM[2] : null,
    boy: vM ? +vM[3] : null,
    fps: fpsM ? parseFloat(fpsM[1]) : null,
    akodek: aM ? aM[1] : null,
  }
}

// Reels uygunluğu. Kaynak: kısa-video öncüsü B01 (journal wf_c8a22576-5fa satır 13; Meta IG User Media "Reel Specifications" ve
// FB Reels Publishing belgeleri, 18 Kas 2026 okundu) · arastirma/UYARLAMALAR.md:35 · olcum/OZET.md:
//   Instagram API Reels: H.264 ya da HEVC, AAC, 23–60 fps, yatay piksel (genişlik) en çok 1920, 3 sn–15 dk, en çok 300 MB.
//   Facebook Sayfa Reels: 9:16, en az 540x960, 24–60 fps, 3–90 sn.
// Köprü kuralı (Meta sınırı değil): her platformda 9:16 ve en az 540x960 (480p taslak hiçbir yere yüklenmez; görev maddesi 4).
// Dikey 4K (2160x3840) genişlik sınırına takılır; 1440x2560 Instagram ve Facebook kuralına uyar (denetim K11).
export const REELS_PIKSEL = { igEnGenis: 1920, enAz: [540, 960] }
export const REELS_FPS = { instagram: [23, 60], facebook: [24, 60] }
export function reelsUygun(b, { platformlar = ['instagram'] } = {}) {
  const sorunlar = []
  if (b.vkodek !== 'h264' && b.vkodek !== 'hevc') sorunlar.push(`video kodeği ${b.vkodek} (H.264 ya da HEVC olmalı)`)
  if (b.akodek && b.akodek !== 'aac') sorunlar.push(`ses kodeği ${b.akodek} (AAC olmalı)`)
  if (!b.en || !b.boy || Math.abs(b.en / b.boy - 9 / 16) > 0.01) sorunlar.push(`oran ${b.en}x${b.boy} (9:16 olmalı)`)
  if (b.en && b.boy) {
    if (platformlar.includes('instagram') && b.en > REELS_PIKSEL.igEnGenis) sorunlar.push(`genişlik ${b.en} px (Instagram en çok ${REELS_PIKSEL.igEnGenis}; dikey 4K girmez, 1080x1920 üretilir)`)
    if (b.en < REELS_PIKSEL.enAz[0] || b.boy < REELS_PIKSEL.enAz[1]) sorunlar.push(`boyut ${b.en}x${b.boy} (en az ${REELS_PIKSEL.enAz.join('x')}; 480p taslak paylaşılmaz, önce onayla 1080p'ye kesinleşir)`)
  }
  if (b.sure == null || b.sure < 3) sorunlar.push(`süre ${b.sure} sn (en az 3 sn)`)
  if (platformlar.includes('facebook') && b.sure > 90) sorunlar.push(`süre ${b.sure} sn (Facebook Reels en çok 90 sn)`)
  if (b.sure > 900) sorunlar.push(`süre ${b.sure} sn (Instagram Reels en çok 15 dk)`)
  if (b.boyut > 300 * 1024 * 1024) sorunlar.push('boyut 300 MB üstünde')
  if (b.fps) for (const p of platformlar) {
    const [az, cok] = REELS_FPS[p] || REELS_FPS.instagram
    if (b.fps < az || b.fps > cok) sorunlar.push(`kare hızı ${b.fps} (${p === 'facebook' ? 'Facebook' : 'Instagram'} ${az}-${cok})`)
  }
  return { uygun: sorunlar.length === 0, sorunlar }
}

// Claude'un "görmesi" için kareler: videoya eşit aralıklı, küçültülmüş JPEG'ler
export async function kareCikar({ dosya, adet = 4, genislik = 360, cikti }) {
  const b = await bilgi(dosya)
  if (!b.sure) throw new KopruHatasi('VIDEO_OKUNAMADI', 'Videonun süresi okunamadı.')
  fs.mkdirSync(cikti, { recursive: true })
  const yollar = []
  for (let i = 0; i < adet; i++) {
    const an = ((i + 0.5) * b.sure / adet).toFixed(2)
    const yol = path.join(cikti, `kare-${String(i + 1).padStart(2, '0')}.jpg`)
    await ffmpeg(['-y', '-ss', an, '-i', dosya, '-frames:v', '1', '-vf', `scale=${genislik}:-2`, '-q:v', '4', yol])
    yollar.push(yol)
  }
  return yollar
}

// Büyük yüklenen görseli Claude'a göstermek için küçültür (tek JPEG). Yalnız görsel doğrudan gösterilemeyecek kadar büyükse
// çağrılır; ffmpeg yoksa FFMPEG_YOK atar, çağıran nedenini söyler.
export async function gorselKucult({ dosya, genislik = 1280, cikti }) {
  fs.mkdirSync(path.dirname(cikti), { recursive: true })
  await ffmpeg(['-y', '-i', dosya, '-frames:v', '1', '-vf', `scale='min(${genislik},iw)':-2`, '-q:v', '4', cikti])
  return cikti
}

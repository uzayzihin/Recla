// Sınama görselleri (ağsız, ffmpeg'siz): gerçek PNG (zlib ile), yalnız başlığı olan JPEG ve WebP. Köprü görselin türünü ve boyunu
// dosyanın başından okur (bulucu.mjs gorselBilgi); bu üreticiler o okumayı ve yükleme yolunu sınamak içindir.
import zlib from 'node:zlib'

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
function crc32(b) { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function parca(tur, veri) {
  const u = Buffer.alloc(4); u.writeUInt32BE(veri.length)
  const tv = Buffer.concat([Buffer.from(tur, 'latin1'), veri])
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(tv))
  return Buffer.concat([u, tv, c])
}
// Tek renkli gerçek PNG; ek > 0 ise sonuna (IEND'den sonra) o kadar dolgu eklenir (büyük dosya sınaması).
export function pngYap(en, boy, { renk = [200, 120, 40], ek = 0 } = {}) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(en, 0); ihdr.writeUInt32BE(boy, 4); ihdr[8] = 8; ihdr[9] = 2
  const satir = Buffer.alloc(1 + en * 3); for (let i = 0; i < en; i++) satir.set(renk, 1 + i * 3)
  const ham = Buffer.concat(Array.from({ length: boy }, () => satir))
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), parca('IHDR', ihdr), parca('IDAT', zlib.deflateSync(ham)), parca('IEND', Buffer.alloc(0)), Buffer.alloc(ek)])
}
export function jpegBaslik(en, boy) {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00])
  const sof = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, boy >> 8, boy & 255, en >> 8, en & 255, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01])
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.from([0xff, 0xd9])])
}
export function webpBaslik(en, boy) {
  const b = Buffer.alloc(30)
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(22, 4); b.write('WEBP', 8, 'latin1'); b.write('VP8X', 12, 'latin1'); b.writeUInt32LE(10, 16)
  b.writeUIntLE(en - 1, 24, 3); b.writeUIntLE(boy - 1, 27, 3)
  return b
}
// Yalnız başlığı olan PNG (çok büyük en ve boy yazılabilir; veri yok): boyut sınırı sınaması.
export function pngBaslik(en, boy) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(en, 0); ihdr.writeUInt32BE(boy, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), parca('IHDR', ihdr), parca('IEND', Buffer.alloc(0))])
}

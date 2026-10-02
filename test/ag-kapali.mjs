// Dış ağ kapısı (CI): `node --import ./test/ag-kapali.mjs --test …` ile yüklenir.
// Yalnız döngü adresine (127.0.0.1 · ::1 · localhost) bağlantı açılır; öteki her TCP bağlantısı
// AG_KAPALI hatasıyla düşer. Böylece CI'da sessizce dışarı giden test olmaz; dışarı gitmek isteyen test
// kırmızı verir ve test/ci-ayrik.json'a gerekçesiyle yazılır. Alt süreçleri (python, curl) kapsamaz.
import net from 'node:net';

const DONGU = new Set(['127.0.0.1', '::1', 'localhost', '::ffff:127.0.0.1']);
const asil = net.Socket.prototype.connect;

function hedef(args) {
  const a = args[0];
  if (Array.isArray(a)) return hedef(a);
  if (a && typeof a === 'object') return a.path ? null : (a.host ?? 'localhost');
  if (typeof a === 'string' && Number.isNaN(Number(a))) return null; // unix soketi
  return typeof args[1] === 'string' ? args[1] : 'localhost';
}

net.Socket.prototype.connect = function (...args) {
  const h = hedef(args);
  if (h !== null && !DONGU.has(h)) {
    const e = new Error(`AG_KAPALI: CI'da dış ağ yok (${h}). Test ağ istiyorsa test/ci-ayrik.json'a yaz.`);
    e.code = 'AG_KAPALI';
    process.nextTick(() => this.destroy(e));
    return this;
  }
  return asil.apply(this, args);
};

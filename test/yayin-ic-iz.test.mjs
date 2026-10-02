// Yayın iç iz kapısı (birleştirme onarım 1 · şef Recla Move [87765c] · denetçi 20261002-TEK-BIRLESTIRME-DENETCI-HUKUM.md §2):
//   yayımlanan dosyalarda (Vercel'e giden: .vercelignore dışı; tools/kur'dan yalnız kimlikler3.js) şunlar 0:
//   (1) iç klasör yolu "Bilinc/" (yorum dahil; sayfa kaynağında okunur) · (2) yorumlarda "Recla Move" (iç not; görünür ROBOT ADI kalır: şef [87765c] kararı D9 ↔ S4, kural 7) ·
//   (3) "aylık bakım" (abonelik dili) · (4) "lider robot" / "lead robot" (D9 iç unvan; şef kararı 2 Eki: şef → Recla, rol eylemle).
//   Ölçüm verisi birebir kalır: ham hareket kaydı (robots/hareket/gun/*.json) ve /karsilastirma metin farkı tablosundaki terim satırı
//   ("terim":"Recla Move") ölçülmüş veridir; ölçülmüş sorgu/alıntı (span.m-ham · <q> · <blockquote>) içindeki geçiş sayılmaz.
//   api/ sunucu işlevi kaynağı da Vercel'e gider (B31): taranır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = process.env.TEK_KOK || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DISARI = /^(tools|test|docs|n8n|n8n-workflows|supabase|infra|outputs|wa-worker|geo\/system-builder|\.github|\.git|node_modules|palet|pb)(\/|$)/;   // B31: api/ dağıtılıyor, taranır · B34: /karsilastirma yayında, taranır · palet/ pb/ .vercelignore'da (tek-son)
const UZANTI = /\.(html|js|css|json|xml|txt|webmanifest)$/;

function yayin() {
  const out = [];
  (function gez(d) {
    for (const ad of readdirSync(path.join(KOK, d))) {
      const rel = d ? `${d}/${ad}` : ad, tam = path.join(KOK, rel);
      if (DISARI.test(rel) && rel !== 'tools') continue;
      if (statSync(tam).isDirectory()) { if (rel === 'tools') { const k = 'tools/kur/kimlikler3.js'; out.push(k); continue; } gez(rel); }
      else if (UZANTI.test(ad) && !(d === '' && ad.endsWith('.md'))) out.push(rel);
    }
  })('');
  return out;
}
const OLCUM_DOSYA = /^robots\/hareket\/gun\/.*\.json$/;
const alintisiz = (s) => s.replace(/<span class="m-ham">[^<]*<\/span>|<q[\s>][\s\S]*?<\/q>|<blockquote[\s>][\s\S]*?<\/blockquote>/g, '');

export function iz(dosyalar = yayin(), oku = (r) => readFileSync(path.join(KOK, r), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    if (OLCUM_DOSYA.test(r)) continue;
    const t = alintisiz(oku(r));
    const say = (re) => (t.match(re) || []).length;
    const n1 = say(/Bilinc\//g);
    // "Recla Move" yalnız YORUMDA (iç not; denetçi "şef R·M yorumları") 0: görünür ad kullanıcının sözü (S4, F12 kur_tek_app.py:771), ayrı sayılır
    const yorum = (t.match(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<![:"'\w\\])\/\/[^\n]*/g) || []).join('\n');
    // + aktivasyon sözü kullanımı (tırnaklı “Recla Move”) 0; robot adı ("Recla Move kancası", /app sistem robotu) sayılmaz
    const n2 = (yorum.match(/Recla Move/g) || []).length + say(/“Recla Move”/g);
    const n3 = say(/aylık bakım/gi);
    const n4 = say(/lider robot|lead robot/gi);
    if (n1) s.push(`${r}: Bilinc/ ${n1}`);
    if (n2) s.push(`${r}: Recla Move ${n2}`);
    if (n3) s.push(`${r}: aylık bakım ${n3}`);
    if (n4) s.push(`${r}: lider robot ${n4}`);
    // B32 (ara yayın K3 · K5): oturum/fiş başlığı önekleri ve kampüs klasör yolu yayında 0 (ham günlük JSON ölçüm verisi, yukarıda hariç)
    const n5 = say(/LOCAL ·|WORKTREE ·|DENETİM ·|ÜRETİM ·|ONARIM ·/g), n6 = say(/Masters\//g);
    if (n5) s.push(`${r}: oturum başlığı ${n5}`);
    if (n6) s.push(`${r}: Masters/ ${n6}`);
  }
  return s;
}

test('yayın: iç yol · Recla Move · aylık bakım · lider robot 0 (ölçüm verisi ve alıntı hariç)', () => {
  assert.deepEqual(iz(), []);
});

// B21 (şef [87765c]): ortak üretici blokları (pb2 baş betiği · <script id="pb2-site-js">) yayında iç yorum taşımaz: kod satırı sonundaki
//   "; // C2 onarım 1 · Y4 …" biçimi 0 (kaynakta tools/kur/pb2_*.src.js yorum kalır; süzgeç kur_pb_v2.yorumsuz_js).
export function ortakYorum(dosyalar = yayin().filter((r) => r.endsWith('.html')), oku = (r) => readFileSync(path.join(KOK, r), 'utf8')) {
  const s = [];
  for (const r of dosyalar) {
    const h = oku(r);
    const bloklar = [...h.matchAll(/<script id="pb2-site-js">([\s\S]*?)<\/script>/g), ...h.matchAll(/<script>([^<]*?OLCEK = \[1[\s\S]*?)<\/script><style id="pb2-css">/g)];
    const n = bloklar.reduce((a, m) => a + (m[1].match(/[;{},)]\s+\/\/\s/g) || []).length, 0);
    if (n) s.push(`${r}: ortak blokta satır sonu yorum ${n}`);
  }
  return s;
}

test('B21 · ortak üretici blokları: satır sonu // iç yorum 0', () => {
  assert.deepEqual(ortakYorum(), []);
});

test('kırmızı · B21: satır sonu yorumlu blok yakalanır, dizgedeki // sayılmaz', () => {
  const sahte = { 'a.html': '<script id="pb2-site-js">var a = 1;  // C2 onarım 1 · Y4\n</script>', 'b.html': '<script id="pb2-site-js">var u = "https://x";\n</script>' };
  assert.deepEqual(ortakYorum(Object.keys(sahte), (r) => sahte[r]), ['a.html: ortak blokta satır sonu yorum 1']);
});

test('kırmızı: her desen tek dosyada yakalanır, ölçüm verisi ve alıntı sayılmaz', () => {
  const sahte = {
    'a.html': '<!-- kaynak: Bilinc/recla/x.md -->', 'b.js': '// şef Recla Move\nconst ad = "Recla Move";', 'f.html': '<p>“Recla Move” yazılınca açılır</p>', 'c.html': '<p>Kurulum + aylık bakım 500 ₺</p>',
    'd.html': '<p>Lider robota ara bildirim</p>', 'g.html': '<td>DENETİM · kadro</td><code>Masters/x</code>', 'e.html': '<span class="m-ham">lider robot nedir</span>',
    'robots/hareket/gun/20260928.json': '{"x":"Recla Move"}', 'karsilastirma/index.html': '{"terim":"Recla Move","canli":0}',
  };
  assert.deepEqual(iz(Object.keys(sahte), (r) => sahte[r]), ['a.html: Bilinc/ 1', 'b.js: Recla Move 1', 'f.html: Recla Move 1', 'c.html: aylık bakım 1', 'd.html: lider robot 1', 'g.html: oturum başlığı 1', 'g.html: Masters/ 1']);
});

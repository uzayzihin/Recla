// KİKS §EL: /kaynak-izi'de kaynağın kendi metni (ham alıntı) kalmaz, çevirisi/özeti de yok; her kayıtta Recla'nın hükmü (sitede çipi
// taşıyan kendi cümlesi, birebir) · takma ad · "Doğrulandı · N dayanak" / "Dayanağı var" etiketi. Kaynak adı · uzman adı · alıntı ·
// satır görünmez. Balonun ikinci dokunuşu da alıntı değil etiket açar. Üretici: tools/kur/kaynak_izi_hukum.py.
//   node --test test/kaynak-izi-hukum.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SAYFALAR, kimlikIz } from './robots-kaynak-kimligi.test.mjs';
import { TUZ_YOK } from './_tuz.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const SAYFA = 'kaynak-izi/index.html';
const ETIKET = /^(?:Dayanağı var|Doğrulandı · \d+ dayanak)$/;
const coz = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");
const duz = (h) => coz(h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const kayitlar = (h) => [...h.matchAll(/<section class="r-iz-kayit" id="([^"]+)">([\s\S]*?)<\/section>/g)].map((m) => ({ id: m[1], g: m[2] }));

test('EL1-EL3 · her kayıt: alıntı 0 · başlık çipi "Kaynak İzi" · tek etiket · hüküm en çok 2; İngilizce alıntı öğesi 0', () => {
  const k = kayitlar(oku(SAYFA)), sorun = [];
  assert.ok(k.length >= 180, `kayıt ${k.length}`);
  for (const { id, g } of k) {
    if (/<blockquote/.test(g) || /lang="en"/.test(g)) sorun.push(`${id}: alıntı`);
    const cip = [...g.matchAll(/<code class="k"[^>]*>([^<]*)<\/code>/g)].map((m) => m[1]);
    if (cip.length !== 1 || cip[0] !== 'Kaynak İzi') sorun.push(`${id}: başlık çipi ${cip}`);
    const et = [...g.matchAll(/<p data-iz-etiket>([^<]*)<\/p>/g)].map((m) => coz(m[1]));
    if (et.length !== 1 || !ETIKET.test(et[0])) sorun.push(`${id}: etiket ${et}`);
    if ((g.match(/<p data-iz-hukum>/g) || []).length > 2) sorun.push(`${id}: hüküm 2'den çok`);
  }
  assert.deepEqual(sorun.slice(0, 8), []);
});

test('EL3 · hüküm Recla\'nın kendi cümlesi: sitede birebir geçer (yeni metin 0), ham kimlikli sayfada geçmez · tutar 0 · tırnakla başlamaz', () => {
  const h = oku(SAYFA);
  const huk = [...h.matchAll(/<p data-iz-hukum>([^<]*)<\/p>/g)].map((m) => coz(m[1]).replace(/\s+/g, ' ').trim());
  assert.ok(huk.length >= 200, `hüküm ${huk.length}`);
  const dosya = execFileSync('git', ['ls-files', '*.html'], { cwd: KOK, encoding: 'utf8' }).split('\n')
    .filter((f) => f && f !== SAYFA && !/^(?:_arsiv|old|test|tools|docs|node_modules)\//.test(f));
  const korpus = dosya.map((f) => { try { return duz(oku(f)); } catch { return ''; } }).join(' ').replace(/\s+([.,;:!?…)])/g, '$1');
  const yok = [...new Set(huk)].filter((s) => !korpus.includes(s));
  // yan kanal: hüküm ham kimlik taşıyan (çıktı süzgecinden henüz geçmemiş) bir sayfada da geçerse cümle → sayfa → çip → kimlik
  const ham = dosya.map((f) => { try { const h = oku(f); return kimlikIz(h).length ? duz(h) : ''; } catch { return ''; } }).join(' ').replace(/\s+([.,;:!?…)])/g, '$1');
  assert.deepEqual([...new Set(huk)].filter((s) => ham.includes(s)).slice(0, 5), [], 'hüküm ham kimlikli sayfada geçiyor');
  assert.deepEqual(yok.slice(0, 5), [], 'sitede birebir geçmeyen hüküm');
  const TUTAR = /\d[\d.,]*\s*(?:\$|₺|€|£|tl(?![a-zçğıöşü])|usd|dolar|lira|euro)|[$₺€£]\s*\d/i;
  assert.deepEqual(huk.filter((s) => TUTAR.test(s) || /^["“«']/.test(s)), []);
});

test('EL · balon: RC_SOZ değerleri yalnız etiket, RC_KIMLIK değerleri "Kaynak İzi"; ikinci dokunuş tırnak çizmez', () => {
  const sorun = [];
  for (const f of SAYFALAR.filter((x) => x.endsWith('.html'))) {
    const h = oku(f);
    const soz = h.match(/window\.RC_SOZ\s*=\s*(\{.*?\});/s), kim = h.match(/window\.RC_KIMLIK\s*=\s*(\{.*?\});/s);
    if (soz) for (const [k, v] of Object.entries(JSON.parse(soz[1]))) if (!ETIKET.test(v)) sorun.push(`${f}: RC_SOZ[${k}] ${v.slice(0, 40)}`);
    if (kim) for (const [k, v] of Object.entries(JSON.parse(kim[1]))) if (v !== 'Kaynak İzi') sorun.push(`${f}: RC_KIMLIK[${k}] ${v.slice(0, 40)}`);
    if (soz && h.includes("'<i>\\u201c'+esc(s)+'\\u201d</i>'")) sorun.push(`${f}: balon alıntı tırnağı`);
  }
  assert.deepEqual(sorun.slice(0, 8), []);
});

// EL4: görünür dizgelerde (sayfa metni + balon sözlükleri) ders haritasının ham dosyasında birebir geçen 7+ kelimelik İngilizce dizi 0.
// Ham dosyalar (Masters · ders haritası) yalnız bu makinede: yoksa açık gerekçeyle atlanır.
const HAM = ['Bilinc/orkestra/ders-haritasi', 'Masters'].every((d) => [1, 2, 3, 4].some((n) => existsSync(path.join(KOK, '../'.repeat(n), d))));
test('EL4 · alıntı kapısı: /kaynak-izi 0 · kırmızı: bugünkü bir kayıt alıntısı RET · Türkçe hüküm + takma ad + "Doğrulandı" GEÇER',
  { skip: !HAM ? 'ders haritası / Masters bu makinede yok (ham dosya karşılaştırması yerelde koşar)' : TUZ_YOK }, () => {
    const py = `
import sys, json; sys.path.insert(0, "tools/kur"); import kaynak_izi_hukum as H
h = open("${SAYFA}", encoding="utf-8").read(); k = H.sayfa_kimlikleri(h)
alinti = '<section class="r-iz-kayit" id="kz00000000"><h2><code class="k" data-k="kz00000000">Kaynak İzi</code></h2><blockquote lang="en">“Proof is best. Proxies are acceptable. Lying is never allowed.”</blockquote></section>'
hukum = '<section class="r-iz-kayit" id="kz00000001"><h2><code class="k" data-k="kz00000001">Kaynak İzi</code></h2><p data-iz-hukum>Onayın olmadan dışarı hiçbir mesaj gitmez.</p><p data-iz-etiket>Doğrulandı · 1 dayanak</p></section>'
ek = lambda x: h.replace("</main>", x + "</main>", 1)
print(json.dumps([len(H.alinti_kapisi(h, k)), len(H.alinti_kapisi(ek(alinti), k)), len(H.alinti_kapisi(ek(hukum), k)), "</main>" in h, len(k)]))`;
    const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const [simdi, kirmizi, yesil, main, n] = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.ok(main && n >= 150, `taranan kimlik ${n}`);
    assert.equal(simdi, 0, 'sayfada ham alıntı var');
    assert.ok(kirmizi >= 1, 'kırmızı: alıntı yakalanmadı');
    assert.equal(yesil, 0, 'Türkçe hüküm yanlış alarm');
  });

// Denetçi #206 r4: ham kimlikli yayın sayfalarının RC_SOZ sözlüğü "ham kimlik → alıntı" veriyor; /kaynak-izi aynı alıntıyı taşıdıkça
// alıntı metni üzerinden birleştirme takma adı tuz bilinmeden çözüyordu (58 tek aday). §EL ile alıntı /kaynak-izi'den kalkınca yol kapanır.
// Ölçü: ham anahtarlı (takma ad olmayan) RC_SOZ değerlerinden /kaynak-izi görünür metninde (sayfa + balon sözlüğü) geçenler. Kırmızı: taban 14330ae6.
const birlesim = (ki, sayfalar) => {
  const metin = (h) => duz(h) + ' ' + [...h.matchAll(/window\.RC_(?:KIMLIK|SOZ)\s*=\s*(\{.*?\});/gs)].flatMap((m) => Object.values(JSON.parse(m[1]))).join(' ');
  const hedef = metin(ki).replace(/[“”"]/g, '').replace(/\s+/g, ' ');
  const bulunan = new Set();
  for (const h of sayfalar) for (const m of h.matchAll(/window\.RC_SOZ\s*=\s*(\{.*?\});/gs))
    for (const [k, v] of Object.entries(JSON.parse(m[1]))) {
      const a = String(v).replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim();
      if (!/^kz[0-9a-f]{8}$/.test(k) && a.length >= 20 && hedef.includes(a)) bulunan.add(k);
    }
  return bulunan.size;
};
test('EK 9 · ham anahtarlı sözlük ∩ /kaynak-izi alıntı metni = 0; kırmızı: taban 14330ae6 ≥ 40 (ölçülen 47; denetçinin tek aday sayımı 58)', () => {
  const dosya = execFileSync('git', ['ls-files', '*.html'], { cwd: KOK, encoding: 'utf8' }).split('\n')
    .filter((f) => f && f !== SAYFA && !/^(?:_arsiv|test|tools|docs|node_modules)\//.test(f));
  const sayfalar = dosya.map((f) => { try { return oku(f); } catch { return ''; } });
  assert.equal(birlesim(oku(SAYFA), sayfalar), 0, 'alıntı birleştirmesi');
  const taban = execFileSync('git', ['show', '14330ae6:' + SAYFA], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const n = birlesim(taban, sayfalar);
  assert.ok(n >= 40, `kırmızı: taban ${n}`);
});

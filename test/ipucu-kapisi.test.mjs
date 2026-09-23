// =============================================================================
// Baloncuk ipucu kapısı · kullanıcı kararı 23 Eyl 09:2x (birebir): "'bir daha dokun: kaynak izi' onaylandı, bu."
// (Bilinc/recla/kararlar-23eyl/MEKANIZMA-ADI.md §3.2a · EN "tap again: Source Trail")
// Depodaki BÜTÜN sayfaları tools/kur/ipucu.py'den (tek kapı) geçirir. Üreticisi kur_ortak'ı çağırmayan sayfalar
// da taranır: PR #36'nın supervise/* sayfaları kur_musteri.py'den basılıyor ve o üretici bu kapıyı çağırmıyor
// (PR #47 2. tur, denetçi bulgu 2). GitHub robotu birleştirmeden önce bu testi origin/main + dal üstünde koşar;
// eski ipucuyla kalan bir sayfa birleşmeyi durdurur.
//   node --test test/ipucu-kapisi.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const KAPI = path.join(KOK, 'tools', 'kur', 'ipucu.py');
const kos = (...a) => spawnSync('python3', [KAPI, ...a], { cwd: KOK, encoding: 'utf8' });

test('ipucu kapısı: kırmızılar durur, yeşiller geçer (--sina)', () => {
  const r = kos('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /· kalan 0$/m);
});

test('depodaki bütün sayfalar + kimlikler3.js: eski ipucu 0, yeni ipucu harfi harfine', () => {
  const r = kos();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /· durdu 0$/m);
});

test('kapı gerçekten durduruyor: eski ipucu taşıyan geçici sayfa → çıkış 1', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ipucu-'));
  const ornek = {
    'etiketle-bolunmus.html': '<p>izin <b>götürdüğü</b> talimat</p>',
    'kok.html': '<p>Koda dokun, izin götürdüğü kaynağı gör.</p>',
    'en-yanlis-harf.html': '<script>var b=document.createElement("span"); b.className="k-balon"; b.innerHTML=(x?"Tap again: source trail":"bir daha dokun: kaynak izi");</script>',
  };
  for (const [ad, icerik] of Object.entries(ornek)) {
    const f = path.join(d, ad);
    fs.writeFileSync(f, icerik);
    const r = kos(f);
    assert.equal(r.status, 1, `${ad} durmalıydı: ${r.stdout}`);
  }
});

// PR #47 3. tur (GitHub robotu 2. tur, 12. satır): müşteri portalı (künyesi <p class="m-imza">) "siz", genel sayfa "sen" konuşur.
// Balon ipucusu ("bir daha dokun: kaynak izi") kullanıcının birebir kararı, iki hâlde de aynen alıntılanır.
test('hitap kapısı: portalda sen hâli ve genel sayfada siz hâli → çıkış 1; doğru hâller → çıkış 0', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ipucu-hitap-'));
  const ipucu = '“bir daha dokun: kaynak izi”';
  const sen = `Üstüne gel ya da dokun, kaydın adını gör. Balonda ${ipucu} çıkarsa bir daha dokun, kaynağın kendi cümlesi açılır.`;
  const siz = `Üstüne gelin ya da dokunun, kaydın adını görün. Balonda ${ipucu} çıkarsa bir daha dokunun, kaynağın kendi cümlesi açılır.`;
  const ornek = {
    'portal-sen.html': [`<p class="m-imza">Yalnız Örnek için. ${sen}</p>`, 1, /portalında sen hitabı/],
    'portal-sen-emri.html': [`<p class="m-imza">Yalnız Örnek için. ${siz}</p><p>Koda dokun, adını gör.</p>`, 1, /sen emri/],
    'genel-siz.html': [`<p class="aciklama">${siz}</p>`, 1, /genel sayfada siz hitabı/],
    'portal-siz.html': [`<p class="m-imza">Yalnız Örnek için. ${siz}</p>`, 0, /durdu 0$/m],
    'genel-sen.html': [`<p class="aciklama">${sen}</p>`, 0, /durdu 0$/m],
  };
  for (const [ad, [icerik, cikis, gerekce]] of Object.entries(ornek)) {
    const f = path.join(d, ad);
    fs.writeFileSync(f, icerik);
    const r = kos(f);
    assert.equal(r.status, cikis, `${ad}: çıkış ${cikis} beklenirdi: ${r.stdout}`);
    assert.match(r.stdout, gerekce, `${ad}: gerekçe: ${r.stdout}`);
  }
});

// PR #47 4. tur (öz-denetim 20260923-tur4-ipucu-hitap): 3. turun kapısından kaçan yollar (D1 · D2 · D3 · D4 · D9) ve portalın
// kendi metnindeki dördüncü emir ("Aç ›"). Portal artık tek işarete bağlı değil: künye, an bandı (<p class="m-bant">) ya da
// künye stili (.m-imza{…}) biri yeterli; künyesiz portal ayrıca durur.
test('hitap kapısı 4. tur: öznitelik, etiketle bölünme, eğik çizgi, künyesiz portal, "Aç ›" → çıkış 1', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ipucu-hitap4-'));
  const ipucu = '“bir daha dokun: kaynak izi”';
  const sen = `Üstüne gel ya da dokun, kaydın adını gör. Balonda ${ipucu} çıkarsa bir daha dokun, kaynağın kendi cümlesi açılır.`;
  const siz = `Üstüne gelin ya da dokunun, kaydın adını görün. Balonda ${ipucu} çıkarsa bir daha dokunun, kaynağın kendi cümlesi açılır.`;
  const kunye = `<p class="m-imza">Yalnız Örnek için. ${siz}</p>`;
  const ornek = {
    'd1-kunyesiz-portal.html': [`<p class="m-bant">Örnek için</p><p class="aciklama">${sen}</p>`, 1, /portalında sen hitabı/],
    'd1b-kunyesiz-portal-siz.html': [`<p class="m-bant">Örnek için</p><p class="aciklama">${siz}</p>`, 1, /portalında künye yok/],
    'd2-tek-tirnak.html': [`${kunye}<a href="#" aria-label='Üstüne gel'>x</a>`, 1, /sen emri/],
    'd3-data.html': [`${kunye}<span data-ipucu="Koda dokun">x</span>`, 1, /sen emri/],
    'd4-egik-cizgi.html': [`${kunye}<p>Koda dokun/gör.</p>`, 1, /sen emri/],
    'd9-etiketle-bolunmus.html': [`${kunye}<p>Koda do<b>kun</b>.</p>`, 1, /sen emri/],
    'kart-ac.html': [`${kunye}<a class="m-kart" href="/x"><span class="git">Aç ›</span></a>`, 1, /sen emri/],
    'kart-acin.html': [`${kunye}<a class="m-kart" href="/x"><span class="git">Açın ›</span></a>`, 0, /durdu 0$/m],
    'adres-yolu.html': [`${kunye}<p>https://ornek.invalid/gel/ ve /supervise/dokun</p>`, 0, /durdu 0$/m],
  };
  for (const [ad, [icerik, cikis, gerekce]] of Object.entries(ornek)) {
    const f = path.join(d, ad);
    fs.writeFileSync(f, icerik);
    const r = kos(f);
    assert.equal(r.status, cikis, `${ad}: çıkış ${cikis} beklenirdi: ${r.stdout}`);
    assert.match(r.stdout, gerekce, `${ad}: gerekçe: ${r.stdout}`);
  }
});

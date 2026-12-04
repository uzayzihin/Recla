import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import igDonus from '../ig-donus/ig-donus.js';
import { coz } from './app-yayin-rota.test.mjs';

const { igDonusHedefiKur, igDonusUygula } = igDonus;
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function sahteBelgeKur() {
  const elemanlar = {
    'ig-donus-durum': {
      textContent: '',
      ozellikler: new Map(),
      setAttribute(k, v) { this.ozellikler.set(k, String(v)); },
      removeAttribute(k) { this.ozellikler.delete(k); },
      getAttribute(k) { return this.ozellikler.get(k) ?? null; },
      hasAttribute(k) { return this.ozellikler.has(k); }
    },
    'ig-donus-bag': {
      textContent: 'Recla Uygulamasına Dön',
      ozellikler: new Map([['hidden', '']]),
      setAttribute(k, v) { this.ozellikler.set(k, String(v)); },
      removeAttribute(k) { this.ozellikler.delete(k); },
      getAttribute(k) { return this.ozellikler.get(k) ?? null; },
      hasAttribute(k) { return this.ozellikler.has(k); }
    }
  };
  return {
    elemanlar,
    getElementById(id) {
      return elemanlar[id] ?? null;
    }
  };
}

test('ig-donus: gecerli code ve state recla://ig-donus adresine aktarilir, fazla parametreler duser', () => {
  const hedef = igDonusHedefiKur(
    '?code=AQB_ornek_kod_123%23_&state=yuk123.imza456&redirect=https%3A%2F%2Fevil.example&next=%2F%2Fevil.example&utm_source=ig&fazla=1'
  );
  assert.equal(hedef, 'recla://ig-donus?code=AQB_ornek_kod_123&state=yuk123.imza456');

  const u = new URL(hedef);
  assert.equal(u.protocol, 'recla:');
  assert.equal(u.hostname, 'ig-donus');
  assert.deepEqual([...u.searchParams.keys()], ['code', 'state']);
  assert.equal(u.searchParams.get('code'), 'AQB_ornek_kod_123');
  assert.equal(u.searchParams.get('state'), 'yuk123.imza456');
});

test('ig-donus: acik yonlendirme denemeleri ve eksik/coklu/kontrol karakterli parametreler reddedilir', () => {
  const gecersizler = [
    '',
    '?',
    '?code=AQB123',
    '?state=imza123',
    '?code=&state=imza123',
    '?code=AQB123&state=',
    '?code=%23_&state=imza123',
    '?redirect=https://evil.example&url=javascript:alert(1)',
    '?code=AQB1&code=AQB2&state=imza123',
    '?code=AQB1&state=imza1&state=imza2',
    '?code=AQB%0A123&state=imza123',
    '?code=AQB%20123&state=imza123',
    '?code=AQB123&state=imza%0D%0A123'
  ];
  for (const s of gecersizler) {
    assert.equal(igDonusHedefiKur(s), null, `gecersiz sorgu reddedilmeli: ${s}`);
  }

  // Deger icinde URL benzeri metin gelse bile yalniz yuzde-kodlu code/state degeri kalir; hedef sema/sunucu degismez.
  const kodlanmis = igDonusHedefiKur('?code=https://evil.example/yol%3Fa%3D1&state=javascript:alert(1)&redirect=https://evil.example');
  assert.ok(kodlanmis !== null);
  assert.ok(kodlanmis.startsWith('recla://ig-donus?code='));
  const u = new URL(kodlanmis);
  assert.equal(u.protocol, 'recla:');
  assert.equal(u.hostname, 'ig-donus');
  assert.deepEqual([...u.searchParams.keys()], ['code', 'state']);
});

test('ig-donus: DOM uygulamasi gecerlide location.replace cagirir, gecersizde hicbir yonlendirme yapmaz', () => {
  const cagrilar = [];
  const belge1 = sahteBelgeKur();
  const sonuc1 = igDonusUygula(
    {
      location: {
        search: '?code=AQB999&state=durum.imza&next=https://evil.example',
        replace(adres) { cagrilar.push(adres); }
      }
    },
    belge1
  );
  assert.equal(sonuc1.yonlendirildi, true);
  assert.deepEqual(cagrilar, ['recla://ig-donus?code=AQB999&state=durum.imza']);
  assert.equal(belge1.elemanlar['ig-donus-bag'].getAttribute('href'), 'recla://ig-donus?code=AQB999&state=durum.imza');
  assert.equal(belge1.elemanlar['ig-donus-bag'].hasAttribute('hidden'), false);

  const cagrilar2 = [];
  const belge2 = sahteBelgeKur();
  const sonuc2 = igDonusUygula(
    {
      location: {
        search: '?redirect=https://evil.example',
        replace(adres) { cagrilar2.push(adres); }
      }
    },
    belge2
  );
  assert.equal(sonuc2.yonlendirildi, false);
  assert.deepEqual(cagrilar2, []);
  assert.equal(belge2.elemanlar['ig-donus-bag'].getAttribute('href'), null);
  assert.equal(belge2.elemanlar['ig-donus-bag'].hasAttribute('hidden'), true);
});

test('ig-donus: statik dosya, vercel.json basliklari ve yerel HTTP sunumu sozlesmeye uyar', async () => {
  const html = readFileSync(path.join(KOK, 'ig-donus/index.html'), 'utf8');
  const js = readFileSync(path.join(KOK, 'ig-donus/ig-donus.js'), 'utf8');
  const vercel = JSON.parse(readFileSync(path.join(KOK, 'vercel.json'), 'utf8'));
  const vercelIgnore = readFileSync(path.join(KOK, '.vercelignore'), 'utf8');

  assert.match(html, /<script src="\/ig-donus\/ig-donus\.js" defer><\/script>/);
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.doesNotMatch(html, /#FF0033/i);
  assert.equal(vercelIgnore.includes('ig-donus'), false, '/ig-donus .vercelignore icinde olmamali');

  const rotaSonucu = coz('/ig-donus', { vercel: JSON.stringify(vercel), dusen: new Set() });
  assert.equal(rotaSonucu.tur, 'dosya');
  assert.equal(rotaSonucu.yol, 'ig-donus/index.html');

  const baslikKurali = vercel.headers.find((h) => h.source === '/ig-donus');
  assert.ok(baslikKurali, 'vercel.json icinde /ig-donus baslik kurali olmali');
  const baslikHaritasi = Object.fromEntries(baslikKurali.headers.map((x) => [x.key, x.value]));
  assert.equal(baslikHaritasi['Cache-Control'], 'no-store');
  assert.equal(baslikHaritasi['Referrer-Policy'], 'no-referrer');
  assert.match(baslikHaritasi['X-Robots-Tag'], /noindex/);

  const sunucu = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/ig-donus' || u.pathname === '/ig-donus/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(html);
      return;
    }
    if (u.pathname === '/ig-donus/ig-donus.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(js);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => sunucu.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = sunucu.address();
    const yanit = await fetch(`http://127.0.0.1:${port}/ig-donus?code=AQB555&state=st.77&extra=drop`);
    assert.equal(yanit.status, 200);
    const govde = await yanit.text();
    assert.match(govde, /id="ig-donus-durum"/);
    const istekUrl = new URL(yanit.url);
    assert.equal(igDonusHedefiKur(istekUrl.search), 'recla://ig-donus?code=AQB555&state=st.77');
  } finally {
    await new Promise((resolve) => sunucu.close(resolve));
  }
});

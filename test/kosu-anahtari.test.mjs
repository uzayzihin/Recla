// Tek koşu tanımı · kur_ortak.kosu_anahtari (kosu_sayisi) + kur_log._grup (site · satış · kurulum gruplaması).
// Koşu (ağ yok, ölçüm kökü gerekmez): node --test test/kosu-anahtari.test.mjs
//
// Neden (#99 denetçisi, 28 Eyl 00:41): saatsiz gün damgası da damgaydı; "20260928-sef-denetci-pr97" · "…-pr98" · "…-pr99"
// tek koşuya iniyordu. Denetçide kayıt dizini 125 ↔ hüküm 150 ayrıştı (kayit_sayisi KatDurdu), bugünkü diskten basım durdu;
// site günlüğü 356 dizinden 271 koşu diyordu. Kural: saatli damga (YYYYMMDD-HHMM[SS]) aynı koşunun dizinlerini birleştirir
// (PR #47: bir koşu dört kanıt dizini yazabiliyor); saatsiz ya da damgasız dizin kendi başına bir koşudur.
// Kalıp kaynaktan okunur (kur_ortak.py'yi içe aktarmak diski ölçer); kırmızı örnek eski kalıptır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORTAK = readFileSync(path.join(KOK, 'tools/kur/kur_ortak.py'), 'utf8');
const LOG = readFileSync(path.join(KOK, 'tools/kur/kur_log.py'), 'utf8');

const govde = ORTAK.match(/def kosu_anahtari\(ad\):[\s\S]*?\n    m_ = re\.match\(r"([^"]+)", ad\)\n    return m_\.group\(0\) if m_ else ad\n/);
const pyKalip = (s) => new RegExp('^' + s.replace(/\\d/g, '[0-9]'));
const anahtar = (kalip) => (ad) => { const m = ad.match(kalip); return m ? m[0] : ad; };
const say = (f, adlar) => new Set(adlar.map(f)).size;
// Eski kural (a717ec4 öncesi): r"(\d{8}(?:-\d{4,6})?)(?=-|$)" · eşleşen damga, eşleşmeyen dizin tek tek.
const ESKI = (ad) => { const m = ad.match(/^([0-9]{8}(?:-[0-9]{4,6})?)(?=-|$)/); return m ? m[1] : ad; };

const ORNEK = [
  ['aynı gün, saatsiz, üç denetçi koşusu', ['20260928-sef-denetci-pr97', '20260928-sef-denetci-pr98', '20260928-sef-denetci-pr99'], 3],
  ['aynı saatli damga, iki kanıt dizini (PR #47)', ['20260922-163011-pr33', '20260922-163011-ipucu-1'], 1],
  ['saatli dört haneli damga', ['20260923-0930-a', '20260923-0930-b', '20260923-0931-a'], 2],
  ['saatsiz ve saatli karışık', ['20260927-geo-recla', '20260927-geo-system-builder-v1', '20260927-101500-x'], 3],
  ['damgasız dizin (müşteri bulma)', ['nis-pendik-klima', 'nis-kadikoy-dis'], 2],
];

test('kaynak: kosu_anahtari tanımı okunuyor ve kosu_sayisi onu kullanıyor', () => {
  assert.ok(govde, 'kur_ortak.kosu_anahtari bulunamadı (tanım değiştiyse test güncellenir)');
  assert.match(ORTAK, /def kosu_sayisi\(robot\):[\s\S]*?anahtar\.add\(kosu_anahtari\(d\.name\)\)/);
});

test('kaynak: kur_log üç gruplamanın üçü de _grup (kosu_anahtari) ile, ham damga anahtarı 0', () => {
  assert.equal((LOG.match(/gruplar\.setdefault\(_grup\(d, dm\), \[\]\)/g) || []).length, 3);
  assert.equal((LOG.match(/gruplar\.setdefault\(dm, \[\]\)/g) || []).length, 0);
  assert.match(LOG, /def _grup\(d, dm\):[\s\S]*?k = kosu_anahtari\(d\.name\)/);
});

for (const [ad, dizinler, bek] of ORNEK) {
  test(`yeşil: ${ad} → ${bek} koşu`, () => {
    assert.equal(say(anahtar(pyKalip(govde[1])), dizinler), bek);
  });
}

test('kırmızı: eski kalıp saatsiz gün damgalı üç koşuyu bire indirir (125 ≠ 150 hâli)', () => {
  assert.equal(say(ESKI, ORNEK[0][1]), 1);
  assert.notEqual(say(ESKI, ORNEK[0][1]), ORNEK[0][2]);
});

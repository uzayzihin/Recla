#!/usr/bin/env node
// =============================================================================
// AKIŞ ZİNCİRİ — teslim_bekcisi_sinama.py 35-37 için mail-bounce.json düğümlerini koşar ve Postgres
// düğümlerinin göndereceği parametreleri ($1..$n, SIRASIYLA) verir. Python bunları GERÇEK 0077
// fonksiyonlarına (akıştaki sorgu metniyle PREPARE edilmiş q_vault · q_olay) aynı sırayla geçirir.
// Neden: 24 Eyl bağımsız sınama G1 · F4 · G2 — SQL sınaması parametreleri kendisi yazıyordu; düğümdeki
// sıra (queryReplacement) hiçbir koşuya girmiyordu.
//
//   stdin : { "simdi_ms": 1700000000000, "env_sir": "whsec_…",   (yalnız sınamanın sahte sırrı)
//             "istekler": [ { "id", "ts", "imza", "govde_b64" }, … ] }
//   stdout: [ { "k1_ok", "k1_reason", "vault": [$1,$2,$3], "k2_ok", "k2_reason", "olay": [$1..$6] }, … ]
//
// Kapı 1 ve Olay parse düğümün kendi kodudur; Kapı 2 env yolundan koşar (Vault'un DB çıktısı Python'da,
// q_vault ile ayrıca karşılaştırılır). Ağ yok, dosya yazılmaz.
// =============================================================================
import fs from 'node:fs';
import { oku, kodKos, pgArgumanlar } from '../../test/n8n-taklit.mjs';

const KAPI1 = 'Kapı 1: başlık + ham gövde';
const KAPI2 = 'Kapı 2: imza doğrula';
const VAULT = 'İmza sırrı: Vault (beklenen imza)';
const PARSE = 'Olay parse (Resend)';
const OLAY = 'Olay kaydı (events)';

const girdi = JSON.parse(fs.readFileSync(0, 'utf8'));
const d = oku('mail-bounce.json');
const kod = (ad) => d.nodes.find((n) => n.name === ad).parameters.jsCode;

const cikti = [];
for (const r of girdi.istekler) {
  const govde = Buffer.from(r.govde_b64, 'base64').toString('utf8');
  const item = {
    json: { headers: { 'svix-id': r.id, 'svix-timestamp': r.ts, 'svix-signature': 'v1,' + r.imza }, body: JSON.parse(govde) },
    binary: { data: { data: r.govde_b64, mimeType: 'application/json' } },
  };
  const k1 = (await kodKos(kod(KAPI1), { $input: { first: () => item, all: () => [item] }, $json: item.json, Date: { now: () => girdi.simdi_ms } }))[0].json;
  const sonuc = { k1_ok: k1.ok === true, k1_reason: k1.reason || null, vault: null, k2_ok: false, k2_reason: null, olay: null };
  if (k1.ok) {
    sonuc.vault = [...pgArgumanlar(d, VAULT, 'resend_imza_beklenen', { $json: k1 }).dizi];
    const $ = (ad) => { if (ad !== KAPI1) throw new Error(`beklenmeyen $('${ad}')`); return { first: () => ({ json: k1 }) }; };
    const k2 = (await kodKos(kod(KAPI2), { $, $input: { first: () => ({ json: { beklenen: null } }) }, $env: { RESEND_WEBHOOK_SECRET: girdi.env_sir } }))[0].json;
    sonuc.k2_ok = k2.ok === true; sonuc.k2_reason = k2.reason || null;
    if (k2.ok) {
      const parse = (await kodKos(kod(PARSE), { $json: k2 }))[0].json;
      sonuc.olay = [...pgArgumanlar(d, OLAY, 'resend_olay_yaz', { $json: parse }).dizi];
    }
  }
  cikti.push(sonuc);
}
process.stdout.write(JSON.stringify(cikti));

// /owner/followup-now takip taslağı ↔ batch_leads kilit testi. Koşu (ağ yok, DB yok):
//   node --test supabase/functions/claude-proxy/takip-taslak.test.ts
// Kırık (APP-ROBOT-PLANI P9): followup-now ve scheduled/followup-scan batches + messages yazıyor, batch_leads
// yazmıyordu; gönderim döngüsü yalnız batch_leads'ten okur → onaydan sonra 0 gönderim.
// Ayrıca mesaj durumu 'pending' idi; message_status enum'unda yok → ekleme düşüyordu.
// Katmanlar:
//  1) enum: durum değeri göçlerdeki message_status kümesinde
//  2) modül: sahte DB (enum + birincil anahtar denetimli) ile taslak + bağ birlikte;
//     gönderim döngüsünün sorgusu (batch_leads → messages) kişiyi bulur; hata yolları
//  3) kaynak: index.ts iki takip bloğu (followup-now · followup-scan) modülü çağırır, doğrudan messages yazmaz,
//     'pending' yazmaz, gönderim çağırmaz, boş partiyi iptal eder
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const KOK = new URL("../../../", import.meta.url);
const kaynak = readFileSync(new URL("./index.ts", import.meta.url), "utf8");

// ── message_status enum'u göçlerden ─────────────────────────────────────────
function mesajDurumlari(): Set<string> {
  const dizin = new URL("supabase/migrations/", KOK);
  const k = new Set<string>();
  for (const f of readdirSync(dizin).filter((f) => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(new URL(f, dizin), "utf8");
    const tip = sql.match(/create type message_status as enum \(([^)]*)\)/);
    if (tip) for (const m of tip[1].matchAll(/'([^']+)'/g)) k.add(m[1]);
    for (const m of sql.matchAll(/alter type message_status add value(?: if not exists)? '([^']+)'/g)) k.add(m[1]);
    // 0027: do-bloğu dizisi
    const dizi = sql.match(/foreach v in array array\[([^\]]*)\][\s\S]*?typname = 'message_status'/);
    if (dizi) for (const m of dizi[1].matchAll(/'([^']+)'/g)) k.add(m[1]);
  }
  return k;
}

// ── sahte DB: supabase-js zinciri; enum + (batch_id, lead_id) birincil anahtar ──
function sahteDb(opt: { batchLeadsHata?: string; mesajHata?: string } = {}) {
  const durumlar = mesajDurumlari();
  const tablo: Record<string, any[]> = { messages: [], batch_leads: [], batches: [] };
  let sira = 0;
  const filtreli = (ad: string, f: [string, any][]) =>
    tablo[ad].filter((r) => f.every(([a, v]) => r[a] === v));
  const db = {
    tablo,
    from(ad: string) {
      const f: [string, any][] = [];
      const zincir: any = {
        insert(satir: any) {
          let hata: any = null;
          if (ad === "messages" && opt.mesajHata) {
            hata = { message: opt.mesajHata };
          } else if (ad === "messages" && !durumlar.has(satir.status)) {
            hata = { message: `invalid input value for enum message_status: "${satir.status}"` };
          } else if (ad === "batch_leads" && opt.batchLeadsHata) {
            hata = { message: opt.batchLeadsHata };
          } else if (ad === "batch_leads" &&
            tablo.batch_leads.some((r) => r.batch_id === satir.batch_id && r.lead_id === satir.lead_id)) {
            hata = { message: "duplicate key value violates unique constraint \"batch_leads_pkey\"" };
          } else {
            if (ad !== "batch_leads") satir = { id: `id-${++sira}`, ...satir }; // batch_leads: PK (batch_id, lead_id), id yok
            tablo[ad].push(satir);
          }
          const sonuc = { data: hata ? null : satir, error: hata };
          return {
            select: () => ({ single: async () => sonuc }),
            then: (r: any) => r({ data: null, error: hata }),
          };
        },
        update(deg: any) {
          return {
            eq(a: string, v: any) {
              for (const r of filtreli(ad, [[a, v]])) Object.assign(r, deg);
              return Promise.resolve({ error: null });
            },
          };
        },
        select() { return zincir; },
        eq(a: string, v: any) { f.push([a, v]); return zincir; },
        maybeSingle: async () => ({ data: filtreli(ad, f)[0] ?? null, error: null }),
        then: (r: any) => r({ data: filtreli(ad, f), error: null }),
      };
      return zincir;
    },
  };
  return db;
}

// Gönderim döngüsünün (index.ts dispatchEmail) kişi bulma sorgusu, birebir sıra:
// batch_leads.lead_id (batch_id) → messages (batch_id, lead_id, out) → sent/failed değilse gönderilir.
async function gonderilecekler(db: any, batchId: string) {
  const { data: links } = await db.from("batch_leads").select("lead_id").eq("batch_id", batchId);
  const out: string[] = [];
  for (const link of links || []) {
    const { data: msg } = await db.from("messages").select("id, content, status")
      .eq("batch_id", batchId).eq("lead_id", link.lead_id).eq("direction", "out").maybeSingle();
    if (msg && msg.status !== "sent" && msg.status !== "failed") out.push(link.lead_id);
  }
  return out;
}

const TASLAK = { ownerId: "o1", systemId: null, leadId: "l1", channelId: "c1", batchId: "b1",
  icerik: "Merhaba, geçen hafta gönderdiğim teklife dönmek istedim; uygun bir zaman var mı?" };

test("enum: takip durumu message_status kümesinde, 'pending' kümede yok", async () => {
  const { TAKIP_TASLAK_DURUMU } = await import("./takip-taslak.ts");
  const k = mesajDurumlari();
  assert.ok(k.has("drafted") && k.has("sent") && k.has("awaiting_approval"), `küme okunamadı: ${[...k]}`);
  assert.ok(k.has(TAKIP_TASLAK_DURUMU), TAKIP_TASLAK_DURUMU);
  assert.ok(!k.has("pending"), "pending enum'a eklenmişse bu test yeniden düşünülmeli");
});

test("modül: taslak + batch_leads birlikte yazılır, gönderim sorgusu kişiyi bulur", async () => {
  const { takipTaslagiYaz } = await import("./takip-taslak.ts");
  const db = sahteDb();
  const s = await takipTaslagiYaz(db, TASLAK);
  assert.deepEqual(s, { ok: true });
  assert.equal(db.tablo.messages.length, 1);
  assert.equal(db.tablo.messages[0].status, "drafted");
  assert.equal(db.tablo.messages[0].direction, "out");
  assert.deepEqual(db.tablo.batch_leads, [{ batch_id: "b1", lead_id: "l1" }]);
  assert.deepEqual(await gonderilecekler(db, "b1"), ["l1"]);
});

test("modül: gönderim yapmaz (kaynakta fetch/dispatch/sent yok)", () => {
  const m = readFileSync(new URL("./takip-taslak.ts", import.meta.url), "utf8")
    .replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/fetch\(|dispatch|status:\s*"sent"|gmail/i.test(m));
});

test("modül: mesaj eklenemezse bağ yazılmaz ve ok=false", async () => {
  const { takipTaslagiYaz } = await import("./takip-taslak.ts");
  const db = sahteDb({ mesajHata: "new row violates row-level security policy" });
  const s = await takipTaslagiYaz(db, TASLAK);
  assert.equal(s.ok, false);
  assert.match((s as any).hata, /^messages:/);
  assert.equal(db.tablo.batch_leads.length, 0);
  assert.deepEqual(await gonderilecekler(db, "b1"), []);
});

test("modül: aynı kişiye ikinci taslak → bağ PK'den düşer, ikinci taslak 'failed'", async () => {
  const { takipTaslagiYaz } = await import("./takip-taslak.ts");
  const db = sahteDb();
  // İkinci kez aynı kişi: mesaj yazılır, bağ birincil anahtardan düşer → mesaj 'failed'
  await takipTaslagiYaz(db, TASLAK);
  const s = await takipTaslagiYaz(db, TASLAK);
  assert.equal(s.ok, false);
  assert.match((s as any).hata, /batch_leads/);
  assert.equal(db.tablo.messages.length, 2);
  assert.equal(db.tablo.messages[1].status, "failed");
  assert.deepEqual(await gonderilecekler(db, "b1"), ["l1"], "bağlı ilk taslak gönderilebilir kalır");
});

test("modül: batch_leads hatası → taslak 'failed', gönderim sorgusu 0", async () => {
  const { takipTaslagiYaz } = await import("./takip-taslak.ts");
  const db = sahteDb({ batchLeadsHata: "permission denied for table batch_leads" });
  const s = await takipTaslagiYaz(db, TASLAK);
  assert.equal(s.ok, false);
  assert.equal(db.tablo.messages[0].status, "failed");
  assert.match(db.tablo.messages[0].error, /batch_leads/);
  assert.deepEqual(await gonderilecekler(db, "b1"), []);
});

// ── 3) index.ts takip blokları: followup-now (elle) + scheduled/followup-scan (cron) ──
const BLOKLAR: [string, string, string][] = [
  ["followup-now", 'segments[1] === "followup-now"', "/owner/wa-outbound-start"],
  ["followup-scan", 'segments[1] === "followup-scan"', "scanned_owners"],
];
function blok(bas: string, son: string): string {
  const b = kaynak.indexOf(bas);
  const e = kaynak.indexOf(son, b);
  assert.ok(b > 0 && e > b, `blok bulunamadı: ${bas}`);
  return kaynak.slice(b, e).replace(/^\s*\/\/.*$/gm, "");
}

for (const [ad, bas, son] of BLOKLAR) {
  test(`kaynak · ${ad}: taslağı modülle yazar (batch_leads bağı), 'pending' yok`, () => {
    const b = blok(bas, son);
    assert.ok(/takipTaslagiYaz\(admin,/.test(b), "takipTaslagiYaz çağrısı yok");
    assert.ok(!/from\("messages"\)\.insert/.test(b), "messages doğrudan yazılıyor (bağsız taslak)");
    assert.ok(!/status:\s*"pending"/.test(b), "'pending' enum'da yok");
    assert.ok(/if \(yazim\.ok\) drafts\+\+/.test(b), "sayaç yalnız başarılı yazımda artmalı");
  });

  test(`kaynak · ${ad}: gönderim yapmaz, parti onay bekler, boş parti iptal`, () => {
    const b = blok(bas, son);
    assert.ok(!/dispatchEmail|dispatchWhatsApp|sendGmail|\/send\b/.test(b), "takip yolu gönderim çağırıyor");
    assert.ok(/status: "awaiting_approval"/.test(b));
    assert.ok(/drafts === 0[\s\S]{0,120}status: "cancelled"/.test(b), "boş parti iptal edilmiyor");
  });
}

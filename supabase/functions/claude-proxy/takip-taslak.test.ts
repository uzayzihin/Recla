// /owner/followup-now takip taslağı ↔ batch_leads kilit testi. Koşu (ağ yok, DB yok):
//   node --test supabase/functions/claude-proxy/takip-taslak.test.ts
// Kırık (APP-ROBOT-PLANI P9): followup-now ve scheduled/followup-scan batches + messages yazıyor, batch_leads
// yazmıyordu; gönderim döngüsü yalnız batch_leads'ten okur → onaydan sonra 0 gönderim.
// Ayrıca mesaj durumu 'pending' idi; message_status enum'unda yok → ekleme düşüyordu.
// Katmanlar:
//  1) enum: durum değeri göçlerdeki message_status kümesinde
//  2) modül: sahte DB (enum + birincil anahtar denetimli) ile taslak + bağ birlikte;
//     gönderim döngüsünün sorgusu (batch_leads → messages) kişiyi bulur; hata yolları
//  2b) yığılma: iki gerçek takip döngüsü index.ts'ten kesilir, aynı kişilerle onaysız 4 kez
//      tetiklenir → kişi başı bekleyen taslak 1 (denetçi #137 ✗: scan 4 · now 2)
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
      const kume: [string, any[]][] = [];
      let sayim = false;
      const sec = () => filtreli(ad, f).filter((r) => kume.every(([a, v]) => v.includes(r[a])));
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
        select(_s?: string, o?: { count?: string; head?: boolean }) { if (o?.head) sayim = true; return zincir; },
        eq(a: string, v: any) { f.push([a, v]); return zincir; },
        in(a: string, v: any[]) { kume.push([a, v]); return zincir; },
        maybeSingle: async () => ({ data: sec()[0] ?? null, error: null }),
        then: (r: any) => r(sayim ? { count: sec().length, error: null } : { data: sec(), error: null }),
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

test("kapı: bekleyen giden ileti varsa yazılmaz, yoksa ve sınır altındaysa yazılır", async () => {
  const { takipYazilabilirMi } = await import("./takip-taslak.ts");
  const db = sahteDb();
  assert.deepEqual(await takipYazilabilirMi(db, "l1", 2), { ok: true });
  for (const durum of ["drafted", "queued", "awaiting_approval"]) {
    db.tablo.messages.length = 0;
    db.tablo.messages.push({ id: "m", lead_id: "l1", direction: "out", status: durum });
    assert.deepEqual(await takipYazilabilirMi(db, "l1", 2), { ok: false, neden: "bekleyen" }, durum);
  }
  db.tablo.messages.length = 0;
  db.tablo.messages.push({ id: "g", lead_id: "l1", direction: "in", status: "received" });
  db.tablo.messages.push({ id: "x", lead_id: "l2", direction: "out", status: "drafted" });
  assert.deepEqual(await takipYazilabilirMi(db, "l1", 2), { ok: true }, "gelen ileti ve başka kişi sayılmaz");
});

test("kapı: kişi başı sınır (+1 açılış) dolunca yazılmaz", async () => {
  const { takipYazilabilirMi } = await import("./takip-taslak.ts");
  const db = sahteDb();
  for (let i = 0; i < 2; i++) db.tablo.messages.push({ id: `s${i}`, lead_id: "l1", direction: "out", status: "sent" });
  assert.deepEqual(await takipYazilabilirMi(db, "l1", 2), { ok: true }, "açılış + 1 takip gönderildi, sınır 2");
  db.tablo.messages.push({ id: "s2", lead_id: "l1", direction: "out", status: "sent" });
  assert.deepEqual(await takipYazilabilirMi(db, "l1", 2), { ok: false, neden: "sinir" });
});

test("kapı: sorgu hatasında yazılmaz (kapalı başarısız)", async () => {
  const { takipYazilabilirMi } = await import("./takip-taslak.ts");
  const hatali = { from: () => { const z: any = { select: () => z, eq: () => z, in: () => z,
    then: (r: any) => r({ count: null, error: { message: "bağlantı yok" } }) }; return z; } };
  const s = await takipYazilabilirMi(hatali, "l1", 2);
  assert.equal(s.ok, false);
  assert.equal((s as any).neden, "hata");
});

// ── 2b) yığılma: gerçek döngü, onaysız 4 tetik ──────────────────────────────
import { stripTypeScriptTypes } from "node:module";
function dongu(blokBasi: string): string {
  const b = kaynak.slice(kaynak.indexOf(blokBasi));
  const bas = b.search(/for \(const l of stale/);
  let i = b.indexOf("{", bas), der = 0, son = -1;
  for (; i < b.length; i++) { if (b[i] === "{") der++; else if (b[i] === "}" && --der === 0) { son = i + 1; break; } }
  assert.ok(bas > 0 && son > bas, `döngü bulunamadı: ${blokBasi}`);
  return stripTypeScriptTypes(b.slice(bas, son));
}
const ADLAR = ["admin", "o", "stale", "staleDays", "maxPerLead", "ownerSettings", "emailChan", "batch", "sysIdNow", "sysIdSched",
  "GEMINI_API_KEY", "GEMINI_MODEL_FAST", "ownerGeminiKey", "geminiGenerate", "isSandbox", "SANDBOX_MOCK_REPLY",
  "anthropicKapi", "MODEL_LIGHT", "takipTaslagiYaz", "takipYazilabilirMi"];
async function dortTetik(blokBasi: string) {
  const mod = await import("./takip-taslak.ts");
  const kod = dongu(blokBasi);
  const kos = new Function(...ADLAR, `return (async () => {
    let drafts = 0, skippedMax = 0, skippedPending = 0; const yazimHatasi = [];
    const scanMaxPerLead = ownerSettings.followup_max_per_lead ?? 2;
    ${kod}
    return { drafts, skippedMax, skippedPending, yazimHatasi };
  })();`);
  const db = sahteDb();
  const stale = [{ id: "L1", business_name: "Aday Kafe" }, { id: "L2", business_name: "Aday Fırın" }];
  // Açılış mesajları gönderilmiş (lead 'reached'), takip yok.
  for (const l of stale) db.tablo.messages.push({ id: `ac-${l.id}`, lead_id: l.id, direction: "out", status: "sent", batch_id: "b0" });
  const tur: any[] = [];
  for (let t = 1; t <= 4; t++) {
    tur.push(await kos(db, { id: "o1", settings: {} }, stale, 3, 2, {}, { id: "c1" }, { id: `b${t}` }, null, null,
      "sahte", "model", () => null,
      async () => ({ text: "Merhaba, geçen hafta gönderdiğim teklife dönmek istedim; uygun bir zaman var mı?" }),
      () => false, "", () => null, "model", mod.takipTaslagiYaz, mod.takipYazilabilirMi));
  }
  const bekleyen = (id: string) => db.tablo.messages.filter((m) => m.lead_id === id && m.status === "drafted").length;
  return { L1: bekleyen("L1"), L2: bekleyen("L2"), tur, db };
}

for (const [ad, bas] of [["followup-scan", 'segments[1] === "followup-scan"'], ["followup-now", 'segments[1] === "followup-now"']]) {
  test(`yığılma · ${ad}: aynı kişilerle onaysız 4 tetik → kişi başı 1 bekleyen taslak, gönderilen 0`, async () => {
    const r = await dortTetik(bas);
    assert.equal(r.L1, 1, `L1 bekleyen taslak ${r.L1}`);
    assert.equal(r.L2, 1, `L2 bekleyen taslak ${r.L2}`);
    assert.deepEqual(r.tur.map((x) => x.drafts), [2, 0, 0, 0]);
    assert.deepEqual(r.tur.slice(1).map((x) => x.skippedPending), [2, 2, 2]);
    assert.equal(r.db.tablo.messages.filter((m) => m.status === "sent").length, 2, "yalnız iki açılış mesajı");
    assert.equal(r.db.tablo.batch_leads.length, 2);
  });
}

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
    assert.ok(/takipYazilabilirMi\(admin, l\.id,/.test(b), "yığılma kapısı (takipYazilabilirMi) yok");
  });

  test(`kaynak · ${ad}: gönderim yapmaz, parti onay bekler, boş parti iptal`, () => {
    const b = blok(bas, son);
    assert.ok(!/dispatchEmail|dispatchWhatsApp|sendGmail|\/send\b/.test(b), "takip yolu gönderim çağırıyor");
    assert.ok(/status: "awaiting_approval"/.test(b));
    assert.ok(/drafts === 0[\s\S]{0,120}status: "cancelled"/.test(b), "boş parti iptal edilmiyor");
  });
}

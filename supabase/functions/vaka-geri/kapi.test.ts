import { adimTemizle, anahtarlar, kokenIzinli, ozet, sesTuru, yetkili } from "./kapi.ts";
const ok = (k: boolean, m: string) => { if (!k) throw new Error(m); };

Deno.test("anahtar: doğru vaka + doğru anahtar → evet; geri kalan her şey hayır", async () => {
  const anahtar = "A".repeat(32);
  const t = anahtarlar(JSON.stringify({ elifyatirim: await ozet(anahtar) }));
  ok(await yetkili("elifyatirim", anahtar, t), "doğru anahtar reddedildi");
  ok(!(await yetkili("elifyatirim", "B".repeat(32), t)), "yanlış anahtar geçti");
  ok(!(await yetkili("bekirzade", anahtar, t)), "başka vaka geçti");
  ok(!(await yetkili("elifyatirim", "kisa", t)), "kısa anahtar geçti");
  ok(!(await yetkili("../x", anahtar, t)), "yol karakterli vaka geçti");
  ok(!(await yetkili("elifyatirim", anahtar, anahtarlar("bozuk"))), "bozuk ortam açık başarısız oldu");
  ok(!(await yetkili("elifyatirim", anahtar, anahtarlar(undefined))), "ortam yokken geçti");
});

Deno.test("ses türü: yalnız webm/mp4/ogg", () => {
  ok(sesTuru("audio/webm;codecs=opus") === "webm", "webm");
  ok(sesTuru("audio/mp4") === "mp4", "mp4 (iPhone Safari)");
  ok(sesTuru("text/html") === null, "html geçti");
  ok(sesTuru(null) === null, "boş geçti");
});

Deno.test("adım metni: kırpılır, denetim karakteri atılır, boş → null", () => {
  ok(adimTemizle("  a\u0007b ") === "a b", "temizlenmedi");
  ok((adimTemizle("x".repeat(500)) ?? "").length === 300, "kırpılmadı");
  ok(adimTemizle("   ") === null && adimTemizle(5) === null, "boş/sayı geçti");
});

Deno.test("köken: yalnız izinli liste", () => {
  ok(kokenIzinli("https://recla.app", ["https://recla.app"]), "recla.app reddedildi");
  ok(!kokenIzinli("https://evil.example", ["https://recla.app"]), "yabancı köken geçti");
  ok(!kokenIzinli(null, ["https://recla.app"]), "kökensiz geçti");
});

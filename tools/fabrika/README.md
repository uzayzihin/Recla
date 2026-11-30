# Fabrika kapıları

Kayıtlar: recla-bilinc #766 (K5 para ve jeton) · #652 (K-SİS-11 bütçe) · #763 (K2 teslim) · #761 (K0 genel kural kapısı). Alfa öncelik tablosunun 21. satırı.

Kural metin olarak kalırsa kapı sayılmaz (#761). Bu klasör dört kuralı koda çevirir. Her kapının bir sınaması var: `test/fabrika-kapilari.test.mjs`, deneme ihlali RET almalı.

| Kapı | KAPI | SINAMA | Ne durdurur |
|---|---|---|---|
| G1 para, ücretli uç, kapatma anahtarı | `tools/fabrika/kanca.py` | `test/fabrika-kapilari.test.mjs` | Ücretli API adresi ya da anahtar kullanımı, tarayıcıda deneme, abonelik ya da satın alma, ücretli üretim aracı. Bunlar The Reader'ın izin satırı olmadan çalışmaz. Bayrak varken bütün yazan araçlar durur. |
| G2 jeton ve bütçe | `tools/fabrika/jeton.py` | `test/fabrika-kapilari.test.mjs` | Tavanı aşan plan yazılmaz. Tavanı aşan loop kapatma anahtarını yazar. Tavan yoksa kapı GEÇ demez. |
| G3 teslim | `tools/fabrika/teslim.py` | `test/fabrika-kapilari.test.mjs` | ████ varken «bitti» ya da «gönder» sunumu, diskle tutmayan ders alıntısı, dayanaksız kapanış. |
| G4 kapı sayacı | `tools/fabrika/kapi_say.py` | `test/fabrika-kapilari.test.mjs` | `KAPI:` satırı olmayan kalıcı görev kaydı açılamaz. Sayaç kapısız kayıtları listeler. |

## Dayanak

Kaynak İzi (`kaynak_izi_sor.py --kampus AA`) dört sorguda da çıkış 0 verdi (23 Kas). Ham dosyada yeniden doğrulandı.

- AA · 01M3RZCY AI Graph Engineering · `01-EKRAN.md:755-756` «Hard limits on spend, API usage, system access»
- aynı · `01-EKRAN.md:759-760` «Kill switch - pause or shut down the entire swarm, instantly»
- aynı · `00-ALTYAZI-yerel.vtt:2647-2650` «You can set hard limits on spend, meaning on tokens or money, API usage»
- aynı · `00-ALTYAZI-yerel.vtt:2752` «That kill switch must be easily accessible for you, for the admin, not for anyone.»
- aynı · `01-EKRAN.md:761-762` «Verification, security, compliance and approval gates stop being optional. They become part of the product itself.»
- AA · WeGOs99b Outreach #1 Email X · `00-ALTYAZI-en.vtt:609` «If any checks fail, fix it before you send.»
- AA · 01M3RZTJ AI Agent Skills · `kareler-ocr.jsonl:330` «A LOOP WITHOUT PROCEDURES REINVENTS ITS METHOD EVERY RUN»
- AA · How-to Run A Website Security Check · `00-ALTYAZI-yerel.vtt:1885` «cap the usage of that api key»
- The Reader: «Para çıkışı yok, önce MONEY IN». Bu yüzden K0 Recla için dış $ tavanı 0.

Ders kapsamıyor (bizim ekimiz): ücretli uç listesi, dosya yolları, izin satırı alanları, çıkış kodları, jeton ≈ karakter/4 tahmini.

## Yollar

- Kapatma anahtarı: `~/.config/recla-orkestra/beaver-DUR`. Beaver köprüsüyle aynı bayraktır, tek kırmızı düğme. Ajan bayrağı açabilir, kaldıramaz.
- Bütçe izni: `~/.config/recla-orkestra/butce-izin.jsonl`. Bu dosyaya yalnız insan yazar. Satır biçimi:
  `{"desen":"api.openai.com","soz":"<The Reader birebir>","kayit_url":"https://github.com/uzayzihin/recla-bilinc/issues/N#issuecomment-M","tavan_usd":0.10,"bitis":"2026-11-24T00:00:00+03:00"}`
  Bir satır bile bozuksa bütün izinler geçersiz sayılır (fail-closed).
- Tavanlar: `tools/fabrika/butce.json`. `null` değeri ████ demektir, ölçülmemiştir.

## Kurulum (kurulmadı: kullanıcı adımıdır)

Kanca kurmak kalıcı bir yapılandırma değişikliğidir. The Reader'ın ayrı sözüyle, her hesap kendi `~/.claude/settings.json` dosyasına yazar. Kurulduktan sonra ajan bu dosyayı değiştiremez (G1b).

```json
{
  "hooks": {
    "PreToolUse": [{ "matcher": "*", "hooks": [{ "type": "command", "command": "python3 -I <depo>/tools/fabrika/kanca.py" }] }],
    "SessionStart": [{ "hooks": [{ "type": "command", "command": "python3 -I <depo>/tools/fabrika/kapi_say.py --kisa || true" }] }]
  }
}
```

Elle sınama: `node --test test/fabrika-kapilari.test.mjs`.

// GEO System Builder · ChatGPT (girişsiz, web araması açık) çok turlu sohbet yakalayıcı · sürüm 1 (28 Eyl 2026)
// Yerleşik tarayıcıda sohbet sayfasında çalışır; oturum açmaz, form doldurmaz, engel (CAPTCHA/Cloudflare/kota) ÇÖZMEZ.
//   await window.__gsbYakala()            → {durum:'cevap'|'bekliyor'|'engel', engel, oturum, turlar[], ...}
//   await window.__gsbKaydet(yol, port)   → son yakalamayı 127.0.0.1 kayıt sunucusuna gezinmeyle gönderir (sayfa ayrılır)
// DOM (28 Eyl 00:47 ölçüldü): tur = li[data-message-role=user|assistant] · bitti = data-message-complete özniteliği ·
//   kaynak = button[data-assistant-sources-payload] (JSON: [{title,url,...}]) · varlık = kaynaksız düğme (ChatGPT'nin işaretlediği ad).
// Engel kalıpları motor-kapisi.mjs ENGEL_KALIPLARI ile birebir (test: aynı külliyatta aynı sonuç).
window.__gsbENGEL = [
  ['captcha', 'url', /\/sorry\/|google\.com\/sorry/],
  ['captcha', 'metin', /unusual traffic|olağan dışı bir trafik|sistemlerimiz.{0,40}trafik/i],
  ['captcha', 'metin', /recaptcha|I'm not a robot|Ben robot değilim/i],
  ['cloudflare', 'ikisi', /Verify you are human|Just a moment\.\.\.|challenges\.cloudflare/i],
  ['dogrulama', 'metin', /An error occurred during verification/i],
  ['kota', 'metin', /Sign up and repeat your request|Kaydolun ve isteğinizi tekrar edin|You've reached our limit|too many requests|limitine ulaştınız/i],
];
window.__gsbEngel = (url, metin) => {
  for (const [tur, alan, re] of window.__gsbENGEL) if (re.test(alan === 'url' ? url : alan === 'metin' ? metin : metin + ' ' + url)) return tur;
  return null;
};
// Engel bildirimi adresi (kayıt sunucusu istekIsle('/engel') ile işler; test bu adresi sunucu işleyicisine verir).
window.__gsbEngelAdresi = (port, tur, url) => `http://127.0.0.1:${port}/engel?motor=chatgpt&tur=${encodeURIComponent(tur)}&url=${encodeURIComponent(String(url).slice(0, 100))}`;
window.__gsbYakala = async () => {
  const t = document.body.innerText;
  const engel = document.querySelector('iframe[src*="challenges.cloudflare"], iframe[src*="captcha"], #challenge-form') ? 'cloudflare' : window.__gsbEngel(location.href, t);
  if (engel) return { hazir: true, durum: 'engel', engel, url: location.href };
  const m = location.pathname.match(/^\/(?:c|uc)\/([0-9a-f-]{8,})/);
  const lis = [...document.querySelectorAll('li[data-message-role]')];
  const akiyor = !!document.querySelector('button[data-testid="stop-button"], button[aria-label*="Stop streaming"], button[aria-label="Stop"]');
  const turlar = lis.map((li) => {
    const rol = li.getAttribute('data-message-role');
    const kb = [...li.querySelectorAll('button[data-assistant-sources-payload]')];
    const kaynaklar = [];
    for (const b of kb) {
      try { for (const k of JSON.parse(b.getAttribute('data-assistant-sources-payload'))) if (k && k.url) kaynaklar.push({ baslik: k.title || '', url: k.url.replace(/[?&]utm_source=chatgpt\.com/, '').replace(/\?$/, '') }); } catch (e) { /* bozuk yük: sayılmaz */ }
    }
    const tekil = [...new Map(kaynaklar.map((k) => [k.url, k])).values()];
    // aynı yükü taşıyan iki düğme türü: satır içi AD (aria yok, tek satır: "AIVA Agency") metinde kalır ve varlık sayılır;
    // alıntı çipi (aria var ya da çok satır: "A\nAIVA Agency\n+1") ve alttaki "Sources" düğmesi metinden gizlenir.
    const cip = (b) => !!b.getAttribute('aria-label') || b.innerText.includes('\n');
    const varliklar = kb.filter((b) => !cip(b)).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter((s) => s && s.length <= 80);
    const gizle = [...kb.filter(cip), ...li.querySelectorAll('h4, h5, h6')];
    const eski = gizle.map((e) => e.style.display);
    gizle.forEach((e) => { e.style.display = 'none'; });
    let metin = li.innerText.replace(/\r/g, '');
    gizle.forEach((e, i) => { e.style.display = eski[i]; });
    metin = metin.split('\n').filter((s) => !/^(Sources|Kaynaklar|Copy response|Copy table|Share|[A-Z]|\+\d+)$/.test(s.trim())).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return { rol, id: li.id || null, tamam: rol === 'user' || li.hasAttribute('data-message-complete'), metin, kaynaklar: tekil, varliklar: [...new Set(varliklar)] };
  });
  const bitti = turlar.length > 0 && !akiyor && turlar.every((x) => x.tamam) && turlar.at(-1).rol === 'assistant';
  const kayit = { motor: 'chatgpt', yontem: 'chatgpt.com girişsiz · web araması · yerleşik tarayıcı', url: location.href, oturum: m ? m[1] : null,
    zaman: new Date().toISOString(), turlar };
  const json = JSON.stringify(kayit);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json));
  const sha256 = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  window.__gsbSon = { json, sha256 };
  return { hazir: bitti, durum: bitti ? 'cevap' : 'bekliyor', oturum: kayit.oturum, tur: turlar.length, sha256,
    ozet: turlar.map((x) => ({ rol: x.rol, uzunluk: x.metin.length, kaynak: x.kaynaklar.length, varlik: x.varliklar.length })) };
};
window.__gsbKaydet = (yol, port = 8792) => {
  const { json, sha256 } = window.__gsbSon || {};
  if (!json) return 'önce __gsbYakala';
  const b = new TextEncoder().encode(json);
  let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  const b64 = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  location.href = `http://127.0.0.1:${port}/kaydet?yol=${encodeURIComponent(yol)}&sha=${sha256}&b64=${b64}`;
  return 'gönderildi ' + sha256.slice(0, 12);
};
// Yazma kutusu: dar panelde textarea#mobile-composer-prompt (28 Eyl ölçüldü). Panel gizliyken klavye aracı çalışmıyor
// ("page is not compositing frames"), bu yüzden metin React'in yerel değer atayıcısıyla yazılır ve gönder düğmesine basılır.
window.__gsbSor = async (metin) => {
  const e = document.querySelector('#mobile-composer-prompt, #prompt-textarea, textarea[placeholder="Ask ChatGPT"]');
  if (!e) return 'kutu yok';
  e.focus();
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(e, metin);
  e.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((x) => setTimeout(x, 600));
  const b = [...document.querySelectorAll('button')].find((x) => /^(Send message|Send prompt|Mesaj gönder)$/i.test(x.getAttribute('aria-label') || '') || x.getAttribute('data-testid') === 'send-button');
  if (!b) return 'gönder düğmesi yok';
  if (b.disabled) return 'gönder kapalı';
  b.click();
  return 'gönderildi';
};
// Cevap bitene dek (en çok ~36 sn) yoklar; özet + takip sorusu için son cevabın ilk varlığı döner. Engel görülürse hemen döner.
window.__gsbBekle = async () => {
  let r;
  for (let i = 0; i < 9; i++) { r = await window.__gsbYakala(); if (r.hazir || r.durum === 'engel') break; await new Promise((x) => setTimeout(x, 4000)); }
  let ilk = null;
  if (window.__gsbSon && r.durum !== 'engel') { const s = JSON.parse(window.__gsbSon.json).turlar.filter((x) => x.rol === 'assistant').at(-1); ilk = s ? (s.varliklar[0] || null) : null; }
  return { durum: r.durum, engel: r.engel || null, tur: r.tur, oturum: r.oturum, son: r.ozet ? r.ozet.at(-1) : null, ilk };
};
// Tek soru zinciri sayfa içinde kendi yürür (javascript aracı 45 sn'de keser): soru → T1 → T2 → T3 → kayıt sunucusuna gönder.
// Takip metinleri takip.mjs TAKIP ile birebir aynı olmalı; takip.ayniOturum() kayıttaki kullanıcı turlarını plana karşı sınar.
// Mesajlar arası en az 10 sn (dakikada ≤ 6 mesaj). Engel görülürse zincir durur, kayıt YAPILMAZ, __gsbDurum.son = 'engel:<tür>'.
window.__gsbTAKIP = {
  tr: ['Bu cevaptaki şirketleri, araçları ve kaynakları neye göre seçtin? Seçerken ve sıralarken kullandığın kriterler tam olarak neler?',
    (i) => i ? `${i} neden ilk sırada? Onu diğerlerinin önüne koyan somut sebep neydi?` : 'İlk önerdiğin şey neden ilk sırada? Onu diğerlerinin önüne koyan somut sebep neydi?',
    'Bir şirketin böyle bir cevapta yer alması için ne yapması ya da ne yayınlaması gerekir? Bir şirketi önermeden önce hangi kaynaklara ve sinyallere bakıyorsun?'],
  en: ['How did you choose the companies, tools and sources in this answer? What exact criteria did you use to select them and to decide their order?',
    (i) => i ? `Why did you put ${i} first? What specifically about it made you list it above the others?` : 'Why did you put your first recommendation first? What specifically made you list it above the others?',
    'What would a company need to do or publish to be included in an answer like this? Which sources and signals do you check before you recommend a company?'],
};
window.__gsbKos = (q, dil, soru, port = 8792) => {
  const D = window.__gsbDurum = { q, adim: 0, son: 'koşuyor', olay: [] };
  const uyu = (ms) => new Promise((x) => setTimeout(x, ms));
  const tur = async (metin) => {
    const s = await window.__gsbSor(metin);
    if (s !== 'gönderildi') return { durum: 'hata', hata: s };
    await uyu(10000);
    let r; for (let i = 0; i < 40; i++) { r = await window.__gsbYakala(); if (r.hazir || r.durum === 'engel') break; await uyu(3000); }
    return r;
  };
  (async () => {
    try {
      const T = window.__gsbTAKIP[dil] || window.__gsbTAKIP.en;
      const metinler = [soru];
      for (let a = 0; a < 4; a++) {
        if (a === 2) { const k = JSON.parse(window.__gsbSon.json); metinler.push(T[1](k.turlar.filter((x) => x.rol === 'assistant')[0].varliklar[0] || null)); }
        else if (a > 0) metinler.push(T[a === 1 ? 0 : 2]);
        const r = await tur(metinler[a]);
        D.adim = a + 1; D.olay.push({ a, durum: r.durum, engel: r.engel || null, tur: r.tur, son: r.ozet ? r.ozet.at(-1) : null });
        if (r.durum === 'engel') { D.son = 'engel:' + r.engel; location.href = window.__gsbEngelAdresi(port, r.engel, location.href); return; }
        if (!r.hazir) {
          const e = await window.__gsbYakala();
          if (e.durum === 'engel') { D.son = 'engel:' + e.engel; location.href = window.__gsbEngelAdresi(port, e.engel, location.href); return; }
          D.son = 'yarım:' + (r.hata || r.durum); return;
        }
      }
      await window.__gsbYakala();
      D.son = 'kaydediliyor';
      window.__gsbKaydet(`chatgpt/${q}.json`, port);
    } catch (e) { D.son = 'hata: ' + e.message; }
  })();
  return 'başladı ' + q;
};
'gsb chatgpt yakalayici v1 hazır';

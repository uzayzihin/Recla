// KİKS §EE2: ders kaynak kimlikleri (8 harflik kısa · 26 harflik uzun) kamu metninden kalkar; /robots ve /sahne/fabrika görünür
// dizgelerinde 0. Kaynak İzi etiketi ve okunur kaynak adı kalır; kimlik yalnız iç kayıtta durur (READER-CORE: iş ortağı çekirdeğin içini
// görmez · §DN1). Tanım /app kabuk süzgeciyle (test/app-kabuk-suzgec.test.mjs, PR #203) ve tools/kur/gizlilik.py KIMLIK ile aynı.
// Kırmızı örnek: "XWobK9US" görünür dizgede → RET · WhatsApp / LinkedIn / kod adlarında yanlış alarm 0.
//   node --test test/robots-kaynak-kimligi.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const RAKAMSIZ = JSON.parse(oku('tools/kur/gizlilik-rakamsiz-kimlik.json'));
const KIMLIK = new RegExp('(?<![\\w$#/.\\\\-])(?:(?=[A-Za-z0-9]{8}(?![\\w$-]))(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*\\d)[A-Za-z0-9]{8}|' + RAKAMSIZ.join('|') + '|[0-9A-Z]{26})(?![\\w$-])', 'g');
const kimlikKodMu = (h, a, b) => /(?:const|let|var|function|class)\s+$|\.$|[!=]==?\s*['"`]$|animation(?:-name)?:\s*$/.test(h.slice(Math.max(0, a - 16), a)) || /^\s*(?:\(|=(?!=)|\.|:)/.test(h.slice(b, b + 3));
// görünür olmayan: stil · JSON-LD · yorumlar · keywords meta · sınıf adları · dosya yolları (/app süzgeciyle aynı) · logo yazısı (gizlilik.MUAF)
const GIZLI = [/<style[^>]*>[\s\S]*?<\/style>/g, /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, /\/\*[\s\S]*?\*\//g, /<!--[\s\S]*?-->/g,
  /<meta name="keywords"[^>]*>/g, /class(?:Name)?="[^"]*"/g, /(?:src|href|srcset|srcSet)="[^"]*"/g, /fetch\("[^"]*"/g, />KPnYjr42<\/text>/g];

function gorunurAralik(h) {
  const maske = new Uint8Array(h.length);
  for (const rx of GIZLI) for (const m of h.matchAll(rx)) maske.fill(1, m.index, m.index + m[0].length);
  return maske;
}
export function kimlikIz(h) {
  const maske = gorunurAralik(h), s = [];
  for (const m of h.matchAll(KIMLIK)) {
    const a = m.index, b = a + m[0].length;
    if (!maske[a] && !kimlikKodMu(h, a, b)) s.push(`${m[0]} · ${h.slice(Math.max(0, a - 30), b + 20).replace(/\s+/g, ' ')}`);
  }
  return s;
}

// yayına giden /robots sayfaları (robots/**.html) + KA22 eski kök sayfa + /sahne/fabrika (HTML + kamu JSON)
function html(d) {
  const out = [];
  for (const x of readdirSync(path.join(KOK, d))) {
    const p = path.join(d, x);
    if (statSync(path.join(KOK, p)).isDirectory()) out.push(...html(p));
    else if (x.endsWith('.html')) out.push(p);
  }
  return out;
}
export const SAYFALAR = [...html('robots'), '_arsiv/old/robots.html', 'kaynak-izi/index.html', 'sahne/fabrika/index.html',
  'assets/sahne-fabrika/hat.json', 'assets/sahne-fabrika/fabrika-kart.json'].filter((f) => existsSync(path.join(KOK, f)));

test('EE2 · /robots · /kaynak-izi · /sahne/fabrika görünür dizgelerinde ders kaynak kimliği 0 (KİKS §EI1)', () => {
  const kalan = Object.fromEntries(SAYFALAR.map((f) => [f, kimlikIz(oku(f))]).filter(([, v]) => v.length).map(([f, v]) => [f, `${v.length} · ${v[0]}`]));
  assert.deepEqual(kalan, {});
});

test('EE2 kırmızı: "XWobK9US" görünür dizgede RET; WhatsApp / LinkedIn / kod adları yanlış alarm 0', () => {
  const h = oku('robots/index.html'), ek = (x) => kimlikIz(h.replace('</main>', `<p>${x}</p></main>`)).length;
  assert.ok(h.includes('</main>'));
  assert.equal(ek('Kaynak İzi'), 0);
  for (const x of ['XWobK9US', 'iycsZcQC', 'gw3Zs3Zn', 'Kaynak İzi <code>XWobK9US</code>', '01M3Q6YPVGABCDEFGHJKMNPQRS']) assert.ok(ek(x) >= 1, `${x} yakalanmadı`);
  for (const x of ['WhatsApp', 'LinkedIn', 'Strategic', 'YouTube', 'ChatGPT']) assert.equal(ek(x), 0, `${x} yanlış alarm`);
  assert.equal(kimlikIz('<script>const b64uBayt = 1; x.v2rNabiz(); f = {gw3Zs3Zn: 1}; if (n === \'v2rNabiz\') g()</script>').length, 0, 'kod adı yanlış alarm');
});

// Desene uymayan kimlik de (RPM72U4M · ev343gwu · uzun kimliğin kısaltması 01M080C5) çipte ve sözlükte kalmaz: çip metni yalnız
// "Kaynak İzi", sözlük anahtarı kimlik biçiminde (boşluksuz 4-40 harf/rakam) olamaz, yalnız takma ad (kz + 8 onaltılık;
// tools/kur/kaynak_kimlik.py takma() · SOZLUK_ANAHTAR); "CS" · "PS" · "CS Triage" gibi iç kısaltmalar kimlik değildir.
test('EE2 · Kaynak İzi çipi kalır, metni "Kaynak İzi"; RC_KIMLIK · RC_SOZ anahtarı kimlik biçiminde değil; çip betiği takma adı data-k\'dan okur', () => {
  const sorun = [];
  for (const f of SAYFALAR.filter((x) => x.endsWith('.html'))) {
    const h = oku(f);
    for (const m of h.matchAll(/<code class="k"[^>]*>([^<]*)<\/code>/g)) if (/^[A-Za-z0-9]{4,40}$/.test(m[1].trim())) sorun.push(`${f}: çip metni ${m[1]}`);   // "CS Sales L11" gibi iç kısaltma kimlik değil
    for (const s of h.matchAll(/window\.RC_(?:KIMLIK|SOZ)\s*=\s*(\{.*?\});/gs))
      for (const k of Object.keys(JSON.parse(s[1]))) if (/^[A-Za-z0-9]{4,40}$/.test(k) && !/^kz[0-9a-f]{8}$/.test(k)) sorun.push(`${f}: sözlük anahtarı ${k}`);
    if (/<code class="k"[^>]* data-k="kz/.test(h) && !h.includes('el.getAttribute("data-k")||el.textContent')) sorun.push(`${f}: çip betiği data-k okumuyor`);
  }
  assert.deepEqual(sorun.slice(0, 10), []);
});

test('EE2 · üretici kancası: /robots yazan beş üretici kaynak_kimlik.gizle\'den geçirir; araç kendi kırmızılarını durdurur', async () => {
  for (const f of ['tools/kur/site_log.py', 'tools/kur/kur_r.py', 'tools/kur/defter_yerlestir.py', 'tools/kur/kur_log.py', 'tools/kur/kur_hareket.py'])
    assert.match(oku(f), /kaynak_kimlik|_KKM\.gizle/, f);
  const r = spawnSync('python3', ['tools/kur/kaynak_kimlik.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /GEÇTİ · kırmızı 5 · yayında kalan 0 sayfa 0 kimlik/);
});

// KİKS §EI · /app (kabuk süzgeci PR #203 kendi testinde): görünür kimlik 0. Bekleyen: app/uygulama'daki ölü ipucu kartının ve niş ipucunun
// iki kimliği (iycsZcQC · XWobK9US; #203 dalında 0, EE1 · EE2). Aynı satırlara burada dokunulmaz (çakışma). Üst sınır 3; #203 birleşince 0.
test('EI4 · /app görünür kimlik 0 (#203 bekleyen iki kimlik dışında)', () => {
  const app = ['app/index.html', 'app/uygulama/index.html', 'app/moduller/index.html', 'app/hesaplar/index.html', 'app/mentor/index.html', 'app/runkeyboard/index.html', 'app/ekip/index.html']
    .filter((f) => existsSync(path.join(KOK, f)));
  const sorun = [];
  for (const f of app) {
    const iz = kimlikIz(oku(f)).map((x) => x.split(' · ')[0]);
    const bekleyen = f === 'app/uygulama/index.html' ? iz.filter((k) => k === 'iycsZcQC' || k === 'XWobK9US') : [];
    if (iz.length - bekleyen.length) sorun.push(`${f}: ${iz.filter((k) => !bekleyen.includes(k)).slice(0, 3)}`);
    if (bekleyen.length > 3) sorun.push(`${f}: #203 bekleyeni arttı (${bekleyen.length})`);
  }
  assert.deepEqual(sorun, []);
});

// KİKS §EI1: balondaki "Kaynak İzi sayfası →" bağı (/kaynak-izi#<takma ad>) çapaya varır: /robots çiplerinin takma adlarının hepsi /kaynak-izi'de id
test('EI1 · balon bağı: /robots çip takma adlarının hepsi /kaynak-izi\'de çapa (önce 152/152, takma adla da 152/152)', () => {
  const capa = new Set([...oku('kaynak-izi/index.html').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const cip = new Set();
  for (const f of SAYFALAR.filter((x) => x.endsWith('.html') && !x.startsWith('kaynak-izi'))) for (const m of oku(f).matchAll(/data-k="(kz[0-9a-f]{8})"/g)) cip.add(m[1]);
  const kopuk = [...cip].filter((k) => !capa.has(k));
  assert.ok(cip.size >= 151, `çip takma adı ${cip.size}`);   // = ölçüm (152 → 151: EK 10 bağlam onarımında 1 /robots çipi kalktı)
  assert.deepEqual(kopuk, []);
});

// KİKS §EI2: takma ad tuzlu, tek yönlü; sitedeki hiçbir dizgeden geri çözülmez. Aday dizgeler: depodaki bütün yayın ve arşiv HTML'lerindeki
// 4-40 harflik sözcükler (eski sayfalarda ham kimlikler duruyor) · tuzsuz türetmeler (sha256 · md5 · sha1, 6-10 onaltılık). Kırmızı: tuzsuz
// şema (kz + sha256[:8]) bu sınamada geri çözülür → sınama gerçekten yakalar.
test('EI2 · geri çözme 0: takma ad sitedeki dizgelerden tuzsuz türetmeyle bulunmaz; kırmızı: tuzsuz şema yakalanır', async () => {
  const { createHash } = await import('node:crypto');
  const { execFileSync } = await import('node:child_process');
  const dosya = execFileSync('git', ['ls-files', '*.html'], { cwd: KOK, encoding: 'utf8' }).split('\n').filter(Boolean);
  const aday = new Set();
  for (const f of dosya) { let h = ''; try { h = oku(f); } catch { continue; } for (const m of h.matchAll(/(?<![A-Za-z0-9])[A-Za-z0-9]{4,40}(?![A-Za-z0-9])/g)) aday.add(m[0]); }
  const takma = new Set();
  for (const f of SAYFALAR) for (const m of oku(f).matchAll(/\bkz([0-9a-f]{8})\b/g)) takma.add(m[1]);
  assert.ok(takma.size >= 152);
  const cozulen = (sema) => { let n = 0; for (const a of aday) for (const x of sema(a)) if (takma.has(x)) n++; return n; };
  const tuzsuz = (a) => ['sha256', 'md5', 'sha1'].map((al) => createHash(al).update(a).digest('hex').slice(0, 8));
  assert.equal(cozulen(tuzsuz), 0, 'takma ad tuzsuz türetmeyle geri çözüldü');
  // kırmızı: sitedeki takma adlar tuzsuz şemayla üretilmiş olsaydı (kz + sha256[:8]) aynı sınama bulurdu
  const ham = [...aday].filter((a) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z0-9]{8}$/.test(a)).slice(0, 50);
  const sahte = new Set(ham.map((a) => createHash('sha256').update(a).digest('hex').slice(0, 8)));
  let n = 0; for (const a of aday) if (sahte.has(createHash('sha256').update(a).digest('hex').slice(0, 8))) n++;
  assert.ok(ham.length > 0 && n >= ham.length, 'kırmızı: tuzsuz şema yakalanmadı');
});

// KİKS §EI2: tuz sır kasasında; depoda ve kodda yok. Kasa bu makinede varsa tuzun değeri hiçbir izlenen dosyada geçmez; kodda tuz sabiti yok.
test('EI2 · tuz depoda ve kodda yok (kasa varsa değer izlenen dosyalarda 0); araç tuzu kasadan okur, tuzsuz DURUR', async (t) => {
  const { execFileSync } = await import('node:child_process');
  const kod = oku('tools/kur/kaynak_kimlik.py');
  assert.match(kod, /hmac\.new\(tuz\(\)/);
  assert.ok(!/["'][0-9a-f]{32,}["']/.test(kod), 'kodda tuz sabiti');
  const os = await import('node:os');
  const kasa = path.join(process.env.RECLA_KASA || path.join(os.homedir(), 'Documents/Recla/Recla'), 'kaynak-izi-tuz');
  const r = execFileSync('python3', ['-c', 'import sys; sys.path.insert(0, "tools/kur"); import kaynak_kimlik as K\ntry:\n    K.tuz(); print("var")\nexcept K.TuzYok: print("yok")'],
    { cwd: KOK, encoding: 'utf8', env: { ...process.env, RECLA_KASA: '/var/empty/yok', RECLA_KAYNAK_IZI_TUZ: '' } }).trim();
  assert.equal(r, 'yok', 'tuzsuz ortamda durmadı');
  if (!existsSync(kasa)) { t.diagnostic('kasa bu makinede yok: değer taraması atlandı'); return; }
  // değer ASLA komut satırına, hata metnine ya da çıktıya girmez (19 Eki: git grep argümanı hata metninde döküme düştü → tuz döndürüldü)
  const tuz = Buffer.from(readFileSync(kasa, 'utf8').trim());
  const izlenen = execFileSync('git', ['ls-files', '-z'], { cwd: KOK, encoding: 'utf8' }).split('\0').filter(Boolean);
  let bulunan = 0;
  for (const f of izlenen) { let b; try { b = readFileSync(path.join(KOK, f)); } catch { continue; } if (b.includes(tuz)) bulunan++; }
  assert.equal(bulunan, 0, `tuz ${bulunan} izlenen dosyada (değer basılmaz)`);
});

// Denetçi #206 r2: ham kimlik görünür metinde olmasa da özniteliklerde (id · href · data-*) taşınıyordu (/kaynak-izi 665/665) ve tuz
// bilinmeden takma adlar oradan çözülüyordu. Öznitelik değerlerinde ham kimlik 0: kimlik deseni (gizlilik.KIMLIK) ya da çip çapası
// biçimi (k-<ham>-n). "k-CS-Sales-L11-1" gibi iç kısaltma kimlik değildir.
const oznitelikIz = (h) => {
  const s = [];
  for (const m of h.matchAll(/\s(id|href|data-[\w-]+)="([^"]*)"/g)) {
    const v = m[2];
    const capa = [...v.matchAll(/(?:^|[#/])k-([A-Za-z0-9]{4,40})-\d+$/g)].map((x) => x[1]).filter((x) => !/^kz[0-9a-f]{8}$/.test(x));
    const desen = [...v.matchAll(new RegExp(KIMLIK.source, 'g'))].map((x) => x[0]);
    if (capa.length || desen.length) s.push(`${m[1]}="${v.slice(0, 60)}"`);
  }
  return s;
};
test('EK 6 · öznitelikte ham kimlik 0 (id · href · data-*): /robots · /kaynak-izi; kırmızı: tabandaki /kaynak-izi yakalanır', async () => {
  const sorun = SAYFALAR.filter((x) => x.endsWith('.html')).flatMap((f) => oznitelikIz(oku(f)).map((x) => `${f}: ${x}`));
  assert.deepEqual(sorun.slice(0, 8), [], `toplam ${sorun.length}`);
  const { execFileSync } = await import('node:child_process');
  const taban = execFileSync('git', ['show', '1b1bd160:kaynak-izi/index.html'], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  assert.ok(oznitelikIz(taban).length >= 600, `kırmızı: tabanda ${oznitelikIz(taban).length}`);
});

// Her çapa bağı (href="/…#k-…") hedef sayfada bir id'ye düşer; hedef çevrilmemişse bağ çapasız (sayfaya) gider: kırık 0.
test('EK 6 · /kaynak-izi ve /robots çapa bağları kırık 0 (/robots geri bağı 268/268)', () => {
  const hedef = (adres) => {
    const y = adres.replace(/^\/|\/$/g, '');
    for (const c of y ? [`${y}/index.html`, `${y}.html`, y] : ['index.html']) if (existsSync(path.join(KOK, c))) return c;
    return null;
  };
  const kirik = [];
  let robots = 0;
  for (const f of SAYFALAR.filter((x) => x.endsWith('.html'))) {
    for (const m of oku(f).matchAll(/href="(\/[^"#]*)#(k-[^"]+)"/g)) {
      const t = hedef(m[1]);
      if (!t || !oku(t).includes(`id="${m[2]}"`)) kirik.push(`${f} → ${m[1]}#${m[2]}`);
      if (f === 'kaynak-izi/index.html' && m[1].startsWith('/robots')) robots++;
    }
  }
  assert.deepEqual(kirik.slice(0, 8), [], `kırık ${kirik.length}`);
  assert.ok(robots >= 249, `/kaynak-izi → /robots çapa bağı ${robots}`);   // = ölçüm (268 → 249: EK 10'da kalkan çiplerin bağı düştü)
});

// Denetçi #206 r3: /kaynak-izi bölümü kimliği HAM taşıyan sayfalara bağ + "×N" verdikçe, bağlı sayfaların kimlik kümeleri (sayım ≥ N)
// kesişip soyulunca takma ad tuz bilinmeden çözülüyordu (25 bölüm). Onarım: o bağlar ve sayılar kalkar, tek "Öteki sayfalarda ×N" kalır.
// Ölçer denetçinin yöntemi (tools/kur/kaynak_kimlik.py kesisim_coz); kırmızı: taban 5e717e34'teki /kaynak-izi ≥ 25 çözüm.
test('EK 8 · kesişim/soyma: /kaynak-izi bağlarından takma ad çözümü 0 · ham kimlikli sayfaya bağ 0; kırmızı: taban 5e717e34 ≥ 25', () => {
  const py = `
import sys, json, subprocess; sys.path.insert(0, "tools/kur"); import kaynak_kimlik as K
h = open("kaynak-izi/index.html", encoding="utf-8").read()
t = subprocess.run(["git", "show", "5e717e34:kaynak-izi/index.html"], capture_output=True, text=True).stdout
onb = {}
ham_bag = sum(1 for m in K.KAYIT_BOLUM.finditer(h) for a, _, _ in K.YER_LI.findall(m.group(3)) if K._ham_sayim(K.DEPO, a.split("#")[0], onb))
print(json.dumps([len(K.kesisim_coz(h)), ham_bag, len(K.kesisim_coz(t)) if t else -1]))`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const [simdi, hamBag, taban] = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(simdi, 0, 'takma ad bağ kesişiminden çözülüyor');
  assert.equal(hamBag, 0, 'ham kimlikli sayfaya bağ');
  if (taban >= 0) assert.ok(taban >= 25, `kırmızı: taban ${taban}`);
});

// Denetçi #206 r5: takma adlı çipin durduğu cümle, ham kimlikli bir yayın sayfasında (KA22 old/ ikizi · günlük örneği) ham çipin durduğu
// cümleyle birebir aynıysa takma ad cümleden çözülüyordu. Onarım: o çipler kalkar (baglam_sus). Ölçer kaynak_kimlik.baglam_coz; old/ dahil.
test('EK 10-11 · bağlam: yayın kümesinde takma adlı çipin cümlesi/penceresi (12 · 16 · 20 kelime) ham çipli cümleyle eşleşmez (0); kırmızı: bellekte ham ikiz kurulunca ≥ 1 · ham kaynaklar yayında olsaydı pencere ≥ 30', () => {
  const py = `
import sys, json; sys.path.insert(0, "tools/kur"); import kaynak_kimlik as K
yayin = K.yayin_sayfalari()
simdi = [len(K.baglam_coz(sayfalar=yayin))] + [len(K.baglam_coz(sayfalar=yayin, pencere=n)) for n in (12, 16, 20)]
# kırmızı (bellekte): yayındaki takma adlı bir çipin cümlesi, ham çiple ikinci bir sayfada dursa
b = next(K._baglam(h, m.start()) for f, h in yayin for m in K.CIP_HER.finditer(h)
         if 'data-k="kz' in m.group(0) and len(K._baglam(h, m.start()).split()) >= 14)
ikiz = ("ikiz.html", "<p>" + b + ' <code class="k">XWobK9US</code></p>')
kirmizi = [len(K.baglam_coz(sayfalar=yayin + [ikiz])), len(K.baglam_coz(sayfalar=yayin + [ikiz], pencere=12))]
# ham kaynaklar (gizlenen) yayında olsaydı: denetçi r6 pencere yolu
ham = [(x, (K.DEPO / x).read_text(encoding="utf-8")) for x in K._yayin_html(K.DEPO) + ["_arsiv/old/robots.html"]]   # EK 14: eski /robots 20 Eki'ye dek yayındaydı
print(json.dumps([simdi, kirmizi, len(K.baglam_coz(sayfalar=ham, pencere=12))]))`;
  const r = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8', timeout: 300000 });
  assert.equal(r.status, 0, r.stderr);
  const [simdi, kirmizi, hamPencere] = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.deepEqual(simdi, [0, 0, 0, 0], 'bağlam/pencere yoluyla takma ad çözülüyor');
  assert.ok(kirmizi[0] >= 1 && kirmizi[1] >= 1, `kırmızı: ham ikiz yakalanmadı ${kirmizi}`);
  assert.ok(hamPencere >= 30, `kırmızı (ham kaynak yayında olsaydı): pencere ${hamPencere}`);
});

// EL4 CI sürümü (kasa/ham dosya gerekmez): taban 1b1bd160 /kaynak-izi'deki özgün alıntılar (git geçmişi, CI fetch-depth 0) bugünkü
// /kaynak-izi görünür metninde ve balon sözlüklerinde 7+ kelimelik dizi olarak 0. Kırmızı: alıntılardan biri eklenince yakalanır.
test('EK 10 · EL4 sabit örnek (CI): taban /kaynak-izi alıntıları bugünkü /kaynak-izi ve balonlarda 0; kırmızı yakalanır', async () => {
  const { execFileSync } = await import('node:child_process');
  let taban;
  try { taban = execFileSync('git', ['show', '1b1bd160:kaynak-izi/index.html'], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
  catch { return; }
  const kat = (x) => x.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim();
  const alinti = [...taban.matchAll(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/g)].map((m) => kat(m[1].replace(/<[^>]+>/g, ' ')))
    .filter((x) => x.split(' ').length >= 7);
  assert.ok(alinti.length >= 50, `örnek alıntı ${alinti.length}`);
  const pencere = new Set(alinti.flatMap((a) => { const w = a.split(' '); return w.slice(0, w.length - 6).map((_, i) => w.slice(i, i + 7).join(' ')); }));
  const tara = (h) => { const w = kat(h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ') + ' ' +
      [...h.matchAll(/window\.RC_(?:KIMLIK|SOZ)\s*=\s*(\{.*?\});/gs)].flatMap((m) => Object.values(JSON.parse(m[1]))).join(' ')).split(' ');
    for (let i = 0; i + 7 <= w.length; i++) if (pencere.has(w.slice(i, i + 7).join(' '))) return w.slice(i, i + 7).join(' ');
    return null; };
  const ki = oku('kaynak-izi/index.html');
  assert.equal(tara(ki), null, 'bugünkü /kaynak-izi taban alıntısı taşıyor');
  const bul = [...taban.matchAll(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/g)].map((m) => m[1]).find((x) => kat(x).split(' ').length >= 7);
  assert.ok(tara(ki.replace('</main>', `<p>${bul}</p></main>`)), 'kırmızı: alıntı yakalanmadı');
  for (const f of SAYFALAR.filter((x) => x.endsWith('.html'))) assert.equal(tara(oku(f).replace(/<main[\s\S]*<\/main>/, '')), null, `${f}: balon/sözlükte taban alıntısı`);
});

// S14-2 deneme 4 (şef 99c107ce · 30 Eyl) · tek_app_esit.mjs parça çıktılarını birleştirir · YALNIZ PROTOTİP ölçümü, ağ isteği 0.
// Neden: tam ölçüm tek süreçte uzun sürüyor (ağ koparsa hepsi gider); araç ADIM= ve GENISLIK= ile parça parça koşar (ör. 375 × E1 · E2,E3 · E4 · E0),
// her parça kendi JSON'unu yazar. Bu betik parçaları toplar: sayım tek satır, SONUC'a basılacak tablo tek tablo (biçim tek_app_esit.mjs MD= ile aynı).
// Kapı: parçaların hepsi aynı canlı baytları (canli_app_sha · main) ve aynı kural özetini ölçmüş olmalı; aynı adım × genişlik iki parçada olamaz.
// Gerekçesiz fark, kör adım, canlıyla farklı dosya, ölçülmemiş öğe (envanter ya da kaynak), boş kaynak envanteri ya da eşit olmayan kural varsa çıkış 1.
// node tools/kur/tek_app_esit_birlestir.mjs <çıktı.md> <parça.json>... · env: TEMA=koyu · TEK_URL (yalnız başlık satırı için)
import { readFileSync, writeFileSync } from 'node:fs';
const [, , MD, ...yollar] = process.argv;
if (!MD || !yollar.length) { console.error('kullanım: tek_app_esit_birlestir.mjs <çıktı.md> <parça.json>...'); process.exit(2); }
const parca = yollar.map(y => JSON.parse(readFileSync(y, 'utf8')));
const k0 = parca[0].kunye;
for (const p of parca) for (const a of ['canli_app_sha', 'main', 'main_app_sha']) if (p.kunye[a] !== k0[a]) { console.error(`PARÇALAR FARKLI CANLIYI ÖLÇMÜŞ: ${a} ${p.kunye[a]} ≠ ${k0[a]}`); process.exit(1); }
for (const p of parca) if (JSON.stringify(p.kunye.kural) !== JSON.stringify(k0.kural)) { console.error('PARÇALAR FARKLI KURAL ÖZETİ ÖLÇMÜŞ'); process.exit(1); }
const satirlar = parca.flatMap(p => p.satirlar), envSatir = parca.flatMap(p => p.envanter);
// tur 2: KAYNAK kapısı (canlı kaynağındaki etiketler) her parçada aynı hesaplanır; biri alınır, farklıysa durulur
const kaynak = parca[0].kaynak || [];
for (const p of parca) if (JSON.stringify(p.kaynak || []) !== JSON.stringify(kaynak)) { console.error('PARÇALAR FARKLI KAYNAK ENVANTERİ ÖLÇMÜŞ'); process.exit(1); }
const cift = new Set(), gor = new Set();
for (const x of [...satirlar, ...envSatir]) { const k = x.w + '|' + x.id; if (gor.has(k)) cift.add(k); gor.add(k); }
if (cift.size) { console.error('AYNI ADIM İKİ PARÇADA: ' + [...cift].join(' · ')); process.exit(1); }
const GEN = [...new Set([...satirlar, ...envSatir].map(x => x.w))].sort((a, b) => a - b);
const dosya = new Map(); for (const p of parca) for (const d of p.kunye.dosya || []) { const e = dosya.get(d.yol); dosya.set(d.yol, e ? { ...e, esit: e.esit && d.esit } : d); }
const supabase = parca.reduce((t, p) => t + (parseInt(p.kunye.supabase_yerel, 10) || 0), 0);
const olcumler = parca.map(p => p.kunye.olcum).sort();
const say = s => satirlar.flatMap(x => x.alanlar).filter(a => a.sonuc === s).length;
const envTum = envSatir.flatMap(r => [...r.canli.map(x => ({ taraf: 'canli', ...x })), ...r.p.map(x => ({ taraf: 'p', ...x }))]);
const sayim = { parca: parca.length, adim: satirlar.length, alan: satirlar.flatMap(x => x.alanlar).length, ayni: say('aynı'), gerekceli: say('fark · gerekçeli'), gerekcesiz: say('fark · GEREKÇESİZ'), kor: satirlar.filter(x => x.kor).length,
  dosya: dosya.size, dosya_farkli: [...dosya.values()].filter(d => !d.esit).length, supabase_yerel: supabase, dis_adres: [...new Set(parca.flatMap(p => p.kunye.dis_adres || []))],
  env_ekran: envSatir.length, env_canli: envTum.filter(x => x.taraf === 'canli').length, env_p: envTum.filter(x => x.taraf === 'p').length, env_adim: envTum.filter(x => x.adim).length, env_gerekce: envTum.filter(x => x.gerekce).length, env_olculmemis: envTum.filter(x => x.eslenmemis || x.hata).length,
  kaynak_bolge: new Set(kaynak.map(x => x.bolge)).size, kaynak_etiket: kaynak.length, kaynak_adim: kaynak.filter(x => x.adim).length, kaynak_gerekce: kaynak.filter(x => x.gerekce).length, kaynak_olculmemis: kaynak.filter(x => x.eslenmemis || x.hata).length };
console.log('sayım', JSON.stringify(sayim));
const kisa = v => String(v).replace(/\|/g, '/').slice(0, 150) + (String(v).length > 150 ? '…' : '');
const grup = new Map();
for (const x of satirlar) for (const a of x.alanlar) if (a.sonuc !== 'aynı') { const k = x.id + '|' + a.alan + '|' + a.canli + '|' + a.p; const g = grup.get(k) || { id: x.id, ad: x.ad, alan: a.alan, canli: a.canli, p: a.p, sonuc: a.sonuc, gerekce: a.gerekce, w: [] }; g.w.push(x.w); grup.set(k, g); }
const satir = [...grup.values()].map(g => `| ${g.id} · ${kisa(g.ad)} | ${g.alan} | ${g.w.sort((a, b) => a - b).join(' · ')} | ${kisa(g.canli)} | ${kisa(g.p)} | ${g.sonuc === 'kör' ? '████ kör' : g.gerekce ? String(g.gerekce).replace(/\|/g, '/') : '**GEREKÇESİZ**'} |`);
const eg = new Map();
for (const r of envSatir) for (const t of ['canli', 'p']) for (const x of r[t]) { const d = x.d.replace(/ (class|type)=[^ ]*( [a-z0-9-]+(?==|$))?/g, ''); const k = r.ekran + '|' + t + '|' + d + '|' + (x.adim || x.gerekce || x.hata || ''); const v = eg.get(k) || { ekran: r.ekran, t, d, x, w: new Set() }; v.w.add(r.w); eg.set(k, v); }
writeFileSync(MD, `Ölçüm ${olcumler[0]} – ${olcumler[olcumler.length - 1]} (${parca.length} parça) · tema ${process.env.TEMA || 'açık'} · ${GEN.join('/')} · canlı /app ${k0.canli_app_sha} = origin/main ${k0.main} · P ${process.env.TEK_URL || 'yerel ağaç'}\n` +
  `Kurallar: canlı motor_kurallari() ${k0.kural.canli_satir} satır (${k0.kural.canli_ozet}) · P /prototip/motor-kurallari.json ${k0.kural.p_satir} satır (${k0.kural.p_ozet}, ${k0.kural.p_kaynak}) · ${k0.kural.esit ? 'aynı' : 'FARKLI'}\n` +
  `Sayım: ${sayim.adim} satır · ${sayim.alan} alan · aynı ${sayim.ayni} · gerekçeli fark ${sayim.gerekceli} · gerekçesiz ${sayim.gerekcesiz} · kör ${sayim.kor} · canlıyla farklı dosya ${sayim.dosya_farkli} (${sayim.dosya} dosya) · Supabase: ${supabase} istek yerelde karşılandı, canlı veritabanına 0 · kesilen dış adres: ${sayim.dis_adres.join(', ') || 'yok'}\n\n` +
  '| Adım | Alan | Genişlik | Canlı | P | Gerekçe |\n|---|---|---|---|---|---|\n' + satir.join('\n') + '\n' +
  (envSatir.length ? `\nEnvanter (E0): ${sayim.env_ekran} ekran×genişlik · canlı ${sayim.env_canli} öğe · P ${sayim.env_p} öğe · adıma bağlı ${sayim.env_adim} · gerekçeli ${sayim.env_gerekce} · ölçülmemiş ${sayim.env_olculmemis}\n\n| Ekran | Taraf | Öğe | Genişlik | Ölçen adım / gerekçe |\n|---|---|---|---|---|\n` +
    [...eg.values()].map(v => `| ${v.ekran} | ${v.t === 'canli' ? 'canlı' : 'P'} | ${kisa(v.d)} | ${[...v.w].sort((a, b) => a - b).join(' · ')} | ${v.x.adim ? 'adım ' + v.x.adim : v.x.gerekce ? String(v.x.gerekce).replace(/\|/g, '/') : '**ÖLÇÜLMEMİŞ** ' + (v.x.hata || '')} |`).join('\n') + '\n' : '') +
  `\nKaynak envanteri (KAYNAK): canlı kaynağında dört ekranı basan ${sayim.kaynak_bolge} kod bölgesi · ${sayim.kaynak_etiket} etkileşimli etiket · adıma bağlı ${sayim.kaynak_adim} · gerekçeli ${sayim.kaynak_gerekce} · ölçülmemiş ${sayim.kaynak_olculmemis}\n\n| Ekran | Bölge | Satır | Etiket (canlı kaynağı) | Ölçen adım / gerekçe |\n|---|---|---|---|---|\n` +
  kaynak.map(x => `| ${x.ekran} | ${x.bolge} | ${x.satir || ''} | \`${String(x.etiket).replace(/\|/g, '/').replace(/`/g, "'").slice(0, 120)}\` | ${x.adim ? 'adım ' + x.adim : x.gerekce ? String(x.gerekce).replace(/\|/g, '/') : '**ÖLÇÜLMEMİŞ** ' + (x.hata || '')} |`).join('\n') + '\n');
process.exit(sayim.gerekcesiz || sayim.kor || sayim.dosya_farkli || sayim.env_olculmemis || sayim.kaynak_olculmemis || !kaynak.length || !k0.kural.esit ? 1 : 0);

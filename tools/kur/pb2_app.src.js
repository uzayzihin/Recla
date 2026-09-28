
// ── PB v2 (fiş 20260928-2234) · yazma kutusu: + · sistem hapı · mikrofon · gönder (Claude iPhone yazma kutusunun düzeni; marka öğesi yok) ──
// Sistem = Masters/ altındaki kampüs; liste DİSKTEN ölçülür (tools/kur/pb2_kampus.py), elle yazılmaz. Seçim o sohbetin kaynak izi alanını belirler.
// Prototip: yalnız arayüz ve seçimin görünür etkisi (hangi kampüsten alıntı); cevap üretilmez, dosya/kamera işlem yapmaz.
const KAMPUS = __KAMPUS__;
Object.assign(YOL, {
  kamera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.4-2h5.8l1.4 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  dosya: '<path d="M7 3.5h6.5L18 8v12.5H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 3.5V8h5M12.5 17.5v-6M10 14l2.5-2.5L15 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  simsek: '<path d="M13 3L5.5 13.5H11L10 21l7.5-10.5H12z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  bag2: '<rect x="4" y="12" width="7.5" height="7.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="12.5" y="12" width="7.5" height="7.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="4" width="7.5" height="7.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="14" y="3" width="5.5" height="5.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/>'
});
const SIS_ANAHTAR = "rc-pb2-sistem", DERIN_AD = [["kisa", "Kısa"], ["orta", "Orta"], ["derin", "Derin"]];  // Effort karşılığı · prototipte yalnız arayüz
const kampusBul = id => KAMPUS.kampus.find(k => k.klasor === id) || KAMPUS.kampus[0];
const kampusAlt = k => `${k.ders.toLocaleString("tr-TR")} ders${k.ust.length ? " · " + k.ust.join(" · ") : ""}`;
function sisOku() { try { const x = JSON.parse(localStorage.getItem(SIS_ANAHTAR) || "{}") || {}; return {k: KAMPUS.kampus.some(y => y.klasor === x.k) ? x.k : KAMPUS.ana[0], d: DERIN_AD.some(y => y[0] === x.d) ? x.d : "orta"}; } catch (e) { return {k: KAMPUS.ana[0], d: "orta"}; } }
function useSistem() {
  const [s, setS] = useState(sisOku);
  useEffect(() => { const f = () => setS(sisOku()); addEventListener("rc-sistem", f); return () => removeEventListener("rc-sistem", f); }, []);
  const yaz = y => { const n = {...sisOku(), ...y}; try { localStorage.setItem(SIS_ANAHTAR, JSON.stringify(n)); } catch (e) {} setS(n); dispatchEvent(new Event("rc-sistem")); };
  return [s, yaz];
}
function SistemHap() {
  const ui = useUI(); const [s] = useSistem(); const k = kampusBul(s.k);
  return h`<button className="pb2-hap" aria-label=${"Sistem seç · şu an " + k.ad} aria-haspopup="dialog" onClick=${() => { haptik(4); ui.tabakaAc(h`<${SistemTabaka}/>`, "Sistem seç"); }}>${k.ad}</button>`;
}
function KaynakIz() {
  const [s] = useSistem(); const k = kampusBul(s.k);
  return h`<p className="pb2-iz"><span>Kaynak izi alanı</span> <b>${k.ad}</b> · <code>Masters/${k.klasor}</code> · ${k.ders.toLocaleString("tr-TR")} ders</p>`;
}
function SistemSatir({k, secili, sec}) {
  return h`<button className="satir pb2-sis" role="radio" aria-checked=${String(secili)} onClick=${() => sec(k.klasor)}><span className="orta"><span>${k.ad}</span><span className="alt">${kampusAlt(k)}</span></span>${secili ? h`<${Ik} ad="tik" s="pb2-tik"/>` : h`<span className="pb2-tik-yer"></span>`}</button>`;
}
function SistemTabaka() {
  const [s, yaz] = useSistem(); const ana = KAMPUS.kampus.filter(k => KAMPUS.ana.includes(k.klasor)), diger = KAMPUS.kampus.filter(k => !KAMPUS.ana.includes(k.klasor));
  const [acik, setAcik] = useState(!KAMPUS.ana.includes(s.k)), [derinAcik, setDerinAcik] = useState(false);
  const sec = id => { haptik(6); yaz({k: id}); };
  const d = DERIN_AD.find(x => x[0] === s.d);
  return h`<div className="tabaka-ic pb2-tabaka">
    <div className="liste" role="radiogroup" aria-label="Sistem">${ana.map(k => h`<${SistemSatir} key=${k.klasor} k=${k} secili=${s.k === k.klasor} sec=${sec}/>`)}</div>
    <div className="liste"><button className="satir" aria-expanded=${String(derinAcik)} onClick=${() => setDerinAcik(x => !x)}><span className="orta"><span>Derinlik</span></span><span className="deger">${d[1]}</span><${Ik} ad="ok" s="ok"/></button>
      ${derinAcik && DERIN_AD.map(([id, ad]) => h`<button className="satir pb2-sis" key=${id} role="radio" aria-checked=${String(s.d === id)} onClick=${() => { haptik(4); yaz({d: id}); }}><span className="orta"><span>${ad}</span></span>${s.d === id ? h`<${Ik} ad="tik" s="pb2-tik"/>` : h`<span className="pb2-tik-yer"></span>`}</button>`)}</div>
    <div className="liste"><button className="satir" aria-expanded=${String(acik)} onClick=${() => setAcik(x => !x)}><span className="orta"><span>Diğer sistemler</span></span><span className="deger">${diger.length}</span><${Ik} ad="ok" s="ok"/></button>
      ${acik && h`<div role="radiogroup" aria-label="Diğer sistemler">${diger.map(k => h`<${SistemSatir} key=${k.klasor} k=${k} secili=${s.k === k.klasor} sec=${sec}/>`)}</div>`}</div>
    <div className="ornek">Seçim bu sohbetin kaynak izi alanını belirler: alıntı yalnız o kampüsün ham derslerinden (Masters/). Liste diskten ölçüldü (${KAMPUS.olcum}). Prototip: cevap üretilmez; derinlik yalnız arayüz.</div>
  </div>`;
}
function BaglamTabaka() {
  const ui = useUI(); const sonra = f => { ui.tabakaKapat(); setTimeout(f, 320); };
  return h`<div className="tabaka-ic pb2-tabaka">
    <div className="pb2-seridi">
      <button className="pb2-kare" onClick=${() => ui.bildir("Prototip: kamera açılmaz")}><${Ik} ad="kamera"/><span>Kamera</span></button>
      <div className="pb2-kare pb2-bos"><span>Son görseller</span><small>prototipte okunmaz</small></div>
    </div>
    <div className="liste"><button className="satir" onClick=${() => sonra(() => ui.tabakaAc(h`<${EkleTabaka}/>`, "Ekle"))}><${Ik} ad="dosya" s="pb2-ik"/><span className="orta"><span>Dosya ekle</span></span></button></div>
    <div className="liste"><button className="satir" onClick=${() => sonra(() => ui.git("onay"))}><${Ik} ad="simsek" s="pb2-ik"/><span className="orta"><span>İzin</span></span><span className="deger">Sen onaylamadan gitmez</span><${Ik} ad="ok" s="ok"/></button></div>
    <div className="liste"><button className="satir" onClick=${() => sonra(() => ui.acSayfa({tur: "araclar"}))}><${Ik} ad="bag2" s="pb2-ik"/><span className="orta"><span>Bağlantılar</span></span><${Ik} ad="ok" s="ok"/></button></div>
    <div className="ornek">Prototip: dosya yüklenmez, kamera açılmaz; yalnız arayüz.</div>
  </div>`;
}

// higgsfield.ai/character/upload#rc=… açıldıktan sonra koşar: bağlantının # kısmındaki kareleri File'a çevirip yükleme alanına verir.
// Hash sunucuya gitmez; Higgsfield CSP localhost'a kapalı olduğu için aktarım yolu bu (21 Kas ölçüldü).
const h = location.hash.slice(4); let n = 0;
if (h) {
  const dosyalar = h.split('!').map(p => { const [ad, b] = p.split('~'); const s = atob(b.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b.length + 3) % 4)); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new File([u], ad, { type: 'image/jpeg' }); });
  const inp = document.querySelector('input[type=file]'); const d = new DataTransfer(); dosyalar.forEach(f => d.items.add(f));
  inp.files = d.files; inp.dispatchEvent(new Event('change', { bubbles: true })); history.replaceState(null, '', location.pathname); n = dosyalar.length;
}
n;

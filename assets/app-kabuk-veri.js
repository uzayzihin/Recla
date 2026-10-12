/* /app kabuğu veri katmanı (şef e4f37a21 fişi 12 Eki): kabuğun ekranları patronun KENDİ kayıtlarından beslenir.
   Kaynak tablolar gerçek uygulamanın (app/uygulama) kullandıklarıyla aynı: owners · leads · approvals (0095 onay sistemi) ·
   messages · chat_sessions · chat_messages · daily_counters (görünüm). Her istek RLS altında (owner_id = current_owner_id()).
   Gömülü örnek veri yok; kayıt yoksa liste boş döner, ekran boş durumunu gösterir. Hata ayrıntısı yalnız konsola (§AS2). */
(function () {
  'use strict';
  var O = window.RC_OTURUM;
  var DURUM_LEAD = { discovered: 'yeni', qualified: 'yeni', queued: 'kuyruk', reached: 'ulasildi', replied: 'cevap', in_conversation: 'gorusuyor', booked: 'randevu', won: 'kazanildi' };
  var LEAD_DURUM = { yeni: 'discovered', kuyruk: 'queued', ulasildi: 'reached', cevap: 'replied', gorusuyor: 'in_conversation', randevu: 'booked', kazanildi: 'won' };
  var ASAMA = { yeni: 0, kuyruk: 0, ulasildi: 1, cevap: 2, gorusuyor: 3, randevu: 3, kazanildi: 4 };
  var KANAL = { mail: 'posta', posta: 'posta', email: 'posta', wa: 'wa', whatsapp: 'wa', site: 'site', magaza: 'magaza' };

  function log(ne, h) { console.warn('[kabuk] ' + ne + ': ' + (h && h.message ? h.message : h)); }
  /* Okuma başarısızsa ekran boş durumda kalır; hata yalnız konsola ve hatalar listesine (sayı olarak) gider. */
  function guvenli(ne, p, bos, hatalar) { return p.then(function (r) { return r == null ? bos : r; }, function (h) { log(ne, h); hatalar.push(ne); return bos; }); }
  function saat(t) { try { return new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }); } catch (e) { return ''; } }
  function gun(t) { try { return new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' }); } catch (e) { return ''; } }
  function onceZaman(t) {
    var d = Math.max(0, Date.now() - new Date(t).getTime()) / 60000;
    if (d < 60) return Math.max(1, Math.round(d)) + ' dk'; if (d < 1440) return Math.round(d / 60) + ' sa'; return Math.round(d / 1440) + ' gün';
  }
  function ilkAd(o, oturum) {
    var ad = String((oturum && oturum.ad) || '').trim().split(/\s+/)[0];
    /* owners'ta kişi adı sütunu yok (göç 0001…0106 ölçüldü); gerçek uygulama gibi yalnız oturumdaki ad (Google full_name ilk sözcük), yoksa ad basılmaz */
    return ad || null;
  }

  function onayaCevir(r) {
    var p = r.payload || {}, tur = String(r.subject_type || '').replace(/^dis_eylem:/, '');
    var alici = Array.isArray(p.alici) ? p.alici : Array.isArray(p.alicilar) ? p.alicilar : p.alici ? [p.alici] : [];
    return { id: r.id, kime: alici.length ? String(alici[0]) + (alici.length > 1 ? ' +' + (alici.length - 1) : '') : r.summary,
      kanal: KANAL[tur] || 'posta', saat: saat(r.created_at), olusma: new Date(r.created_at).getTime(),
      konu: p.konu || r.summary, metin: p.metin != null ? String(p.metin) : '', neden: r.summary, muhur: r.content_hash, bitis: r.expires_at };
  }
  function adayaCevir(l) {
    var d = DURUM_LEAD[l.status] || 'yeni';
    return { id: l.id, ad: l.business_name || l.contact_name || 'Adsız kayıt', tur: l.segment || '', ilce: l.district || '', asama: ASAMA[d], durum: d,
      sicak: d === 'cevap' || d === 'gorusuyor' || d === 'randevu', skor: l.score == null ? null : l.score, satis: l.sold_amount_tl == null ? null : Number(l.sold_amount_tl),
      kanal: l.whatsapp ? 'wa' : 'posta', telefon: l.phone || null, eposta: l.email || null, not: l.score_reasoning || '', sonraki: '', olusma: new Date(l.created_at).getTime(), yeni: false };
  }
  function cevabaCevir(m) {
    var kim = (m.leads && m.leads.business_name) || 'Bilinmeyen gönderen';
    return { id: m.id, kim: kim, zaman: onceZaman(m.created_at), tur: 'gelen', metin: m.content || '', okundu: !!m.read_at, oneri: '', eylem: null, lead: m.lead_id };
  }

  function yukle() {
    var oturum = O && O.oku();
    if (!oturum) return Promise.resolve(null);
    var hatalar = [];
    return O.iste('owners?select=id,business_name,city,icp,package_summary,brand_color&auth_user_id=eq.' + oturum.uid).then(function (r) {
      var o = r && r[0];
      if (!o) return { oturum: oturum, owner: null, kisi: ilkAd(null, oturum), hatalar: hatalar };
      var bugun = new Date(); bugun.setHours(0, 0, 0, 0); var b = bugun.toISOString();
      return Promise.all([
        guvenli('onay', O.iste('approvals?select=id,summary,payload,content_hash,subject_type,created_at,expires_at&status=eq.pending&subject_type=like.dis_eylem:*&order=created_at.desc&limit=100'), [], hatalar),
        guvenli('karar', O.iste('approvals?select=id,summary,status,decided_at&status=in.(approved,rejected)&order=decided_at.desc&limit=20'), [], hatalar),
        guvenli('aday', O.iste('leads?select=*&order=created_at.desc&limit=200'), [], hatalar),
        guvenli('cevap', O.iste('messages?select=id,lead_id,content,created_at,read_at,leads!lead_id(business_name)&direction=eq.in&order=created_at.desc&limit=50'), [], hatalar),
        guvenli('sohbet', O.iste('chat_sessions?select=id,title,updated_at&order=updated_at.desc&limit=50'), [], hatalar),
        guvenli('sayac', O.iste('daily_counters?select=today_reached,today_replies'), [], hatalar),
        guvenli('kanal', O.iste('channels?select=type,status,active'), [], hatalar)
      ]).then(function (x) {
        var onay = x[0].filter(function (r) { return !r.expires_at || new Date(r.expires_at).getTime() > Date.now(); }).map(onayaCevir);
        var kararlar = x[1], musteri = x[2].map(adayaCevir), cevap = x[3].map(cevabaCevir), say = x[5][0] || {};
        var bugunOnay = kararlar.filter(function (k) { return k.status === 'approved' && k.decided_at >= b; }).length;
        var kazanilan = musteri.filter(function (m) { return m.durum === 'kazanildi'; }).length;
        var ad = o.business_name || 'İşletmen';
        /* Son hareket: patronun kayıtlarındaki en yeni zaman (aday · onay · karar · cevap · sohbet), İstanbul günü (durum satırındaki canlı nokta) */
        var zamanlar = [].concat(x[0].map(function (r) { return r.created_at; }), kararlar.map(function (r) { return r.decided_at; }), x[2].map(function (r) { return r.updated_at || r.created_at; }),
          x[3].map(function (r) { return r.created_at; }), x[4].map(function (r) { return r.updated_at; })).filter(Boolean).map(function (t) { return new Date(t).getTime(); });
        var sonHareket = zamanlar.length ? new Date(Math.max.apply(null, zamanlar)).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }) : null;
        return {
          oturum: oturum, kisi: ilkAd(o, oturum), hatalar: hatalar, sonHareket: sonHareket,
          /* Gmail: gerçek uygulamanın e-posta kanalı (channels.type='email', status 'connected', active) */
          eposta: x[6].some(function (c) { return c.type === 'email' && c.status === 'connected' && c.active !== false; }),
          owner: { id: o.id, ad: ad, harf: ad.charAt(0).toLocaleUpperCase('tr-TR'), renk: o.brand_color || '#20201F', tur: o.icp || '', ozet: o.package_summary || '', sehir: o.city || '' },
          onay: onay, musteri: musteri, cevap: cevap,
          sohbet: x[4].map(function (s) { return { id: s.id, ad: s.title || 'Sohbet', onizleme: '', saat: gun(s.updated_at), okunmamis: 0, gercek: true }; }),
          gun: { onay: bugunOnay, hedef: bugunOnay + onay.length, seri: 0, cevaplanan: cevap.filter(function (c) { return c.okundu; }).length, kazanilan: kazanilan,
            ulasilan: say.today_reached || 0, cevapBugun: say.today_replies || 0 },
          ciktilar: kararlar.map(function (k) { return [k.summary, (k.status === 'approved' ? 'onaylandı' : 'reddedildi') + ' · ' + gun(k.decided_at), k.status === 'approved' ? 'tik' : 'x']; })
        };
      });
    });
  }

  function mesajlar(sid) {
    return O.iste('chat_messages?select=role,content,created_at&session_id=eq.' + sid + '&role=in.(user,assistant)&order=created_at.asc&limit=200')
      .then(function (l) { return (l || []).filter(function (m) { return m.content; }).map(function (m) { return { kim: m.role === 'user' ? 's' : 'r', metin: m.content }; }); },
        function (h) { log('mesaj', h); return []; });
  }
  /* Onay kararı: gerçek uygulamanın kullandığı RPC (0095 onay_karar, mühürlü). Dönen: onaylandi · reddedildi · karar_verilmis · suresi_doldu · muhur_uyusmuyor · bulunamadi · giris_yok */
  function karar(id, k, muhur) {
    return O.iste('rpc/onay_karar', { p_id: id, p_karar: k, p_muhur: muhur || null }).then(function (r) { return typeof r === 'string' ? r : (r && r.onay_karar) || String(r); });
  }
  /* Aday güncelle (durum · skor · satış tutarı): yalnız kendi kaydı (RLS). */
  function adayGuncelle(id, alan) {
    var g = {};
    if (alan.durum && LEAD_DURUM[alan.durum]) g.status = LEAD_DURUM[alan.durum];
    if ('skor' in alan) g.score = alan.skor;
    if ('satis' in alan) g.sold_amount_tl = alan.satis;
    if (!Object.keys(g).length) return Promise.resolve(null);
    return O.iste('leads?id=eq.' + id, g, 'PATCH');
  }

  /* Beyin kartı (/app): sitenin genel Recla Beyni katmanı (prototip/beyin-katman.js, Recla'nın kendi hareket kaydı) kabukta kartı SAHİPLENMEZ;
     kart patronun kendi sayılarını gösterir. Katman "el.__bb" dolu öğeyi atlar; işaret öğe DOM'a girer girmez (katman çalışmadan) konur. */
  var BB = [];
  try {
    new MutationObserver(function (l) {
      l.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) {
        if (n.nodeType === 1 && n.matches && n.matches('.bb[data-bb="app"]') && !n.__bb) { n.__bb = { kabuk: true }; BB.push(n); if (son) ciz(n, son); }
      }); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) { log('beyin', e); }
  var son = null;
  function ciz(el, k) {
    var sayilar = [['aday', k.musteri.length], ['onay bekliyor', k.onay.length], ['cevap', k.cevap.length], ['kazanılan', k.gun.kazanilan]];
    var d = el.querySelector('.bb-durum span'); if (d) d.textContent = 'Senin kayıtların · ' + sayilar.map(function (x) { return x[1] + ' ' + x[0]; }).join(' · ');
    var c = el.querySelector('canvas'); if (!c || !c.getContext) return;
    var r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, w = Math.max(1, r.width), h = Math.max(1, r.height);
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    var g = c.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, w, h);
    var max = Math.max(1, sayilar.reduce(function (a, x) { return Math.max(a, x[1]); }, 0)), adim = w / sayilar.length;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    sayilar.forEach(function (x, i) {
      var cx = adim * (i + .5), cy = h * .44, rr = 6 + (Math.min(adim, h) * .28 - 6) * (x[1] / max);
      g.beginPath(); g.arc(cx, cy, Math.max(4, rr), 0, Math.PI * 2); g.fillStyle = x[1] ? '#34C759' : 'rgba(246,244,239,.18)'; g.fill();
      g.fillStyle = '#F6F4EF'; g.font = '600 15px ui-monospace,SFMono-Regular,Menlo,monospace'; g.fillText(String(x[1]), cx, cy);
      g.fillStyle = '#A9A69C'; g.font = '500 11px ui-monospace,SFMono-Regular,Menlo,monospace'; g.fillText(x[0], cx, h * .86);
    });
  }
  function beyin(k) {
    son = k && k.owner ? k : { musteri: [], onay: [], cevap: [], gun: { kazanilan: 0 } };
    BB.forEach(function (el) { ciz(el, son); });
  }

  window.RC_KABUK = { beyin: beyin, yukle: yukle, mesajlar: mesajlar, karar: karar, adayGuncelle: adayGuncelle, LEAD_DURUM: LEAD_DURUM, DURUM_LEAD: DURUM_LEAD };
})();

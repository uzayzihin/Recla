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

  /* İlk giriş: işletme kaydı yoksa eski uygulamanın ilk girişteki kaydıyla aynı alanlar açılır (ad e-postanın yerel parçasından; ICP boş, Recla sorar).
     Ana sayfada yazılan ilk iş cümlesi (recla.ilk_is) (24 saat) varsa paket özeti olur; okunduktan sonra silinir. */
  function ilkIs() {
    try { var o = JSON.parse(localStorage.getItem('recla.ilk_is') || 'null'); if (!o || !o.t || Date.now() - (o.at || 0) > 864e5) return ''; return String(o.t); } catch (e) { return ''; }
  }
  function isletmeAc(oturum) {
    var yerel = String(oturum.eposta || '').split('@')[0];
    var ad = yerel ? yerel.charAt(0).toLocaleUpperCase('tr-TR') + yerel.slice(1).toLocaleLowerCase('tr-TR') : 'İşletme';
    var seed = { auth_user_id: oturum.uid, business_name: ad, city: null, icp: '', package_summary: ilkIs() || null, tone: 'samimi-profesyonel', language: 'tr',
      meta: { funnel: { signed_up_at: new Date().toISOString() } } };
    return O.iste('owners', seed).then(function () { try { localStorage.removeItem('recla.ilk_is'); } catch (e) {} });
  }

  /* KİKS §EH aşama 2 · §EF4: onay bekleyen partiler (batches.status awaiting_approval; tek e-posta partileri dahil), eski uygulamanın okuduğu
     tablolar ve süzgeç (giden ileti 0 olan parti gösterilmez). Gerekçe: mesaj satırında gerekçe alanı yok; Recla'nın notu müşteri kaydındaki
     score_reasoning'dir. Parmak izi: ekranda görülen metinlerin özeti; gönderim öncesi yeniden okunur, değiştiyse gönderim 0. */
  var KANAL_TUR = { email: 'posta', gmail: 'posta', whatsapp: 'wa', instagram: 'ig' };
  var SAHIP = null;
  function parmak(l) {
    var t = l.map(function (m) { return m.id + '\u0001' + m.ham; }).join('\u0002'), h = 2166136261;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16);
  }
  function mesajaCevir(m) {
    var ham = String(m.content || ''), k = ham.match(/^Subject:\s*(.*?)\r?\n\r?\n?([\s\S]*)$/), l = m.leads || {};
    return { id: m.id, ham: ham, konu: k ? k[1] : '', metin: k ? k[2] : ham, kime: l.business_name || 'Adsız kayıt', tur: l.segment || '', ilce: l.district || '', neden: l.score_reasoning || '' };
  }
  function partiOku(sahip) {
    /* §FH: zamanlanan parti (status scheduled: sınır doldu, onay korundu, pencere notta) de okunur, ayrı sorguyla ve satırın kendi durumuyla;
       durum ve not sunucunun yazdığı gibi taşınır */
    var sutun = 'batches?select=id,name,created_at,status,note,channels(type,identifier)&owner_id=eq.' + sahip, sira = '&order=created_at.desc&limit=50';
    return Promise.all([O.iste(sutun + '&status=eq.awaiting_approval' + sira),
      O.iste(sutun + '&status=eq.scheduled' + sira).then(function (z) { return (z || []).filter(function (x) { return x.status === 'scheduled'; }); })]).then(function (r) {
      var b = (r[0] || []).concat(r[1]); if (!b.length) return [];
      return O.iste('messages?select=id,batch_id,content,status,leads!lead_id(business_name,segment,district,score_reasoning)&owner_id=eq.' + sahip
        + '&direction=eq.out&status=not.in.(sent,failed)&batch_id=in.(' + b.map(function (x) { return x.id; }).join(',') + ')&order=created_at.asc&limit=500').then(function (m) {
        return b.map(function (x) {
          var l = (m || []).filter(function (y) { return y.batch_id === x.id; }).map(mesajaCevir), c = x.channels || {};
          return { id: x.id, kanal: KANAL_TUR[c.type] || 'posta', saat: saat(x.created_at), gun: gun(x.created_at), olusma: new Date(x.created_at).getTime(),
            tek: String(x.name || '').indexOf('Tek e-posta') === 0, mesajlar: l, parmak: parmak(l), parti_durumu: x.status || 'awaiting_approval', not: x.note || '' };
        }).filter(function (x) { return x.mesajlar.length > 0; });
      });
    });
  }
  /* Onay: iş ortağının parti ayrıntısındaki açık dokunuşu. Eski uygulamanın yolu birebir: sahibin jetonuyla /approve-batch {batch_id}
     (sunucu onay kaydını yazar, gönderimi metin özeti onay kaydıyla aynıysa yapar). Önce parti yeniden okunur: görülen metin değiştiyse istek 0. */
  function partiOnayla(id, gorulen) {
    var o = O && O.oku(); if (!o || !SAHIP) return Promise.resolve({ durum: 'giris_yok' });
    if (!id || !gorulen) return Promise.resolve({ durum: 'dokunus_yok' });
    return partiOku(SAHIP).then(function (l) {
      var p = l.filter(function (x) { return x.id === id; })[0];
      if (!p) return { durum: 'bulunamadi' };
      if (p.parmak !== gorulen) return { durum: 'muhur_uyusmuyor' };
      return fetch(O.URL + '/functions/v1/claude-proxy/approve-batch', { method: 'POST', body: JSON.stringify({ batch_id: id }),
        headers: { Authorization: 'Bearer ' + o.token, apikey: O.ANON, 'Content-Type': 'application/json' } }).then(function (r) {
        return r.text().then(function (t) {
          var j = {}; try { j = t ? JSON.parse(t) : {}; } catch (e) { j = { error: t }; }
          if (!r.ok) return { durum: 'hata', mesaj: j.error || ('HTTP ' + r.status) };
          var b = j.batches || [];
          if (!b.length) return { durum: 'gonderilmedi', mesaj: j.note || '' };
          /* sunucu parti başına { sent, errors } döner (İYS kapısı · kanal bağlı değil …): hiç gitmediyse başarı sayılmaz, sebep taşınır */
          var hatalar = [].concat.apply([], b.map(function (x) { return x.errors || []; })).map(String);
          var sayi = b.reduce(function (a, x) { return a + Math.max(0, x.sent_count || x.sent || 0); }, 0);
          /* §FH1: sınır doldu, kalan sonraki pencereye zamanlandı (parti_durumu 'scheduled'): başarısızlık değil; parti_durumu · pencere · ertelenen sunucudan aynen */
          var zam = b.filter(function (x) { return x.parti_durumu === 'scheduled'; })[0];
          if (zam) return { durum: 'zamanlandi', parti_durumu: 'scheduled', pencere: zam.pencere || null, sayi: sayi,
            ertelenen: b.reduce(function (a, x) { return a + (Number.isInteger(x.ertelenen) && x.ertelenen > 0 ? x.ertelenen : 0); }, 0), hatalar: hatalar, test: !!j.sandbox };
          if (!sayi && hatalar.length) return { durum: 'gonderilemedi', mesaj: hatalar.join('; ') };
          var s = { durum: 'gonderildi', sayi: sayi, test: !!j.sandbox }; if (hatalar.length) s.hatalar = hatalar; return s;
        });
      });
    });
  }
  /* Reddet: eski uygulamanın İptal yolu (parti cancelled; satırlar silinmez, gönderim 0). Düzenle: ileti metni; onay sunucuda yeni özetle yeniden istenir. */
  function partiReddet(id) { return SAHIP ? O.iste('batches?id=eq.' + id + '&owner_id=eq.' + SAHIP, { status: 'cancelled' }, 'PATCH') : Promise.reject(new Error('oturum yok')); }
  function mesajDuzenle(id, konu, metin) {
    var ham = konu ? 'Subject: ' + konu + '\n\n' + metin : metin;
    return SAHIP ? O.iste('messages?id=eq.' + id + '&owner_id=eq.' + SAHIP, { content: ham }, 'PATCH') : Promise.reject(new Error('oturum yok'));
  }

  /* KİKS §EH aşama 3 · §CW2 · §CZ3: ayarlar ve bağla, eski uygulamanın uçları birebir (yeni uç yok).
     Gizli değer: kanal satırında credentials hiç istenmez; işletme satırından yalnız ekrana giden alanlar ayıklanır (meta'da anahtar olabilir,
     ekrana ve günlüğe yazılmaz). Gmail: eski uygulamanın Google izni (gmail.send + gmail.readonly, offline + consent), dönüş /app'e;
     dönüşte kanal satırı eski uygulamanın applyChannelBinding'i gibi yazılır. */
  var SB_MODUL = 'https://esm.sh/@supabase/supabase-js@2.117.1';
  var GMAIL_KAPSAM = 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.readonly';
  var BAG = 'recla.binding';
  var SISTEM = null;
  function isletmeAyikla(o) {
    var m = o.meta || {};
    return { ad: o.business_name || '', icp: o.icp || '', sehir: o.city || '', wa: o.whatsapp_phone || o.wa_phone || '', plan: o.plan || '', mailKanal: m.mail_channel || '', site: m.website || '' };
  }
  function ayarOku(sahip) {
    return Promise.all([
      O.iste('owners?select=*&id=eq.' + sahip).then(function (r) { var o = r && r[0]; SISTEM = o && o.meta ? o.meta.active_system_id || null : null; return o ? isletmeAyikla(o) : null; }),
      O.iste('channels?select=type,status,active,identifier&owner_id=eq.' + sahip)
    ]).then(function (x) {
      var k = {};
      (x[1] || []).forEach(function (c) { var o = k[c.type]; if (!o || c.status === 'connected') k[c.type] = { durum: c.status || 'disconnected', aktif: c.active !== false, kimlik: c.identifier || '' }; });
      return { isletme: x[0], kanal: k };
    });
  }
  /* İşletme kaydı: eski uygulamanın owners güncellemesi (business_name · icp · city); boş ad yazılmaz */
  /* Karşılama (aşama 4 · tek alan): yalnız web sitesi adresi. owners'ta sütunu yok; meta.website'e yazılır
     (gmailBagla'nın oku-birleştir-yaz yolu: meta'daki öteki anahtarlar korunur). Boş adres yazılmaz, istek yok. */
  function karsilamaKaydet(a) {
    if (!SAHIP) return Promise.reject(new Error('oturum yok'));
    var site = a && String(a.site || '').trim();
    if (!site) return Promise.reject(new Error('boş'));
    return O.iste('owners?select=meta&id=eq.' + SAHIP).then(function (r) {
      var m = (r && r[0] && r[0].meta) || {}; m.website = site;
      return O.iste('owners?id=eq.' + SAHIP, { meta: m }, 'PATCH');
    });
  }
  function isletmeKaydet(alan) {
    if (!SAHIP) return Promise.reject(new Error('oturum yok'));
    var g = {};
    if (alan.ad != null && String(alan.ad).trim()) g.business_name = String(alan.ad).trim();
    if (alan.icp != null) g.icp = String(alan.icp).trim();
    if (alan.sehir != null) g.city = String(alan.sehir).trim();
    if (!Object.keys(g).length) return Promise.resolve(null);
    return O.iste('owners?id=eq.' + SAHIP, g, 'PATCH');
  }
  /* Site teşhisi (recla-bilinc#833): sonucun özeti (RC_KABUK_TESHIS.ozet) owners.meta.site_teshis'e yazılır; son teşhis tek kayıt.
     site_audits lead satırına bağlı (lead_id zorunlu), sahibin kendi sitesi için değil; yeni göç gerekmez. Oku-birleştir-yaz: meta'nın öteki anahtarları korunur. */
  function teshisKaydet(oz) {
    if (!SAHIP) return Promise.reject(new Error('oturum yok'));
    if (!oz || typeof oz !== 'object' || !oz.zaman) return Promise.reject(new Error('boş'));
    return O.iste('owners?select=meta&id=eq.' + SAHIP).then(function (r) {
      var m = (r && r[0] && r[0].meta) || {}; m.site_teshis = oz;
      return O.iste('owners?id=eq.' + SAHIP, { meta: m }, 'PATCH');
    });
  }
  /* Kanal aç/kapa: eski uygulamanın persistChannelActive'i (bağlantı kalır, yalnız active) */
  function kanalAktif(tur, aktif) {
    return SAHIP ? O.iste('channels?owner_id=eq.' + SAHIP + '&type=eq.' + tur, { active: !!aktif }, 'PATCH') : Promise.reject(new Error('oturum yok'));
  }
  function sbIstemci() { return import(SB_MODUL).then(function (m) { return m.createClient(O.URL, O.ANON); }); }
  /* Gmail bağla: eski uygulama önce mail kanalını meta'ya yazar, sonra Google iznine gider (tarayıcı Google'a geçer) */
  function gmailBagla() {
    if (!SAHIP) return Promise.reject(new Error('oturum yok'));
    return O.iste('owners?select=meta&id=eq.' + SAHIP).then(function (r) {
      var m = (r && r[0] && r[0].meta) || {}; m.mail_channel = 'user_gmail_oauth';
      return O.iste('owners?id=eq.' + SAHIP, { meta: m }, 'PATCH');
    }).then(sbIstemci).then(function (sb) {
      try { localStorage.setItem(BAG, 'email'); } catch (e) {}
      return sb.auth.signInWithOAuth({ provider: 'google', options: { scopes: GMAIL_KAPSAM, queryParams: { access_type: 'offline', prompt: 'consent' }, redirectTo: location.origin + '/app' } });
    }).then(function (x) { if (x && x.error) { try { localStorage.removeItem(BAG); } catch (e) {} throw new Error(x.error.message || 'izin başlatılamadı'); } });
  }
  function bagBekliyor() {
    var b = null; try { b = localStorage.getItem(BAG); } catch (e) {}
    return b === 'email' && /(?:^|[#&?])(?:access_token|code)=/.test(location.hash + location.search);
  }
  /* Dönüş: supabase-js adresteki izni oturuma çevirir; sağlayıcı jetonu yalnız kanal satırına yazılır (ekran ve günlük 0) */
  function bagDonus(sahip) {
    try { localStorage.removeItem(BAG); } catch (e) {}
    return sbIstemci().then(function (sb) { return sb.auth.getSession(); }).then(function (x) {
      var o = x && x.data && x.data.session;
      if (!o || !o.provider_token) throw new Error('izin dönüşü okunamadı');
      var cr = { access_token: o.provider_token || null, refresh_token: o.provider_refresh_token || null, user_email: (o.user && o.user.email) || null, granted_at: new Date().toISOString() };
      var y = { status: 'connected', active: true, identifier: (o.user && o.user.email) || null, credentials: cr };
      /* aktif sistem dönüşte okunur (ayar okuması bağlamadan sonra gelir) */
      return O.iste('owners?select=meta&id=eq.' + sahip).then(function (r) { var m = (r && r[0] && r[0].meta) || {}; SISTEM = m.active_system_id || null; })
        .then(function () { return O.iste('channels?select=id&owner_id=eq.' + sahip + '&type=eq.email&system_id=' + (SISTEM ? 'eq.' + SISTEM : 'is.null')); }).then(function (l) {
        var c = l && l[0];
        return c ? O.iste('channels?id=eq.' + c.id, y, 'PATCH')
          : O.iste('channels', Object.assign({ owner_id: sahip, system_id: SISTEM, type: 'email' }, y));
      });
    }).then(function () { return huniDamga(sahip, 'gmail_bound_at'); }).then(function () {
      try { history.replaceState(null, '', location.pathname + '#ayarlar'); } catch (e) {}
      return 'baglandi';
    });
  }
  /* Huni damgası: eski uygulamanın rcHuniDamga'sı (owners.meta.funnel; ilk yazan kazanır, üzerine yazılmaz; ölçüm ürünü bloklamaz) */
  function huniDamga(sahip, alan) {
    return O.iste('owners?select=meta&id=eq.' + sahip).then(function (r) {
      var m = (r && r[0] && r[0].meta) || {}, f = m.funnel || {};
      if (f[alan]) return null;
      var yf = Object.assign({}, f); yf[alan] = new Date().toISOString();
      return O.iste('owners?id=eq.' + sahip, { meta: Object.assign({}, m, { funnel: yf }) }, 'PATCH');
    }).then(null, function () { return null; });
  }
  /* Bildirim izni: eski uygulamanın aboneOl'u (izin · /api/push-anahtar · pushManager · rpc push_abone_ol) */
  function base64Bayt(s) { var t = String(s).replace(/-/g, '+').replace(/_/g, '/'); var h = atob(t + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(h, function (c) { return c.charCodeAt(0); }); }
  function b64u(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function bildirimDurum() {
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return Promise.resolve('desteklenmiyor');
    var bagimsiz = false; try { bagimsiz = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) {}
    if (!bagimsiz) return Promise.resolve('ana_ekran');   /* eski uygulamanın ekranBagimsiz denetimi: iPhone'da bildirim yalnız ana ekrana eklenmiş uygulamaya gelir */
    if (Notification.permission === 'denied') return Promise.resolve('reddedildi');
    return navigator.serviceWorker.getRegistration().then(function (k) { return k ? k.pushManager.getSubscription() : null; }).then(function (a) { return a && Notification.permission === 'granted' ? 'acik' : 'kapali'; }, function () { return 'kapali'; });
  }
  function bildirimAc() {
    return Notification.requestPermission().then(function (izin) {
      if (izin !== 'granted') return { durum: 'izin_yok' };
      return fetch('/api/push-anahtar', { headers: { accept: 'application/json' } }).then(function (y) { return y.json().catch(function () { return {}; }).then(function (js) { return { ok: y.ok, js: js }; }); }).then(function (a) {
        if (!a.ok || !a.js.anahtar) return { durum: 'anahtar_yok' };
        /* yeni kabuk servis çalışanını kendiliğinden kaydetmez; bildirim izni açılırken kaydedilir (yoksa ready hiç dolmaz) */
        return navigator.serviceWorker.register('/sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (k) { return k.pushManager.getSubscription().then(function (s) { return s || k.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64Bayt(a.js.anahtar) }); }); })
          .then(function (ab) { return O.iste('rpc/push_abone_ol', { p_endpoint: ab.endpoint, p_p256dh: b64u(ab.getKey('p256dh')), p_auth: b64u(ab.getKey('auth')), p_cihaz: (navigator.userAgent || '').slice(0, 200) }); })
          .then(function () { return { durum: 'acik' }; });
      });
    });
  }

  function yukle() {
    var oturum = O && O.oku();
    if (!oturum) return Promise.resolve(null);
    var hatalar = [];
    return O.iste('owners?select=id,business_name,city,icp,package_summary,brand_color,site:meta->>website,teshis:meta->site_teshis&auth_user_id=eq.' + oturum.uid).then(function (r) {
      var o = r && r[0];
      if (!o && !yukle.acildi) { yukle.acildi = true; return isletmeAc(oturum).then(yukle, function (h) { log('işletme kaydı', h); return { oturum: oturum, owner: null, kisi: ilkAd(null, oturum), hatalar: hatalar.concat('isletme') }; }); }
      if (!o) return { oturum: oturum, owner: null, kisi: ilkAd(null, oturum), hatalar: hatalar };
      SAHIP = o.id;
      var bag = bagBekliyor() ? bagDonus(o.id).then(function (x) { return x; }, function (h) { log('bağla', h && h.message); return 'hata'; }) : Promise.resolve(null);
      var bugun = new Date(); bugun.setHours(0, 0, 0, 0); var b = bugun.toISOString();
      return Promise.all([
        guvenli('onay', O.iste('approvals?select=id,summary,payload,content_hash,subject_type,created_at,expires_at&status=eq.pending&subject_type=like.dis_eylem:*&order=created_at.desc&limit=100'), [], hatalar),
        guvenli('karar', O.iste('approvals?select=id,summary,status,decided_at&status=in.(approved,rejected)&order=decided_at.desc&limit=20'), [], hatalar),
        guvenli('aday', O.iste('leads?select=*&order=created_at.desc&limit=200'), [], hatalar),
        guvenli('cevap', O.iste('messages?select=id,lead_id,content,created_at,read_at,leads!lead_id(business_name)&direction=eq.in&order=created_at.desc&limit=50'), [], hatalar),
        guvenli('sohbet', O.iste('chat_sessions?select=id,title,updated_at&order=updated_at.desc&limit=50'), [], hatalar),
        guvenli('sayac', O.iste('daily_counters?select=today_reached,today_replies'), [], hatalar),
        bag.then(function () { return guvenli('kanal', O.iste('channels?select=type,status,active'), [], hatalar); }),
        guvenli('parti', partiOku(o.id), [], hatalar),
        bag.then(function (b) { return guvenli('ayar', ayarOku(o.id), null, hatalar).then(function (a) { if (a) a.bag = b; return a; }); })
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
          owner: { id: o.id, ad: ad, harf: ad.charAt(0).toLocaleUpperCase('tr-TR'), renk: o.brand_color || '#20201F', tur: o.icp || '', ozet: o.package_summary || '', sehir: o.city || '', site: o.site || '', teshis: o.teshis && typeof o.teshis === 'object' ? o.teshis : null },
          onay: onay, musteri: musteri, cevap: cevap, parti: x[7], ayar: x[8],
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

  /* Aşama 1: kabuk sohbeti eski uygulamanın kullandığı sohbet ucuna bağlanır (aynı uç, jeton, gövde ve akış; yeni uç yok). Gövdede yalnız metin ve
     sohbet kimliği (kişisel veri dış isteğe yazılmaz). Sohbet gönderim/onay ucu çağırmaz; dış ileti yalnız partiOnayla'dan, onay ekranındaki dokunuşla gider.
     Olaylar: sohbet kimliği, metin parçası, araç başladı/bitti, hata, bitti. */
  var SOHBET_OLAY = { session_ready: 'oturum', text: 'metin', tool_use_start: 'arac', tool_result: 'arac_bitti', error: 'hata', cap_hit: 'sinir', done: 'bitti' };
  function sohbetOlay(blok, olay) {
    var tur = '', veri = '';
    blok.split('\n').forEach(function (s) { if (s.indexOf('event: ') === 0) tur = s.slice(7).trim(); else if (s.indexOf('data: ') === 0) veri += s.slice(6); });
    var t = SOHBET_OLAY[tur]; if (!t) return;
    var d = {}; try { d = veri ? JSON.parse(veri) : {}; } catch (e) { d = {}; }
    if (t === 'oturum') { if (d.session_id) olay({ tur: t, id: d.session_id }); }
    else if (t === 'metin') { if (d.delta) olay({ tur: t, parca: String(d.delta) }); }
    else if (t === 'arac') olay({ tur: t, id: d.id, ad: d.name });
    else if (t === 'arac_bitti') olay({ tur: t, id: d.id, hata: !!d.is_error });
    else if (t === 'hata') olay({ tur: t, mesaj: String(d.message || d.error || tur) });
    else if (t === 'sinir') olay(d.message_user ? { tur: t, mesaj: String(d.message_user) } : { tur: 'hata', mesaj: String(d.message || d.error || tur) });
    else olay({ tur: t });
  }
  function sohbet(metin, oturumId, olay, kesKaydet) {
    var o = O && O.oku(); if (!o) return Promise.reject(new Error('oturum yok'));
    var ac = typeof AbortController === 'function' ? new AbortController() : null;
    if (ac && kesKaydet) kesKaydet(function () { ac.abort(); });
    var govde = { content: String(metin) }; if (oturumId) govde.session_id = oturumId;
    return fetch(O.URL + '/functions/v1/claude-proxy/chat', {
      method: 'POST', signal: ac ? ac.signal : undefined, body: JSON.stringify(govde),
      headers: { Authorization: 'Bearer ' + o.token, apikey: O.ANON, 'Content-Type': 'application/json', Accept: 'text/event-stream' }
    }).then(function (r) {
      var yeni = r.headers && r.headers.get && r.headers.get('x-recla-session-id'); if (yeni) olay({ tur: 'oturum', id: yeni });
      if (!r.ok) return r.text().then(function (t) { var m = t, j = null; try { j = JSON.parse(t); m = j.message || j.error || t; } catch (e) {} if (j && j.message_user) olay({ tur: 'sinir', mesaj: String(j.message_user) }); else olay({ tur: 'hata', mesaj: 'HTTP ' + r.status + ' · ' + String(m).slice(0, 200) }); });
      if (!r.body || !r.body.getReader) { olay({ tur: 'hata', mesaj: 'akış yok' }); return; }
      var ok = r.body.getReader(), dec = new TextDecoder(), tampon = '';
      function adim() {
        return ok.read().then(function (x) {
          if (x.done) { if (tampon.trim()) sohbetOlay(tampon, olay); return; }
          tampon += dec.decode(x.value, { stream: true });
          var b = tampon.split('\n\n'); tampon = b.pop() || ''; b.forEach(function (k) { if (k.trim()) sohbetOlay(k, olay); });
          return adim();
        });
      }
      return adim();
    });
  }

  window.RC_KABUK = { beyin: beyin, yukle: yukle, mesajlar: mesajlar, karar: karar, adayGuncelle: adayGuncelle, sohbet: sohbet, partiOku: function () { return SAHIP ? partiOku(SAHIP) : Promise.resolve([]); }, partiOnayla: partiOnayla, partiReddet: partiReddet, mesajDuzenle: mesajDuzenle,
    ayarOku: function () { return SAHIP ? ayarOku(SAHIP) : Promise.resolve(null); }, isletmeKaydet: isletmeKaydet, karsilamaKaydet: karsilamaKaydet, teshisKaydet: teshisKaydet, kanalAktif: kanalAktif, gmailBagla: gmailBagla, bildirimDurum: bildirimDurum, bildirimAc: bildirimAc, LEAD_DURUM: LEAD_DURUM, DURUM_LEAD: DURUM_LEAD };
})();

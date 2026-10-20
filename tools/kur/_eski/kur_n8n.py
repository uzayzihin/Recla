# n8n akışı: recla.app/teshis → /webhook/teshis-formu → Recla lead + rıza + bildirim + anında e-posta (mail-outbound üzerinden)
import json, pathlib
WT=pathlib.Path(os.environ.get("RECLA_HEDEF", pathlib.Path(__file__).resolve().parent.parent.parent))
ornek=json.load(open(WT/"n8n-workflows/wa-inbound.json"))
PG={"postgres":{"id":"recla-postgres","name":"Recla Supabase Postgres"}}
P="Payload parse + normalize"; Q="Recla owner + lead + riza (tek sorgu)"

PARSE_JS = r"""// Form → temiz alanlar. Vercel /api/teshis zaten doğruladı; burası ikinci hat (webhook doğrudan çağrılırsa).
const b = ($json.body && typeof $json.body === 'object') ? $json.body : ($json || {});
const s = (v, n) => String(v == null ? '' : v).replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, n);
const ad = s(b.ad, 80), isletme = s(b.isletme, 120), eposta = s(b.eposta, 120).toLowerCase();
let tel = s(b.telefon, 24).replace(/[^\d+]/g, '');
if (tel.startsWith('00')) tel = '+' + tel.slice(2);
if (/^0\d{10}$/.test(tel)) tel = '+90' + tel.slice(1);
else if (/^5\d{9}$/.test(tel)) tel = '+90' + tel;
else if (/^90\d{10}$/.test(tel)) tel = '+' + tel;
const gecerli = ad.length >= 2 && isletme.length >= 2 && /^\+\d{10,15}$/.test(tel)
  && (!eposta || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(eposta));
const dil = b.dil === 'en' ? 'en' : 'tr';
const iys_eposta = b.iys_eposta === true && !!eposta;
// Cal.com 15 dk etkinlik linki hazır olunca buraya (KARAR-kurulum-form.md §b7). Boşken e-posta "aramada söyle" der.
const TAKVIM = '';
const telGoster = /^\+90\d{10}$/.test(tel)
  ? '0' + tel.slice(3, 6) + ' ' + tel.slice(6, 9) + ' ' + tel.slice(9, 11) + ' ' + tel.slice(11, 13) : tel;
const alindi = s(b.alindi, 40) || new Date().toISOString();
const raw = { kaynak: 'teshis_formu', form: { ad, telefon: tel, isletme, eposta: eposta || null, iys_eposta, dil,
  ulke: s(b.ulke, 8) || null, kaynak_url: s(b.kaynak, 300) || null, alindi } };
// Anında e-posta metni (KARAR §b4 kalıbı, birebir). Alt bilgi (m.8/2 + ret) mail-outbound ekler; burada yazılmaz.
const konu = dil === 'en' ? isletme + ': your diagnosis call' : isletme + ' için teşhis saatin';
const govde = dil === 'en'
  ? [ad + ', your diagnosis request has been received.',
     'You will get a call at ' + telGoster + ' within five minutes. ' + (TAKVIM ? 'Not a good time? Pick your own slot: ' + TAKVIM : 'Not a good time? Say so on the call; we will pick a time together.'),
     'What comes out of the call: where customers leak out of your business, and the one project that brings in money.',
     'You get one call; if there is no answer, one reminder the same day, then it stops.'].join('\n\n')
  : [ad + ', teşhis isteğin alındı.',
     'Beş dakika içinde ' + telGoster + ' numarasından aranacaksın. ' + (TAKVIM ? 'Uygun değilse saatini kendin seç: ' + TAKVIM : 'Uygun değilse aramada söyle; saati birlikte seçeriz.'),
     'Görüşmede çıkacak şey: işletmende müşterinin nereden kaçtığı ve parayı getiren tek proje önerisi.',
     'Bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.'].join('\n\n');
return [{ json: { gecerli, ad, isletme, telefon: tel, telefon_goster: telGoster, eposta: eposta || null, iys_eposta, dil,
  kaynak_url: raw.form.kaynak_url || 'https://recla.app/teshis', ulke: raw.form.ulke, raw_json: JSON.stringify(raw), konu, govde, alindi } }];"""

LEAD_SQL = """-- Teşhis formu → Recla'nın KENDİ lead'i + rıza satırları. TEK ifade: yarım kayıt kalmaz.
-- Owner = owners.business_name 'Recla' (0075 ile aynı seçim). Telefon eşlemesi recla_norm_addr
-- ('whatsapp' kanalı = son 10 hane; 0051) — 0025'ten beri leads'te telefon/e-posta unique index
-- YOK, bu yüzden on conflict değil "bul → güncelle, yoksa ekle".
-- Rıza (0047): arama için channel='call' (talep kaydı, kanıt = form sayfası); e-posta verildiyse
-- channel='email', kutu işaretliyse opt_in, değilse unknown; var olan opt_out ASLA opt_in'e
-- çevrilmez (yalnız kutu işaretliyse, o da yeni bir onaydır).
with o as (
  select id from owners where business_name = 'Recla' order by created_at limit 1
), mevcut as (
  select l.id
    from leads l, o
   where l.owner_id = o.id
     and recla_norm_addr('whatsapp', l.phone) = recla_norm_addr('whatsapp', $3)
   order by l.created_at desc
   limit 1
), guncel as (
  update leads l
     set contact_name  = $1,
         business_name = $2,
         email         = coalesce(nullif($4, ''), l.email),
         source        = coalesce(l.source, 'teshis_formu'),
         raw           = coalesce(l.raw, '{}'::jsonb) || $5::jsonb,
         status        = case when l.status in ('won','lost','rejected','unsubscribed') then l.status else 'replied' end,
         updated_at    = now()
   where l.id = (select id from mevcut)
  returning l.id, l.owner_id
), yeni as (
  insert into leads (owner_id, business_name, contact_name, phone, email, source, status, raw)
  select o.id, $2, $1, $3, nullif($4, ''), 'teshis_formu', 'replied', $5::jsonb
    from o
   where not exists (select 1 from mevcut)
  returning id, owner_id
), l as (
  select id, owner_id, false as yeni from guncel
  union all
  select id, owner_id, true  as yeni from yeni
), c_call as (
  insert into iys_consents (owner_id, channel, address, state, source, evidence_url, evidence_at, checked_at)
  select owner_id, 'call', $3, 'opt_in'::iys_state, 'manual', $6, now(), now() from l
  on conflict (owner_id, channel, lower(address)) do update
     set state = 'opt_in', source = 'manual', evidence_url = excluded.evidence_url, evidence_at = now(), checked_at = now()
  returning id
), c_mail as (
  insert into iys_consents (owner_id, channel, address, state, source, evidence_url, evidence_at, checked_at)
  select owner_id, 'email', $4, (case when $7::boolean then 'opt_in' else 'unknown' end)::iys_state, 'manual', $6, now(), now()
    from l
   where nullif($4, '') is not null
  on conflict (owner_id, channel, lower(address)) do update
     set state = case when excluded.state = 'opt_in' then 'opt_in'::iys_state else iys_consents.state end,
         source = 'manual', evidence_url = excluded.evidence_url, evidence_at = now(), checked_at = now()
  returning id
)
select l.id as lead_id, l.owner_id, l.yeni,
       (select count(*) from c_call) as call_riza,
       (select count(*) from c_mail) as email_riza
  from l"""

MSG_SQL = """-- Anında onay e-postası: yalnız taslak + kuyruk. Gönderim, kapı (ret / İYS / yasal kimlik) ve
-- m.8/m.9 alt bilgisi mail-outbound'da (KARAR-kurulum-form.md §b4, §b8). kind='notice' →
-- konu öneki "Bilgilendirme:" (mail-outbound NITELIK haritası).
insert into messages (owner_id, lead_id, direction, content, status, channel_type, kind, meta, created_at)
values ($1::uuid, $2::uuid, 'out', $3::text, 'queued', 'email', 'notice', $4::jsonb, now())
returning id"""

NOTIFY_BODY = """={{ JSON.stringify({
  from: 'Recla Teşhis <sistem@send.recla.app>',
  to: ['hello@recla.app'],
  reply_to: $('%(P)s').item.json.eposta || undefined,
  subject: 'Teşhis isteği: ' + $('%(P)s').item.json.isletme + ' · 5 dk sayacı başladı',
  text: [
    'Ad: ' + $('%(P)s').item.json.ad,
    'Telefon: ' + $('%(P)s').item.json.telefon_goster + '  (' + $('%(P)s').item.json.telefon + ')',
    'İşletme: ' + $('%(P)s').item.json.isletme,
    'E-posta: ' + ($('%(P)s').item.json.eposta || 'verilmedi'),
    'Haber kutusu: ' + ($('%(P)s').item.json.iys_eposta ? 'işaretli (e-posta opt_in)' : 'boş'),
    'Dil: ' + $('%(P)s').item.json.dil + ' · Ülke: ' + ($('%(P)s').item.json.ulke || '?'),
    'Alındı: ' + new Date($('%(P)s').item.json.alindi).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }) + ' (İstanbul)',
    'Lead: ' + $('%(Q)s').item.json.lead_id + ($('%(Q)s').item.json.yeni ? ' (yeni)' : ' (mevcut lead güncellendi)'),
    '',
    'Sayfa vaadi: beş dakika içinde bir arama; cevap yoksa aynı gün bir hatırlatma, sonra biter (CS Triage §3, JyW8M2wX).'
  ].join('\\n')
}) }}""" % {"P":P,"Q":Q}

STICKY = """## TEST EDILMEDI — nasil dogrulanir

Bu dosya **hic calistirilmadi**: yazildigi ortamda n8n de, canli veritabani da yok.
Sorgu, SEMA KOPYASI uzerinde (owners · leads · iys_consents · messages · recla_norm_addr)
yerel Postgres'te calistirildi: ilk gonderim yeni lead + 2 riza satiri, ikinci gonderim ayni
lead'i gunceller (yeni=false). Canlida ilk formdan sonra asagidaki 4 kontrol yapilir.

**On kosul:** `0001` (leads, messages) · `0047` (iys_consents) · `0051` (recla_norm_addr) ·
`0073`/`0075` (send_allowed, owner_compliance: Recla satiri) · `mail-outbound.json` aktif.

**Credential / ortam:**
- Webhook dugumunde kimlik dogrulamasi YOK (send-mail, lead-search ile ayni): form zaten halka acik,
  suzgec = Vercel'deki alan dogrulamasi + bal kupu. Istenirse Header Auth eklenir; `api/teshis.js`
  `N8N_TESHIS_SECRET` ortam degiskenini `x-recla-teshis-key` basliginda zaten gonderir.
- Postgres: `Recla Supabase Postgres` (diger akislarla ayni).
- `RESEND_API_KEY` n8n Environment'ta (mail-outbound ile ayni ad). Gonderici alan adi
  `send.recla.app` Resend'de dogrulanmis olmali (mail-outbound'un varsayilani).
- `mail-outbound'a ver` dugumu kendi n8n'ine HTTP ile gider: https://n8n.recla.app/webhook/send-mail
  (kapi mesaji bloklarsa 409/422 doner; bu akis DURMAZ, onay ekrani zaten gitti).

| # | Kontrol | Beklenen |
|---|---|---|
| 1 | `curl -X POST https://n8n.recla.app/webhook/teshis-formu -H 'content-type: application/json' -H 'x-recla-teshis-key: …' -d '{"ad":"Test","telefon":"0532 000 00 00","isletme":"Test Klima","eposta":"","iys_eposta":false,"dil":"tr"}'` | `{"ok":true,"lead_id":…,"yeni":true}` |
| 2 | `select contact_name, phone, status, source, raw->'form' from leads where source='teshis_formu' order by created_at desc limit 1` | telefon `+905320000000`, status `replied` |
| 3 | `select channel, state, source from iys_consents where address in ('+905320000000')` | `call · opt_in · manual` |
| 4 | Ayni curl bir daha | `yeni:false`, leads'te ikinci satir YOK |
| 5 | hello@recla.app gelen kutusu | "Teşhis isteği: Test Klima · 5 dk sayacı başladı" |
| 6 | E-postali gonderim → `messages` (kind notice, status queued→sent/blocked) + gelen kutuda "Bilgilendirme: Test Klima için teşhis saatin" ve alt bilgide **calisan** ret linki (eYc0AuQE arizasi) | |

Yapilmayan: SMS yok (KARAR §b6), WhatsApp bildirimi yok (iletisim.html "yakinda"), Cal.com linki bos
(TAKVIM sabiti, Payload parse dugumunde)."""

nodes=[
 {"parameters":{"httpMethod":"POST","path":"teshis-formu","responseMode":"responseNode","options":{}},
  "id":"webhook-trigger","name":"Webhook POST /teshis-formu","type":"n8n-nodes-base.webhook","typeVersion":2,"position":[200,300],"webhookId":"teshis-formu"},
 {"parameters":{"jsCode":PARSE_JS},"id":"parse","name":P,"type":"n8n-nodes-base.code","typeVersion":2,"position":[440,300]},
 {"parameters":{"conditions":{"boolean":[{"value1":"={{ $json.gecerli }}","value2":"true"}]}},"id":"if-gecerli","name":"Gecerli mi?","type":"n8n-nodes-base.if","typeVersion":1,"position":[680,300]},
 {"parameters":{"operation":"executeQuery","query":LEAD_SQL,"options":{"queryReplacement":"={{ [ $json.ad, $json.isletme, $json.telefon, $json.eposta || '', $json.raw_json, $json.kaynak_url, $json.iys_eposta ] }}"}},
  "id":"lead-upsert","name":Q,"type":"n8n-nodes-base.postgres","typeVersion":2.4,"position":[940,200],"credentials":PG},
 {"parameters":{"respondWith":"json","responseBody":"={{ JSON.stringify({ ok: true, lead_id: $json.lead_id, yeni: $json.yeni }) }}","options":{}},
  "id":"respond-ok","name":"Respond OK","type":"n8n-nodes-base.respondToWebhook","typeVersion":1,"position":[1200,200]},
 {"parameters":{"url":"https://api.resend.com/emails","method":"POST","sendHeaders":True,
   "headerParameters":{"parameters":[{"name":"Authorization","value":"=Bearer {{ $env.RESEND_API_KEY }}"},{"name":"Content-Type","value":"application/json"}]},
   "sendBody":True,"specifyBody":"json","jsonBody":NOTIFY_BODY,"options":{"timeout":15000}},
  "id":"notify-yusuf","name":"Yusuf'a bildirim (Resend)","type":"n8n-nodes-base.httpRequest","typeVersion":4.2,"position":[1460,200],"onError":"continueRegularOutput"},
 {"parameters":{"conditions":{"string":[{"value1":"={{ $('%s').item.json.eposta || '' }}"%P,"operation":"isNotEmpty"}]}},
  "id":"if-eposta","name":"E-posta verildi mi?","type":"n8n-nodes-base.if","typeVersion":1,"position":[1720,200]},
 {"parameters":{"operation":"executeQuery","query":MSG_SQL,"options":{"queryReplacement":"={{ [ $('%s').item.json.owner_id, $('%s').item.json.lead_id, $('%s').item.json.govde, JSON.stringify({ subject: $('%s').item.json.konu, teshis_formu: true }) ] }}"%(Q,Q,P,P)}},
  "id":"msg-insert","name":"messages.out (teshis onayi, queued)","type":"n8n-nodes-base.postgres","typeVersion":2.4,"position":[1980,100],"credentials":PG},
 {"parameters":{"url":"https://n8n.recla.app/webhook/send-mail","method":"POST","sendHeaders":True,
   "headerParameters":{"parameters":[{"name":"Content-Type","value":"application/json"}]},
   "sendBody":True,"specifyBody":"json","jsonBody":"={{ JSON.stringify({ message_id: $json.id, subject: $('%s').item.json.konu }) }}"%P,
   "options":{"timeout":30000,"response":{"response":{"neverError":True}}}},
  "id":"send-mail","name":"mail-outbound'a ver (/webhook/send-mail)","type":"n8n-nodes-base.httpRequest","typeVersion":4.2,"position":[2240,100],"onError":"continueRegularOutput"},
 {"parameters":{"respondWith":"json","responseCode":422,"responseBody":"={{ JSON.stringify({ ok: false, error: 'gecersiz_alan' }) }}","options":{}},
  "id":"respond-422","name":"Respond 422: gecersiz alan","type":"n8n-nodes-base.respondToWebhook","typeVersion":1,"position":[940,440]},
 {"parameters":{"content":STICKY,"height":640,"width":700},"id":"sticky-test","name":"TEST EDILMEDI - nasil dogrulanir","type":"n8n-nodes-base.stickyNote","typeVersion":1,"position":[160,-420]},
]
def c(*hedef): return {"main":[[{"node":h,"type":"main","index":0}] for h in hedef]}
connections={
 "Webhook POST /teshis-formu": c(P),
 P: c("Gecerli mi?"),
 "Gecerli mi?": {"main":[[{"node":Q,"type":"main","index":0}],[{"node":"Respond 422: gecersiz alan","type":"main","index":0}]]},
 Q: c("Respond OK"),
 "Respond OK": c("Yusuf'a bildirim (Resend)"),
 "Yusuf'a bildirim (Resend)": c("E-posta verildi mi?"),
 "E-posta verildi mi?": {"main":[[{"node":"messages.out (teshis onayi, queued)","type":"main","index":0}],[]]},
 "messages.out (teshis onayi, queued)": c("mail-outbound'a ver (/webhook/send-mail)"),
}
META={"description":"recla.app/teshis formu → Recla'nın kendi lead'i + rıza (call/email) + hello@ bildirimi + anında onay e-postası (mail-outbound üzerinden). Kaynak karar: Bilinc/recla/KARAR-kurulum-form.md §b1–b8.",
 "version":"1.0-teshis","requires_sql":["0001","0047","0051","0073","0075"],
 "cagiran":"Vercel api/teshis.js (aynı origin; N8N_TESHIS_WEBHOOK_URL + N8N_TESHIS_SECRET)",
 "test_edilmedi":"Yapışkan nota bak: canlıda hiç çalışmadı; sorgu şema kopyası üzerinde yerel Postgres'te doğrulandı."}
wf={"meta":META,"id":"teshis-formu","name":"Recla - Teşhis Formu (recla.app/teshis → lead + rıza + bildirim) [TR uyum]","nodes":nodes,"connections":connections,"settings":{"executionOrder":"v1"},"active":False}
out=WT/"n8n-workflows/teshis-formu.json"
out.write_text(json.dumps(wf,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
# bağlantı tutarlılığı
adlar={n["name"] for n in nodes}
for k,v in connections.items():
    assert k in adlar, k
    for dal in v["main"]:
        for h in dal: assert h["node"] in adlar, h
print("teshis-formu.json yazıldı:", len(nodes),"düğüm · meta:", wf["meta"])
pathlib.Path("teshis-lead.sql").write_text(LEAD_SQL,encoding="utf-8"); pathlib.Path("teshis-msg.sql").write_text(MSG_SQL,encoding="utf-8")

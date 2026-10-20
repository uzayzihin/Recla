#!/usr/bin/env python3
"""K76 tek kural · sınıf sözlüğü (şef 0fa03856, 9 Eki tur 5 düzeltmesi; hafıza gorunur-ad-kurali 9 Eki):
  ARAÇ   → görünür yüzden KALKAR (alıntı ise özet; başlık ise adsız). İstisna: "Google ile devam et" + yasal veri işleyen adı (alıntıda yok).
  KANAL  → KALIR (Google, Google Maps'te arama, Bing, Meta, Instagram, YouTube, Reddit, Telegram, Gmail adresi …).
  YZ     → KALIR (yapay zekâ ürün adı: ChatGPT/"chat gpt", Claude, Anthropic, Gemini-ürün olarak, Grok, Copilot, Perplexity, Codex …).
Bir YZ/kanal adı ARAÇ kipinde geçerse (… API · node · credential · OAuth · chat model düğümü) ARAÇ sayılır ("Google Maps API key" · "Gemini node").
Desenler büyük/küçük harfe ve yazım biçimine duyarsız (boşluklu, alan adı biçimi, ham altyazı yazımları: n8n → "NAN" · "N8N" · "n 8 n" · "NA10" · "n810";
lumrid → "LumRed" · "lamread" · "app.lumrid.com"; make.com → "make com"). Genel İngilizce sözcükle çakışan adlar yalnız büyük harfli özel ad biçiminde
(Clarity · Brave · Framer · Chrome · Notion · Instantly · Clay · NAN). Kaynak: külliyat (robot adları işçisinin turkce.py araç sözlüğü + üreticinin
ARAC_AD'ı + ölçer listesi + denetçinin 16'sı) + ham altyazıda ölçülen yazımlar; elle eklenen her desen bu dosyada, gerekçesiyle."""
import re
I = re.I
S = [  # (sınıf, ad, desen, bayrak)
 # ── ARAÇ ──
 ('arac', 'n8n', r'\bn\s?8\s?n\b|\bNA\s?10\b|\bn\s?810\b|\bn8(?=\s+and\s+google)|\bany 10\b', I), ('arac', 'n8n', r'\bNAN\b', 0),
 ('arac', 'Hunter', r'\bhunter(\s?\.\s?io)?\b', I), ('arac', 'Lumrid', r'\bl[au]m\s?r(?:e|i|ea)d\b|lumrid\.com', I), ('arac', 'Make.com', r'\bmake\s?\.?\s?com\b', I),
 ('arac', 'Docker', r'\bdocker\b', I), ('arac', 'Cloudflare', r'\bcloud\s?flare\b', I), ('arac', 'DigitalOcean', r'\bdigital\s?ocean\b|\bdroplets?\b', I),
 ('arac', 'Brave', r'\bBrave\b', 0), ('arac', 'Brave', r'\bbrave\s(search|browser|api)\b', I), ('arac', 'SerpAPI', r'\bserp\s?api\b|\bserper\b', I),
 ('arac', 'Google Sheets', r'\bgoogle\s?sheets?\b|\bsheets\s?api\b', I), ('arac', 'Google Drive', r'\bgoogle\s?drive\b|\bdrive\s(api|connector)\b', I),
 ('arac', 'Google Docs', r'\bgoogle\s?docs?\b', I), ('arac', 'Google Cloud Console', r'\bgoogle\s?cloud\s?console\b', I), ('arac', 'Google Cloud Console', r'\bGCC\b', 0),
 ('arac', 'Google Tag Manager', r'\bgoogle\s?tag\s?manager\b', I), ('arac', 'Google Tag Manager', r'\bTag Manager\b|\bGTM\b', 0),   # küçük harfli 'tag manager' genel kategori sözcüğü
 ('arac', 'Places API', r'\b(google\s)?places?\s?api\b|\bgoogle\s?places\b', I),
 ('arac', 'Geocoding API', r'\bgeocoding\b', I), ('arac', 'Google Maps API', r'\b(google\s)?maps\s?(platform|api|javascript api)\b', I),
 ('arac', 'Canva', r'\bcanva(\.com)?\b', I), ('arac', 'Clarity', r'\bClarity\b', 0), ('arac', 'Stripe', r'\bstripe\b', I),
 ('arac', 'site kurucu', r'\bwordpress\b|\bwix\b|\bsquarespace\b|\bwebflow\b|\belementor\b', I), ('arac', 'site kurucu', r'\bFramer\b', 0),
 ('arac', 'HubSpot', r'\bhubspot\b', I), ('arac', 'peec.ai', r'\bpeec\s?\.?\s?ai\b', I), ('arac', 'keyword.com', r'\bkeyword\s?\.\s?com\b', I),
 ('arac', 'Semrush', r'\bsemrush\b|\bahrefs\b|\banswerthepublic\b', I), ('arac', 'Chrome', r'\bChrome\b', 0), ('arac', 'WebMCP', r'\bwebmcp\b', I),
 ('arac', 'Postman', r'\bpostman\b', I), ('arac', 'Notion', r'\bNotion\b', 0), ('arac', 'otomasyon/veri aracı', r'\bairtable\b|\bzapier\b|\bapify\b|\boutscraper\b|\bsupabase\b|\bvercel\b|\blemlist\b|\bcalendly\b|\bcallrail\b|\btwilio\b|\bvapi\b|\belevenlabs\b|\bhotjar\b|\bopen\s?router\b', I),
 ('arac', 'Instantly', r'\bInstantly\b(?!,)', 0), ('arac', 'Clay', r'\bClay\b', 0),
 ('arac', 'akış adımı', r'\bappend\s?rows?\b|\bget\s?rows?\b|\bgetrows?\b|\bupdate\s?row\b|\bloop over items\b|\bsplit (out|in batches)\b|\bhttp request\b|\bschedule trigger\b|\bcode in javascript\b|\bedit fields\b|\bX-Goog-FieldMask\b|\boutput json parse\b', I),
 ('arac', 'maxItems', r'\bmaxItems\b', 0),
 ('arac', 'GoHighLevel', r'\bgo\s?high\s?level\b|\bgohighlevel\b|\bGHL\b', I), ('arac', 'CallRail', r'\bcall\s?rail\b', I), ('arac', 'SearchAPI', r'\bsearch\s?api(\s?\.\s?io)?\b', I), ('arac', 'field mask', r'\bx\s?-?\s?google\s?field\s?mask\b', I),
 # YZ/kanal adı ARAÇ kipinde (bağlantı · düğüm · kimlik bilgisi · OAuth · sohbet modeli düğümü)
 ('arac', 'YZ/kanal bağlantısı', r'\b(gemini|google gemini|openai|open ai|claude|anthropic|chatgpt|gpt|gmail|telegram)\s(api|apl|node|credentials?|oauth2?|chat model|send message)\b|\bgoogle gemini chat\b|\bmodels/gemini', I),
 # ── YZ ÜRÜNÜ (KALIR) ──
 ('yz', 'ChatGPT', r'\bchat\s?gpt\b|\bchad\s?gbt\b', I), ('yz', 'GPT', r'\bgpt[\s-]?[\d.]+', I), ('yz', 'OpenAI', r'\bopen\s?ai\b', I), ('yz', 'Claude', r'\bclaude\b', I),
 ('yz', 'Anthropic', r'\banthropic\b', I), ('yz', 'Gemini', r'\bgemini\b', I), ('yz', 'Grok', r'\bgrok\b', I), ('yz', 'Copilot', r'\bcopilot\b', I),
 ('yz', 'Perplexity', r'\bperplexity\b', I), ('yz', 'Codex', r'\bcodex\b|\bcodecs\b', I), ('yz', 'DeepSeek', r'\bdeepseek\b|\bkimi\b', I),
 # ── KANAL (KALIR) ──
 ('kanal', 'Google', r'\bgoogle\b', I), ('kanal', 'Bing', r'\bbing\b', I), ('kanal', 'Meta', r'\bmeta\b|\bfacebook\b|\binstagram\b', I),
 ('kanal', 'YouTube', r'\byoutube\b|\breddit\b|\blinkedin\b|\btiktok\b', I), ('kanal', 'mesaj', r'\bwhatsapp\b|\btelegram\b|\bdiscord\b|\bgmail\b', I), ('kanal', 'Microsoft', r'\bmicrosoft\b', I),
]
# ── TEKNİK KİP (şef tur 7, mekanik kural (b)) ve URL / ALAN ADI (c): alıntı bunlardan birini içeriyorsa görünür yüzde özet olur ──
TEKNIK = [('API', r'\bAPIs?\b|\bAPl\b', I), ('node', r'\bnodes?\b', I), ('credential', r'\bcredentials?\b', I), ('endpoint', r'\bend\s?points?\b|\bending point\b', I),
          ('webhook', r'\bweb\s?hooks?\b', I), ('field mask', r'\bfield\s?masks?\b', I), ('SDK', r'\bSDKs?\b', I), ('JSON', r'\bjson\b|\$json|\{\{', I),
          ('branch', r'\bbranch(es)?\b', I), ('HTTP', r'\bhttps?\b|\bhttp request\b', I), ('OAuth', r'\bo[\s-]?auth', I)]
# alan adı: boşluk yalnız noktadan ÖNCE (altyazı 'peec .ai'); 'code. AI' alan adı değil
URL = [('alan adı', r'\b[\w-]+(\.[\w-]+)*\s?\.(com|io|ai|dev|net|org|app)\b', I), ('URL', r'https?://|\bwww\.', I), ('yol', r'\b\w+/(api|v1|v2|v3|maps)/', I),
       ('sözlü alan adı', r'\bdot\s+(com|io|ai|dev|net|org|app)\b', I)]
DESEN = [(s, a, re.compile(d, b)) for s, a, d, b in S]
TEKNIK_D = [(a, re.compile(d, b)) for a, d, b in TEKNIK]; URL_D = [(a, re.compile(d, b)) for a, d, b in URL]
def ozet_nedeni(t):
    """→ ['a:araç adı' | 'b:teknik sözcük' | 'c:url'] (boşsa birebir kalır)"""
    t = t or ''; n = ['a:' + a for a in araclar(t)]
    n += ['b:' + a for a, r in TEKNIK_D if r.search(t)]; n += ['c:' + a for a, r in URL_D if r.search(t)]
    return n
def ozet_gerek(t): return bool(ozet_nedeni(t))
def siniflar(t):
    """→ [(sınıf, ad, eşleşen)] (araç kipi önce: 'Gemini node' YZ değil araç)."""
    out = []
    for s, a, r in DESEN:
        for m in r.finditer(t or ''): out.append((s, a, m.group(0)))
    return out
def arac_var(t): return any(s == 'arac' for s, _, _ in siniflar(t))
def araclar(t): return sorted({a for s, a, _ in siniflar(t) if s == 'arac'})
def sinama():
    """kırmızı/yeşil örnek (şefin örnekleri dahil)"""
    kirmizi = ['app.lumrid.com/signin', 'Google Maps API key', 'Our favorite platform right now is N8N', 'NAN dashboard', 'set up NA10', 'n 8 n', 'make com', 'lamread',
               'Add a Gemini node', 'create a new Gemini credential', 'Gmail OAuth2 APl', 'Append row in sheet', 'Brave Search API', 'hunter. IO', 'models/gemini-2.5-flash',
               'Go to Hunter.io', 'the split out node', 'canva.com', 'Clarity is a free tool.', 'peec .ai looks good', 'Setting Up GCC & Get Places',
               'Google Places API', 'combines all paginated google places results', 'Places API a -', 'And this is all set up using Google Tag Manager.', 'Output JSON Parse']
    yesil = ['open any large language model, ChatGPT, Gemini, Grok or Claude.', 'chat gpt', 'Anthropic Claude 4.5 Sonnet', 'Searching Google Maps by hand', "Google Maps'te elle arayıp",
             'Get clarity FIRST', 'between clarity and adoption', 'be brave', 'Use your Gmail address', 'Gmail, Telegram, Discord, SMS is up to you.', 'Go back into Codex',
             'GPT-4.1-MINI', 'Google and Microsoft, which is Bing', 'instantly see the result', 'a lead was positive or not', 'a tag manager goal fired']
    denetci15 = ['is call rail, what converts, or go high level.', 'lat long, radius, for example, 1000. This is in meters. Key, your API key. Execute the places node.',
                 'Then also we have to send the xGoogle field mask with a set of values that I will clarify', 'and x google field mask here will include the fields we want to get from google right',
                 'Delete the extra Gemini branches and duplicate the search nodes.', 'searchapi.io', 'a paid API key, for example open AI. Here is the workflow at a high level. We start by reading',
                 'So your options at this point are use Gemini with a free API key.', 'So for one API key, we can run Gemini 2.5 Flash Lite,',
                 'So we can copy the endpoint from here, which now is places.googleapis.com slash v1 slash', 'The ending point is maps.googleapis.com slash maps slash API slash geocode slash JSON,',
                 'You can create another credential using a different Google account and switch credentials when required.', "i'll just go to claude he's got the api key do this small automation and test it and make sure it works",
                 'sandcastles.ai.', 'Heat map generator - [https://roboreply.merchynt.com/]', 'You can use a tool like pagespeed.web.dev',
                 '[RSA Builder](https://docs.google.com/spreadsheets/d/1LajUQGgQR5CqwZVucRYR0AtAjGjJCw7krZijPV9c_uU/edit?usp=sharing)', 'https://places.googleapis.com/v1/places:searchText',
                 'O-auth client ID.', 'You can also get, you know, different phone numbers and stuff via call rail and other platforms',   # tur 7 bağımsız ölçümün 2 satırı (son temizlik)
                 'set up o auth for the app', 'connect callrail', 'go to example dot com']
    duz = ['So open any large language model, ChatGPT, Gemini, Grok or Claude.', 'chat gpt is the best one', 'Anthropic Claude 4.5 Sonnet', 'Searching Google Maps by hand', 'Use your Gmail address.',
           'Gmail, Telegram, Discord, SMS is up to you.', 'Now, open Gemini or any LLM you prefer and prompt it like this.', "No, don't learn to code. AI does it in a second.",
           "AI doesn't. See screenshots. AI doesn't see anything like this.", 'I want you to double check if you did not include a forward slash in the spreadsheet ID.',
           'Then, the CIA insider slash outsider method,', 'Make the phone call, then follow up.']
    hata = [k for k in kirmizi if not arac_var(k)] + ['yeşil yakalandı: ' + y for y in yesil if arac_var(y)]
    hata += ['mekanik kural kaçırdı: ' + k for k in denetci15 if not ozet_gerek(k)] + ['düz konuşma özete düştü: ' + y for y in duz if ozet_gerek(y)]
    print('SINIF SINA', 'GEÇTİ' if not hata else 'KALDI', len(kirmizi), 'kırmızı', len(yesil), 'yeşil ·', len(denetci15), 'denetçi satırı ·', len(duz), 'düz konuşma'); [print('  ', h) for h in hata]
    return not hata
if __name__ == '__main__':
    import sys; sys.exit(0 if sinama() else 1)

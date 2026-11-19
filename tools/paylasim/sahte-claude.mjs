// Sınama için sahte `claude -p` (stream-json). Gerçek Claude'a, plana ya da ağa gitmez.
// Argümanları, ortam ANAHTARLARINI (değerleri değil), veri klasörünü ve anahtar parmak izlerini ICERIK_SAHTE_CLAUDE_KAYIT dosyasına yazar. --mcp-config'teki köprüyü
// ${VAR} ve ${VAR:-varsayılan} genişletmesiyle açar (MCP istemcisinin varsayılan ortamı + ayardaki env), tools/list okur.
// Mesaj "ARAC:{"ad":…,"girdi":…}" ise o aracı çağırır; "UYU" ise hiç bitmez; --resume "yok-boyle" ise oturum bulunamaz.
import crypto from 'node:crypto'
import fs from 'node:fs'
import { spawn } from 'node:child_process'

const argv = process.argv.slice(2)
const al = ad => { const i = argv.indexOf(ad); return i >= 0 ? argv[i + 1] : null }
const mesaj = al('-p') || ''
const onceki = al('--resume')
// Anahtarın kendisi değil, ilk 12 hanelik sha256 parmak izi (hangi işletmenin anahtarının geçtiğini sınamak için)
const parmak = v => (v ? crypto.createHash('sha256').update(v).digest('hex').slice(0, 12) : null)
fs.appendFileSync(process.env.ICERIK_SAHTE_CLAUDE_KAYIT, JSON.stringify({ argv, ortam: Object.keys(process.env).sort(), cwd: process.cwd(), veri: process.env.PAYLASIM_VERI || null, meta: parmak(process.env.PAYLASIM_TOKEN), youtube: parmak(process.env.YOUTUBE_ANAHTAR) }) + '\n')
if (onceki === 'yok-boyle') { // gerçek CLI 2.1.325'in biçimi (18 Kas ölçümü): stderr + is_error result satırı, çıkış 1
  process.stderr.write(`No conversation found with session ID: ${onceki}\n`)
  process.stdout.write(JSON.stringify({ type: 'result', subtype: 'error_during_execution', is_error: true, num_turns: 0, session_id: onceki }) + '\n')
  process.exit(1)
}
const oturum = onceki || crypto.randomUUID()
const yaz = o => process.stdout.write(JSON.stringify({ ...o, session_id: oturum }) + '\n')
yaz({ type: 'system', subtype: 'init', cwd: process.cwd(), mcp_servers: [{ name: 'recla-paylasim', status: 'connected' }] })
if (mesaj === 'UYU') setInterval(() => {}, 1000)
else if (mesaj === 'COK') { // araç koştuktan sonra sonuçsuz çöker
  yaz({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'tu0', name: 'mcp__recla-paylasim__onay_kuyrugu', input: {} }] } })
  process.stderr.write('beklenmeyen hata\n'); process.exit(2)
} else {
  const ayar = JSON.parse(fs.readFileSync(al('--mcp-config'), 'utf8')).mcpServers['recla-paylasim']
  const genislet = v => String(v).replace(/\$\{([A-Z0-9_]+)(?::-([^}]*))?\}/g, (_, k, d) => process.env[k] ?? d ?? '')
  const env = { HOME: process.env.HOME, PATH: process.env.PATH }
  for (const [k, v] of Object.entries(ayar.env || {})) env[k] = genislet(v)
  const c = spawn(genislet(ayar.command) === 'node' ? process.execPath : genislet(ayar.command), (ayar.args || []).map(genislet), { env, stdio: ['pipe', 'pipe', 'pipe'] })
  let tampon = '', no = 0
  const bekleyen = new Map()
  c.stdout.on('data', d => {
    tampon += d
    let i
    while ((i = tampon.indexOf('\n')) >= 0) { const s = tampon.slice(0, i); tampon = tampon.slice(i + 1); if (!s.trim()) continue; const m = JSON.parse(s); if (bekleyen.has(m.id)) { bekleyen.get(m.id)(m); bekleyen.delete(m.id) } }
  })
  let stderr = ''
  c.stderr.on('data', d => { stderr += d })
  const istek = (method, params) => new Promise(coz => { const id = ++no; bekleyen.set(id, coz); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n') })
  c.on('exit', kod => { if (bekleyen.size) { yaz({ type: 'result', subtype: 'error_during_execution', is_error: true, result: `köprü açılmadı (${kod}): ${stderr.slice(0, 200)}` }); process.exit(1) } })
  await istek('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'sahte-claude', version: '1' } })
  const adlar = (await istek('tools/list', {})).result.tools.map(t => t.name)
  let ek = ''
  if (mesaj.startsWith('ARAC:')) {
    const { ad, girdi } = JSON.parse(mesaj.slice(5))
    yaz({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'tu1', name: `mcp__recla-paylasim__${ad}`, input: girdi }] } })
    const r = (await istek('tools/call', { name: ad, arguments: girdi })).result
    const metin = ((r.content || []).find(x => x.type === 'text') || {}).text || ''
    yaz({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'tu1', is_error: !!r.isError, content: [{ type: 'text', text: metin }, { type: 'image', source: { type: 'base64', data: 'A'.repeat(5000) } }] }] } })
    ek = ` · ${ad}: ${r.isError ? 'hata' : 'tamam'} ${metin}`
  }
  const sonuc = `araçlar ${adlar.length}; paylas ${adlar.includes('paylas') ? 'var' : 'yok'}; onayla ${adlar.includes('onayla') ? 'var' : 'yok'}${ek}`
  yaz({ type: 'assistant', message: { content: [{ type: 'text', text: sonuc }] } })
  yaz({ type: 'result', subtype: 'success', is_error: false, result: sonuc, num_turns: 1 })
  c.stdin.end()
  setTimeout(() => process.exit(0), 50)
}

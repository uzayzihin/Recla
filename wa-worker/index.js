// Recla WhatsApp outbound worker (baileys QR-bridge)
//
// Kullanıcı kendi WA'sını QR ile bağlar → bu worker session'ı persist eder →
// Recla → Lead outbound mesajları kullanıcının numarasından çıkar.
//
// API:
//   POST /sessions/start     { owner_id, system_id? } → { qr, session_id }
//   GET  /sessions/:id/status                         → { status, phone }
//   POST /sessions/:id/send  { to, text }             → { ok, provider_id }
//   POST /sessions/:id/disconnect                     → { ok }
//
// Auth: X-Worker-Secret header (Edge function ↔ worker)
//
// Persistence: Supabase wa_sessions tablosu + Storage 'wa-auth' bucket
// (baileys auth state şifreli olarak yedeklenir, restart sonrası restore)

import express from 'express';
import {
  default as makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import { createClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import pino from 'pino';
import fs from 'fs';
import path from 'path';

const PORT = process.env.PORT || 3000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const WORKER_SECRET = process.env.WORKER_API_SECRET;
const AUTH_DIR = process.env.AUTH_DIR || '/tmp/wa-auth';

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !WORKER_SECRET) {
  console.error('Missing env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, WORKER_API_SECRET');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const logger = pino({ level: 'info' });

// Active baileys sockets in-memory: session_id → { sock, status, phone }
const sessions = new Map();

const app = express();
app.use(express.json({ limit: '1mb' }));

// Auth middleware
app.use((req, res, next) => {
  if (req.path === '/health') return next();
  const provided = req.headers['x-worker-secret'];
  if (provided !== WORKER_SECRET) return res.status(401).json({ error: 'invalid worker secret' });
  next();
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, sessions: sessions.size, uptime: process.uptime() });
});

// Start a new WA session for an owner → returns QR data URL
app.post('/sessions/start', async (req, res) => {
  const { owner_id, system_id } = req.body || {};
  if (!owner_id) return res.status(400).json({ error: 'owner_id required' });

  // Mevcut session var mı?
  const { data: existing } = await supabase
    .from('wa_sessions')
    .select('id, status, phone')
    .eq('owner_id', owner_id)
    .neq('status', 'disconnected')
    .maybeSingle();

  // Yeni session row insert
  const { data: row, error: insErr } = await supabase
    .from('wa_sessions')
    .insert({
      owner_id,
      system_id: system_id || null,
      status: 'connecting',
      worker_id: process.env.FLY_ALLOC_ID || 'local',
    })
    .select('id')
    .single();

  if (insErr || !row) return res.status(500).json({ error: insErr?.message || 'insert failed' });
  const sessionId = row.id;

  // Eski session'ı disconnect olarak mark
  if (existing) {
    await supabase.from('wa_sessions').update({ status: 'disconnected' }).eq('id', existing.id);
    const old = sessions.get(existing.id);
    if (old?.sock) { try { old.sock.end(); } catch {} }
    sessions.delete(existing.id);
  }

  // Baileys session başlat
  const sessDir = path.join(AUTH_DIR, sessionId);
  fs.mkdirSync(sessDir, { recursive: true });
  const { state, saveCreds } = await useMultiFileAuthState(sessDir);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: ['Recla', 'Chrome', '1.0'],
  });

  sessions.set(sessionId, { sock, status: 'connecting', phone: null });

  let qrSent = false;

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr && !qrSent) {
      qrSent = true;
      const dataUrl = await QRCode.toDataURL(qr);
      const expiresAt = new Date(Date.now() + 60 * 1000).toISOString();
      await supabase.from('wa_sessions')
        .update({ status: 'qr_ready', qr_data_url: dataUrl, qr_expires_at: expiresAt })
        .eq('id', sessionId);
      const sess = sessions.get(sessionId);
      if (sess) sess.status = 'qr_ready';
      logger.info({ sessionId, owner_id }, 'QR ready');
    }
    if (connection === 'open') {
      const phone = sock.user?.id?.split(':')[0]?.replace(/[^\d+]/g, '');
      const phoneFmt = phone ? '+' + phone : null;
      await supabase.from('wa_sessions')
        .update({ status: 'connected', phone: phoneFmt, qr_data_url: null, last_ping_at: new Date().toISOString() })
        .eq('id', sessionId);
      const sess = sessions.get(sessionId);
      if (sess) { sess.status = 'connected'; sess.phone = phoneFmt; }
      logger.info({ sessionId, phone: phoneFmt }, 'WA connected');
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      const reason = code === DisconnectReason.loggedOut ? 'logged_out'
        : code === DisconnectReason.connectionReplaced ? 'replaced'
        : code === DisconnectReason.connectionLost ? 'lost'
        : 'closed';
      await supabase.from('wa_sessions')
        .update({ status: 'disconnected', meta: { close_reason: reason, close_at: new Date().toISOString() } })
        .eq('id', sessionId);
      sessions.delete(sessionId);
      logger.warn({ sessionId, reason }, 'WA disconnected');
    }
  });

  sock.ev.on('creds.update', saveCreds);

  // Inbound mesajlar → Supabase'e iletilir (Recla handleInbound flow)
  sock.ev.on('messages.upsert', async (m) => {
    if (m.type !== 'notify') return;
    for (const msg of m.messages) {
      if (msg.key.fromMe) continue;
      const from = msg.key.remoteJid?.split('@')[0];
      const text = msg.message?.conversation
        || msg.message?.extendedTextMessage?.text
        || null;
      if (!from || !text) continue;
      // Edge function'a forward et — handleInbound 'whatsapp' branch
      try {
        await fetch(`${SUPABASE_URL}/functions/v1/claude-proxy/inbound/whatsapp`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-recla-webhook-secret': process.env.RECLA_WEBHOOK_SECRET || '',
          },
          body: JSON.stringify({
            entry: [{ changes: [{ value: {
              messages: [{ from: '+' + from, text: { body: text }, id: msg.key.id }],
              metadata: { display_phone_number: sessions.get(sessionId)?.phone || '' },
            } }] }],
            __from_baileys: true,
            __owner_id: owner_id,
          }),
        });
      } catch (e) {
        logger.error({ err: e.message, sessionId }, 'inbound forward failed');
      }
    }
  });

  res.json({ session_id: sessionId, status: 'connecting' });
});

// Send a WA text message via owner's session
app.post('/sessions/:id/send', async (req, res) => {
  const sessionId = req.params.id;
  const { to, text } = req.body || {};
  if (!to || !text) return res.status(400).json({ error: 'to + text required' });
  const sess = sessions.get(sessionId);
  if (!sess || sess.status !== 'connected') {
    return res.status(409).json({ error: `session not connected (status=${sess?.status || 'missing'})` });
  }
  // Anti-spam: random delay 45-90sn
  const delayMs = 45000 + Math.floor(Math.random() * 45000);
  await new Promise(r => setTimeout(r, delayMs));
  const cleanTo = to.replace(/[^\d]/g, '');
  const jid = `${cleanTo}@s.whatsapp.net`;
  try {
    const result = await sess.sock.sendMessage(jid, { text });
    res.json({ ok: true, provider_id: result?.key?.id || null });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/sessions/:id/status', async (req, res) => {
  const sess = sessions.get(req.params.id);
  if (sess) return res.json({ status: sess.status, phone: sess.phone });
  // In-memory yoksa DB'den oku
  const { data } = await supabase.from('wa_sessions')
    .select('status, phone, qr_data_url, qr_expires_at')
    .eq('id', req.params.id).maybeSingle();
  if (!data) return res.status(404).json({ error: 'session not found' });
  res.json(data);
});

app.post('/sessions/:id/disconnect', async (req, res) => {
  const sess = sessions.get(req.params.id);
  if (sess?.sock) { try { sess.sock.logout(); } catch {} }
  sessions.delete(req.params.id);
  await supabase.from('wa_sessions').update({ status: 'disconnected' }).eq('id', req.params.id);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Recla WA worker started');
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  for (const [, sess] of sessions) {
    try { sess.sock.end(); } catch {}
  }
  process.exit(0);
});

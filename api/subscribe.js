// POST /api/subscribe   public: join the website mailing list
// GET  /api/subscribe   owner only: the list (add ?format=csv to download)
import { handler, readBody, query, str, HttpError } from './_lib/http.js';
import { requireUser, clientIp } from './_lib/auth.js';
import { q } from './_lib/db.js';

// Also add the sign-up to Brevo when BREVO_API_KEY is set in Vercel (optional BREVO_LIST_ID),
// then send the welcome email if BREVO_WELCOME_TEMPLATE_ID is set.
// The sign-up is always saved here first, so a Brevo problem never loses anyone.
async function addToBrevo(email) {
  const key = process.env.BREVO_API_KEY;
  if (!key) { console.log('Brevo skipped: no BREVO_API_KEY'); return; }
  const listId = parseInt(String(process.env.BREVO_LIST_ID || '').replace(/\D/g, ''), 10);
  try {
    const r = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        email, updateEnabled: true,
        ...(listId > 0 ? { listIds: [listId] } : {})
      }),
      signal: AbortSignal.timeout(5000)
    });
    if (!r.ok) { console.error('Brevo sign-up failed', r.status, (await r.text()).slice(0, 300)); return; }
    console.log('Brevo contact added', r.status, 'list', listId > 0 ? listId : 'none');
  } catch (e) {
    console.error('Brevo sign-up failed', e.message);
    return;
  }
  await sendWelcome(key, email);
}

// The welcome email: a Brevo template, sent once to each new sign-up (BREVO_WELCOME_TEMPLATE_ID).
async function sendWelcome(key, email) {
  const templateId = parseInt(String(process.env.BREVO_WELCOME_TEMPLATE_ID || '').replace(/\D/g, ''), 10);
  if (!(templateId > 0)) { console.log('Brevo welcome email skipped: no BREVO_WELCOME_TEMPLATE_ID'); return; }
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ templateId, to: [{ email }], tags: ['welcome'] }),
      signal: AbortSignal.timeout(5000)
    });
    const text = (await r.text()).slice(0, 300);
    if (!r.ok) console.error('Brevo welcome email failed', r.status, text);
    else console.log('Brevo welcome email accepted', r.status, text);
  } catch (e) {
    console.error('Brevo welcome email failed', e.message);
  }
}

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const csvCell = v => {
  let t = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;        // stop spreadsheets running it as a formula
  return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
};

export default handler({
  async POST(req) {
    const b = await readBody(req);
    if (str(b.website)) return { ok: true };        // hidden field: only bots fill it in
    const email = str(b.email, 254).toLowerCase();
    if (!EMAIL.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
    const k = 's:' + clientIp(req);
    const { rows } = await q("SELECT count(*)::int AS n FROM login_attempts WHERE k = $1 AND at > now() - interval '1 hour'", [k]);
    if (rows[0].n >= 10) throw new HttpError(429, 'Too many tries. Please try again later.');
    await q('INSERT INTO login_attempts (k) VALUES ($1)', [k]);
    const lang = ['en', 'zh', 'ja'].includes(b.lang) ? b.lang : 'en';
    const ins = await q(
      'INSERT INTO subscribers (email, lang, page) VALUES ($1, $2, $3) ON CONFLICT (lower(email)) DO NOTHING',
      [email, lang, str(b.page, 60)]
    );
    if (ins.rowCount) await addToBrevo(email);
    else console.log('Sign-up: already on the list, nothing sent');
    return { ok: true };
  },
  async GET(req, res) {
    await requireUser(req, 'owner');
    const { rows } = await q(
      "SELECT email, lang, page, to_char(created_at AT TIME ZONE 'Europe/London', 'YYYY-MM-DD HH24:MI') AS joined FROM subscribers ORDER BY created_at DESC"
    );
    if (query(req).get('format') === 'csv') {
      const lines = [['Email', 'Language', 'Signed up on page', 'Joined'].join(',')]
        .concat(rows.map(r => [r.email, r.lang, r.page, r.joined].map(csvCell).join(',')));
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="sora-mailing-list.csv"');
      res.setHeader('Cache-Control', 'no-store');
      res.end('﻿' + lines.join('\r\n') + '\r\n');
      return;
    }
    return { count: rows.length, subscribers: rows };
  }
});

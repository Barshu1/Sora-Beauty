// Sending an email from a Brevo template (transactional email).
// Needs BREVO_API_KEY in Vercel. Returns { ok: true } or { ok: false, error } and never throws,
// so a Brevo problem never loses what was saved before it.
export async function sendTemplate({ templateId, to, params, tags }) {
  const key = process.env.BREVO_API_KEY;
  if (!key) return { ok: false, error: 'not_configured', detail: 'no BREVO_API_KEY' };
  const id = parseInt(String(templateId || '').replace(/\D/g, ''), 10);
  if (!(id > 0)) return { ok: false, error: 'not_configured', detail: 'no template id' };
  try {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ templateId: id, to: [to], params, tags }),
      signal: AbortSignal.timeout(8000)
    });
    const text = (await r.text()).slice(0, 300);
    if (!r.ok) { console.error('Brevo email failed', r.status, text); return { ok: false, error: 'rejected', detail: `${r.status} ${text}` }; }
    console.log('Brevo email accepted', r.status, (tags || []).join(','));
    return { ok: true };
  } catch (e) {
    console.error('Brevo email failed', e.message);
    return { ok: false, error: 'unreachable', detail: e.message };
  }
}

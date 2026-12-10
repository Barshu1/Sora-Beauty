// Small helpers shared by the API endpoints (plain Node request/response).
import { dbConfigured } from './db.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(data));
}

export async function readBody(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return req.body ? JSON.parse(req.body) : {};
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 100_000) throw new HttpError(413, 'Request too large');
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new HttpError(400, 'Invalid request'); }
}

export function query(req) {
  return new URL(req.url, 'http://x').searchParams;
}

// Changes must come from our own pages: JSON only, and same origin when the browser says where it came from.
function checkWriteRequest(req) {
  const ct = (req.headers['content-type'] || '').toLowerCase();
  if (!ct.startsWith('application/json')) throw new HttpError(415, 'Expected JSON');
  const origin = req.headers.origin;
  if (origin) {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    let ok = false;
    try { ok = new URL(origin).host === host; } catch {}
    if (!ok) throw new HttpError(403, 'Cross-site request blocked');
  }
}

// Wraps an endpoint: method routing, safety checks and consistent errors.
export function handler(methods) {
  return async (req, res) => {
    try {
      const fn = methods[req.method];
      if (!fn) { res.setHeader('Allow', Object.keys(methods).join(', ')); throw new HttpError(405, 'Method not allowed'); }
      if (!dbConfigured()) throw new HttpError(503, 'The database is not connected yet.');
      if (req.method !== 'GET') checkWriteRequest(req);
      const out = await fn(req, res);
      if (!res.writableEnded) send(res, 200, out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message });
      console.error(e);
      send(res, 500, { error: 'Something went wrong. Please try again.' });
    }
  };
}

// ---- Input checks ----
// How a client found the studio (asked at check-in)
export const SOURCES = ['returning', 'instagram', 'tiktok', 'google', 'website', 'walkin', 'friend', 'other'];
export const source = v => (SOURCES.includes(v) ? v : '');
export const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export function pence(v, field = 'Amount') {
  const n = typeof v === 'string' ? Number(v) : v;
  if (!Number.isInteger(n) || n < 0 || n > 10_000_000) throw new HttpError(400, `${field} is not valid`);
  return n;
}
export function isoDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v + 'T00:00:00Z'))) return null;
  return v;
}
// Today's date in London, as YYYY-MM-DD
export function londonToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

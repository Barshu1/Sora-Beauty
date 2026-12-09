// Staff sign-in: hashed passwords, signed session cookies, and lock-out after repeated failures.
import crypto from 'node:crypto';
import { q } from './db.js';
import { HttpError } from './http.js';

const COOKIE = 'sora_staff';
const SESSION_HOURS = 12;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new HttpError(503, 'The staff system is not fully set up yet (missing session secret).');
  return s;
}

// ---- Passwords (scrypt, a slow hash designed for passwords) ----
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifyPassword(pw, stored) {
  const [alg, s, h] = String(stored).split('$');
  if (alg !== 'scrypt' || !s || !h) return false;
  const expected = Buffer.from(h, 'base64');
  const got = crypto.scryptSync(pw, Buffer.from(s, 'base64'), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, got);
}
// Used when an email does not exist, so a wrong email takes as long as a wrong password
const DUMMY = hashPassword(crypto.randomBytes(12).toString('hex'));
export function burnTime(pw) { verifyPassword(pw, DUMMY); }

export function checkNewPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 10) throw new HttpError(400, 'Passwords need at least 10 characters.');
  if (pw.length > 200) throw new HttpError(400, 'That password is too long.');
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// ---- Sessions: a signed cookie holding the user id and their session version ----
function sign(data) {
  return crypto.createHmac('sha256', secret()).update(data).digest('base64url');
}
export function setSession(res, user, req) {
  const payload = Buffer.from(JSON.stringify({ u: user.id, v: user.session_ver, e: Date.now() + SESSION_HOURS * 3600e3 })).toString('base64url');
  const token = `${payload}.${sign(payload)}`;
  const secure = isSecure(req) ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}${secure}`);
}
export function clearSession(res, req) {
  const secure = isSecure(req) ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}
function isSecure(req) {
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0];
  return host !== 'localhost' && host !== '127.0.0.1';
}
function readToken(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const [payload, sig] = m[1].split('.');
  if (!payload || !sig || !safeEqual(sig, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.e > Date.now() ? data : null;
  } catch { return null; }
}

// The signed-in staff member, or null. Deactivated users and changed passwords end old sessions.
export async function currentUser(req) {
  const t = readToken(req);
  if (!t) return null;
  const { rows } = await q('SELECT id, name, email, role, active, session_ver, must_change_password, lang FROM staff_users WHERE id = $1', [t.u]);
  const u = rows[0];
  if (!u || !u.active || u.session_ver !== t.v) return null;
  return u;
}
export async function requireUser(req, role) {
  const u = await currentUser(req);
  if (!u) throw new HttpError(401, 'Please sign in.');
  if (role === 'owner' && u.role !== 'owner') throw new HttpError(403, 'Only the owner can do that.');
  return u;
}
export const publicUser = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, mustChangePassword: u.must_change_password, lang: u.lang || 'en' });

// ---- Lock-out: 5 wrong passwords per email, or 20 per network address, in 15 minutes ----
export function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}
export async function checkLockout(email, ip) {
  const { rows } = await q(
    `SELECT
       count(*) FILTER (WHERE k = $1)::int AS by_email,
       count(*) FILTER (WHERE k = $2)::int AS by_ip
     FROM login_attempts WHERE at > now() - interval '15 minutes' AND k IN ($1, $2)`,
    ['e:' + email.toLowerCase(), 'i:' + ip]
  );
  if (rows[0].by_email >= 5 || rows[0].by_ip >= 20) {
    throw new HttpError(429, 'Too many attempts. Please wait 15 minutes and try again.');
  }
}
export async function recordFailure(email, ip) {
  await q('INSERT INTO login_attempts (k) VALUES ($1), ($2)', ['e:' + email.toLowerCase(), 'i:' + ip]);
}
export async function clearFailures(email) {
  await q('DELETE FROM login_attempts WHERE k = $1', ['e:' + email.toLowerCase()]);
}

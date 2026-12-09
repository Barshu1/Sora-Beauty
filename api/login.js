// POST /api/login  { email, password }
import { q } from './_lib/db.js';
import { handler, readBody, str, HttpError } from './_lib/http.js';
import { verifyPassword, burnTime, setSession, publicUser, clientIp, checkLockout, recordFailure, clearFailures } from './_lib/auth.js';

export default handler({
  async POST(req, res) {
    const b = await readBody(req);
    const email = str(b.email, 200).toLowerCase();
    const password = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
    if (!email || !password) throw new HttpError(400, 'Enter your email and password.');
    const ip = clientIp(req);
    await checkLockout(email, ip);
    const { rows } = await q('SELECT * FROM staff_users WHERE lower(email) = $1', [email]);
    const u = rows[0];
    let ok = false;
    if (u) ok = verifyPassword(password, u.password_hash); else burnTime(password);
    if (!ok || !u.active) {
      await recordFailure(email, ip);
      throw new HttpError(401, 'That email and password don’t match an active staff account.');
    }
    await clearFailures(email);
    setSession(res, u, req);
    return { user: publicUser(u) };
  }
});

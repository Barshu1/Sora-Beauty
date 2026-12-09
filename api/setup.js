// POST /api/setup { code, name, email, password }
// Creates the first (owner) account. Needs the one-time SETUP_CODE and only works while there are no accounts.
import { tx } from './_lib/db.js';
import { handler, readBody, str, HttpError } from './_lib/http.js';
import { hashPassword, checkNewPassword, setSession, publicUser, safeEqual, clientIp, checkLockout, recordFailure } from './_lib/auth.js';

export default handler({
  async POST(req, res) {
    const b = await readBody(req);
    const code = process.env.SETUP_CODE;
    if (!code) throw new HttpError(503, 'Setup is not available.');
    const ip = clientIp(req);
    await checkLockout('setup', ip);
    if (!safeEqual(str(b.code, 100), code)) {
      await recordFailure('setup', ip);
      throw new HttpError(403, 'That setup code is not right.');
    }
    const name = str(b.name, 80), email = str(b.email, 200).toLowerCase();
    if (!name) throw new HttpError(400, 'Enter your name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    checkNewPassword(b.password);
    const hash = hashPassword(b.password);
    const user = await tx(async run => {
      await run('LOCK TABLE staff_users IN EXCLUSIVE MODE');
      const { rows } = await run('SELECT count(*)::int AS n FROM staff_users');
      if (rows[0].n > 0) throw new HttpError(409, 'Setup has already been completed. Please sign in.');
      const r = await run("INSERT INTO staff_users (name, email, password_hash, role) VALUES ($1, $2, $3, 'owner') RETURNING *", [name, email, hash]);
      return r.rows[0];
    });
    setSession(res, user, req);
    return { user: publicUser(user) };
  }
});

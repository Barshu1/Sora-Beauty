// GET /api/me              -> the signed-in staff member (or null)
// PATCH /api/me { currentPassword, newPassword } -> change your own password
// PATCH /api/me { lang: 'en'|'zh'|'vi' }           -> choose the language the staff app is shown in
import { q } from './_lib/db.js';
import { handler, readBody, HttpError } from './_lib/http.js';
import { currentUser, requireUser, publicUser, verifyPassword, hashPassword, checkNewPassword, setSession } from './_lib/auth.js';

export default handler({
  async GET(req) {
    const u = await currentUser(req);
    const { rows } = await q('SELECT count(*)::int AS n FROM staff_users');
    return { user: u ? publicUser(u) : null, needsSetup: rows[0].n === 0 };
  },
  async PATCH(req, res) {
    const u = await requireUser(req);
    const b = await readBody(req);
    if (b.lang !== undefined && b.newPassword === undefined) {
      if (!['en', 'zh', 'vi'].includes(b.lang)) throw new HttpError(400, 'Unknown language.');
      const r = await q('UPDATE staff_users SET lang = $1 WHERE id = $2 RETURNING *', [b.lang, u.id]);
      return { user: publicUser(r.rows[0]) };
    }
    const { rows } = await q('SELECT password_hash FROM staff_users WHERE id = $1', [u.id]);
    if (!verifyPassword(String(b.currentPassword || ''), rows[0].password_hash)) throw new HttpError(400, 'Your current password is not right.');
    checkNewPassword(b.newPassword);
    const r = await q(
      'UPDATE staff_users SET password_hash = $1, session_ver = session_ver + 1, must_change_password = false WHERE id = $2 RETURNING *',
      [hashPassword(b.newPassword), u.id]
    );
    setSession(res, r.rows[0], req);   // stay signed in here, sign out everywhere else
    return { user: publicUser(r.rows[0]) };
  }
});

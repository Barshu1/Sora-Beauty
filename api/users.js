// Team accounts (owner only)
// GET   /api/users                                     -> list (any signed-in staff get names only, for the "performed by" list)
// POST  /api/users { name, email, role }               -> add a staff member; returns a temporary password
// PATCH /api/users { id, name?, role?, active?, resetPassword? }
import crypto from 'node:crypto';
import { q, tx } from './_lib/db.js';
import { handler, readBody, str, HttpError } from './_lib/http.js';
import { requireUser, hashPassword } from './_lib/auth.js';

// Readable temporary password, e.g. "sora-7kq2-mx9p-4hvd"
function tempPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const part = () => Array.from(crypto.randomBytes(4), b => abc[b % abc.length]).join('');
  return `sora-${part()}-${part()}-${part()}`;
}
const ROLES = ['owner', 'staff'];

export default handler({
  async GET(req) {
    const me = await requireUser(req);
    if (me.role !== 'owner') {
      const { rows } = await q('SELECT id, name FROM staff_users WHERE active ORDER BY name');
      return { users: rows };
    }
    const { rows } = await q('SELECT id, name, email, role, active, must_change_password, created_at FROM staff_users ORDER BY active DESC, name');
    return { users: rows };
  },

  async POST(req) {
    await requireUser(req, 'owner');
    const b = await readBody(req);
    const name = str(b.name, 80), email = str(b.email, 200).toLowerCase();
    const role = ROLES.includes(b.role) ? b.role : 'staff';
    if (!name) throw new HttpError(400, 'Enter a name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    const pw = tempPassword();
    try {
      const { rows } = await q(
        'INSERT INTO staff_users (name, email, password_hash, role, must_change_password) VALUES ($1,$2,$3,$4,true) RETURNING id, name, email, role, active',
        [name, email, hashPassword(pw), role]
      );
      return { user: rows[0], tempPassword: pw };
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'Someone already uses that email address.');
      throw e;
    }
  },

  async PATCH(req) {
    const me = await requireUser(req, 'owner');
    const b = await readBody(req);
    const id = Number(b.id);
    if (!Number.isInteger(id)) throw new HttpError(400, 'Missing staff member.');
    return tx(async run => {
      await run('LOCK TABLE staff_users IN SHARE ROW EXCLUSIVE MODE');
      const { rows } = await run('SELECT * FROM staff_users WHERE id = $1', [id]);
      const u = rows[0];
      if (!u) throw new HttpError(404, 'Staff member not found.');
      const next = {
        name: b.name !== undefined ? str(b.name, 80) || u.name : u.name,
        role: ROLES.includes(b.role) ? b.role : u.role,
        active: typeof b.active === 'boolean' ? b.active : u.active
      };
      // Always keep at least one active owner
      if (u.role === 'owner' && u.active && (next.role !== 'owner' || !next.active)) {
        const o = await run("SELECT count(*)::int AS n FROM staff_users WHERE role = 'owner' AND active AND id <> $1", [id]);
        if (o.rows[0].n === 0) throw new HttpError(400, 'You need at least one active owner account.');
      }
      let pw = null;
      const endSessions = next.active !== u.active || next.role !== u.role || b.resetPassword === true;
      if (b.resetPassword === true) pw = tempPassword();
      const r = await run(
        `UPDATE staff_users SET name = $1, role = $2, active = $3,
           password_hash = COALESCE($4, password_hash),
           must_change_password = CASE WHEN $4 IS NULL THEN must_change_password ELSE true END,
           session_ver = session_ver + $5
         WHERE id = $6 RETURNING id, name, email, role, active, must_change_password`,
        [next.name, next.role, next.active, pw ? hashPassword(pw) : null, endSessions && id !== me.id ? 1 : 0, id]
      );
      return { user: r.rows[0], tempPassword: pw };
    });
  }
});

// Service menu used at the till
// GET  /api/services                -> active services (owner: ?all=1 includes hidden ones)
// POST /api/services { ... }        -> add (owner)
// PATCH /api/services { id, ... }   -> edit name, price, group, hide/show (owner)
import { q } from './_lib/db.js';
import { handler, readBody, query, str, pence, HttpError } from './_lib/http.js';
import { requireUser } from './_lib/auth.js';

const CATEGORIES = ['Nails', 'Hair', 'Facial', 'Lashes', 'Packages', 'Other'];
const COLS = 'id, category, grp, name, price_pence, variable, duration, active, sort';

export default handler({
  async GET(req) {
    const u = await requireUser(req);
    const all = query(req).get('all') === '1' && u.role === 'owner';
    const { rows } = await q(`SELECT ${COLS} FROM services ${all ? '' : 'WHERE active'} ORDER BY sort, id`);
    return { services: rows };
  },
  async POST(req) {
    await requireUser(req, 'owner');
    const b = await readBody(req);
    const name = str(b.name, 120);
    if (!name) throw new HttpError(400, 'Enter a service name.');
    const category = CATEGORIES.includes(b.category) ? b.category : 'Other';
    const { rows } = await q(
      `INSERT INTO services (category, grp, name, price_pence, variable, duration, sort)
       VALUES ($1,$2,$3,$4,$5,$6, (SELECT COALESCE(max(sort),0) + 10 FROM services)) RETURNING ${COLS}`,
      [category, str(b.grp, 60), name, pence(b.price_pence, 'Price'), !!b.variable, str(b.duration, 30)]
    );
    return { service: rows[0] };
  },
  async PATCH(req) {
    await requireUser(req, 'owner');
    const b = await readBody(req);
    const id = Number(b.id);
    const { rows } = await q(`SELECT ${COLS} FROM services WHERE id = $1`, [id]);
    const s = rows[0];
    if (!s) throw new HttpError(404, 'Service not found.');
    const r = await q(
      `UPDATE services SET category=$1, grp=$2, name=$3, price_pence=$4, variable=$5, duration=$6, active=$7 WHERE id=$8 RETURNING ${COLS}`,
      [
        CATEGORIES.includes(b.category) ? b.category : s.category,
        b.grp !== undefined ? str(b.grp, 60) : s.grp,
        b.name !== undefined ? (str(b.name, 120) || s.name) : s.name,
        b.price_pence !== undefined ? pence(b.price_pence, 'Price') : s.price_pence,
        typeof b.variable === 'boolean' ? b.variable : s.variable,
        b.duration !== undefined ? str(b.duration, 30) : s.duration,
        typeof b.active === 'boolean' ? b.active : s.active,
        id
      ]
    );
    return { service: r.rows[0] };
  }
});

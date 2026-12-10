// Clients in the studio: checked in on arrival, checked out (paid) at the till
// GET   /api/visits                      -> clients still in the studio, plus today's finished visits
// POST  /api/visits { clientName, staffId?, services?, note?, source? }          -> check a client in
// PATCH /api/visits { id, clientName?, staffId?, services?, note? }     -> update an open visit
// PATCH /api/visits { id, cancel: true, reason? }                       -> remove a client who left without paying for a service
// Checking out happens through POST /api/sales with { visitId }.
import { q } from './_lib/db.js';
import { handler, readBody, str, pence, londonToday, source, HttpError } from './_lib/http.js';
import { requireUser } from './_lib/auth.js';

// Planned services: [{ serviceId, price_pence?, qty }] or custom [{ name, price_pence, qty }]
async function cleanServices(list) {
  if (list == null) return [];
  if (!Array.isArray(list)) throw new HttpError(400, 'Services are not valid.');
  if (list.length > 40) throw new HttpError(400, 'Too many services for one client.');
  const ids = list.map(i => Number(i && i.serviceId)).filter(Number.isInteger);
  const { rows } = ids.length ? await q('SELECT id, name, category FROM services WHERE id = ANY($1)', [ids]) : { rows: [] };
  const byId = new Map(rows.map(s => [s.id, s]));
  return list.map(i => {
    if (!i || typeof i !== 'object') throw new HttpError(400, 'Services are not valid.');
    const qty = Number(i.qty ?? 1);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new HttpError(400, 'Quantities must be between 1 and 20.');
    if (i.serviceId != null) {
      const s = byId.get(Number(i.serviceId));
      if (!s) throw new HttpError(400, 'One of the services no longer exists. Please refresh.');
      const out = { serviceId: s.id, name: s.name, category: s.category, qty };
      if (i.price_pence != null) out.price_pence = pence(i.price_pence, `Price for ${s.name}`);
      return out;
    }
    const name = str(i.name, 120);
    if (!name) throw new HttpError(400, 'Give the custom item a name.');
    return { serviceId: null, name, category: 'Other', price_pence: pence(i.price_pence, `Price for ${name}`), qty };
  });
}

async function cleanStaff(v) {
  if (v == null || v === '') return null;
  const { rows } = await q('SELECT id FROM staff_users WHERE id = $1 AND active', [Number(v)]);
  if (!rows[0]) throw new HttpError(400, 'That staff member can’t be chosen.');
  return rows[0].id;
}

const SELECT = `
  SELECT v.id, v.created_at, v.visit_date, v.client_name, v.staff_id, v.services, v.note, v.source, v.status,
         to_char(v.created_at AT TIME ZONE 'Europe/London', 'HH24:MI') AS arrived,
         to_char(v.closed_at AT TIME ZONE 'Europe/London', 'HH24:MI') AS left_at,
         st.name AS staff_name, ci.name AS checked_in_by_name, cb.name AS closed_by_name,
         v.sale_id, s.total_pence, s.payment_method, s.voided AS sale_voided, v.cancel_reason
  FROM visits v
  LEFT JOIN staff_users st ON st.id = v.staff_id
  LEFT JOIN staff_users ci ON ci.id = v.checked_in_by
  LEFT JOIN staff_users cb ON cb.id = v.closed_by
  LEFT JOIN sales s ON s.id = v.sale_id`;

export default handler({
  async GET(req) {
    await requireUser(req);
    const today = londonToday();
    const [open, done] = await Promise.all([
      q(`${SELECT} WHERE v.status = 'open' ORDER BY v.created_at`),
      q(`${SELECT} WHERE v.status <> 'open' AND v.visit_date = $1 ORDER BY v.closed_at DESC LIMIT 200`, [today])
    ]);
    return { today, now: new Date().toISOString(), open: open.rows, finished: done.rows };
  },

  async POST(req) {
    const me = await requireUser(req);
    const b = await readBody(req);
    const name = str(b.clientName, 80);
    if (!name) throw new HttpError(400, 'Enter the client’s name.');
    const staffId = await cleanStaff(b.staffId);
    const services = await cleanServices(b.services);
    const { rows: c } = await q("SELECT count(*)::int AS n FROM visits WHERE status = 'open'");
    if (c[0].n >= 200) throw new HttpError(400, 'There are too many clients checked in. Check some out first.');
    const { rows } = await q(
      `INSERT INTO visits (visit_date, client_name, staff_id, services, note, source, checked_in_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [londonToday(), name, staffId, JSON.stringify(services), str(b.note, 300), source(b.source), me.id]);
    const { rows: out } = await q(`${SELECT} WHERE v.id = $1`, [rows[0].id]);
    return { visit: out[0] };
  },

  async PATCH(req) {
    const me = await requireUser(req);
    const b = await readBody(req);
    const id = Number(b.id);
    const { rows } = await q('SELECT id, status, client_name, staff_id, services, note, source FROM visits WHERE id = $1', [id]);
    const v = rows[0];
    if (!v) throw new HttpError(404, 'That client is no longer on the list. Please refresh.');
    if (v.status !== 'open') throw new HttpError(409, v.status === 'done' ? 'This client has already been checked out.' : 'This client was already removed from the list.');

    if (b.cancel === true) {
      await q(`UPDATE visits SET status = 'cancelled', closed_at = now(), closed_by = $1, cancel_reason = $2 WHERE id = $3 AND status = 'open'`,
        [me.id, str(b.reason, 200), id]);
      return { ok: true };
    }

    const name = b.clientName !== undefined ? str(b.clientName, 80) : v.client_name;
    if (!name) throw new HttpError(400, 'Enter the client’s name.');
    const staffId = b.staffId !== undefined ? await cleanStaff(b.staffId) : v.staff_id;
    const services = b.services !== undefined ? await cleanServices(b.services) : v.services;
    const note = b.note !== undefined ? str(b.note, 300) : v.note;
    const src = b.source !== undefined ? source(b.source) : v.source;
    const { rowCount } = await q(
      `UPDATE visits SET client_name = $1, staff_id = $2, services = $3, note = $4, source = $5 WHERE id = $6 AND status = 'open'`,
      [name, staffId, JSON.stringify(services), note, src, id]);
    if (!rowCount) throw new HttpError(409, 'This client has just been checked out on another device.');
    const { rows: out } = await q(`${SELECT} WHERE v.id = $1`, [id]);
    return { visit: out[0] };
  }
});

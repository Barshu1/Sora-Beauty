// Sales
// GET   /api/sales?from=YYYY-MM-DD&to=YYYY-MM-DD[&format=csv]  -> sales with their items, plus totals
//        (staff can see today and yesterday; the owner can see any dates)
// POST  /api/sales { date?, staffId?, clientName, items: [{ serviceId?, name?, price_pence, qty }],
//                    discount: { type: 'none'|'firstvisit'|'percent'|'amount', value }, tip_pence, payment_method, note,
//                    visitId? }   <- checking out a client who was checked in on arrival
// PATCH /api/sales { id, void: true, reason }  -> void a sale (owner; or the staff member who recorded it, on the same day)
import { q, tx } from './_lib/db.js';
import { handler, readBody, query, str, pence, isoDate, londonToday, addDays, HttpError, source } from './_lib/http.js';
import { requireUser } from './_lib/auth.js';
import { summary } from './_lib/report.js';

const METHODS = ['card', 'cash', 'transfer', 'voucher', 'other'];
const METHOD_LABEL = { card: 'Card', cash: 'Cash', transfer: 'Bank transfer', voucher: 'Gift voucher', other: 'Other' };

function range(req, me) {
  const p = query(req), today = londonToday();
  const from = isoDate(p.get('from')) || isoDate(p.get('date')) || today;
  const to = isoDate(p.get('to')) || from;
  if (to < from) throw new HttpError(400, 'The end date is before the start date.');
  if (me.role !== 'owner' && from < addDays(today, -1)) throw new HttpError(403, 'Staff can see today’s and yesterday’s sales. Ask the owner for older reports.');
  if (addDays(from, 400) < to) throw new HttpError(400, 'Please choose a range of about a year or less.');
  return { from, to };
}

const SOURCE_LABEL = { returning: 'Returning client', instagram: 'Instagram', tiktok: 'TikTok', google: 'Google / Maps', website: 'Website',
  walkin: 'Walked past', friend: 'Friend or family', other: 'Other' };

async function loadSales(from, to) {
  const { rows: sales } = await q(
    `SELECT s.*, to_char(s.created_at AT TIME ZONE 'Europe/London', 'HH24:MI') AS time,
            st.name AS staff_name, rb.name AS recorded_by_name, vb.name AS voided_by_name
     FROM sales s
     LEFT JOIN staff_users st ON st.id = s.staff_id
     LEFT JOIN staff_users rb ON rb.id = s.recorded_by
     LEFT JOIN staff_users vb ON vb.id = s.voided_by
     WHERE s.sale_date BETWEEN $1 AND $2
     ORDER BY s.sale_date DESC, s.created_at DESC`, [from, to]);
  if (sales.length) {
    const { rows: items } = await q(
      'SELECT sale_id, service_id, name, category, list_price_pence, unit_price_pence, qty FROM sale_items WHERE sale_id = ANY($1) ORDER BY id',
      [sales.map(s => s.id)]);
    const by = new Map(sales.map(s => [s.id, (s.items = [])]));
    for (const it of items) by.get(it.sale_id).push(it);
  }
  return sales;
}

// Spreadsheet export. Cells starting with = + - @ are prefixed so spreadsheets don't treat them as formulas.
function csv(sales) {
  const cell = v => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const money = p => (p / 100).toFixed(2);
  const head = ['Sale #', 'Date', 'Time', 'Client', 'Services', 'Performed by', 'Recorded by', 'Subtotal £', 'Discount £', 'Discount', 'Tip £', 'Total £', 'Payment', 'Found us via', 'Note', 'Status', 'Void reason'];
  const lines = [head.join(',')];
  for (const s of sales) {
    const items = s.items.map(i => `${i.qty > 1 ? i.qty + ' × ' : ''}${i.name} (£${money(i.unit_price_pence)})`).join('; ');
    lines.push([s.id, s.sale_date, s.time, s.client_name, items, s.staff_name, s.recorded_by_name, money(s.subtotal_pence), money(s.discount_pence),
      s.discount_label, money(s.tip_pence), money(s.total_pence), METHOD_LABEL[s.payment_method], SOURCE_LABEL[s.source] || '', s.note, s.voided ? 'Voided' : 'OK', s.void_reason].map(cell).join(','));
  }
  return '﻿' + lines.join('\r\n') + '\r\n';
}

export default handler({
  async GET(req, res) {
    const me = await requireUser(req);
    const { from, to } = range(req, me);
    const sales = await loadSales(from, to);
    if (query(req).get('format') === 'csv') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="sora-sales-${from}${to !== from ? '-to-' + to : ''}.csv"`);
      res.setHeader('Cache-Control', 'no-store');
      res.end(csv(sales));
      return;
    }
    return { from, to, today: londonToday(), sales, summary: await summary(from, to) };
  },

  async POST(req) {
    const me = await requireUser(req);
    const b = await readBody(req);
    const today = londonToday();

    // Date: today by default; staff may log up to 2 days back, the owner up to a year
    const date = b.date ? isoDate(b.date) : today;
    if (!date) throw new HttpError(400, 'The sale date is not valid.');
    if (date > today) throw new HttpError(400, 'The sale date can’t be in the future.');
    if (date < addDays(today, me.role === 'owner' ? -366 : -2)) throw new HttpError(403, me.role === 'owner' ? 'That date is too far back.' : 'Staff can log sales up to 2 days back. Ask the owner for older ones.');

    // Who performed the service
    let staffId = me.id;
    if (b.staffId != null && Number(b.staffId) !== me.id) {
      const { rows } = await q('SELECT id FROM staff_users WHERE id = $1 AND active', [Number(b.staffId)]);
      if (!rows[0]) throw new HttpError(400, 'Choose who did the treatment.');
      staffId = rows[0].id;
    }

    // Items
    if (!Array.isArray(b.items) || b.items.length === 0) throw new HttpError(400, 'Add at least one service.');
    if (b.items.length > 40) throw new HttpError(400, 'Too many items on one sale.');
    const ids = b.items.map(i => Number(i.serviceId)).filter(Number.isInteger);
    const { rows: svc } = ids.length ? await q('SELECT id, name, category, price_pence FROM services WHERE id = ANY($1)', [ids]) : { rows: [] };
    const svcById = new Map(svc.map(s => [s.id, s]));
    const items = b.items.map(i => {
      const qty = Number(i.qty ?? 1);
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new HttpError(400, 'Quantities must be between 1 and 20.');
      if (i.serviceId != null) {
        const s = svcById.get(Number(i.serviceId));
        if (!s) throw new HttpError(400, 'One of the services no longer exists. Please refresh.');
        const price = i.price_pence != null ? pence(i.price_pence, `Price for ${s.name}`) : s.price_pence;
        return { service_id: s.id, name: s.name, category: s.category, list: s.price_pence, price, qty };
      }
      const name = str(i.name, 120);
      if (!name) throw new HttpError(400, 'Give the custom item a name.');
      return { service_id: null, name, category: 'Other', list: 0, price: pence(i.price_pence, `Price for ${name}`), qty };
    });
    const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);

    // Discount (worked out here, so the total can't be tampered with)
    const d = b.discount || { type: 'none' };
    let discount = 0, label = '';
    if (d.type === 'firstvisit') { discount = Math.round(subtotal * 0.10); label = '10% first visit (Instagram)'; }
    else if (d.type === 'percent') {
      const pct = Number(d.value);
      if (!(pct > 0 && pct <= 100)) throw new HttpError(400, 'Enter a discount between 1% and 100%.');
      discount = Math.round(subtotal * pct / 100); label = `${+pct.toFixed(2)}% off`;
    } else if (d.type === 'amount') {
      discount = pence(d.value, 'Discount');
      if (discount > subtotal) throw new HttpError(400, 'The discount is bigger than the price.');
      label = `£${(discount / 100).toFixed(2)} off`;
    } else if (d.type !== 'none' && d.type != null) throw new HttpError(400, 'Unknown discount.');
    if (discount && str(d.note, 80)) label += ` – ${str(d.note, 80)}`;

    const tip = b.tip_pence ? pence(b.tip_pence, 'Tip') : 0;
    if (!METHODS.includes(b.payment_method)) throw new HttpError(400, 'Choose how the client paid.');
    const total = subtotal - discount + tip;
    const visitId = b.visitId != null ? Number(b.visitId) : null;
    if (visitId != null && !Number.isInteger(visitId)) throw new HttpError(400, 'That client is not valid.');

    let src = source(b.source);
    const sale = await tx(async run => {
      if (visitId != null) {
        // Lock the visit so two devices can't check out the same client
        const { rows: v } = await run('SELECT status, source FROM visits WHERE id = $1 FOR UPDATE', [visitId]);
        if (!v[0]) throw new HttpError(404, 'That client is no longer on the list. Please refresh.');
        if (v[0].status === 'done') throw new HttpError(409, 'This client has already been checked out.');
        if (v[0].status !== 'open') throw new HttpError(409, 'This client was removed from the list.');
        if (!src) src = v[0].source;
      }
      const { rows } = await run(
        `INSERT INTO sales (sale_date, staff_id, recorded_by, client_name, subtotal_pence, discount_pence, discount_label, tip_pence, total_pence, payment_method, note, source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id, total_pence`,
        [date, staffId, me.id, str(b.clientName, 80), subtotal, discount, label, tip, total, b.payment_method, str(b.note, 300), src]);
      for (const i of items) {
        await run('INSERT INTO sale_items (sale_id, service_id, name, category, list_price_pence, unit_price_pence, qty) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [rows[0].id, i.service_id, i.name, i.category, i.list, i.price, i.qty]);
      }
      if (visitId != null) {
        await run(`UPDATE visits SET status = 'done', closed_at = now(), closed_by = $1, sale_id = $2 WHERE id = $3`, [me.id, rows[0].id, visitId]);
      }
      return rows[0];
    });
    return { sale };
  },

  async PATCH(req) {
    const me = await requireUser(req);
    const b = await readBody(req);
    if (b.void !== true) throw new HttpError(400, 'Nothing to change.');
    const reason = str(b.reason, 200);
    if (!reason) throw new HttpError(400, 'Give a reason for voiding the sale.');
    const { rows } = await q('SELECT id, recorded_by, sale_date, voided FROM sales WHERE id = $1', [Number(b.id)]);
    const s = rows[0];
    if (!s) throw new HttpError(404, 'Sale not found.');
    if (s.voided) throw new HttpError(409, 'That sale is already voided.');
    if (me.role !== 'owner' && (s.recorded_by !== me.id || s.sale_date !== londonToday())) {
      throw new HttpError(403, 'You can void sales you recorded today. Ask the owner for anything else.');
    }
    await q('UPDATE sales SET voided = true, voided_at = now(), voided_by = $1, void_reason = $2 WHERE id = $3 AND NOT voided', [me.id, reason, s.id]);
    return { ok: true };
  }
});

// SORA Privé members, signed up in the studio by staff
// GET   /api/members?q=                                        -> members, newest first (date of birth and phone: owner only)
// POST  /api/members { fullName, dob, email, phone, plan }     -> add a member and send the Privé welcome email
// POST  /api/members { id, resend: true }                      -> send the welcome email again
// PATCH /api/members { id, fullName?, dob?, email?, phone?, plan? } -> correct a member's details
// DELETE /api/members { id }                                  -> delete a member and their details (owner only)
// Welcome emails use Brevo templates: BREVO_PRIVE_MONTHLY_TEMPLATE_ID and BREVO_PRIVE_UPFRONT_TEMPLATE_ID.
import { q } from './_lib/db.js';
import { handler, readBody, query, str, isoDate, londonToday, HttpError } from './_lib/http.js';
import { requireUser } from './_lib/auth.js';
import { sendTemplate } from './_lib/brevo.js';

const PLANS = ['monthly', 'upfront'];
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const memberNo = id => String(id).padStart(4, '0');

function clean(b, current) {
  const has = k => b[k] !== undefined;
  const out = {
    full_name: has('fullName') ? str(b.fullName, 80).replace(/\s+/g, ' ') : current?.full_name,
    dob: has('dob') ? isoDate(b.dob) : current?.dob,
    email: has('email') ? str(b.email, 254).toLowerCase() : current?.email,
    phone: has('phone') ? str(b.phone, 30) : current?.phone,
    plan: has('plan') ? b.plan : current?.plan
  };
  if (!out.full_name || out.full_name.length < 2) throw new HttpError(400, 'Enter the member’s full name.');
  if (!out.dob) throw new HttpError(400, 'Enter a valid date of birth.');
  const today = londonToday();
  if (out.dob >= today || out.dob < String(Number(today.slice(0, 4)) - 120) + today.slice(4)) throw new HttpError(400, 'Check the date of birth.');
  if (!EMAIL.test(out.email || '')) throw new HttpError(400, 'Enter a valid email address.');
  const digits = (out.phone || '').replace(/[\s().-]/g, '');
  if (!/^\+?\d{7,15}$/.test(digits)) throw new HttpError(400, 'Enter a valid phone number.');
  if (!PLANS.includes(out.plan)) throw new HttpError(400, 'Choose the membership plan.');
  return out;
}

const SELECT = `
  SELECT m.id, m.full_name, m.dob, m.email, m.phone, m.plan, m.welcome_error,
         to_char(m.created_at AT TIME ZONE 'Europe/London', 'YYYY-MM-DD') AS joined,
         to_char(m.welcome_sent_at AT TIME ZONE 'Europe/London', 'YYYY-MM-DD HH24:MI') AS welcome_sent,
         cb.name AS created_by_name
  FROM members m LEFT JOIN staff_users cb ON cb.id = m.created_by`;

function shape(m, me) {
  const out = { id: m.id, memberNo: memberNo(m.id), fullName: m.full_name, email: m.email, plan: m.plan, joined: m.joined,
    welcomeSent: m.welcome_sent, welcomeError: m.welcome_error, createdBy: m.created_by_name };
  if (me.role === 'owner') { out.dob = m.dob; out.phone = m.phone; }
  return out;
}

// Plain words for staff when the email can't be sent (the member is always saved first)
const EMAIL_ERRORS = {
  not_configured: 'The welcome email isn’t set up yet. The member is saved. Ask the owner to finish the Brevo setup, then tap Resend.',
  rejected: 'Brevo didn’t accept the welcome email. The member is saved. Check the email address, then tap Resend.',
  unreachable: 'Couldn’t reach Brevo to send the welcome email. The member is saved. Tap Resend in a minute.'
};

async function sendWelcome(m, me) {
  const r = await sendTemplate({
    templateId: m.plan === 'upfront' ? process.env.BREVO_PRIVE_UPFRONT_TEMPLATE_ID : process.env.BREVO_PRIVE_MONTHLY_TEMPLATE_ID,
    to: { email: m.email, name: m.full_name },
    params: { FIRSTNAME: m.full_name.split(' ')[0], FULLNAME: m.full_name, MEMBER_NUMBER: memberNo(m.id) },
    tags: ['prive-welcome', m.plan]
  });
  if (r.ok) await q('UPDATE members SET welcome_sent_at = now(), welcome_sent_by = $1, welcome_error = $2 WHERE id = $3', [me.id, '', m.id]);
  else await q('UPDATE members SET welcome_error = $1 WHERE id = $2', [r.error, m.id]);
  return r.ok ? null : EMAIL_ERRORS[r.error] || EMAIL_ERRORS.rejected;
}

async function load(id, me) {
  const { rows } = await q(`${SELECT} WHERE m.id = $1`, [id]);
  if (!rows[0]) throw new HttpError(404, 'That member was not found. Please refresh.');
  return shape(rows[0], me);
}

async function emailTaken(email, exceptId) {
  const { rows } = await q('SELECT id, full_name FROM members WHERE lower(email) = lower($1) AND id <> $2', [email, exceptId || 0]);
  if (rows[0]) throw new HttpError(409, `This email already belongs to member no. ${memberNo(rows[0].id)} (${rows[0].full_name}).`);
}

export default handler({
  async GET(req) {
    const me = await requireUser(req);
    const s = str(query(req).get('q'), 80);
    const { rows } = s
      ? await q(`${SELECT} WHERE m.full_name ILIKE $1 OR m.email ILIKE $1 OR m.phone ILIKE $1 OR lpad(m.id::text, 4, '0') = $2 ORDER BY m.id DESC LIMIT 200`,
          ['%' + s.replace(/[\\%_]/g, '\\$&') + '%', s.replace(/\D/g, '').padStart(4, '0')])
      : await q(`${SELECT} ORDER BY m.id DESC LIMIT 200`);
    const { rows: c } = await q('SELECT count(*)::int AS n FROM members');
    return { members: rows.map(m => shape(m, me)), count: c[0].n };
  },

  async POST(req) {
    const me = await requireUser(req);
    const b = await readBody(req);
    if (b.resend === true) {
      const { rows } = await q('SELECT * FROM members WHERE id = $1', [Number(b.id)]);
      if (!rows[0]) throw new HttpError(404, 'That member was not found. Please refresh.');
      const emailError = await sendWelcome(rows[0], me);
      return { member: await load(rows[0].id, me), emailSent: !emailError, emailError };
    }
    const m = clean(b);
    await emailTaken(m.email);
    let row;
    try {
      ({ rows: [row] } = await q(
        'INSERT INTO members (full_name, dob, email, phone, plan, created_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
        [m.full_name, m.dob, m.email, m.phone, m.plan, me.id]));
    } catch (e) {
      if (e.code === '23505') await emailTaken(m.email);
      throw e;
    }
    const emailError = await sendWelcome(row, me);
    return { member: await load(row.id, me), emailSent: !emailError, emailError };
  },

  async PATCH(req) {
    const me = await requireUser(req);
    const b = await readBody(req);
    const { rows } = await q('SELECT * FROM members WHERE id = $1', [Number(b.id)]);
    if (!rows[0]) throw new HttpError(404, 'That member was not found. Please refresh.');
    // Staff never see the date of birth or phone, so only their changes to it are taken
    const m = clean(b, rows[0]);
    await emailTaken(m.email, rows[0].id);
    try {
      await q('UPDATE members SET full_name = $1, dob = $2, email = $3, phone = $4, plan = $5 WHERE id = $6',
        [m.full_name, m.dob, m.email, m.phone, m.plan, rows[0].id]);
    } catch (e) {
      if (e.code === '23505') await emailTaken(m.email, rows[0].id);
      throw e;
    }
    return { member: await load(rows[0].id, me) };
  },

  // Removes the member's details for good. It doesn't unsend an email or cancel a payment.
  async DELETE(req) {
    await requireUser(req, 'owner');
    const b = await readBody(req);
    const { rows } = await q('DELETE FROM members WHERE id = $1 RETURNING id, full_name', [Number(b.id)]);
    if (!rows[0]) throw new HttpError(404, 'That member was not found. Please refresh.');
    console.log('Member deleted', memberNo(rows[0].id));
    return { ok: true, memberNo: memberNo(rows[0].id) };
  }
});

// GET /api/reports?from=YYYY-MM-DD&to=YYYY-MM-DD  (owner only)
import { handler, query, isoDate, londonToday, addDays, HttpError } from './_lib/http.js';
import { requireUser } from './_lib/auth.js';
import { summary } from './_lib/report.js';

export default handler({
  async GET(req) {
    await requireUser(req, 'owner');
    const p = query(req), today = londonToday();
    const from = isoDate(p.get('from')) || today, to = isoDate(p.get('to')) || from;
    if (to < from) throw new HttpError(400, 'The end date is before the start date.');
    if (addDays(from, 400) < to) throw new HttpError(400, 'Please choose a range of about a year or less.');
    return { from, to, summary: await summary(from, to) };
  }
});

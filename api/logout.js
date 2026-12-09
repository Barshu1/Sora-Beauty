// POST /api/logout
import { handler } from './_lib/http.js';
import { clearSession } from './_lib/auth.js';

export default handler({
  async POST(req, res) { clearSession(res, req); return { ok: true }; }
});

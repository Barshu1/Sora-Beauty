/* Sora Studio — staff till. Talks to the /api endpoints. */
(function () {
  'use strict';
  var root = document.getElementById('root');
  var S = { user: null, view: 'till', services: [], staff: [], cat: 'Nails', q: '', ticket: null, salesDate: null, reportFrom: null, reportTo: null };
  var METHODS = [['card', 'Card'], ['cash', 'Cash'], ['transfer', 'Transfer'], ['voucher', 'Voucher'], ['other', 'Other']];
  var METHOD_NAME = { card: 'Card', cash: 'Cash', transfer: 'Bank transfer', voucher: 'Gift voucher', other: 'Other' };

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(p) { return '£' + (Math.round(p) / 100).toFixed(2); }
  function moneyShort(p) { return '£' + ((p % 100) ? (p / 100).toFixed(2) : (p / 100).toLocaleString('en-GB')); }
  function toPence(v) { var n = parseFloat(String(v).replace(/[£,\s]/g, '')); return isFinite(n) && n >= 0 ? Math.round(n * 100) : null; }
  function penceToInput(p) { return (p / 100).toFixed(2); }
  function $(sel, el) { return (el || root).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); }
  function initials(n) { return String(n || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); }
  function londonToday() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date()); }
  function addDays(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function niceDate(iso) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
  function isOwner() { return S.user && S.user.role === 'owner'; }

  function api(method, path, body) {
    return fetch(path, {
      method: method, credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && path !== '/api/login' && path !== '/api/me') {
          // Signed out (session ended or account deactivated): go back to sign-in and stop here
          S.user = null; S.ticket = null; render(); toast('Please sign in again.', true);
          return new Promise(function () {});
        }
        if (!r.ok) { var e = new Error(j.error || 'Something went wrong.'); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  var toastT;
  function toast(msg, bad) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = bad ? 'bad' : ''; }, bad ? 4200 : 2600);
  }
  function modal(html, onReady) {
    var m = document.createElement('div');
    m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = '<div class="modal-box">' + html + '</div>';
    document.body.appendChild(m);
    var close = function () { m.remove(); document.removeEventListener('keydown', esc_); };
    var esc_ = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc_);
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-close]')) close(); });
    if (onReady) onReady(m, close);
    var f = m.querySelector('input, select, textarea, button.solid'); if (f) f.focus();
    return close;
  }
  function busy(btn, on) { if (!btn) return; btn.disabled = on; if (on) { btn.dataset.t = btn.innerHTML; btn.innerHTML = 'Please wait…'; } else if (btn.dataset.t) btn.innerHTML = btn.dataset.t; }

  // ---------- start ----------
  function start() {
    api('GET', '/api/me').then(function (j) {
      S.user = j.user; S.needsSetup = j.needsSetup; render();
    }).catch(function (e) {
      root.innerHTML = authFrame('<h1>Not quite ready</h1><p>' + esc(e.status === 503 ? e.message + ' Once the database is connected in Vercel, this page will work.' : 'We couldn’t reach the staff system. Check your connection and try again.') + '</p><button class="btn solid" onclick="location.reload()">Try again</button>');
    });
  }
  function authFrame(inner) {
    return '<div class="auth"><div class="auth-box"><div class="mark"><img src="/assets/logo-mark.png" alt=""><div><b>SORA</b><small>Studio · Staff</small></div></div>' + inner + '</div></div>';
  }
  function render() {
    if (!S.user) return S.needsSetup ? renderSetup() : renderLogin();
    if (S.user.mustChangePassword) return renderChangePw(true);
    renderApp();
  }

  // ---------- sign in / setup / password ----------
  function renderLogin() {
    root.innerHTML = authFrame(
      '<h1>Staff sign in</h1><p>Sign in to record sales and see the day’s takings.</p>' +
      '<form id="f"><div class="field"><label class="f" for="em">Email</label><input class="input" id="em" type="email" autocomplete="username" required></div>' +
      '<div class="field"><label class="f" for="pw">Password</label><input class="input" id="pw" type="password" autocomplete="current-password" required></div>' +
      '<div class="err" id="err"></div><button class="btn solid big" type="submit">Sign in</button></form>' +
      '<p class="muted" style="margin:18px 0 0;font-size:.82rem">Forgotten your password? Ask the owner to reset it.</p>');
    $('#em').focus();
    $('#f').addEventListener('submit', function (e) {
      e.preventDefault(); var b = $('button[type=submit]'); busy(b, true); $('#err').textContent = '';
      api('POST', '/api/login', { email: $('#em').value, password: $('#pw').value })
        .then(function (j) { S.user = j.user; S.view = 'till'; render(); })
        .catch(function (er) { busy(b, false); $('#err').textContent = er.message; $('#pw').select(); });
    });
  }
  function renderSetup() {
    root.innerHTML = authFrame(
      '<h1>Set up the till</h1><p>Create the owner account. You’ll need the one-time setup code.</p>' +
      '<form id="f"><div class="field"><label class="f" for="cd">Setup code</label><input class="input" id="cd" autocomplete="off" required></div>' +
      '<div class="field"><label class="f" for="nm">Your name</label><input class="input" id="nm" autocomplete="name" required></div>' +
      '<div class="field"><label class="f" for="em">Email</label><input class="input" id="em" type="email" autocomplete="username" required></div>' +
      '<div class="field"><label class="f" for="pw">Password (10+ characters)</label><input class="input" id="pw" type="password" autocomplete="new-password" minlength="10" required></div>' +
      '<div class="err" id="err"></div><button class="btn solid big" type="submit">Create owner account</button></form>');
    $('#cd').focus();
    $('#f').addEventListener('submit', function (e) {
      e.preventDefault(); var b = $('button[type=submit]'); busy(b, true); $('#err').textContent = '';
      api('POST', '/api/setup', { code: $('#cd').value, name: $('#nm').value, email: $('#em').value, password: $('#pw').value })
        .then(function (j) { S.user = j.user; S.needsSetup = false; toast('Welcome, ' + j.user.name); render(); })
        .catch(function (er) { busy(b, false); $('#err').textContent = er.message; });
    });
  }
  function pwForm(forced) {
    return '<form id="pwf">' +
      '<div class="field"><label class="f" for="cp">' + (forced ? 'Temporary password' : 'Current password') + '</label><input class="input" id="cp" type="password" autocomplete="current-password" required></div>' +
      '<div class="field"><label class="f" for="np">New password (10+ characters)</label><input class="input" id="np" type="password" autocomplete="new-password" minlength="10" required></div>' +
      '<div class="field"><label class="f" for="np2">New password again</label><input class="input" id="np2" type="password" autocomplete="new-password" minlength="10" required></div>' +
      '<div class="err" id="perr"></div></form>';
  }
  function submitPw(scope, done) {
    var np = $('#np', scope).value;
    if (np !== $('#np2', scope).value) { $('#perr', scope).textContent = 'The new passwords don’t match.'; return; }
    var b = scope.querySelector('[data-save]'); busy(b, true);
    api('PATCH', '/api/me', { currentPassword: $('#cp', scope).value, newPassword: np })
      .then(function (j) { S.user = j.user; toast('Password changed'); done(); })
      .catch(function (er) { busy(b, false); $('#perr', scope).textContent = er.message; });
  }
  function renderChangePw() {
    root.innerHTML = authFrame('<h1>Choose your password</h1><p>Hi ' + esc(S.user.name) + '. Please replace your temporary password with one only you know.</p>' + pwForm(true) +
      '<button class="btn solid big" data-save>Save password</button><p style="margin:14px 0 0"><button class="btn ghost small" id="so">Sign out</button></p>');
    $('#cp').focus();
    var go = function (e) { if (e) e.preventDefault(); submitPw(root, render); };
    $('[data-save]').addEventListener('click', go); $('#pwf').addEventListener('submit', go);
    $('#so').addEventListener('click', signOut);
  }
  function signOut() { api('POST', '/api/logout', {}).finally(function () { S.user = null; S.ticket = null; render(); }); }

  // ---------- app frame ----------
  function tabs() {
    var t = [['till', 'New sale'], ['sales', 'Sales']];
    if (isOwner()) t.push(['reports', 'Reports'], ['team', 'Team'], ['services', 'Services']);
    return t;
  }
  function renderApp() {
    if (!tabs().some(function (t) { return t[0] === S.view; })) S.view = 'till';
    root.innerHTML =
      '<div class="top"><div class="top-in">' +
      '<a class="brand" href="/staff/"><img src="/assets/logo-mark.png" alt=""><span><b>SORA</b><small>Staff</small></span></a>' +
      '<nav class="nav">' + tabs().map(function (t) { return '<button data-v="' + t[0] + '" class="' + (S.view === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</nav>' +
      '<div class="who"><button id="whoBtn" aria-haspopup="true"><span class="avatar">' + esc(initials(S.user.name)) + '</span><span class="nm">' + esc(S.user.name) + '</span></button>' +
      '<div class="who-menu hidden" id="whoMenu"><div class="role">' + esc(S.user.email) + '<br>' + (isOwner() ? 'Owner' : 'Staff') + '</div>' +
      '<button id="chpw">Change password</button><button id="out">Sign out</button></div></div>' +
      '</div></div><main id="main"></main>';
    $$('.nav button').forEach(function (b) { b.addEventListener('click', function () { S.view = b.dataset.v; renderApp(); }); });
    $('#whoBtn').addEventListener('click', function (e) { e.stopPropagation(); $('#whoMenu').classList.toggle('hidden'); });
    $('#out').addEventListener('click', signOut);
    $('#chpw').addEventListener('click', function () {
      modal('<h2>Change password</h2>' + pwForm(false) + '<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn solid" data-save>Save</button></div>', function (m, close) {
        var go = function (e) { if (e) e.preventDefault(); submitPw(m, close); };
        m.querySelector('[data-save]').addEventListener('click', go); m.querySelector('#pwf').addEventListener('submit', go);
      });
    });
    ({ till: viewTill, sales: viewSales, reports: viewReports, team: viewTeam, services: viewServices })[S.view]();
  }
  function main(html) { var m = document.getElementById('main') || document.createElement('div'); m.innerHTML = html; return m; }
  function loading() { main('<p class="muted">Loading…</p>'); }
  function failed(e) { main('<div class="notice">' + esc(e.message) + '</div>'); }

  function loadBasics() {
    return Promise.all([api('GET', '/api/services'), api('GET', '/api/users')]).then(function (r) {
      S.services = r[0].services; S.staff = r[1].users.filter(function (u) { return u.active !== false; });
    });
  }

  // ---------- New sale (till) ----------
  function newTicket() {
    return { items: [], client: '', staffId: S.user.id, date: londonToday(), discount: 'none', discountValue: '', discountNote: '', tip: 0, tipMode: 'none', method: '', note: '' };
  }
  function viewTill() {
    loading();
    loadBasics().then(function () {
      if (!S.ticket) S.ticket = newTicket();
      drawTill();
    }).catch(failed);
  }
  function categories() {
    var c = []; S.services.forEach(function (s) { if (c.indexOf(s.category) < 0) c.push(s.category); });
    return c;
  }
  function totals() {
    var t = S.ticket, sub = 0;
    t.items.forEach(function (i) { sub += (i.price || 0) * i.qty; });
    var disc = 0;
    if (t.discount === 'firstvisit') disc = Math.round(sub * 0.1);
    else if (t.discount === 'percent') { var p = parseFloat(t.discountValue); disc = p > 0 && p <= 100 ? Math.round(sub * p / 100) : 0; }
    else if (t.discount === 'amount') { disc = Math.min(toPence(t.discountValue) || 0, sub); }
    var tip = t.tipMode === 'none' ? 0 : t.tipMode === 'custom' ? (toPence(t.tip) || 0) : Math.round((sub - disc) * parseFloat(t.tipMode) / 100);
    return { sub: sub, disc: disc, tip: tip, total: sub - disc + tip };
  }
  function drawTill() {
    var cats = categories(); if (cats.indexOf(S.cat) < 0) S.cat = cats[0];
    var t = S.ticket;
    var m = main(
      '<div class="till"><section>' +
      '<div class="page-h"><h1>New sale</h1></div>' +
      '<div class="cats">' + cats.map(function (c) { return '<button data-cat="' + esc(c) + '" class="' + (c === S.cat && !S.q ? 'on' : '') + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '<input class="input search" id="q" type="search" placeholder="Search services…" value="' + esc(S.q) + '">' +
      '<div id="svcList"></div>' +
      '<p style="margin-top:18px"><button class="btn ghost small" id="custom">+ Custom item</button></p>' +
      '</section>' +
      '<aside class="card ticket" aria-label="Current sale"><h2>Current sale</h2>' +
      '<ul class="lines" id="lines"></ul>' +
      '<div class="row"><div class="field"><label class="f" for="cl">Client name</label><input class="input" id="cl" value="' + esc(t.client) + '" placeholder="Optional" autocomplete="off"></div>' +
      '<div class="field"><label class="f" for="by">Done by</label><select class="input" id="by">' + S.staff.map(function (u) { return '<option value="' + u.id + '"' + (u.id === t.staffId ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field"><label class="f">Discount</label><div class="seg three" id="disc">' +
      [['none', 'None'], ['firstvisit', '10% first visit'], ['percent', '% off'], ['amount', '£ off']].map(function (d) { return '<button data-d="' + d[0] + '" class="' + (t.discount === d[0] ? 'on' : '') + '">' + d[1] + '</button>'; }).join('') +
      '</div><div class="row' + (t.discount === 'percent' || t.discount === 'amount' ? '' : ' hidden') + '" id="discRow" style="margin-top:8px"><input class="input" id="dv" inputmode="decimal" placeholder="' + (t.discount === 'percent' ? 'e.g. 15 (%)' : 'e.g. 5.00 (£)') + '" value="' + esc(t.discountValue) + '"><input class="input" id="dn" placeholder="Reason (optional)" value="' + esc(t.discountNote) + '"></div></div>' +
      '<div class="field"><label class="f">Tip</label><div class="seg three" id="tip">' +
      [['none', 'No tip'], ['10', '10%'], ['15', '15%'], ['custom', 'Other']].map(function (d) { return '<button data-t="' + d[0] + '" class="' + (t.tipMode === d[0] ? 'on' : '') + '">' + d[1] + '</button>'; }).join('') +
      '</div><input class="input' + (t.tipMode === 'custom' ? '' : ' hidden') + '" id="tv" inputmode="decimal" placeholder="Tip £" style="margin-top:8px" value="' + esc(t.tip || '') + '"></div>' +
      '<div class="field"><label class="f">Paid by</label><div class="seg" id="pay">' + METHODS.map(function (p) { return '<button data-m="' + p[0] + '" class="' + (t.method === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join('') + '</div></div>' +
      '<details class="more"' + (t.note || t.date !== londonToday() ? ' open' : '') + '><summary>Date &amp; note</summary><div class="row" style="margin-top:8px">' +
      '<div class="field"><label class="f" for="dt">Date</label><input class="input" type="date" id="dt" value="' + t.date + '" max="' + londonToday() + '" min="' + addDays(londonToday(), isOwner() ? -366 : -2) + '"></div></div>' +
      '<div class="field"><label class="f" for="nt">Note</label><textarea class="input" id="nt" placeholder="Optional">' + esc(t.note) + '</textarea></div></details>' +
      '<div class="tfoot"><div class="sum" id="sum"></div>' +
      '<div class="err" id="err"></div>' +
      '<button class="btn solid big" id="rec">Record sale</button>' +
      '<p style="text-align:center;margin:10px 0 0"><button class="btn ghost small" id="clr">Clear</button></p></div>' +
      '</aside></div>' +
      '<button class="ticket-bar hidden" id="tbar"><span id="tbarN"></span><b id="tbarT"></b><span class="go">View sale ›</span></button>');

    drawServices(); drawLines(); drawSum();
    // Phones: a bar with the running total that jumps to the sale; hidden while the sale is on screen
    var aside = $('.ticket'), bar = $('#tbar');
    bar.addEventListener('click', function () { aside.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { S.ticketVisible = en[0].isIntersecting; drawSum(); }, { threshold: 0.15 }).observe(aside);
    }
    $$('[data-cat]', m).forEach(function (b) { b.addEventListener('click', function () { S.cat = b.dataset.cat; S.q = ''; $('#q').value = ''; $$('[data-cat]').forEach(function (x) { x.classList.toggle('on', x === b); }); drawServices(); }); });
    $('#q').addEventListener('input', function (e) { S.q = e.target.value; $$('[data-cat]').forEach(function (x) { x.classList.toggle('on', !S.q && x.dataset.cat === S.cat); }); drawServices(); });
    $('#custom').addEventListener('click', addCustom);
    $('#cl').addEventListener('input', function (e) { t.client = e.target.value; });
    $('#by').addEventListener('change', function (e) { t.staffId = Number(e.target.value); });
    $$('#disc button').forEach(function (b) { b.addEventListener('click', function () {
      t.discount = b.dataset.d; $$('#disc button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#discRow').classList.toggle('hidden', !(t.discount === 'percent' || t.discount === 'amount'));
      $('#dv').placeholder = t.discount === 'percent' ? 'e.g. 15 (%)' : 'e.g. 5.00 (£)';
      if (!$('#discRow').classList.contains('hidden')) $('#dv').focus();
      drawSum();
    }); });
    $('#dv').addEventListener('input', function (e) { t.discountValue = e.target.value; drawSum(); });
    $('#dn').addEventListener('input', function (e) { t.discountNote = e.target.value; });
    $$('#tip button').forEach(function (b) { b.addEventListener('click', function () {
      t.tipMode = b.dataset.t; $$('#tip button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#tv').classList.toggle('hidden', t.tipMode !== 'custom'); if (t.tipMode === 'custom') $('#tv').focus();
      drawSum();
    }); });
    $('#tv').addEventListener('input', function (e) { t.tip = e.target.value; drawSum(); });
    $$('#pay button').forEach(function (b) { b.addEventListener('click', function () { t.method = b.dataset.m; $$('#pay button').forEach(function (x) { x.classList.toggle('on', x === b); }); drawSum(); }); });
    $('#dt').addEventListener('change', function (e) { t.date = e.target.value; });
    $('#nt').addEventListener('input', function (e) { t.note = e.target.value; });
    $('#clr').addEventListener('click', function () { if (!t.items.length || confirm('Clear this sale?')) { S.ticket = newTicket(); drawTill(); } });
    $('#rec').addEventListener('click', record);
  }
  function drawServices() {
    var q = S.q.trim().toLowerCase();
    var list = S.services.filter(function (s) { return q ? (s.name + ' ' + s.grp + ' ' + s.category).toLowerCase().indexOf(q) >= 0 : s.category === S.cat; });
    var groups = [], by = {};
    list.forEach(function (s) { var g = q ? s.category + ' · ' + s.grp : s.grp; if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(s); });
    var inTicket = {}; S.ticket.items.forEach(function (i) { if (i.serviceId) inTicket[i.serviceId] = 1; });
    $('#svcList').innerHTML = list.length ? groups.map(function (g) {
      return '<div class="grp-t">' + esc(g) + '</div><div class="svc-grid">' + by[g].map(function (s) {
        return '<button class="svc-btn' + (inTicket[s.id] ? ' added' : '') + '" data-id="' + s.id + '"><span class="n">' + esc(s.name) + '</span><span class="p">' +
          (s.variable ? (s.price_pence ? 'from ' + moneyShort(s.price_pence) : 'price on request') : moneyShort(s.price_pence)) + (s.duration ? ' · ' + esc(s.duration) : '') + '</span></button>';
      }).join('') + '</div>';
    }).join('') : '<p class="muted">No services match.</p>';
    $$('.svc-btn').forEach(function (b) { b.addEventListener('click', function () { addService(Number(b.dataset.id)); }); });
  }
  function addService(id) {
    var s = S.services.find(function (x) { return x.id === id; });
    var ex = !s.variable && S.ticket.items.find(function (i) { return i.serviceId === id; });
    if (ex) ex.qty++;
    else S.ticket.items.push({ key: Math.random().toString(36).slice(2), serviceId: id, name: s.name, category: s.category, price: s.price_pence, list: s.price_pence, variable: s.variable, qty: 1 });
    drawLines(); drawSum(); drawServices();
    if (s.variable) { var ins = $$('.price-in'); var last = ins[ins.length - 1]; if (last) { last.focus(); last.select(); } }
  }
  function addCustom() {
    modal('<h2>Custom item</h2><p class="muted" style="margin:0 0 14px">For anything not on the menu.</p>' +
      '<form id="cf"><div class="field"><label class="f" for="cn">Name</label><input class="input" id="cn" required maxlength="120"></div>' +
      '<div class="field"><label class="f" for="cpz">Price £</label><input class="input" id="cpz" inputmode="decimal" required></div><div class="err" id="cerr"></div></form>' +
      '<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn solid" data-save>Add</button></div>', function (m, close) {
      var go = function (e) {
        if (e) e.preventDefault();
        var n = m.querySelector('#cn').value.trim(), p = toPence(m.querySelector('#cpz').value);
        if (!n) { m.querySelector('#cerr').textContent = 'Give it a name.'; return; }
        if (p === null) { m.querySelector('#cerr').textContent = 'Enter a price, e.g. 12.50'; return; }
        S.ticket.items.push({ key: Math.random().toString(36).slice(2), serviceId: null, name: n, category: 'Other', price: p, list: 0, variable: true, qty: 1 });
        close(); drawLines(); drawSum();
      };
      m.querySelector('[data-save]').addEventListener('click', go); m.querySelector('#cf').addEventListener('submit', go);
    });
  }
  function drawLines() {
    var t = S.ticket, ul = $('#lines');
    if (!t.items.length) { ul.innerHTML = '<li class="empty" style="display:block">Tap a service to add it.</li>'; return; }
    ul.innerHTML = t.items.map(function (i) {
      var changed = i.serviceId && i.price !== i.list;
      return '<li data-k="' + i.key + '"><div><div class="ln">' + esc(i.name) + '</div><div class="lc">' + esc(i.category) + (changed ? ' · menu price ' + moneyShort(i.list) : '') + '</div></div>' +
        '<div class="amt">' + money((i.price || 0) * i.qty) + '</div>' +
        '<div class="ctl"><span class="qty"><button data-a="-" aria-label="One less">−</button><span>' + i.qty + '</span><button data-a="+" aria-label="One more">+</button></span>' +
        '<label class="muted" style="font-size:.8rem">£ <input class="input price-in" inputmode="decimal" value="' + penceToInput(i.price || 0) + '" aria-label="Price each for ' + esc(i.name) + '"></label>' +
        '<button class="x" data-a="x">Remove</button></div></li>';
    }).join('');
    $$('#lines li[data-k]').forEach(function (li) {
      var it = t.items.find(function (i) { return i.key === li.dataset.k; });
      li.querySelector('[data-a="-"]').addEventListener('click', function () { if (it.qty > 1) { it.qty--; drawLines(); drawSum(); } });
      li.querySelector('[data-a="+"]').addEventListener('click', function () { if (it.qty < 20) { it.qty++; drawLines(); drawSum(); } });
      li.querySelector('[data-a="x"]').addEventListener('click', function () { t.items.splice(t.items.indexOf(it), 1); drawLines(); drawSum(); drawServices(); });
      var inp = li.querySelector('.price-in');
      inp.addEventListener('input', function () { var p = toPence(inp.value); if (p !== null) { it.price = p; li.querySelector('.amt').textContent = money(p * it.qty); drawSum(); } });
      inp.addEventListener('blur', function () { inp.value = penceToInput(it.price); drawLines(); });
    });
  }
  function drawSum() {
    var x = totals(), t = S.ticket;
    $('#sum').innerHTML = '<div><span>Subtotal</span><span>' + money(x.sub) + '</span></div>' +
      (x.disc ? '<div class="neg"><span>Discount</span><span>−' + money(x.disc) + '</span></div>' : '') +
      (x.tip ? '<div><span>Tip</span><span>' + money(x.tip) + '</span></div>' : '') +
      '<div class="tot"><span>Total</span><span>' + money(x.total) + '</span></div>';
    var bar = $('#tbar');
    if (bar) {
      var n = t.items.reduce(function (a, i) { return a + i.qty; }, 0);
      bar.classList.toggle('hidden', !n || !!S.ticketVisible);
      $('#tbarN').textContent = n + (n === 1 ? ' item' : ' items');
      $('#tbarT').textContent = money(x.total);
    }
    var b = $('#rec');
    b.disabled = !t.items.length || !t.method;
    b.textContent = !t.items.length ? 'Add a service' : !t.method ? 'Choose how they paid' : 'Record ' + money(x.total) + ' · ' + METHOD_NAME[t.method];
  }
  function record() {
    var t = S.ticket, x = totals(), b = $('#rec');
    $('#err').textContent = '';
    if ((t.discount === 'percent' || t.discount === 'amount') && !x.disc) { $('#err').textContent = 'Enter the discount amount, or choose None.'; return; }
    var body = {
      date: t.date, staffId: t.staffId, clientName: t.client, note: t.note, payment_method: t.method, tip_pence: x.tip,
      items: t.items.map(function (i) { return i.serviceId ? { serviceId: i.serviceId, price_pence: i.price, qty: i.qty } : { name: i.name, price_pence: i.price, qty: i.qty }; }),
      discount: t.discount === 'none' ? { type: 'none' } : t.discount === 'firstvisit' ? { type: 'firstvisit', note: t.discountNote } :
        { type: t.discount, value: t.discount === 'percent' ? parseFloat(t.discountValue) : toPence(t.discountValue), note: t.discountNote }
    };
    busy(b, true);
    api('POST', '/api/sales', body).then(function (j) {
      toast('Sale recorded · ' + money(j.sale.total_pence));
      S.ticket = newTicket(); drawTill();
    }).catch(function (e) { busy(b, false); drawSum(); $('#err').textContent = e.message; });
  }

  // ---------- Sales list ----------
  function statsHTML(s) {
    var by = {}; s.byMethod.forEach(function (m) { by[m.method] = m.total; });
    var other = (by.transfer || 0) + (by.voucher || 0) + (by.other || 0);
    return '<div class="stats">' +
      '<div class="stat main"><div class="k">Total taken</div><div class="v">' + money(s.total) + '</div></div>' +
      '<div class="stat"><div class="k">Card</div><div class="v">' + money(by.card || 0) + '</div></div>' +
      '<div class="stat"><div class="k">Cash</div><div class="v">' + money(by.cash || 0) + '</div></div>' +
      (other ? '<div class="stat"><div class="k">Transfer / voucher / other</div><div class="v">' + money(other) + '</div></div>' : '') +
      '<div class="stat"><div class="k">Tips</div><div class="v">' + money(s.tips) + '</div></div>' +
      '<div class="stat"><div class="k">Sales</div><div class="v">' + s.sales + '</div></div>' +
      '</div>';
  }
  function viewSales() {
    var today = londonToday();
    if (!S.salesDate || (!isOwner() && S.salesDate < addDays(today, -1))) S.salesDate = today;
    loading();
    api('GET', '/api/sales?date=' + S.salesDate).then(function (j) {
      var d = S.salesDate;
      var m = main(
        '<div class="page-h"><h1>' + (d === today ? 'Today’s sales' : d === addDays(today, -1) ? 'Yesterday’s sales' : 'Sales') + '<br><span class="muted" style="font-family:var(--sans);font-size:.9rem">' + niceDate(d) + '</span></h1>' +
        '<div class="toolbar"><button class="btn ghost small" id="prev"' + (!isOwner() && d <= addDays(today, -1) ? ' disabled' : '') + '>‹ Day before</button>' +
        (isOwner() ? '<input class="input" type="date" id="pick" value="' + d + '" max="' + today + '">' : '') +
        '<button class="btn ghost small" id="next"' + (d >= today ? ' disabled' : '') + '>Next day ›</button>' +
        (isOwner() ? '<a class="btn small" href="/api/sales?format=csv&date=' + d + '">Export</a>' : '') + '</div></div>' +
        statsHTML(j.summary) +
        (j.summary.voided.n ? '<p class="muted" style="margin:-8px 0 16px;font-size:.85rem">' + j.summary.voided.n + ' voided sale' + (j.summary.voided.n > 1 ? 's' : '') + ' (' + money(j.summary.voided.total) + ') not included.</p>' : '') +
        (j.sales.length ? j.sales.map(saleHTML).join('') : '<div class="card empty">No sales recorded for this day yet.</div>'));
      $('#prev').addEventListener('click', function () { S.salesDate = addDays(d, -1); viewSales(); });
      $('#next').addEventListener('click', function () { S.salesDate = addDays(d, 1); viewSales(); });
      if ($('#pick')) $('#pick').addEventListener('change', function (e) { if (e.target.value) { S.salesDate = e.target.value; viewSales(); } });
      $$('[data-void]', m).forEach(function (b) { b.addEventListener('click', function () { voidSale(Number(b.dataset.void)); }); });
    }).catch(failed);
  }
  function saleHTML(s) {
    var canVoid = !s.voided && (isOwner() || (s.recorded_by === S.user.id && s.sale_date === londonToday()));
    return '<div class="sale' + (s.voided ? ' void' : '') + '"><div><div class="t">' + esc(s.time) + '</div><div class="who2">#' + s.id + '</div></div>' +
      '<div><div class="its">' + s.items.map(function (i) { return esc((i.qty > 1 ? i.qty + ' × ' : '') + i.name); }).join(', ') + '</div>' +
      '<div class="meta">' + (s.client_name ? esc(s.client_name) + ' · ' : '') + 'by ' + esc(s.staff_name || '—') +
      (s.recorded_by_name && s.recorded_by_name !== s.staff_name ? ' · logged by ' + esc(s.recorded_by_name) : '') +
      (s.discount_pence ? ' · ' + esc(s.discount_label) : '') + (s.tip_pence ? ' · tip ' + money(s.tip_pence) : '') + '</div>' +
      (s.note ? '<div class="meta">“' + esc(s.note) + '”</div>' : '') +
      (s.voided ? '<div class="meta" style="color:var(--bad)">Voided by ' + esc(s.voided_by_name || '') + ': ' + esc(s.void_reason) + '</div>' : '') + '</div>' +
      '<div class="r"><div class="tt">' + money(s.total_pence) + '</div><span class="pill' + (s.voided ? ' void' : '') + '">' + (s.voided ? 'Voided' : METHOD_NAME[s.payment_method]) + '</span>' +
      (canVoid ? '<div style="margin-top:8px"><button class="btn danger small" data-void="' + s.id + '">Void</button></div>' : '') + '</div></div>';
  }
  function voidSale(id) {
    modal('<h2>Void sale #' + id + '?</h2><p class="muted" style="margin:0 0 14px">The sale stays on record, marked as voided, and is left out of the totals.</p>' +
      '<form id="vf"><div class="field"><label class="f" for="vr">Reason</label><input class="input" id="vr" required maxlength="200" placeholder="e.g. Entered twice, refunded"></div><div class="err" id="verr"></div></form>' +
      '<div class="acts"><button class="btn ghost" data-close>Keep sale</button><button class="btn danger" data-save>Void sale</button></div>', function (m, close) {
      var go = function (e) {
        if (e) e.preventDefault();
        var b = m.querySelector('[data-save]'); busy(b, true);
        api('PATCH', '/api/sales', { id: id, void: true, reason: m.querySelector('#vr').value })
          .then(function () { close(); toast('Sale voided'); viewSales(); })
          .catch(function (er) { busy(b, false); m.querySelector('#verr').textContent = er.message; });
      };
      m.querySelector('[data-save]').addEventListener('click', go); m.querySelector('#vf').addEventListener('submit', go);
    });
  }

  // ---------- Reports (owner) ----------
  function presets() {
    var t = londonToday(), d = new Date(t + 'T12:00:00Z'), dow = (d.getUTCDay() + 6) % 7;
    var mStart = t.slice(0, 8) + '01';
    var lmEnd = addDays(mStart, -1), lmStart = lmEnd.slice(0, 8) + '01';
    return [['Today', t, t], ['This week', addDays(t, -dow), t], ['This month', mStart, t], ['Last month', lmStart, lmEnd], ['This year', t.slice(0, 4) + '-01-01', t]];
  }
  function viewReports() {
    if (!S.reportFrom) { var p = presets()[2]; S.reportFrom = p[1]; S.reportTo = p[2]; }
    loading();
    api('GET', '/api/reports?from=' + S.reportFrom + '&to=' + S.reportTo).then(function (j) {
      var s = j.summary, max = function (arr, k) { return Math.max.apply(null, arr.map(function (r) { return r[k]; }).concat([1])); };
      var table = function (title, head, rows) { return '<div class="card"><h3>' + title + '</h3>' + (rows.length ? '<table class="t"><thead><tr>' + head + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>' : '<p class="muted">Nothing yet.</p>') + '</div>'; };
      var mx = max(s.byService, 'revenue'), dx = max(s.byDay, 'total');
      main(
        '<div class="page-h"><h1>Reports<br><span class="muted" style="font-family:var(--sans);font-size:.9rem">' + niceDate(j.from) + (j.to !== j.from ? ' – ' + niceDate(j.to) : '') + '</span></h1>' +
        '<div class="toolbar">' + presets().map(function (p) { return '<button class="btn small ' + (p[1] === j.from && p[2] === j.to ? 'solid' : 'ghost') + '" data-f="' + p[1] + '" data-t="' + p[2] + '">' + p[0] + '</button>'; }).join('') + '</div></div>' +
        '<div class="toolbar" style="margin-bottom:20px"><input class="input" type="date" id="rf" value="' + j.from + '" max="' + londonToday() + '"><span class="muted">to</span><input class="input" type="date" id="rt" value="' + j.to + '" max="' + londonToday() + '">' +
        '<button class="btn small" id="go">Show</button><a class="btn small solid" href="/api/sales?format=csv&from=' + j.from + '&to=' + j.to + '">Export sales (spreadsheet)</a></div>' +
        statsHTML(s) +
        '<div class="stats" style="margin-top:-10px"><div class="stat"><div class="k">Before discounts</div><div class="v">' + money(s.subtotal) + '</div></div>' +
        '<div class="stat"><div class="k">Discounts given</div><div class="v">' + money(s.discounts) + '</div></div>' +
        '<div class="stat"><div class="k">Average sale</div><div class="v">' + money(s.sales ? s.total / s.sales : 0) + '</div></div>' +
        '<div class="stat"><div class="k">Voided</div><div class="v">' + s.voided.n + '</div></div></div>' +
        '<div class="grid2">' +
        table('By staff member', '<th>Name</th><th class="n">Sales</th><th class="n">Takings</th><th class="n">Tips</th>', s.byStaff.map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td class="n">' + r.sales + '</td><td class="n">' + money(r.takings) + '</td><td class="n">' + money(r.tips) + '</td></tr>'; })) +
        table('By payment', '<th>Method</th><th class="n">Sales</th><th class="n">Total</th>', s.byMethod.map(function (r) { return '<tr><td>' + METHOD_NAME[r.method] + '</td><td class="n">' + r.sales + '</td><td class="n">' + money(r.total) + '</td></tr>'; })) +
        table('By category <span class="muted" style="font-size:.8rem;font-family:var(--sans)">(before discounts)</span>', '<th>Category</th><th class="n">Items</th><th class="n">Revenue</th>', s.byCategory.map(function (r) { return '<tr><td>' + esc(r.category) + '</td><td class="n">' + r.qty + '</td><td class="n">' + money(r.revenue) + '</td></tr>'; })) +
        table('By day', '<th>Day</th><th class="n">Sales</th><th class="n">Total</th>', s.byDay.slice().reverse().map(function (r) { return '<tr><td>' + niceDate(r.date) + '<div class="bar"><i style="width:' + (r.total / dx * 100) + '%"></i></div></td><td class="n">' + r.sales + '</td><td class="n">' + money(r.total) + '</td></tr>'; })) +
        '</div><div style="margin-top:18px">' +
        table('Services <span class="muted" style="font-size:.8rem;font-family:var(--sans)">(before discounts)</span>', '<th>Service</th><th class="hide-sm">Category</th><th class="n">Qty</th><th class="n">Revenue</th>', s.byService.map(function (r) { return '<tr><td>' + esc(r.name) + '<div class="bar"><i style="width:' + (r.revenue / mx * 100) + '%"></i></div></td><td class="hide-sm">' + esc(r.category) + '</td><td class="n">' + r.qty + '</td><td class="n">' + money(r.revenue) + '</td></tr>'; })) +
        '</div>');
      $$('[data-f]').forEach(function (b) { b.addEventListener('click', function () { S.reportFrom = b.dataset.f; S.reportTo = b.dataset.t; viewReports(); }); });
      $('#go').addEventListener('click', function () { var f = $('#rf').value, t = $('#rt').value; if (f && t) { S.reportFrom = f; S.reportTo = t < f ? f : t; viewReports(); } });
    }).catch(failed);
  }

  // ---------- Team (owner) ----------
  function showTempPw(name, pw) {
    modal('<h2>Temporary password</h2><p class="muted" style="margin:0">Give this to ' + esc(name) + '. They’ll be asked to choose their own password when they sign in. It won’t be shown again.</p>' +
      '<div class="secret">' + esc(pw) + '</div><div class="acts"><button class="btn ghost" id="cp">Copy</button><button class="btn solid" data-close>Done</button></div>', function (m) {
      m.querySelector('#cp').addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(pw).then(function () { toast('Copied'); }); });
    });
  }
  function viewTeam() {
    loading();
    api('GET', '/api/users').then(function (j) {
      var m = main(
        '<div class="page-h"><h1>Team</h1><button class="btn solid small" id="add">+ Add staff member</button></div>' +
        '<div class="card"><table class="t"><thead><tr><th>Name</th><th class="hide-sm">Email</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>' +
        j.users.map(function (u) {
          var self = u.id === S.user.id;
          return '<tr data-u="' + u.id + '"' + (u.active ? '' : ' style="opacity:.55"') + '><td>' + esc(u.name) + (self ? ' <span class="muted">(you)</span>' : '') + '<div class="muted" style="font-size:.78rem">' + esc(u.email) + '</div></td>' +
            '<td class="hide-sm">' + esc(u.email) + '</td><td>' + (u.role === 'owner' ? 'Owner' : 'Staff') + '</td>' +
            '<td>' + (!u.active ? 'Deactivated' : u.must_change_password ? 'Invited' : 'Active') + '</td>' +
            '<td class="n" style="white-space:nowrap">' +
            (u.active && !self ? '<button class="btn ghost small" data-act="reset">Reset password</button> ' : '') +
            (!self ? '<button class="btn ghost small" data-act="role">' + (u.role === 'owner' ? 'Make staff' : 'Make owner') + '</button> ' : '') +
            (!self ? '<button class="btn small ' + (u.active ? 'danger' : 'ghost') + '" data-act="active">' + (u.active ? 'Deactivate' : 'Reactivate') + '</button>' : '') +
            '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="muted" style="font-size:.85rem;margin-top:14px"><b>Owners</b> can see reports, manage the team and change prices. <b>Staff</b> can record sales and see today’s and yesterday’s takings. Deactivating someone signs them out straight away; their past sales are kept.</p>');
      $('#add').addEventListener('click', function () {
        modal('<h2>Add staff member</h2><form id="af"><div class="field"><label class="f" for="an">Name</label><input class="input" id="an" required maxlength="80"></div>' +
          '<div class="field"><label class="f" for="ae">Email (used to sign in)</label><input class="input" id="ae" type="email" required></div>' +
          '<div class="field"><label class="f" for="ar">Role</label><select class="input" id="ar"><option value="staff">Staff</option><option value="owner">Owner</option></select></div><div class="err" id="aerr"></div></form>' +
          '<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn solid" data-save>Add</button></div>', function (mm, close) {
          var go = function (e) {
            if (e) e.preventDefault(); var b = mm.querySelector('[data-save]'); busy(b, true);
            api('POST', '/api/users', { name: mm.querySelector('#an').value, email: mm.querySelector('#ae').value, role: mm.querySelector('#ar').value })
              .then(function (r) { close(); viewTeam(); showTempPw(r.user.name, r.tempPassword); })
              .catch(function (er) { busy(b, false); mm.querySelector('#aerr').textContent = er.message; });
          };
          mm.querySelector('[data-save]').addEventListener('click', go); mm.querySelector('#af').addEventListener('submit', go);
        });
      });
      $$('[data-act]', m).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = Number(b.closest('tr').dataset.u), u = j.users.find(function (x) { return x.id === id; }), body = { id: id };
          if (b.dataset.act === 'reset') { if (!confirm('Reset ' + u.name + '’s password? They’ll be signed out and given a temporary password.')) return; body.resetPassword = true; }
          if (b.dataset.act === 'role') body.role = u.role === 'owner' ? 'staff' : 'owner';
          if (b.dataset.act === 'active') { if (u.active && !confirm('Deactivate ' + u.name + '? They won’t be able to sign in.')) return; body.active = !u.active; }
          busy(b, true);
          api('PATCH', '/api/users', body).then(function (r) {
            viewTeam(); if (r.tempPassword) showTempPw(u.name, r.tempPassword); else toast('Saved');
          }).catch(function (er) { busy(b, false); toast(er.message, true); });
        });
      });
    }).catch(failed);
  }

  // ---------- Services (owner) ----------
  function viewServices() {
    loading();
    api('GET', '/api/services?all=1').then(function (j) {
      var cats = []; j.services.forEach(function (s) { if (cats.indexOf(s.category) < 0) cats.push(s.category); });
      var m = main(
        '<div class="page-h"><h1>Services &amp; prices</h1><button class="btn solid small" id="add">+ Add service</button></div>' +
        '<p class="muted" style="margin:-8px 0 18px;font-size:.88rem">These are the services and prices used at the till. “From” prices can be changed per sale. Hidden services stay in past sales and reports. Changes here don’t change the public website’s menu.</p>' +
        cats.map(function (c) {
          return '<div class="card" style="margin-bottom:16px"><h3>' + esc(c) + '</h3><table class="t svc-edit"><thead><tr><th>Service</th><th class="hide-sm">Group</th><th class="n">Price £</th><th>“From” price</th><th>Show at till</th></tr></thead><tbody>' +
            j.services.filter(function (s) { return s.category === c; }).map(function (s) {
              return '<tr data-s="' + s.id + '" class="' + (s.active ? '' : 'off') + '"><td><input class="input" data-k="name" value="' + esc(s.name) + '" maxlength="120"></td>' +
                '<td class="hide-sm"><input class="input" data-k="grp" value="' + esc(s.grp) + '" maxlength="60"></td>' +
                '<td class="n"><input class="input" data-k="price" inputmode="decimal" style="width:100px;text-align:right" value="' + penceToInput(s.price_pence) + '"></td>' +
                '<td><label class="chk"><input type="checkbox" data-k="variable"' + (s.variable ? ' checked' : '') + '> From</label></td>' +
                '<td><label class="chk"><input type="checkbox" data-k="active"' + (s.active ? ' checked' : '') + '> Show</label></td></tr>';
            }).join('') + '</tbody></table></div>';
        }).join(''));
      $$('tr[data-s]', m).forEach(function (tr) {
        var id = Number(tr.dataset.s);
        $$('[data-k]', tr).forEach(function (inp) {
          inp.addEventListener('change', function () {
            var k = inp.dataset.k, body = { id: id };
            if (k === 'price') { var p = toPence(inp.value); if (p === null) { toast('Enter a price like 25.00', true); return; } body.price_pence = p; }
            else if (k === 'variable' || k === 'active') body[k] = inp.checked;
            else body[k] = inp.value;
            api('PATCH', '/api/services', body).then(function (r) {
              if (k === 'price') inp.value = penceToInput(r.service.price_pence);
              if (k === 'active') tr.classList.toggle('off', !r.service.active);
              toast('Saved: ' + r.service.name);
            }).catch(function (er) { toast(er.message, true); });
          });
        });
      });
      $('#add').addEventListener('click', function () {
        modal('<h2>Add service</h2><form id="sf"><div class="row"><div class="field"><label class="f" for="sc">Category</label><select class="input" id="sc">' +
          ['Nails', 'Hair', 'Facial', 'Other'].map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label class="f" for="sg">Group</label><input class="input" id="sg" placeholder="e.g. Hands" maxlength="60"></div></div>' +
          '<div class="field"><label class="f" for="sn">Name</label><input class="input" id="sn" required maxlength="120"></div>' +
          '<div class="row"><div class="field"><label class="f" for="sp">Price £</label><input class="input" id="sp" inputmode="decimal" required></div>' +
          '<div class="field"><label class="f" for="sd">Duration</label><input class="input" id="sd" placeholder="e.g. 45 min" maxlength="30"></div></div>' +
          '<label class="chk"><input type="checkbox" id="sv"> This is a “from” price</label><div class="err" id="serr"></div></form>' +
          '<div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn solid" data-save>Add</button></div>', function (mm, close) {
          var go = function (e) {
            if (e) e.preventDefault();
            var p = toPence(mm.querySelector('#sp').value);
            if (p === null) { mm.querySelector('#serr').textContent = 'Enter a price like 25.00'; return; }
            api('POST', '/api/services', { category: mm.querySelector('#sc').value, grp: mm.querySelector('#sg').value, name: mm.querySelector('#sn').value, price_pence: p, duration: mm.querySelector('#sd').value, variable: mm.querySelector('#sv').checked })
              .then(function (r) { close(); toast('Added ' + r.service.name); viewServices(); })
              .catch(function (er) { mm.querySelector('#serr').textContent = er.message; });
          };
          mm.querySelector('[data-save]').addEventListener('click', go); mm.querySelector('#sf').addEventListener('submit', go);
        });
      });
    }).catch(failed);
  }

  document.addEventListener('click', function () { var m = document.getElementById('whoMenu'); if (m) m.classList.add('hidden'); });
  start();
})();

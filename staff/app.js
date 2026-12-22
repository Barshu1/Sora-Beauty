/* Sora Studio — staff till. Talks to the /api endpoints. */
(function () {
  'use strict';
  var root = document.getElementById('root');
  var S = { user: null, view: 'visits', clockSkew: 0, visits: [], finished: [], timer: null, services: [], staff: [], cat: 'Nails', q: '', ticket: null, salesDate: null, reportFrom: null, reportTo: null, lang: 'en', langPicked: false };
  var METHODS = [['card', 'Card'], ['cash', 'Cash'], ['transfer', 'Transfer'], ['voucher', 'Voucher'], ['other', 'Other']];
  var METHOD_NAME = { card: 'Card', cash: 'Cash', transfer: 'Bank transfer', voucher: 'Gift voucher', other: 'Other' };

  // ---------- language ----------
  // Text is written in English in this file and looked up in staff/i18n.js for the other languages.
  var LANGS = [['en', 'English'], ['zh', '中文'], ['vi', 'Tiếng Việt']];
  var LOCALE = { en: 'en-GB', zh: 'zh-CN', vi: 'vi-VN' };
  var DICT = window.SORA_STAFF_I18N || {};
  try { var saved = localStorage.getItem('soraStaffLang'); if (DICT[saved] || saved === 'en') S.lang = saved; } catch (e) {}
  function T(s, v) {
    var d = DICT[S.lang], out = (d && d[s]) || s;
    if (v) out = out.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; });
    return out;
  }
  function plural(n, one, many, v) { v = v || {}; v.n = n; return T(n === 1 ? one : many, v); }
  function methodName(m) { return T(METHOD_NAME[m] || m); }
  // How the client found the studio (asked at check-in; used in Reports for marketing)
  var SOURCES = [['returning', 'Returning client'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['google', 'Google / Maps'], ['website', 'Website'],
    ['walkin', 'Walked past'], ['friend', 'Friend or family'], ['other', 'Other']];
  function sourceName(k) { var f = SOURCES.find(function (x) { return x[0] === k; }); return f ? T(f[1]) : T('Not asked'); }
  function sourceSelect(id, cur) {
    return '<select class="input" id="' + id + '"><option value="">' + T('Not asked') + '</option>' +
      SOURCES.map(function (x) { return '<option value="' + x[0] + '"' + (cur === x[0] ? ' selected' : '') + '>' + T(x[1]) + '</option>'; }).join('') + '</select>';
  }
  function applyLang() {
    document.documentElement.lang = S.lang === 'zh' ? 'zh-CN' : S.lang;
    try { localStorage.setItem('soraStaffLang', S.lang); } catch (e) {}
  }
  function setLang(code) {
    if (code === S.lang) return;
    S.lang = code; applyLang();
    if (S.user) {
      S.user.lang = code;
      api('PATCH', '/api/me', { lang: code }).catch(function () {});
    } else S.langPicked = true;
    var em = document.getElementById('em'), keep = em && em.value;
    render();
    if (keep && document.getElementById('em')) document.getElementById('em').value = keep;
  }
  function langButtons() {
    return '<div class="langs" role="group" aria-label="Language">' + LANGS.map(function (l) {
      return '<button type="button" data-lang="' + l[0] + '" class="' + (S.lang === l[0] ? 'on' : '') + '" lang="' + l[0] + '">' + l[1] + '</button>';
    }).join('') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lang]');
    if (b) { e.preventDefault(); setLang(b.dataset.lang); }
  });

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
  function niceDate(iso) { return new Date(iso + 'T12:00:00Z').toLocaleDateString(LOCALE[S.lang] || 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
  function isOwner() { return S.user && S.user.role === 'owner'; }
  function priceText(s) { return s.variable ? (s.price_pence ? T('from {price}', { price: moneyShort(s.price_pence) }) : T('price on request')) : moneyShort(s.price_pence); }

  function api(method, path, body) {
    return fetch(path, {
      method: method, credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && path !== '/api/login' && path !== '/api/me') {
          // Signed out (session ended or account deactivated): go back to sign-in and stop here
          S.user = null; S.ticket = null; render(); toast(T('Please sign in again.'), true);
          return new Promise(function () {});
        }
        if (!r.ok) { var e = new Error(T(j.error || 'Something went wrong.')); e.status = r.status; throw e; }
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
  function busy(btn, on) { if (!btn) return; btn.disabled = on; if (on) { btn.dataset.t = btn.innerHTML; btn.innerHTML = T('Please wait…'); } else if (btn.dataset.t) btn.innerHTML = btn.dataset.t; }

  // ---------- start ----------
  function start() {
    applyLang();
    api('GET', '/api/me').then(function (j) {
      S.user = j.user; S.needsSetup = j.needsSetup;
      if (S.user && S.user.lang && S.user.lang !== S.lang) { S.lang = S.user.lang; applyLang(); }
      render();
    }).catch(function (e) {
      root.innerHTML = authFrame('<h1>' + T('Not quite ready') + '</h1><p>' + esc(e.status === 503 ? e.message + ' ' + T('Once the database is connected in Vercel, this page will work.') : T('We couldn’t reach the staff system. Check your connection and try again.')) + '</p><button class="btn solid" onclick="location.reload()">' + T('Try again') + '</button>');
    });
  }
  function authFrame(inner) {
    return '<div class="auth"><div class="auth-box"><div class="mark"><img src="/assets/logo-mark.png" alt=""><div><b>SORA</b><small>' + T('Studio · Staff') + '</small></div></div>' + inner + langButtons() + '</div></div>';
  }
  function render() {
    if (!S.user) return S.needsSetup ? renderSetup() : renderLogin();
    if (S.user.mustChangePassword) return renderChangePw(true);
    renderApp();
  }
  // After signing in, use the person's own language (or save the one they just picked on the sign-in screen)
  function signedIn(user) {
    S.user = user;
    if (S.langPicked && user.lang !== S.lang) { user.lang = S.lang; api('PATCH', '/api/me', { lang: S.lang }).catch(function () {}); }
    else if (user.lang && user.lang !== S.lang) { S.lang = user.lang; applyLang(); }
    S.langPicked = false;
  }

  // ---------- sign in / setup / password ----------
  function renderLogin() {
    root.innerHTML = authFrame(
      '<h1>' + T('Staff sign in') + '</h1><p>' + T('Sign in to record sales and see the day’s takings.') + '</p>' +
      '<form id="f"><div class="field"><label class="f" for="em">' + T('Email') + '</label><input class="input" id="em" type="email" autocomplete="username" required></div>' +
      '<div class="field"><label class="f" for="pw">' + T('Password') + '</label><input class="input" id="pw" type="password" autocomplete="current-password" required></div>' +
      '<div class="err" id="err"></div><button class="btn solid big" type="submit">' + T('Sign in') + '</button></form>' +
      '<p class="muted" style="margin:18px 0 0;font-size:.82rem">' + T('Forgotten your password? Ask the owner to reset it.') + '</p>');
    $('#em').focus();
    $('#f').addEventListener('submit', function (e) {
      e.preventDefault(); var b = $('button[type=submit]'); busy(b, true); $('#err').textContent = '';
      api('POST', '/api/login', { email: $('#em').value, password: $('#pw').value })
        .then(function (j) { signedIn(j.user); S.view = 'visits'; render(); })
        .catch(function (er) { busy(b, false); $('#err').textContent = er.message; $('#pw').select(); });
    });
  }
  function renderSetup() {
    root.innerHTML = authFrame(
      '<h1>' + T('Set up the till') + '</h1><p>' + T('Create the owner account. You’ll need the one-time setup code.') + '</p>' +
      '<form id="f"><div class="field"><label class="f" for="cd">' + T('Setup code') + '</label><input class="input" id="cd" autocomplete="off" required></div>' +
      '<div class="field"><label class="f" for="nm">' + T('Your name') + '</label><input class="input" id="nm" autocomplete="name" required></div>' +
      '<div class="field"><label class="f" for="em">' + T('Email') + '</label><input class="input" id="em" type="email" autocomplete="username" required></div>' +
      '<div class="field"><label class="f" for="pw">' + T('Password (10+ characters)') + '</label><input class="input" id="pw" type="password" autocomplete="new-password" minlength="10" required></div>' +
      '<div class="err" id="err"></div><button class="btn solid big" type="submit">' + T('Create owner account') + '</button></form>');
    $('#cd').focus();
    $('#f').addEventListener('submit', function (e) {
      e.preventDefault(); var b = $('button[type=submit]'); busy(b, true); $('#err').textContent = '';
      api('POST', '/api/setup', { code: $('#cd').value, name: $('#nm').value, email: $('#em').value, password: $('#pw').value })
        .then(function (j) { signedIn(j.user); S.needsSetup = false; toast(T('Welcome, {name}', { name: j.user.name })); render(); })
        .catch(function (er) { busy(b, false); $('#err').textContent = er.message; });
    });
  }
  function pwForm(forced) {
    return '<form id="pwf">' +
      '<div class="field"><label class="f" for="cp">' + (forced ? T('Temporary password') : T('Current password')) + '</label><input class="input" id="cp" type="password" autocomplete="current-password" required></div>' +
      '<div class="field"><label class="f" for="np">' + T('New password (10+ characters)') + '</label><input class="input" id="np" type="password" autocomplete="new-password" minlength="10" required></div>' +
      '<div class="field"><label class="f" for="np2">' + T('New password again') + '</label><input class="input" id="np2" type="password" autocomplete="new-password" minlength="10" required></div>' +
      '<div class="err" id="perr"></div></form>';
  }
  function submitPw(scope, done) {
    var np = $('#np', scope).value;
    if (np !== $('#np2', scope).value) { $('#perr', scope).textContent = T('The new passwords don’t match.'); return; }
    var b = scope.querySelector('[data-save]'); busy(b, true);
    api('PATCH', '/api/me', { currentPassword: $('#cp', scope).value, newPassword: np })
      .then(function (j) { S.user = j.user; toast(T('Password changed')); done(); })
      .catch(function (er) { busy(b, false); $('#perr', scope).textContent = er.message; });
  }
  function renderChangePw() {
    root.innerHTML = authFrame('<h1>' + T('Choose your password') + '</h1><p>' + T('Hi {name}. Please replace your temporary password with one only you know.', { name: esc(S.user.name) }) + '</p>' + pwForm(true) +
      '<button class="btn solid big" data-save>' + T('Save password') + '</button><p style="margin:14px 0 0"><button class="btn ghost small" id="so">' + T('Sign out') + '</button></p>');
    $('#cp').focus();
    var go = function (e) { if (e) e.preventDefault(); submitPw(root, render); };
    $('[data-save]').addEventListener('click', go); $('#pwf').addEventListener('submit', go);
    $('#so').addEventListener('click', signOut);
  }
  function signOut() { api('POST', '/api/logout', {}).finally(function () { S.user = null; S.ticket = null; render(); }); }

  // ---------- app frame ----------
  function tabs() {
    var t = [['visits', T('In studio') + '<span class="count hidden"></span>'], ['till', T('New sale')], ['sales', T('Sales')], ['members', T('Members')]];
    if (isOwner()) t.push(['reports', T('Reports')], ['team', T('Team')], ['services', T('Services')]);
    return t;
  }
  function renderApp() {
    clearInterval(S.timer); S.timer = null;
    window.scrollTo(0, 0);
    if (!tabs().some(function (t) { return t[0] === S.view; })) S.view = 'visits';
    root.innerHTML =
      '<div class="top"><div class="top-in">' +
      '<a class="brand" href="/staff/"><img src="/assets/logo-mark.png" alt=""><span><b>SORA</b><small>' + T('Staff') + '</small></span></a>' +
      '<nav class="nav">' + tabs().map(function (t) { return '<button data-v="' + t[0] + '" class="' + (S.view === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</nav>' +
      '<div class="who"><button id="whoBtn" aria-haspopup="true"><span class="avatar">' + esc(initials(S.user.name)) + '</span><span class="nm">' + esc(S.user.name) + '</span></button>' +
      '<div class="who-menu hidden" id="whoMenu"><div class="role">' + esc(S.user.email) + '<br>' + (isOwner() ? T('Owner') : T('Staff')) + '</div>' +
      '<div class="lang-h">' + T('Language') + '</div>' + langButtons() +
      '<button id="chpw">' + T('Change password') + '</button><button id="out">' + T('Sign out') + '</button></div></div>' +
      '</div></div><main id="main"></main>';
    $$('.nav button').forEach(function (b) { b.addEventListener('click', function () { S.view = b.dataset.v; renderApp(); }); });
    $('#whoBtn').addEventListener('click', function (e) { e.stopPropagation(); $('#whoMenu').classList.toggle('hidden'); });
    $('#whoMenu').addEventListener('click', function (e) { if (!e.target.closest('[data-lang]')) e.stopPropagation(); });
    $('#out').addEventListener('click', signOut);
    $('#chpw').addEventListener('click', function () {
      $('#whoMenu').classList.add('hidden');
      modal('<h2>' + T('Change password') + '</h2>' + pwForm(false) + '<div class="acts"><button class="btn ghost" data-close>' + T('Cancel') + '</button><button class="btn solid" data-save>' + T('Save') + '</button></div>', function (m, close) {
        var go = function (e) { if (e) e.preventDefault(); submitPw(m, close); };
        m.querySelector('[data-save]').addEventListener('click', go); m.querySelector('#pwf').addEventListener('submit', go);
      });
    });
    ({ visits: viewVisits, till: viewTill, sales: viewSales, members: viewMembers, reports: viewReports, team: viewTeam, services: viewServices })[S.view]();
    if (S.view !== 'visits') loadVisits().catch(function () {}); // keeps the count on the tab up to date
  }
  function main(html) { var m = document.getElementById('main') || document.createElement('div'); m.innerHTML = html; return m; }
  function loading() { main('<p class="muted">' + T('Loading…') + '</p>'); }
  function failed(e) { main('<div class="notice">' + esc(e.message) + '</div>'); }

  function loadBasics() {
    return Promise.all([api('GET', '/api/services'), api('GET', '/api/users')]).then(function (r) {
      S.services = r[0].services; S.staff = r[1].users.filter(function (u) { return u.active !== false; });
    });
  }

  // ---------- New sale (till) ----------
  function newTicket() {
    return { items: [], client: '', staffId: S.user.id, date: londonToday(), discount: 'none', discountValue: '', discountNote: '', tip: 0, tipMode: 'none', method: '', note: '', source: '' };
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
      '<div class="page-h"><h1>' + (t.visitId ? T('Check out · {name}', { name: esc(t.client || T('Client')) }) : T('New sale')) + '</h1></div>' +
      '<div class="cats">' + cats.map(function (c) { return '<button data-cat="' + esc(c) + '" class="' + (c === S.cat && !S.q ? 'on' : '') + '">' + esc(T(c)) + '</button>'; }).join('') + '</div>' +
      '<input class="input search" id="q" type="search" placeholder="' + T('Search services…') + '" value="' + esc(S.q) + '">' +
      '<div id="svcList"></div>' +
      '<p style="margin-top:18px"><button class="btn ghost small" id="custom">' + T('+ Custom item') + '</button></p>' +
      '</section>' +
      '<aside class="card ticket" aria-label="' + T('Current sale') + '">' +
      (t.visitId ? '<div class="vbanner"><div><b>' + esc(t.client || T('Client')) + '</b><span>' + T('Checked in at {time}', { time: esc(t.visitArrived || '') }) + '</span></div><button class="btn ghost small" id="vback">' + T('Save &amp; back') + '</button></div>' : '') +
      '<h2>' + (t.visitId ? T('Bill') : T('Current sale')) + '</h2>' +
      '<ul class="lines" id="lines"></ul>' +
      '<div class="row"><div class="field"><label class="f" for="cl">' + T('Client name') + '</label><input class="input" id="cl" value="' + esc(t.client) + '" placeholder="' + T('Optional') + '" autocomplete="off"></div>' +
      '<div class="field"><label class="f" for="by">' + T('Done by') + '</label><select class="input" id="by">' + S.staff.map(function (u) { return '<option value="' + u.id + '"' + (u.id === t.staffId ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field"><label class="f" for="src">' + T('How did they hear about us?') + '</label>' + sourceSelect('src', t.source) + '</div>' +
      '<div class="field"><label class="f">' + T('Discount') + '</label><div class="seg three" id="disc">' +
      [['none', 'None'], ['firstvisit', '10% first visit'], ['percent', '% off'], ['amount', '£ off']].map(function (d) { return '<button data-d="' + d[0] + '" class="' + (t.discount === d[0] ? 'on' : '') + '">' + T(d[1]) + '</button>'; }).join('') +
      '</div><div class="row' + (t.discount === 'percent' || t.discount === 'amount' ? '' : ' hidden') + '" id="discRow" style="margin-top:8px"><input class="input" id="dv" inputmode="decimal" placeholder="' + (t.discount === 'percent' ? T('e.g. 15 (%)') : T('e.g. 5.00 (£)')) + '" value="' + esc(t.discountValue) + '"><input class="input" id="dn" placeholder="' + T('Reason (optional)') + '" value="' + esc(t.discountNote) + '"></div></div>' +
      '<div class="field"><label class="f">' + T('Tip') + '</label><div class="seg three" id="tip">' +
      [['none', 'No tip'], ['10', '10%'], ['15', '15%'], ['custom', 'Other']].map(function (d) { return '<button data-t="' + d[0] + '" class="' + (t.tipMode === d[0] ? 'on' : '') + '">' + T(d[1]) + '</button>'; }).join('') +
      '</div><input class="input' + (t.tipMode === 'custom' ? '' : ' hidden') + '" id="tv" inputmode="decimal" placeholder="' + T('Tip £') + '" style="margin-top:8px" value="' + esc(t.tip || '') + '"></div>' +
      '<div class="field"><label class="f">' + T('Paid by') + '</label><div class="seg" id="pay">' + METHODS.map(function (p) { return '<button data-m="' + p[0] + '" class="' + (t.method === p[0] ? 'on' : '') + '">' + T(p[1]) + '</button>'; }).join('') + '</div></div>' +
      '<details class="more"' + (t.note || t.date !== londonToday() ? ' open' : '') + '><summary>' + T('Date &amp; note') + '</summary><div class="row" style="margin-top:8px">' +
      '<div class="field"><label class="f" for="dt">' + T('Date') + '</label><input class="input" type="date" id="dt" value="' + t.date + '" max="' + londonToday() + '" min="' + addDays(londonToday(), isOwner() ? -366 : -2) + '"></div></div>' +
      '<div class="field"><label class="f" for="nt">' + T('Note') + '</label><textarea class="input" id="nt" placeholder="' + T('Optional') + '">' + esc(t.note) + '</textarea></div></details>' +
      '<div class="tfoot"><div class="sum" id="sum"></div>' +
      '<div class="err" id="err"></div>' +
      '<button class="btn solid big" id="rec">' + T('Record sale') + '</button>' +
      '<p style="text-align:center;margin:10px 0 0"><button class="btn ghost small" id="clr">' + (t.visitId ? T('Cancel checkout') : T('Clear')) + '</button></p></div>' +
      '</aside></div>' +
      '<button class="ticket-bar hidden" id="tbar"><span id="tbarN"></span><b id="tbarT"></b><span class="go">' + T('View sale ›') + '</span></button>');

    drawServices(); drawLines(); drawSum();
    // Phones: a bar with the running total that jumps to the sale; hidden while the sale is on screen
    var aside = $('.ticket'), bar = $('#tbar');
    bar.addEventListener('click', function () { aside.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en, obs) { if (!document.body.contains(aside)) { obs.disconnect(); return; } S.ticketVisible = en[0].isIntersecting; drawSum(); }, { threshold: 0.15 }).observe(aside);
    }
    $$('[data-cat]', m).forEach(function (b) { b.addEventListener('click', function () { S.cat = b.dataset.cat; S.q = ''; $('#q').value = ''; $$('[data-cat]').forEach(function (x) { x.classList.toggle('on', x === b); }); drawServices(); }); });
    $('#q').addEventListener('input', function (e) { S.q = e.target.value; $$('[data-cat]').forEach(function (x) { x.classList.toggle('on', !S.q && x.dataset.cat === S.cat); }); drawServices(); });
    $('#custom').addEventListener('click', addCustom);
    $('#cl').addEventListener('input', function (e) { t.client = e.target.value; });
    $('#src').addEventListener('change', function (e) { t.source = e.target.value; });
    $('#by').addEventListener('change', function (e) { t.staffId = Number(e.target.value); });
    $$('#disc button').forEach(function (b) { b.addEventListener('click', function () {
      t.discount = b.dataset.d; $$('#disc button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#discRow').classList.toggle('hidden', !(t.discount === 'percent' || t.discount === 'amount'));
      $('#dv').placeholder = t.discount === 'percent' ? T('e.g. 15 (%)') : T('e.g. 5.00 (£)');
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
    $('#clr').addEventListener('click', function () {
      if (t.visitId) { if (confirm(T('Leave checkout? {name} stays on the In studio list; changes made here are not saved.', { name: t.client || T('Client') }))) { S.ticket = null; S.view = 'visits'; renderApp(); } return; }
      if (!t.items.length || confirm(T('Clear this sale?'))) { S.ticket = newTicket(); drawTill(); }
    });
    if (t.visitId) $('#vback').addEventListener('click', saveVisitAndBack);
    $('#rec').addEventListener('click', record);
  }
  function drawServices() {
    var q = S.q.trim().toLowerCase();
    var list = S.services.filter(function (s) { return q ? (s.name + ' ' + s.grp + ' ' + s.category + ' ' + T(s.grp) + ' ' + T(s.category)).toLowerCase().indexOf(q) >= 0 : s.category === S.cat; });
    var groups = [], by = {};
    list.forEach(function (s) { var g = q ? T(s.category) + ' · ' + T(s.grp) : T(s.grp); if (!by[g]) { by[g] = []; groups.push(g); } by[g].push(s); });
    var inTicket = {}; S.ticket.items.forEach(function (i) { if (i.serviceId) inTicket[i.serviceId] = 1; });
    $('#svcList').innerHTML = list.length ? groups.map(function (g) {
      return '<div class="grp-t">' + esc(g) + '</div><div class="svc-grid">' + by[g].map(function (s) {
        return '<button class="svc-btn' + (inTicket[s.id] ? ' added' : '') + '" data-id="' + s.id + '"><span class="n">' + esc(s.name) + '</span><span class="p">' +
          priceText(s) + (s.duration ? ' · ' + esc(s.duration) : '') + '</span></button>';
      }).join('') + '</div>';
    }).join('') : '<p class="muted">' + T('No services match.') + '</p>';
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
    modal('<h2>' + T('Custom item') + '</h2><p class="muted" style="margin:0 0 14px">' + T('For anything not on the menu.') + '</p>' +
      '<form id="cf"><div class="field"><label class="f" for="cn">' + T('Name') + '</label><input class="input" id="cn" required maxlength="120"></div>' +
      '<div class="field"><label class="f" for="cpz">' + T('Price £') + '</label><input class="input" id="cpz" inputmode="decimal" required></div><div class="err" id="cerr"></div></form>' +
      '<div class="acts"><button class="btn ghost" data-close>' + T('Cancel') + '</button><button class="btn solid" data-save>' + T('Add') + '</button></div>', function (m, close) {
      var go = function (e) {
        if (e) e.preventDefault();
        var n = m.querySelector('#cn').value.trim(), p = toPence(m.querySelector('#cpz').value);
        if (!n) { m.querySelector('#cerr').textContent = T('Give it a name.'); return; }
        if (p === null) { m.querySelector('#cerr').textContent = T('Enter a price, e.g. 12.50'); return; }
        S.ticket.items.push({ key: Math.random().toString(36).slice(2), serviceId: null, name: n, category: 'Other', price: p, list: 0, variable: true, qty: 1 });
        close(); drawLines(); drawSum();
      };
      m.querySelector('[data-save]').addEventListener('click', go); m.querySelector('#cf').addEventListener('submit', go);
    });
  }
  function drawLines() {
    var t = S.ticket, ul = $('#lines');
    if (!t.items.length) { ul.innerHTML = '<li class="empty" style="display:block">' + T('Tap a service to add it.') + '</li>'; return; }
    ul.innerHTML = t.items.map(function (i) {
      var changed = i.serviceId && i.price !== i.list;
      return '<li data-k="' + i.key + '"><div><div class="ln">' + esc(i.name) + '</div><div class="lc">' + esc(T(i.category)) + (changed ? ' · ' + T('menu price {price}', { price: moneyShort(i.list) }) : '') + '</div></div>' +
        '<div class="amt">' + money((i.price || 0) * i.qty) + '</div>' +
        '<div class="ctl"><span class="qty"><button data-a="-" aria-label="' + T('One less') + '">−</button><span>' + i.qty + '</span><button data-a="+" aria-label="' + T('One more') + '">+</button></span>' +
        '<label class="muted" style="font-size:.8rem">£ <input class="input price-in" inputmode="decimal" value="' + penceToInput(i.price || 0) + '" aria-label="' + T('Price each for {name}', { name: esc(i.name) }) + '"></label>' +
        '<button class="x" data-a="x">' + T('Remove') + '</button></div></li>';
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
    if (!S.ticket || !document.getElementById('sum')) return; // till no longer on screen
    var x = totals(), t = S.ticket;
    $('#sum').innerHTML = '<div><span>' + T('Subtotal') + '</span><span>' + money(x.sub) + '</span></div>' +
      (x.disc ? '<div class="neg"><span>' + T('Discount') + '</span><span>−' + money(x.disc) + '</span></div>' : '') +
      (x.tip ? '<div><span>' + T('Tip') + '</span><span>' + money(x.tip) + '</span></div>' : '') +
      '<div class="tot"><span>' + T('Total') + '</span><span>' + money(x.total) + '</span></div>';
    var bar = $('#tbar');
    if (bar) {
      var n = t.items.reduce(function (a, i) { return a + i.qty; }, 0);
      bar.classList.toggle('hidden', (!n && !t.visitId) || !!S.ticketVisible);
      $('#tbarN').textContent = (t.visitId ? (t.client || T('Client')) + ' · ' : '') + plural(n, '1 item', '{n} items');
      bar.querySelector('.go').textContent = t.visitId ? T('Bill ›') : T('View sale ›');
      $('#tbarT').textContent = money(x.total);
    }
    var b = $('#rec');
    b.disabled = !t.items.length || !t.method;
    b.textContent = !t.items.length ? T('Add a service') : !t.method ? T('Choose how they paid') : T('Record {total} · {method}', { total: money(x.total), method: methodName(t.method) });
  }
  function record() {
    var t = S.ticket, x = totals(), b = $('#rec');
    $('#err').textContent = '';
    if ((t.discount === 'percent' || t.discount === 'amount') && !x.disc) { $('#err').textContent = T('Enter the discount amount, or choose None.'); return; }
    var body = {
      date: t.date, staffId: t.staffId, clientName: t.client, visitId: t.visitId || null, note: t.note, source: t.source, payment_method: t.method, tip_pence: x.tip,
      items: t.items.map(function (i) { return i.serviceId ? { serviceId: i.serviceId, price_pence: i.price, qty: i.qty } : { name: i.name, price_pence: i.price, qty: i.qty }; }),
      discount: t.discount === 'none' ? { type: 'none' } : t.discount === 'firstvisit' ? { type: 'firstvisit', note: t.discountNote } :
        { type: t.discount, value: t.discount === 'percent' ? parseFloat(t.discountValue) : toPence(t.discountValue), note: t.discountNote }
    };
    busy(b, true);
    api('POST', '/api/sales', body).then(function (j) {
      if (t.visitId) { toast(T('{name} checked out · {total}', { name: t.client || T('Client'), total: money(j.sale.total_pence) })); S.ticket = null; S.view = 'visits'; renderApp(); return; }
      toast(T('Sale recorded · {total}', { total: money(j.sale.total_pence) }));
      S.ticket = newTicket(); drawTill();
    }).catch(function (e) { busy(b, false); drawSum(); $('#err').textContent = e.message; });
  }

  // ---------- In studio (check in / check out) ----------
  function minsSince(iso) { return Math.max(0, Math.round((Date.now() - S.clockSkew - new Date(iso).getTime()) / 60000)); }
  function waitText(iso) { var m = minsSince(iso); return m < 1 ? T('just now') : m < 60 ? T('{m} min', { m: m }) : T('{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 }); }
  function plannedText(list) {
    return (list || []).map(function (i) { return (i.qty > 1 ? i.qty + ' × ' : '') + i.name; }).join(', ');
  }
  function plannedTotal(list) {
    var t = 0, unknown = false;
    (list || []).forEach(function (i) {
      var p = i.price_pence;
      if (p == null && i.serviceId) { var s = S.services.find(function (x) { return x.id === i.serviceId; }); p = s ? s.price_pence : null; if (s && s.variable && i.price_pence == null) unknown = true; }
      t += (p || 0) * i.qty;
    });
    return { total: t, from: unknown };
  }
  function loadVisits() {
    return api('GET', '/api/visits').then(function (j) {
      S.clockSkew = Date.now() - new Date(j.now).getTime();
      S.visits = j.open; S.finished = j.finished;
      var b = document.querySelector('.nav [data-v="visits"] .count');
      if (b) { b.textContent = j.open.length || ''; b.classList.toggle('hidden', !j.open.length); }
    });
  }
  function viewVisits() {
    loading();
    Promise.all([loadBasics(), loadVisits()]).then(function () {
      drawVisits();
      S.timer = setInterval(function () {
        if (S.view !== 'visits' || document.querySelector('.modal')) return;
        loadVisits().then(drawVisits).catch(function () {});
      }, 20000);
    }).catch(failed);
  }
  function drawVisits() {
    var open = S.visits || [], fin = S.finished || [];
    var done = fin.filter(function (v) { return v.status === 'done'; });
    var m = main(
      '<div class="page-h"><div><h1>' + T('In studio') + '</h1><p class="muted" style="margin:6px 0 0">' +
      (open.length ? plural(open.length, '1 client here now', '{n} clients here now') : T('No one checked in right now')) + '</p></div>' +
      '<button class="btn solid" id="checkin">' + T('+ Check in client') + '</button></div>' +
      (open.length ? '<div class="visits">' + open.map(function (v) {
        var pt = plannedTotal(v.services), old = v.visit_date !== londonToday();
        return '<article class="visit" data-id="' + v.id + '">' +
          '<div class="v-top"><h3>' + esc(v.client_name) + '</h3><span class="v-wait" title="' + T('Arrived {time}', { time: esc(v.arrived) }) + '">' + (old ? T('since {date}', { date: esc(niceDate(v.visit_date)) }) : waitText(v.created_at)) + '</span></div>' +
          '<div class="v-meta">' + T('Arrived {time}', { time: esc(v.arrived) }) + ' · ' + (v.staff_name ? T('with {name}', { name: esc(v.staff_name) }) : '<span class="muted">' + T('anyone free') + '</span>') + '</div>' +
          (v.services.length ? '<div class="v-svc">' + esc(plannedText(v.services)) + '<span class="v-est">' + (pt.from ? T('from {price}', { price: money(pt.total) }) : money(pt.total)) + '</span></div>' : '<div class="v-svc muted">' + T('Services not chosen yet') + '</div>') +
          (v.note ? '<div class="v-note">' + esc(v.note) + '</div>' : '') +
          '<div class="v-acts"><button class="btn solid" data-act="out">' + T('Check out') + '</button><button class="btn ghost small" data-act="edit">' + T('Edit') + '</button><button class="btn ghost small" data-act="rm">' + T('Remove') + '</button></div>' +
          '</article>';
      }).join('') + '</div>' :
        '<div class="card empty-state"><p>' + T('When a client arrives, tap <b>Check in client</b> and enter their name.<br>When their treatment is finished, tap <b>Check out</b> to take payment.') + '</p></div>') +
      (done.length ? '<h2 class="sub-h">' + T('Checked out today') + '</h2><div class="done-list">' + done.map(function (v) {
        return '<div class="done-row' + (v.sale_voided ? ' void' : '') + '"><span class="t">' + esc(v.left_at || '') + '</span><span class="n">' + esc(v.client_name) + (v.staff_name ? ' <span class="muted">· ' + esc(v.staff_name) + '</span>' : '') + '</span>' +
          '<span class="a">' + (v.sale_voided ? '<span class="pill void">' + T('Voided') + '</span> ' : '') + (v.total_pence != null ? money(v.total_pence) : '') + '</span></div>';
      }).join('') + '</div>' : ''));

    $('#checkin', m).addEventListener('click', function () { visitForm(null); });
    $$('.visit', m).forEach(function (card) {
      var v = open.find(function (x) { return x.id === Number(card.dataset.id); });
      card.querySelector('[data-act="out"]').addEventListener('click', function () { checkOut(v); });
      card.querySelector('[data-act="edit"]').addEventListener('click', function () { visitForm(v); });
      card.querySelector('[data-act="rm"]').addEventListener('click', function () { removeVisit(v); });
    });
  }
  function serviceOptions() {
    var html = '<option value="">' + T('+ Add a service…') + '</option>', cat = null;
    S.services.forEach(function (s) {
      if (s.category !== cat) { if (cat) html += '</optgroup>'; cat = s.category; html += '<optgroup label="' + esc(T(cat)) + '">'; }
      html += '<option value="' + s.id + '">' + esc(s.name) + ' — ' + priceText(s) + '</option>';
    });
    return html + (cat ? '</optgroup>' : '');
  }
  function visitForm(v) {
    var picked = v ? v.services.map(function (i) { return Object.assign({}, i); }) : [];
    modal('<h2>' + (v ? T('Edit {name}', { name: esc(v.client_name) }) : T('Check in client')) + '</h2>' +
      '<form id="vf"><div class="field"><label class="f" for="vn">' + T('Client name') + '</label><input class="input" id="vn" required maxlength="80" autocomplete="off" value="' + esc(v ? v.client_name : '') + '"></div>' +
      '<div class="field"><label class="f" for="vs">' + T('With') + '</label><select class="input" id="vs"><option value="">' + T('Anyone free') + '</option>' +
      S.staff.map(function (u) { return '<option value="' + u.id + '"' + (v && v.staff_id === u.id ? ' selected' : '') + '>' + esc(u.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="f" for="vsrc">' + T('How did they hear about us?') + '</label>' + sourceSelect('vsrc', v ? v.source : '') + '</div>' +
      '<div class="field"><label class="f" for="vp">' + T('Services') + ' <span class="muted" style="text-transform:none;letter-spacing:0">' + T('(optional — can be added at checkout)') + '</span></label>' +
      '<div class="chips" id="vchips"></div><select class="input" id="vp">' + serviceOptions() + '</select></div>' +
      '<div class="field"><label class="f" for="vno">' + T('Note') + '</label><input class="input" id="vno" maxlength="300" placeholder="' + T('Optional, e.g. allergies, design idea') + '" value="' + esc(v ? v.note : '') + '"></div>' +
      '<div class="err" id="verr"></div></form>' +
      '<div class="acts"><button class="btn ghost" data-close>' + T('Cancel') + '</button><button class="btn solid" data-save>' + (v ? T('Save') : T('Check in')) + '</button></div>', function (mm, close) {
      var chips = mm.querySelector('#vchips');
      var drawChips = function () {
        chips.innerHTML = picked.map(function (i, n) { return '<span class="chip">' + esc((i.qty > 1 ? i.qty + ' × ' : '') + i.name) + '<button type="button" data-n="' + n + '" aria-label="' + T('Remove {name}', { name: esc(i.name) }) + '">×</button></span>'; }).join('');
        chips.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { picked.splice(Number(b.dataset.n), 1); drawChips(); }); });
      };
      drawChips();
      mm.querySelector('#vp').addEventListener('change', function (e) {
        var id = Number(e.target.value); e.target.value = '';
        var s = S.services.find(function (x) { return x.id === id; }); if (!s) return;
        var ex = picked.find(function (i) { return i.serviceId === id; });
        if (ex && !s.variable) ex.qty++; else picked.push({ serviceId: id, name: s.name, category: s.category, qty: 1 });
        drawChips();
      });
      if (!v) setTimeout(function () { mm.querySelector('#vn').focus(); }, 50);
      var go = function (e) {
        if (e) e.preventDefault();
        var name = mm.querySelector('#vn').value.trim();
        if (!name) { mm.querySelector('#verr').textContent = T('Enter the client’s name.'); mm.querySelector('#vn').focus(); return; }
        var body = { clientName: name, staffId: mm.querySelector('#vs').value || null, note: mm.querySelector('#vno').value, source: mm.querySelector('#vsrc').value,
          services: picked.map(function (i) { var o = { qty: i.qty }; if (i.serviceId) o.serviceId = i.serviceId; else o.name = i.name; if (i.price_pence != null) o.price_pence = i.price_pence; return o; }) };
        if (v) body.id = v.id;
        var b = mm.querySelector('[data-save]'); busy(b, true);
        api(v ? 'PATCH' : 'POST', '/api/visits', body).then(function () {
          close(); toast(v ? T('Saved') : T('{name} checked in', { name: name }));
          return loadVisits().then(drawVisits);
        }).catch(function (er) { busy(b, false); mm.querySelector('#verr').textContent = er.message; });
      };
      mm.querySelector('[data-save]').addEventListener('click', go); mm.querySelector('#vf').addEventListener('submit', go);
      mm.querySelectorAll('#vf input').forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(e); }); });
    });
  }
  function removeVisit(v) {
    modal('<h2>' + T('Remove {name}?', { name: esc(v.client_name) }) + '</h2><p class="muted" style="margin:0 0 14px">' + T('Use this if they left without a treatment, or were checked in by mistake. Nothing is charged.') + '</p>' +
      '<div class="field"><label class="f" for="rr">' + T('Reason') + '</label><input class="input" id="rr" maxlength="200" placeholder="' + T('Optional, e.g. checked in twice') + '"></div><div class="err" id="rerr"></div>' +
      '<div class="acts"><button class="btn ghost" data-close>' + T('Keep') + '</button><button class="btn solid" data-save>' + T('Remove') + '</button></div>', function (mm, close) {
      mm.querySelector('[data-save]').addEventListener('click', function () {
        var b = mm.querySelector('[data-save]'); busy(b, true);
        api('PATCH', '/api/visits', { id: v.id, cancel: true, reason: mm.querySelector('#rr').value })
          .then(function () { close(); toast(T('{name} removed', { name: v.client_name })); return loadVisits().then(drawVisits); })
          .catch(function (er) { busy(b, false); mm.querySelector('#rerr').textContent = er.message; });
      });
    });
  }
  function checkOut(v) {
    if (S.ticket && S.ticket.items.length && S.ticket.visitId !== v.id &&
        !confirm(T('There is an unfinished sale on the till. Replace it with {name}?', { name: v.client_name }))) return;
    var t = newTicket();
    t.visitId = v.id; t.visitArrived = v.arrived; t.client = v.client_name; t.note = v.note || ''; t.source = v.source || '';
    if (v.staff_id && S.staff.some(function (u) { return u.id === v.staff_id; })) t.staffId = v.staff_id;
    v.services.forEach(function (i) {
      var s = i.serviceId && S.services.find(function (x) { return x.id === i.serviceId; });
      if (i.serviceId && !s) return; // service hidden since check-in
      var price = i.price_pence != null ? i.price_pence : s.price_pence;
      t.items.push({ key: Math.random().toString(36).slice(2), serviceId: i.serviceId || null, name: s ? s.name : i.name, category: s ? s.category : 'Other',
        price: price, list: s ? s.price_pence : 0, variable: s ? s.variable : true, qty: i.qty });
    });
    if (t.items.length) { var c = t.items.find(function (i) { return i.serviceId; }); if (c) S.cat = c.category; }
    S.ticket = t; S.view = 'till'; renderApp();
  }
  // Keep the till's changes on the client's card and go back to the list
  function saveVisitAndBack() {
    var t = S.ticket, b = $('#vback'); busy(b, true);
    api('PATCH', '/api/visits', { id: t.visitId, clientName: t.client || 'Client', staffId: t.staffId, note: t.note, source: t.source,
      services: t.items.map(function (i) { var o = { qty: i.qty, price_pence: i.price }; if (i.serviceId) o.serviceId = i.serviceId; else o.name = i.name; return o; }) })
      .then(function () { toast(T('Saved for {name}', { name: t.client || T('Client') })); S.ticket = null; S.view = 'visits'; renderApp(); })
      .catch(function (er) { busy(b, false); $('#err').textContent = er.message; });
  }

  // ---------- Sales list ----------
  function statsHTML(s) {
    var by = {}; s.byMethod.forEach(function (m) { by[m.method] = m.total; });
    var other = (by.transfer || 0) + (by.voucher || 0) + (by.other || 0);
    return '<div class="stats">' +
      '<div class="stat main"><div class="k">' + T('Total taken') + '</div><div class="v">' + money(s.total) + '</div></div>' +
      '<div class="stat"><div class="k">' + T('Card') + '</div><div class="v">' + money(by.card || 0) + '</div></div>' +
      '<div class="stat"><div class="k">' + T('Cash') + '</div><div class="v">' + money(by.cash || 0) + '</div></div>' +
      (other ? '<div class="stat"><div class="k">' + T('Transfer / voucher / other') + '</div><div class="v">' + money(other) + '</div></div>' : '') +
      '<div class="stat"><div class="k">' + T('Tips') + '</div><div class="v">' + money(s.tips) + '</div></div>' +
      '<div class="stat"><div class="k">' + T('Sales') + '</div><div class="v">' + s.sales + '</div></div>' +
      '</div>';
  }
  function viewSales() {
    var today = londonToday();
    if (!S.salesDate || (!isOwner() && S.salesDate < addDays(today, -1))) S.salesDate = today;
    loading();
    api('GET', '/api/sales?date=' + S.salesDate).then(function (j) {
      var d = S.salesDate;
      var m = main(
        '<div class="page-h"><h1>' + (d === today ? T('Today’s sales') : d === addDays(today, -1) ? T('Yesterday’s sales') : T('Sales')) + '<br><span class="muted" style="font-family:var(--sans);font-size:.9rem">' + niceDate(d) + '</span></h1>' +
        '<div class="toolbar"><button class="btn ghost small" id="prev"' + (!isOwner() && d <= addDays(today, -1) ? ' disabled' : '') + '>' + T('‹ Day before') + '</button>' +
        (isOwner() ? '<input class="input" type="date" id="pick" value="' + d + '" max="' + today + '">' : '') +
        '<button class="btn ghost small" id="next"' + (d >= today ? ' disabled' : '') + '>' + T('Next day ›') + '</button>' +
        (isOwner() ? '<a class="btn small" href="/api/sales?format=csv&date=' + d + '">' + T('Export') + '</a>' : '') + '</div></div>' +
        statsHTML(j.summary) +
        (j.summary.voided.n ? '<p class="muted" style="margin:-8px 0 16px;font-size:.85rem">' + plural(j.summary.voided.n, '1 voided sale ({total}) not included.', '{n} voided sales ({total}) not included.', { total: money(j.summary.voided.total) }) + '</p>' : '') +
        (j.sales.length ? j.sales.map(saleHTML).join('') : '<div class="card empty">' + T('No sales recorded for this day yet.') + '</div>'));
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
      '<div class="meta">' + (s.client_name ? esc(s.client_name) + ' · ' : '') + T('by {name}', { name: esc(s.staff_name || '—') }) +
      (s.recorded_by_name && s.recorded_by_name !== s.staff_name ? ' · ' + T('logged by {name}', { name: esc(s.recorded_by_name) }) : '') +
      (s.discount_pence ? ' · ' + esc(s.discount_label) : '') + (s.tip_pence ? ' · ' + T('tip {amount}', { amount: money(s.tip_pence) }) : '') + '</div>' +
      (s.note ? '<div class="meta">“' + esc(s.note) + '”</div>' : '') +
      (s.voided ? '<div class="meta" style="color:var(--bad)">' + T('Voided by {name}: {reason}', { name: esc(s.voided_by_name || ''), reason: esc(s.void_reason) }) + '</div>' : '') + '</div>' +
      '<div class="r"><div class="tt">' + money(s.total_pence) + '</div><span class="pill' + (s.voided ? ' void' : '') + '">' + (s.voided ? T('Voided') : methodName(s.payment_method)) + '</span>' +
      (canVoid ? '<div style="margin-top:8px"><button class="btn danger small" data-void="' + s.id + '">' + T('Void') + '</button></div>' : '') + '</div></div>';
  }
  function voidSale(id) {
    modal('<h2>' + T('Void sale #{id}?', { id: id }) + '</h2><p class="muted" style="margin:0 0 14px">' + T('The sale stays on record, marked as voided, and is left out of the totals.') + '</p>' +
      '<form id="vf"><div class="field"><label class="f" for="vr">' + T('Reason') + '</label><input class="input" id="vr" required maxlength="200" placeholder="' + T('e.g. Entered twice, refunded') + '"></div><div class="err" id="verr"></div></form>' +
      '<div class="acts"><button class="btn ghost" data-close>' + T('Keep sale') + '</button><button class="btn danger" data-save>' + T('Void sale') + '</button></div>', function (m, close) {
      var go = function (e) {
        if (e) e.preventDefault();
        var b = m.querySelector('[data-save]'); busy(b, true);
        api('PATCH', '/api/sales', { id: id, void: true, reason: m.querySelector('#vr').value })
          .then(function () { close(); toast(T('Sale voided')); viewSales(); })
          .catch(function (er) { busy(b, false); m.querySelector('#verr').textContent = er.message; });
      };
      m.querySelector('[data-save]').addEventListener('click', go); m.querySelector('#vf').addEventListener('submit', go);
    });
  }

  // ---------- Members (SORA Privé, signed up in the studio) ----------
  var PLANS = [['monthly', 'SORA Privé · £30 a month'], ['upfront', 'Privé Upfront · £360 a year']];
  function planName(k) { var f = PLANS.find(function (x) { return x[0] === k; }); return f ? T(f[1]) : k; }
  function viewMembers() {
    loading();
    api('GET', '/api/members' + (S.memberQ ? '?q=' + encodeURIComponent(S.memberQ) : '')).then(function (j) {
      var m = main(
        '<div class="page-h"><div><h1>' + T('Members') + '</h1><p class="muted" style="margin:6px 0 0">' + plural(j.count, '1 SORA Privé member', '{n} SORA Privé members') + '</p></div>' +
        '<button class="btn solid" id="addm">' + T('+ New member') + '</button></div>' +
        '<form id="mq" class="toolbar" style="margin-bottom:16px"><input class="input" id="mqi" type="search" placeholder="' + T('Search name, email, phone or member no.') + '" value="' + esc(S.memberQ || '') + '" style="flex:1;min-width:200px"><button class="btn small" type="submit">' + T('Search') + '</button></form>' +
        (j.members.length ? '<div class="card"><table class="t"><thead><tr><th>' + T('No.') + '</th><th>' + T('Name') + '</th><th class="hide-sm">' + T('Plan') + '</th><th class="hide-sm">' + T('Welcome email') + '</th><th class="hide-sm"></th></tr></thead><tbody>' +
          j.members.map(function (x) {
            var pill = x.welcomeSent ? '<span class="pill">' + T('Sent') + '</span>' : '<span class="pill void">' + T('Not sent') + '</span>';
            var acts = '<button class="btn ghost small" data-act="resend">' + (x.welcomeSent ? T('Resend') : T('Send')) + '</button> <button class="btn ghost small" data-act="edit">' + T('Edit') + '</button>' +
              (isOwner() ? ' <button class="btn danger small" data-act="del">' + T('Delete') + '</button>' : '');
            return '<tr data-m="' + x.id + '"><td>' + esc(x.memberNo) + '</td><td>' + esc(x.fullName) + '<div class="muted" style="font-size:.78rem">' + esc(x.email) + '</div>' +
              '<div class="muted" style="font-size:.78rem">' + T('Joined {date}', { date: esc(niceDate(x.joined)) }) + (x.createdBy ? ' · ' + T('by {name}', { name: esc(x.createdBy) }) : '') + '</div>' +
              '<div class="m-sm"><span class="muted" style="font-size:.78rem">' + planName(x.plan) + '</span> ' + pill + '<div class="m-sm-acts">' + acts + '</div></div></td>' +
              '<td class="hide-sm">' + planName(x.plan) + '</td>' +
              '<td class="hide-sm">' + pill + '</td>' +
              '<td class="n hide-sm" style="white-space:nowrap">' + acts + '</td></tr>';
          }).join('') + '</tbody></table></div>' :
          '<div class="card empty-state"><p>' + (S.memberQ ? T('No members match.') : T('When a guest joins SORA Privé, tap <b>New member</b>, enter their details and save. Their welcome email is sent straight away.')) + '</p></div>'));
      $('#addm', m).addEventListener('click', function () { memberForm(null); });
      $('#mq', m).addEventListener('submit', function (e) { e.preventDefault(); S.memberQ = $('#mqi').value.trim(); viewMembers(); });
      $$('tr[data-m]', m).forEach(function (tr) {
        var x = j.members.find(function (y) { return y.id === Number(tr.dataset.m); });
        tr.querySelectorAll('[data-act="edit"]').forEach(function (eb) { eb.addEventListener('click', function () { memberForm(x); }); });
        tr.querySelectorAll('[data-act="del"]').forEach(function (db) { db.addEventListener('click', function () { deleteMember(x); }); });
        tr.querySelectorAll('[data-act="resend"]').forEach(function (rb) { rb.addEventListener('click', function (e) {
          if (x.welcomeSent && !confirm(T('Send the welcome email to {email} again?', { email: x.email }))) return;
          var b = e.currentTarget; busy(b, true);
          api('POST', '/api/members', { id: x.id, resend: true }).then(function (r) {
            if (r.emailSent) toast(T('Welcome email sent to {email}', { email: x.email })); else toast(T(r.emailError), true);
            viewMembers();
          }).catch(function (er) { busy(b, false); toast(er.message, true); });
        }); });
      });
    }).catch(failed);
  }
  function deleteMember(x) {
    modal('<h2>' + T('Delete member no. {no}?', { no: esc(x.memberNo) }) + '</h2>' +
      '<p>' + T('This removes {name} and all their details from the staff app for good.', { name: '<b>' + esc(x.fullName) + '</b>' }) + '</p>' +
      '<p class="muted" style="font-size:.88rem">' + T('It doesn’t unsend their welcome email or cancel their membership payment. Do that separately if needed.') + '</p>' +
      '<div class="err" id="derr"></div>' +
      '<div class="acts"><button class="btn ghost" data-close>' + T('Keep') + '</button><button class="btn danger" data-save>' + T('Delete member') + '</button></div>', function (mm, close) {
      mm.querySelector('[data-save]').addEventListener('click', function () {
        var b = mm.querySelector('[data-save]'); busy(b, true);
        api('DELETE', '/api/members', { id: x.id })
          .then(function () { close(); toast(T('Member no. {no} deleted', { no: x.memberNo })); viewMembers(); })
          .catch(function (er) { busy(b, false); mm.querySelector('#derr').textContent = er.message; });
      });
    });
  }
  function memberForm(x) {
    // Staff don't see a member's date of birth or phone once saved; the owner does
    var hidden = x && x.dob === undefined;
    modal('<h2>' + (x ? T('Edit member no. {no}', { no: esc(x.memberNo) }) : T('New SORA Privé member')) + '</h2>' +
      (x ? '' : '<p class="muted" style="margin:0 0 14px">' + T('Take payment first, then enter their details. The welcome email goes to them as soon as you save.') + '</p>') +
      '<form id="mf"><div class="field"><label class="f" for="mn">' + T('Full name') + '</label><input class="input" id="mn" required maxlength="80" autocomplete="off" value="' + esc(x ? x.fullName : '') + '"></div>' +
      '<div class="row"><div class="field"><label class="f" for="md">' + T('Date of birth') + '</label><input class="input" id="md" type="date" max="' + addDays(londonToday(), -1) + '" min="1900-01-01" value="' + esc(x && x.dob ? x.dob : '') + '"' + (hidden ? '' : ' required') + '></div>' +
      '<div class="field"><label class="f" for="mp">' + T('Phone') + '</label><input class="input" id="mp" type="tel" inputmode="tel" maxlength="30" autocomplete="off" value="' + esc(x && x.phone ? x.phone : '') + '"' + (hidden ? ' placeholder="' + T('Unchanged') + '"' : ' required') + '></div></div>' +
      (hidden ? '<p class="muted" style="margin:-6px 0 12px;font-size:.8rem">' + T('Leave date of birth and phone empty to keep them as they are.') + '</p>' : '') +
      '<div class="field"><label class="f" for="me">' + T('Email') + '</label><input class="input" id="me" type="email" required maxlength="254" autocomplete="off" value="' + esc(x ? x.email : '') + '"></div>' +
      '<div class="field"><label class="f">' + T('Plan') + '</label><div class="seg" id="mplan">' + PLANS.map(function (p) { return '<button type="button" data-p="' + p[0] + '" class="' + (x && x.plan === p[0] ? 'on' : '') + '">' + T(p[1]) + '</button>'; }).join('') + '</div></div>' +
      '<div class="err" id="merr"></div></form>' +
      '<div class="acts"><button class="btn ghost" data-close>' + T('Cancel') + '</button><button class="btn solid" data-save>' + (x ? T('Save') : T('Save &amp; send welcome email')) + '</button></div>', function (mm, close) {
      var plan = x ? x.plan : '';
      mm.querySelectorAll('#mplan button').forEach(function (b) { b.addEventListener('click', function () {
        plan = b.dataset.p; mm.querySelectorAll('#mplan button').forEach(function (y) { y.classList.toggle('on', y === b); });
      }); });
      var err = function (msg, el) { mm.querySelector('#merr').textContent = msg; if (el) el.focus(); };
      var go = function (e) {
        if (e) e.preventDefault();
        var name = mm.querySelector('#mn').value.trim(), dob = mm.querySelector('#md').value, phone = mm.querySelector('#mp').value.trim(), email = mm.querySelector('#me').value.trim();
        if (name.length < 2) return err(T('Enter the member’s full name.'), mm.querySelector('#mn'));
        if (!dob && !hidden) return err(T('Enter a valid date of birth.'), mm.querySelector('#md'));
        if (!phone && !hidden) return err(T('Enter a valid phone number.'), mm.querySelector('#mp'));
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return err(T('Enter a valid email address.'), mm.querySelector('#me'));
        if (!plan) return err(T('Choose the membership plan.'));
        var body = { fullName: name, email: email, plan: plan };
        if (dob) body.dob = dob;
        if (phone) body.phone = phone;
        if (x) body.id = x.id;
        if (!x && !confirm(T('Send the welcome email to {email}?', { email: email }))) return;
        var b = mm.querySelector('[data-save]'); busy(b, true);
        api(x ? 'PATCH' : 'POST', '/api/members', body).then(function (r) {
          close();
          if (x) toast(T('Saved'));
          else if (r.emailSent) toast(T('{name} is member no. {no}. Welcome email sent.', { name: name, no: r.member.memberNo }));
          else modal('<h2>' + T('Member saved, email not sent') + '</h2><p>' + esc(T(r.emailError)) + '</p><div class="acts"><button class="btn solid" data-close>' + T('OK') + '</button></div>');
          S.memberQ = ''; viewMembers();
        }).catch(function (er) { busy(b, false); err(er.message); });
      };
      mm.querySelector('[data-save]').addEventListener('click', go); mm.querySelector('#mf').addEventListener('submit', go);
      if (!x) setTimeout(function () { mm.querySelector('#mn').focus(); }, 50);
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
      var table = function (title, head, rows) { return '<div class="card"><h3>' + title + '</h3>' + (rows.length ? '<table class="t"><thead><tr>' + head + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>' : '<p class="muted">' + T('Nothing yet.') + '</p>') + '</div>'; };
      var small = function (txt) { return ' <span class="muted" style="font-size:.8rem;font-family:var(--sans)">' + txt + '</span>'; };
      var mx = max(s.byService, 'revenue'), dx = max(s.byDay, 'total');
      main(
        '<div class="page-h"><h1>' + T('Reports') + '<br><span class="muted" style="font-family:var(--sans);font-size:.9rem">' + niceDate(j.from) + (j.to !== j.from ? ' – ' + niceDate(j.to) : '') + '</span></h1>' +
        '<div class="toolbar">' + presets().map(function (p) { return '<button class="btn small ' + (p[1] === j.from && p[2] === j.to ? 'solid' : 'ghost') + '" data-f="' + p[1] + '" data-t="' + p[2] + '">' + T(p[0]) + '</button>'; }).join('') + '</div></div>' +
        '<div class="toolbar" style="margin-bottom:20px"><input class="input" type="date" id="rf" value="' + j.from + '" max="' + londonToday() + '"><span class="muted">' + T('to') + '</span><input class="input" type="date" id="rt" value="' + j.to + '" max="' + londonToday() + '">' +
        '<button class="btn small" id="go">' + T('Show') + '</button><a class="btn small solid" href="/api/sales?format=csv&from=' + j.from + '&to=' + j.to + '">' + T('Export sales (spreadsheet)') + '</a></div>' +
        statsHTML(s) +
        '<div class="stats" style="margin-top:-10px"><div class="stat"><div class="k">' + T('Before discounts') + '</div><div class="v">' + money(s.subtotal) + '</div></div>' +
        '<div class="stat"><div class="k">' + T('Discounts given') + '</div><div class="v">' + money(s.discounts) + '</div></div>' +
        '<div class="stat"><div class="k">' + T('Average sale') + '</div><div class="v">' + money(s.sales ? s.total / s.sales : 0) + '</div></div>' +
        '<div class="stat"><div class="k">' + T('Voided') + '</div><div class="v">' + s.voided.n + '</div></div></div>' +
        '<div class="grid2">' +
        table(T('By staff member'), '<th>' + T('Name') + '</th><th class="n">' + T('Sales') + '</th><th class="n">' + T('Takings') + '</th><th class="n">' + T('Tips') + '</th>', s.byStaff.map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td class="n">' + r.sales + '</td><td class="n">' + money(r.takings) + '</td><td class="n">' + money(r.tips) + '</td></tr>'; })) +
        table(T('How clients found us'), '<th>' + T('Source') + '</th><th class="n">' + T('Sales') + '</th><th class="n">' + T('Takings') + '</th>', (s.bySource || []).map(function (r) { return '<tr><td>' + sourceName(r.source) + '</td><td class="n">' + r.sales + '</td><td class="n">' + money(r.takings) + '</td></tr>'; })) +
        table(T('By payment'), '<th>' + T('Method') + '</th><th class="n">' + T('Sales') + '</th><th class="n">' + T('Total') + '</th>', s.byMethod.map(function (r) { return '<tr><td>' + methodName(r.method) + '</td><td class="n">' + r.sales + '</td><td class="n">' + money(r.total) + '</td></tr>'; })) +
        table(T('By category') + small(T('(before discounts)')), '<th>' + T('Category') + '</th><th class="n">' + T('Items') + '</th><th class="n">' + T('Revenue') + '</th>', s.byCategory.map(function (r) { return '<tr><td>' + esc(T(r.category)) + '</td><td class="n">' + r.qty + '</td><td class="n">' + money(r.revenue) + '</td></tr>'; })) +
        table(T('By day'), '<th>' + T('Day') + '</th><th class="n">' + T('Sales') + '</th><th class="n">' + T('Total') + '</th>', s.byDay.slice().reverse().map(function (r) { return '<tr><td>' + niceDate(r.date) + '<div class="bar"><i style="width:' + (r.total / dx * 100) + '%"></i></div></td><td class="n">' + r.sales + '</td><td class="n">' + money(r.total) + '</td></tr>'; })) +
        '</div><div style="margin-top:18px">' +
        table(T('Services') + small(T('(before discounts)')), '<th>' + T('Service') + '</th><th class="hide-sm">' + T('Category') + '</th><th class="n">' + T('Qty') + '</th><th class="n">' + T('Revenue') + '</th>', s.byService.map(function (r) { return '<tr><td>' + esc(r.name) + '<div class="bar"><i style="width:' + (r.revenue / mx * 100) + '%"></i></div></td><td class="hide-sm">' + esc(T(r.category)) + '</td><td class="n">' + r.qty + '</td><td class="n">' + money(r.revenue) + '</td></tr>'; })) +
        '</div><div class="card" id="ml" style="margin-top:18px"><h3>' + T('Website mailing list') + '</h3><p class="muted">' + T('Loading…') + '</p></div>');
      api('GET', '/api/subscribe').then(function (m) {
        var box = $('#ml'); if (!box) return;
        box.innerHTML = '<h3>' + T('Website mailing list') + '</h3>' +
          '<p class="muted" style="margin:0 0 14px">' + T('People who signed up on the website to hear about opening news and offers.') + '</p>' +
          '<div class="toolbar"><strong style="font-size:1.4rem;font-family:var(--serif)">' + T('{n} people', { n: m.count }) + '</strong>' +
          (m.count ? '<a class="btn small solid" href="/api/subscribe?format=csv">' + T('Download list (spreadsheet)') + '</a>' : '') + '</div>' +
          (m.count ? '<table class="t" style="margin-top:14px"><thead><tr><th>' + T('Email') + '</th><th class="n">' + T('Joined') + '</th></tr></thead><tbody>' +
            m.subscribers.slice(0, 10).map(function (r) { return '<tr><td>' + esc(r.email) + '</td><td class="n">' + esc(r.joined) + '</td></tr>'; }).join('') + '</tbody></table>' +
            (m.count > 10 ? '<p class="muted" style="margin-top:8px">' + T('Showing the 10 newest. Download the list to see everyone.') + '</p>' : '') : '');
      }).catch(function () { var box = $('#ml'); if (box) box.querySelector('p').textContent = T('Couldn’t load the mailing list.'); });
      $$('[data-f]').forEach(function (b) { b.addEventListener('click', function () { S.reportFrom = b.dataset.f; S.reportTo = b.dataset.t; viewReports(); }); });
      $('#go').addEventListener('click', function () { var f = $('#rf').value, t = $('#rt').value; if (f && t) { S.reportFrom = f; S.reportTo = t < f ? f : t; viewReports(); } });
    }).catch(failed);
  }

  // ---------- Team (owner) ----------
  function showTempPw(name, pw) {
    modal('<h2>' + T('Temporary password') + '</h2><p class="muted" style="margin:0">' + T('Give this to {name}. They’ll be asked to choose their own password when they sign in. It won’t be shown again.', { name: esc(name) }) + '</p>' +
      '<div class="secret">' + esc(pw) + '</div><div class="acts"><button class="btn ghost" id="cp">' + T('Copy') + '</button><button class="btn solid" data-close>' + T('Done') + '</button></div>', function (m) {
      m.querySelector('#cp').addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(pw).then(function () { toast(T('Copied')); }); });
    });
  }
  function viewTeam() {
    loading();
    api('GET', '/api/users').then(function (j) {
      var m = main(
        '<div class="page-h"><h1>' + T('Team') + '</h1><button class="btn solid small" id="add">' + T('+ Add staff member') + '</button></div>' +
        '<div class="card"><table class="t"><thead><tr><th>' + T('Name') + '</th><th class="hide-sm">' + T('Email') + '</th><th>' + T('Role') + '</th><th>' + T('Status') + '</th><th></th></tr></thead><tbody>' +
        j.users.map(function (u) {
          var self = u.id === S.user.id;
          return '<tr data-u="' + u.id + '"' + (u.active ? '' : ' style="opacity:.55"') + '><td>' + esc(u.name) + (self ? ' <span class="muted">' + T('(you)') + '</span>' : '') + '<div class="muted" style="font-size:.78rem">' + esc(u.email) + '</div></td>' +
            '<td class="hide-sm">' + esc(u.email) + '</td><td>' + (u.role === 'owner' ? T('Owner') : T('Staff')) + '</td>' +
            '<td>' + (!u.active ? T('Deactivated') : u.must_change_password ? T('Invited') : T('Active')) + '</td>' +
            '<td class="n" style="white-space:nowrap">' +
            (u.active && !self ? '<button class="btn ghost small" data-act="reset">' + T('Reset password') + '</button> ' : '') +
            (!self ? '<button class="btn ghost small" data-act="role">' + (u.role === 'owner' ? T('Make staff') : T('Make owner')) + '</button> ' : '') +
            (!self ? '<button class="btn small ' + (u.active ? 'danger' : 'ghost') + '" data-act="active">' + (u.active ? T('Deactivate') : T('Reactivate')) + '</button>' : '') +
            '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="muted" style="font-size:.85rem;margin-top:14px">' + T('<b>Owners</b> can see reports, manage the team and change prices. <b>Staff</b> can record sales and see today’s and yesterday’s takings. Deactivating someone signs them out straight away; their past sales are kept.') + '</p>');
      $('#add').addEventListener('click', function () {
        modal('<h2>' + T('Add staff member') + '</h2><form id="af"><div class="field"><label class="f" for="an">' + T('Name') + '</label><input class="input" id="an" required maxlength="80"></div>' +
          '<div class="field"><label class="f" for="ae">' + T('Email (used to sign in)') + '</label><input class="input" id="ae" type="email" required></div>' +
          '<div class="field"><label class="f" for="ar">' + T('Role') + '</label><select class="input" id="ar"><option value="staff">' + T('Staff') + '</option><option value="owner">' + T('Owner') + '</option></select></div><div class="err" id="aerr"></div></form>' +
          '<div class="acts"><button class="btn ghost" data-close>' + T('Cancel') + '</button><button class="btn solid" data-save>' + T('Add') + '</button></div>', function (mm, close) {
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
          if (b.dataset.act === 'reset') { if (!confirm(T('Reset {name}’s password? They’ll be signed out and given a temporary password.', { name: u.name }))) return; body.resetPassword = true; }
          if (b.dataset.act === 'role') body.role = u.role === 'owner' ? 'staff' : 'owner';
          if (b.dataset.act === 'active') { if (u.active && !confirm(T('Deactivate {name}? They won’t be able to sign in.', { name: u.name }))) return; body.active = !u.active; }
          busy(b, true);
          api('PATCH', '/api/users', body).then(function (r) {
            viewTeam(); if (r.tempPassword) showTempPw(u.name, r.tempPassword); else toast(T('Saved'));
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
        '<div class="page-h"><h1>' + T('Services &amp; prices') + '</h1><button class="btn solid small" id="add">' + T('+ Add service') + '</button></div>' +
        '<p class="muted" style="margin:-8px 0 18px;font-size:.88rem">' + T('These are the services and prices used at the till. “From” prices can be changed per sale. Hidden services stay in past sales and reports. Changes here don’t change the public website’s menu.') + '</p>' +
        cats.map(function (c) {
          return '<div class="card" style="margin-bottom:16px"><h3>' + esc(T(c)) + '</h3><table class="t svc-edit"><thead><tr><th>' + T('Service') + '</th><th class="hide-sm">' + T('Group') + '</th><th class="n">' + T('Price £') + '</th><th>' + T('“From” price') + '</th><th>' + T('Show at till') + '</th></tr></thead><tbody>' +
            j.services.filter(function (s) { return s.category === c; }).map(function (s) {
              return '<tr data-s="' + s.id + '" class="' + (s.active ? '' : 'off') + '"><td><input class="input" data-k="name" value="' + esc(s.name) + '" maxlength="120"></td>' +
                '<td class="hide-sm"><input class="input" data-k="grp" value="' + esc(s.grp) + '" maxlength="60"></td>' +
                '<td class="n"><input class="input" data-k="price" inputmode="decimal" style="width:100px;text-align:right" value="' + penceToInput(s.price_pence) + '"></td>' +
                '<td><label class="chk"><input type="checkbox" data-k="variable"' + (s.variable ? ' checked' : '') + '> ' + T('From') + '</label></td>' +
                '<td><label class="chk"><input type="checkbox" data-k="active"' + (s.active ? ' checked' : '') + '> ' + T('Show') + '</label></td></tr>';
            }).join('') + '</tbody></table></div>';
        }).join(''));
      $$('tr[data-s]', m).forEach(function (tr) {
        var id = Number(tr.dataset.s);
        $$('[data-k]', tr).forEach(function (inp) {
          inp.addEventListener('change', function () {
            var k = inp.dataset.k, body = { id: id };
            if (k === 'price') { var p = toPence(inp.value); if (p === null) { toast(T('Enter a price like 25.00'), true); return; } body.price_pence = p; }
            else if (k === 'variable' || k === 'active') body[k] = inp.checked;
            else body[k] = inp.value;
            api('PATCH', '/api/services', body).then(function (r) {
              if (k === 'price') inp.value = penceToInput(r.service.price_pence);
              if (k === 'active') tr.classList.toggle('off', !r.service.active);
              toast(T('Saved: {name}', { name: r.service.name }));
            }).catch(function (er) { toast(er.message, true); });
          });
        });
      });
      $('#add').addEventListener('click', function () {
        modal('<h2>' + T('Add service') + '</h2><form id="sf"><div class="row"><div class="field"><label class="f" for="sc">' + T('Category') + '</label><select class="input" id="sc">' +
          ['Nails', 'Hair', 'Facial', 'Lashes', 'Packages', 'Other'].map(function (c) { return '<option value="' + c + '">' + T(c) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label class="f" for="sg">' + T('Group') + '</label><input class="input" id="sg" placeholder="' + T('e.g. Hands') + '" maxlength="60"></div></div>' +
          '<div class="field"><label class="f" for="sn">' + T('Name') + '</label><input class="input" id="sn" required maxlength="120"></div>' +
          '<div class="row"><div class="field"><label class="f" for="sp">' + T('Price £') + '</label><input class="input" id="sp" inputmode="decimal" required></div>' +
          '<div class="field"><label class="f" for="sd">' + T('Duration') + '</label><input class="input" id="sd" placeholder="' + T('e.g. 45 min') + '" maxlength="30"></div></div>' +
          '<label class="chk"><input type="checkbox" id="sv"> ' + T('This is a “from” price') + '</label><div class="err" id="serr"></div></form>' +
          '<div class="acts"><button class="btn ghost" data-close>' + T('Cancel') + '</button><button class="btn solid" data-save>' + T('Add') + '</button></div>', function (mm, close) {
          var go = function (e) {
            if (e) e.preventDefault();
            var p = toPence(mm.querySelector('#sp').value);
            if (p === null) { mm.querySelector('#serr').textContent = T('Enter a price like 25.00'); return; }
            api('POST', '/api/services', { category: mm.querySelector('#sc').value, grp: mm.querySelector('#sg').value, name: mm.querySelector('#sn').value, price_pence: p, duration: mm.querySelector('#sd').value, variable: mm.querySelector('#sv').checked })
              .then(function (r) { close(); toast(T('Added {name}', { name: r.service.name })); viewServices(); })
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

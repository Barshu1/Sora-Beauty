/* Sora — language switcher (English / 中文 / 日本語)
   English is written in the pages. Translations live in assets/i18n/zh.js and ja.js,
   keyed by the English text, and are loaded only when a visitor picks that language. */
(function(){
  var LANGS = [
    { code: 'en', label: 'English', short: 'EN', html: 'en' },
    { code: 'zh', label: '中文', short: '中', html: 'zh-Hans' },
    { code: 'ja', label: '日本語', short: '日', html: 'ja' }
  ];
  var INLINE = { EM:1, BR:1, A:1, STRONG:1, B:1, I:1, SMALL:1, SPAN:1, SUP:1 };
  var SKIP = { SCRIPT:1, STYLE:1, SVG:1, IFRAME:1, NOSCRIPT:1, TEXTAREA:1 };
  var ATTRS = ['placeholder', 'aria-label'];
  var root = document.documentElement;
  var dicts = window.SORA_I18N = window.SORA_I18N || {};
  var orig = new WeakMap();      // element -> original English innerHTML
  var origAttr = new WeakMap();  // element -> {attr: English value}
  var origTitle = document.title;
  var current = 'en';
  var busy = false;

  var norm = function(s){ return s.replace(/\s+/g, ' ').trim(); };
  var hasWords = function(el){
    for (var n = el.firstChild; n; n = n.nextSibling)
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true;
    return false;
  };
  var inlineOnly = function(el){
    for (var c = el.firstElementChild; c; c = c.nextElementSibling)
      if (!INLINE[c.tagName] || (c.firstElementChild && !inlineOnly(c))) return false;
    return true;
  };

  // A "unit" is the smallest element holding a whole phrase: its own text plus inline tags only.
  function units(node, out){
    if (node.nodeType !== 1 || SKIP[node.tagName.toUpperCase()] || node.hasAttribute('data-no-i18n')) return out;
    if (hasWords(node) && inlineOnly(node)) { out.push(node); return out; }
    for (var c = node.firstElementChild; c; c = c.nextElementSibling) units(c, out);
    return out;
  }
  function attrEls(node){
    var list = node.querySelectorAll ? [].slice.call(node.querySelectorAll('[placeholder],[aria-label]')) : [];
    if (node.nodeType === 1 && (node.hasAttribute('placeholder') || node.hasAttribute('aria-label'))) list.push(node);
    return list;
  }

  function translateNode(node, lang){
    var d = dicts[lang] || {};
    units(node, []).forEach(function(el){
      if (!orig.has(el)) orig.set(el, el.innerHTML);
      var en = orig.get(el);
      var next = lang === 'en' ? en : (d[norm(en)] || en);
      if (el.innerHTML !== next) el.innerHTML = next;
    });
    attrEls(node).forEach(function(el){
      var o = origAttr.get(el);
      if (!o) { o = {}; ATTRS.forEach(function(a){ if (el.hasAttribute(a)) o[a] = el.getAttribute(a); }); origAttr.set(el, o); }
      Object.keys(o).forEach(function(a){
        var v = lang === 'en' ? o[a] : (d[norm(o[a])] || o[a]);
        el.setAttribute(a, v);
      });
    });
  }

  function apply(lang){
    busy = true;
    current = lang;
    var info = LANGS.filter(function(l){ return l.code === lang; })[0] || LANGS[0];
    root.lang = info.html;
    root.dataset.lang = lang;
    translateNode(document.body, lang);
    var d = dicts[lang] || {};
    document.title = lang === 'en' ? origTitle : (d[origTitle] || origTitle);
    document.querySelectorAll('.lang-opt').forEach(function(b){
      var on = b.dataset.lang === lang;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    document.querySelectorAll('.lang-cur').forEach(function(s){ s.textContent = info.short; });
    if (lang !== 'en') loadFont(lang);
    mo.takeRecords();
    busy = false;
    root.classList.remove('i18n-wait');
  }

  function loadFont(lang){
    var id = 'font-' + lang;
    if (document.getElementById(id)) return;
    var l = document.createElement('link');
    l.id = id; l.rel = 'stylesheet';
    l.href = lang === 'zh'
      ? 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@300;400;500&family=Noto+Sans+SC:wght@300;400;500&display=swap'
      : 'https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@300;400;500&family=Noto+Sans+JP:wght@300;400;500&display=swap';
    document.head.appendChild(l);
  }

  function load(lang, cb){
    if (lang === 'en' || dicts[lang]) return cb();
    var s = document.createElement('script');
    s.src = 'assets/i18n/' + lang + '.js';
    s.onload = cb;
    s.onerror = function(){ root.classList.remove('i18n-wait'); };
    document.head.appendChild(s);
  }

  function setLang(lang, save){
    load(lang, function(){ apply(lang); });
    if (save) { try { localStorage.setItem('soraLang', lang); } catch(e){} }
  }

  // Text added later (welcome pop-up, newsletter message) is translated as it appears
  var mo = new MutationObserver(function(recs){
    if (busy || current === 'en') return;
    busy = true;
    recs.forEach(function(r){
      r.addedNodes.forEach(function(n){ if (n.nodeType === 1) translateNode(n, current); });
      if (r.type === 'childList' && r.target.id === 'thanks') translateNode(r.target.parentNode, current);
    });
    mo.takeRecords();
    busy = false;
  });
  mo.observe(document.body, { childList: true, subtree: true });

  // ---- Switcher UI ----
  function optionsHTML(){
    return LANGS.map(function(l){
      return '<button type="button" class="lang-opt" role="menuitemradio" aria-checked="false" data-lang="' + l.code + '" lang="' + l.html + '">' + l.label + '</button>';
    }).join('');
  }
  var right = document.querySelector('.nav-right');
  if (right) {
    var w = document.createElement('div');
    w.className = 'lang';
    w.setAttribute('data-no-i18n', '');
    w.innerHTML = '<button type="button" class="lang-btn" aria-haspopup="true" aria-expanded="false" aria-label="Language">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/></svg>' +
      '<span class="lang-cur">EN</span></button><div class="lang-menu" role="menu">' + optionsHTML() + '</div>';
    right.insertBefore(w, right.firstChild);
    var btn = w.querySelector('.lang-btn');
    var open = function(on){ w.classList.toggle('open', on); btn.setAttribute('aria-expanded', on ? 'true' : 'false'); };
    btn.addEventListener('click', function(e){ e.stopPropagation(); open(!w.classList.contains('open')); });
    document.addEventListener('click', function(e){ if (!w.contains(e.target)) open(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') open(false); });
    w.addEventListener('click', function(e){ var o = e.target.closest('.lang-opt'); if (o) { open(false); setLang(o.dataset.lang, true); } });
  }
  // Phone: a row of languages inside the full-screen menu
  var links = document.querySelector('.links');
  if (links) {
    var row = document.createElement('div');
    row.className = 'lang-row';
    row.setAttribute('data-no-i18n', '');
    row.innerHTML = optionsHTML();
    links.appendChild(row);
    row.addEventListener('click', function(e){ var o = e.target.closest('.lang-opt'); if (o) setLang(o.dataset.lang, true); });
  }

  var saved = 'en';
  try { saved = localStorage.getItem('soraLang') || 'en'; } catch(e){}
  if (saved !== 'en') setLang(saved, false); else apply('en');
  setTimeout(function(){ root.classList.remove('i18n-wait'); }, 2500);

  window.soraSetLang = setLang;
  window.soraI18nUnits = function(){ return units(document.body, []).map(function(el){ return norm(orig.get(el) || el.innerHTML); }); };
})();

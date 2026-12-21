(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Intro curtain: Home page, first visit only, short, and a tap skips it
  var isHome = /(^\/$|index\.html$|^\/index$)/.test(location.pathname) || location.pathname.endsWith('/');
  try{
    if(isHome && !reduce && !localStorage.getItem('soraIntro')){
      localStorage.setItem('soraIntro','1');
      var c=document.createElement('div'); c.className='curtain'; c.setAttribute('aria-hidden','true');
      c.innerHTML='<img src="assets/logo-mark-gold.png" alt="">';
      document.body.appendChild(c);
      var lift=function(){ if(!c.isConnected||c.classList.contains('up')) return; c.classList.add('up'); setTimeout(function(){c.remove()},500); };
      c.addEventListener('pointerdown',lift);
      setTimeout(lift,200);
    }
  }catch(e){}


  // Welcome offer note: a small, non-blocking card shown once per browser, after the visitor
  // has scrolled past the services (or about a screen down on other pages). The offer is
  // also written into the pages themselves, so dismissing this loses nothing.
  // Switched off for now: set SHOW_WELCOME_POPUP to true to bring it back.
  var SHOW_WELCOME_POPUP = false;
  try{
    if(SHOW_WELCOME_POPUP && !localStorage.getItem('soraOffer')){
      var shown=false;
      var showOffer=function(){
        if(shown||document.body.classList.contains('menu-open')) return;
        shown=true; window.removeEventListener('scroll',onScrollOffer);
        localStorage.setItem('soraOffer','1');
        var o=document.createElement('aside'); o.className='offer-note'; o.setAttribute('aria-labelledby','offer-title');
        o.innerHTML='<button class="offer-x" aria-label="Close"></button>'+
          '<p class="eyebrow">A welcome from Sora</p>'+
          '<h2 id="offer-title">10% off your <em>first visit</em></h2>'+
          '<p>Follow us on Instagram at <span class="ig-handle">@sorasoraldn</span>, then show us at your appointment to enjoy 10% off your first visit.</p>'+
          '<a class="btn solid" href="https://www.instagram.com/sorasoraldn/" target="_blank" rel="noopener">Follow on Instagram</a>'+
          '<p class="offer-terms">New customers only. One per person. Not combined with other offers. Show your follow before payment.</p>';
        document.body.appendChild(o);
        var close=function(){ o.classList.remove('show'); document.body.classList.remove('offer-open'); setTimeout(function(){o.remove()},500); };
        o.querySelector('.offer-x').addEventListener('click',close);
        o.querySelector('.btn').addEventListener('click',function(){ setTimeout(close,300); });
        document.addEventListener('keydown',function k(e){ if(e.key==='Escape'&&o.isConnected){ close(); document.removeEventListener('keydown',k);} });
        requestAnimationFrame(function(){ requestAnimationFrame(function(){ o.classList.add('show'); document.body.classList.add('offer-open'); }); });
      };
      var services=document.getElementById('services');
      var onScrollOffer=function(){
        var past = services ? services.getBoundingClientRect().bottom < window.innerHeight*0.5 : window.scrollY > window.innerHeight;
        if(past) showOffer();
      };
      window.addEventListener('scroll',onScrollOffer,{passive:true});
    }
  }catch(e){}

  // Light / dark mode
  const root = document.documentElement;
  const swapLogos = dark => document.querySelectorAll('img[src*="logo-mark"]').forEach(im => {
    if (im.closest('.newsletter') || im.closest('.m-card') || im.closest('.curtain')) return;
    im.src = im.getAttribute('src').replace(/logo-mark(-light)?\.png/, dark ? 'logo-mark-light.png' : 'logo-mark.png');
  });
  const applyTheme = (dark, animate) => {
    if (animate) { root.classList.add('theme-anim'); setTimeout(() => root.classList.remove('theme-anim'), 700); }
    if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
    swapLogos(dark);
    var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = dark ? '#17120f' : '#f5f2ea';
    document.querySelectorAll('.theme-btn').forEach(b => b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'));
  };
  // Phones: the header has room for the language switch, so the theme toggle moves into the menu
  var navLinks = document.querySelector('.links'), headTheme = document.querySelector('.nav-right .theme-btn');
  if (navLinks && headTheme) { var mt = headTheme.cloneNode(true); mt.classList.add('menu-theme'); navLinks.appendChild(mt); }
  applyTheme(root.dataset.theme === 'dark', false);
  document.querySelectorAll('.theme-btn').forEach(b => b.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    applyTheme(dark, true);
    try { localStorage.setItem('soraTheme', dark ? 'dark' : 'light'); } catch (e) {}
  }));

  // Hero: keep "Sora · そら · the sky" vertically centred between the top bar and the headline
  var heroEl = document.querySelector('.hero.lux'), heroEye = heroEl && heroEl.querySelector('.eyebrow'), heroH1 = heroEl && heroEl.querySelector('h1');
  if (heroEye && heroH1) {
    heroEye.style.position = 'relative';
    var placeEye = function(){
      heroEye.style.top = '0px';
      var top = heroEl.getBoundingClientRect().top;
      var fs = parseFloat(getComputedStyle(heroH1).fontSize), lh = parseFloat(getComputedStyle(heroH1).lineHeight) || fs * 1.1;
      var h1Top = heroH1.getBoundingClientRect().top + (lh - fs) / 2 + fs * 0.1; // top of the tallest letters
      var e = heroEye.getBoundingClientRect();
      var eyeTop = e.top - (parseFloat(getComputedStyle(heroEye).transform.split(',')[5]) || 0);
      var target = (top + h1Top) / 2 - e.height / 2;
      heroEye.style.top = Math.min(0, target - eyeTop) + 'px';
    };
    placeEye();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeEye);
    if ('ResizeObserver' in window) new ResizeObserver(placeEye).observe(heroH1);
    window.addEventListener('resize', placeEye);
  }

  // ---- Booking ----
  // Paste your PoS / online booking link between the quotes when it's ready, e.g.
  // var BOOKING_URL = 'https://www.fresha.com/book-now/sora-studio';
  // Every "Book" button on the site, and the floating Book now button, will then open it.
  // While it is empty, Book buttons go to the Visit page, where clients message us on Instagram.
  // When you add it, also change the Visit page (contact.html) "Message us" card back to "Book online".
  var BOOKING_URL = '';

  var bookLink = function(a){
    if (BOOKING_URL) { a.href = BOOKING_URL; a.target = '_blank'; a.rel = 'noopener'; }
    else if (a.getAttribute('href') === '#') { a.href = 'https://www.instagram.com/sorasoraldn/'; a.target = '_blank'; a.rel = 'noopener'; }
  };
  document.querySelectorAll('a[data-book]').forEach(bookLink);

  // Floating "Book now" button
  var onContact = /contact(\.html)?$/.test(location.pathname);
  if (BOOKING_URL || !onContact) {
    var fab = document.createElement('a');
    fab.className = 'book-fab';
    fab.href = 'contact.html';
    fab.setAttribute('data-book', '');
    fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg><span>Book now</span>';
    bookLink(fab);
    document.body.appendChild(fab);
    var showFab = function(){ fab.classList.toggle('show', window.scrollY > window.innerHeight * 0.45); };
    showFab();
    window.addEventListener('scroll', showFab, { passive: true });
  }

  // Gallery lightbox
  const lb = document.querySelector('.lightbox');
  const gItems = [...document.querySelectorAll('.g-open')];
  if (lb && gItems.length) {
    const lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption');
    let cur = 0, lastFocus = null, touchX = null;
    const show = i => {
      cur = (i + gItems.length) % gItems.length;
      const b = gItems[cur], im = b.querySelector('img');
      lbImg.src = b.dataset.full; lbImg.alt = im.alt;
      lbCap.textContent = b.parentElement.querySelector('figcaption').textContent;
    };
    const open = i => { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.classList.add('lb-open'); lb.querySelector('.lb-x').focus(); };
    const close = () => { lb.hidden = true; document.body.classList.remove('lb-open'); lbImg.src = ''; if (lastFocus) lastFocus.focus(); };
    gItems.forEach((b, i) => b.addEventListener('click', () => open(i)));
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', e => { e.stopPropagation(); show(cur - 1); });
    lb.querySelector('.lb-next').addEventListener('click', e => { e.stopPropagation(); show(cur + 1); });
    lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(cur - 1);
      else if (e.key === 'ArrowRight') show(cur + 1);
    });
    lb.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX; touchX = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    });
  }

  // Service menu tabs
  document.querySelectorAll('.tabs').forEach(function(tabs){
    var scope=tabs.parentElement;
    tabs.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(!b) return;
      tabs.querySelectorAll('button').forEach(function(x){x.classList.toggle('active',x===b)});
      scope.querySelectorAll('.panel').forEach(function(p){p.classList.toggle('active',p.dataset.p===b.dataset.t)});
    });
  });

  // Newsletter: saved to the mailing list (staff app → Reports → Website mailing list)
  var nl=document.getElementById('nl');
  if(nl) nl.onsubmit=function(e){
    e.preventDefault();
    var btn=nl.querySelector('button'), out=document.getElementById('thanks');
    if(btn.disabled) return;
    btn.disabled=true;
    fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
      email:nl.email.value, website:nl.website.value, lang:document.documentElement.dataset.lang||'en', page:location.pathname
    })}).then(function(r){
      if(r.ok){ nl.reset(); out.textContent='Thank you, you’re on the list.'; return; }
      return r.json().catch(function(){return {};}).then(function(j){
        out.textContent = r.status===400 ? 'Please enter a valid email address.' : r.status===429 ? 'Too many tries. Please try again later.' : 'Sorry, that didn’t work. Please try again.';
      });
    }).catch(function(){ out.textContent='Sorry, that didn’t work. Please try again.'; })
      .then(function(){ btn.disabled=false; });
  };

  // Mobile menu (full-screen)
  var menuBtn=document.querySelector('.menu-btn'), links=document.querySelector('.links');
  function setMenu(open){ if(!links) return; links.classList.toggle('open',open); document.body.classList.toggle('menu-open',open);
    if(menuBtn){menuBtn.setAttribute('aria-expanded',open?'true':'false');menuBtn.setAttribute('aria-label',open?'Close menu':'Open menu');} }
  if(menuBtn) menuBtn.addEventListener('click',function(){ setMenu(!links.classList.contains('open')); });
  document.querySelectorAll('.links a').forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') setMenu(false); });

  // Header shadow / shrink on scroll
  var header=document.querySelector('header');
  var onScroll=function(){ if(header) header.classList.toggle('scrolled', window.scrollY>40); };
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // Staggered reveal on scroll
  var groups=new Map();
  document.querySelectorAll('.reveal').forEach(function(el){
    var parent=el.parentElement, i=(groups.get(parent)||0);
    el.style.setProperty('--rd',Math.min(i*0.14,0.56)+'s'); groups.set(parent,i+1);
  });
  if('IntersectionObserver' in window){
    // Elements hidden with clip-path never report as visible, so watch their parent instead
    var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){(en.target._rv||[en.target]).forEach(function(el){el.classList.add('in')});io.unobserve(en.target)}})},{threshold:.12,rootMargin:'0px 0px -40px 0px'});
    document.querySelectorAll('.reveal').forEach(function(el){
      if(el.matches('.story-visual')){var p=el.parentElement;(p._rv=p._rv||[]).push(el);io.observe(p)}
      else io.observe(el);
    });
  } else document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in')});

  // ---- App: works offline once installed, and a "Get the app" button that installs it ----
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); });
  }
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) root.classList.add('is-app');
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); installEvt = e; });
  window.addEventListener('appinstalled', function(){ installEvt = null; document.querySelectorAll('.app-link').forEach(function(a){ a.closest('li') ? a.closest('li').remove() : a.remove(); }); });

  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  var shareIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17.5 10H16"/></svg>';
  var openSheet = function(){
    var steps = isIOS
      ? '<li><span>Tap the <b>Share</b> button in Safari</span>' + shareIcon + '</li><li><span>Choose <b>Add to Home Screen</b></span></li><li><span>Tap <b>Add</b></span></li>'
      : isAndroid
        ? '<li><span>Open your browser menu <b>⋮</b></span></li><li><span>Choose <b>Install app</b> or <b>Add to Home screen</b></span></li>'
        : '<li><span>Open this site on your phone</span></li><li><span>Add it to your home screen from the browser’s Share or ⋮ menu</span></li>';
    var o = document.createElement('div'); o.className = 'app-sheet'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'app-sheet-title');
    o.innerHTML = '<div class="app-box"><button class="app-x" aria-label="Close"></button>' +
      '<img class="app-icon" src="assets/app/icon-192.png" alt="" width="72" height="72">' +
      '<h3 id="app-sheet-title">Get the Sora Studio app</h3>' +
      '<p>Keep us on your home screen to see the menu, prices and opening hours in one tap.</p>' +
      '<ol>' + steps + '</ol></div>';
    document.body.appendChild(o);
    requestAnimationFrame(function(){ o.classList.add('show'); });
    var close = function(){ o.classList.remove('show'); setTimeout(function(){ o.remove(); }, 400); document.removeEventListener('keydown', esc); };
    var esc = function(e){ if (e.key === 'Escape') close(); };
    o.addEventListener('click', function(e){ if (e.target === o || e.target.closest('.app-x')) close(); });
    document.addEventListener('keydown', esc);
    o.querySelector('.app-x').focus();
  };
  var getApp = function(e){
    e.preventDefault();
    var lk = document.querySelector('.links'); if (lk && lk.classList.contains('open')) { var mb = document.querySelector('.menu-btn'); if (mb) mb.click(); }
    if (installEvt) { installEvt.prompt(); installEvt.userChoice.finally(function(){ installEvt = null; }); }
    else openSheet();
  };
  if (!standalone) {
    var appIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></svg>';
    var mobLinks = document.querySelector('.links');
    if (mobLinks) { var ma = document.createElement('a'); ma.href = '#app'; ma.className = 'app-link app-link-menu'; ma.innerHTML = appIcon + '<span>Get the app</span>'; mobLinks.appendChild(ma); ma.addEventListener('click', getApp); }
    document.querySelectorAll('.foot h4').forEach(function(h){
      if (h.textContent.trim() !== 'Contact') return;
      var ul = h.parentNode.querySelector('ul'); if (!ul) return;
      var li = document.createElement('li'); li.innerHTML = '<a href="#app" class="app-link">Get the app</a>'; ul.appendChild(li);
      li.firstChild.addEventListener('click', getApp);
    });
  }

  // Soft fade between pages
  document.addEventListener('click',function(e){
    var a=e.target.closest('a'); if(!a||reduce) return;
    var href=a.getAttribute('href')||'';
    if(a.target==='_blank'||e.metaKey||e.ctrlKey||e.shiftKey||href.charAt(0)==='#'||/^(https?:|mailto:|tel:)/.test(href)||href.indexOf('.html')<0) return;
    var samePage=href.split('#')[0]===location.pathname.split('/').pop();
    if(samePage) return;
    e.preventDefault(); document.body.classList.add('leaving');
    setTimeout(function(){location.href=href},320);
  });
  window.addEventListener('pageshow',function(e){ if(e.persisted) document.body.classList.remove('leaving'); });
})();

// Membership card: tap or click to turn it over (front: brand + tier, back: member number)
(function(){
  document.querySelectorAll('.card-stage').forEach(function(stage){
    var flip = stage.querySelector('.m-flip'); if (!flip) return;
    var x = 0, y = 0;
    stage.addEventListener('pointerdown', function(e){ x = e.clientX; y = e.clientY; });
    stage.addEventListener('click', function(e){
      if (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 10) return;
      flip.classList.toggle('flipped');
    });
  });
})();

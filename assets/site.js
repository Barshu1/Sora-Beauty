(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Intro curtain: Home page, once per browser session
  var isHome = /(^\/$|index\.html$|^\/index$)/.test(location.pathname) || location.pathname.endsWith('/');
  try{
    if(isHome && !reduce && !sessionStorage.getItem('soraIntro')){
      sessionStorage.setItem('soraIntro','1');
      var c=document.createElement('div'); c.className='curtain';
      c.innerHTML='<img src="assets/logo-mark-gold.png" alt="">';
      document.body.appendChild(c);
      setTimeout(function(){c.classList.add('up')},1200);
      setTimeout(function(){c.remove()},2400);
    }
  }catch(e){}

  // Service menu tabs
  document.querySelectorAll('.tabs').forEach(function(tabs){
    var scope=tabs.parentElement;
    tabs.addEventListener('click',function(e){
      var b=e.target.closest('button'); if(!b) return;
      tabs.querySelectorAll('button').forEach(function(x){x.classList.toggle('active',x===b)});
      scope.querySelectorAll('.panel').forEach(function(p){p.classList.toggle('active',p.dataset.p===b.dataset.t)});
    });
  });

  // Newsletter (demo only)
  var nl=document.getElementById('nl');
  if(nl) nl.onsubmit=function(e){
    e.preventDefault(); e.target.reset();
    document.getElementById('thanks').textContent='Thank you — you’re on the list.';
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
    var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{threshold:.12,rootMargin:'0px 0px -40px 0px'});
    document.querySelectorAll('.reveal').forEach(function(el){io.observe(el)});
  } else document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in')});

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

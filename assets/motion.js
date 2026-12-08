/* Sora — scroll motion powered by GSAP + ScrollTrigger (assets/vendor).
   Everything here is an enhancement: if GSAP fails to load, or the visitor prefers
   reduced motion, the site keeps its simple CSS animations. */
(function(){
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var root = document.documentElement;
  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function(){
    root.classList.add('has-gsap');

    // Thin gold scroll-progress line along the bottom of the header
    var header = document.querySelector('header');
    if (header) {
      var bar = document.createElement('div');
      bar.className = 'scroll-progress';
      header.appendChild(bar);
      gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
    }

    // Home hero: photo drifts slower than the page, text lifts and fades as you scroll away
    var hero = document.querySelector('.hero.lux');
    if (hero) {
      gsap.to('.hero-media', { yPercent: 18, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero-inner', { y: -80, opacity: 0.15, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero.lux .kanji', { yPercent: -40, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }

    // Large そら beside "Beauty that breathes" floats against the scroll
    gsap.utils.toArray('.intro-strip .jp').forEach(function(el){
      gsap.fromTo(el, { yPercent: 35 }, { yPercent: -35, ease: 'none',
        scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Membership black card turns towards you as it scrolls into view
    gsap.utils.toArray('.m-card').forEach(function(card){
      gsap.fromTo(card, { rotationY: -28, rotationX: 14, rotationZ: -3 },
        { rotationY: 6, rotationX: -4, rotationZ: 1, ease: 'none',
          scrollTrigger: { trigger: card.closest('section'), start: 'top 85%', end: 'bottom 30%', scrub: 0.6 } });
    });

    // Service marquee: endless loop that speeds up, and flips direction, with your scroll
    gsap.utils.toArray('.marquee .track').forEach(function(track){
      var loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 46, repeat: -1 });
      var dir = 1;
      ScrollTrigger.create({
        trigger: track.closest('.marquee'), start: 'top bottom', end: 'bottom top',
        onUpdate: function(self){
          if (self.direction !== dir) dir = self.direction;
          var boost = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 6);
          gsap.to(loop, { timeScale: dir * boost, duration: 0.25, overwrite: true });
          gsap.to(loop, { timeScale: dir, duration: 1.2, delay: 0.25, ease: 'power2.out' });
        }
      });
    });

    // Gallery: photos settle in with a soft stagger as each row arrives
    var items = gsap.utils.toArray('.g-item');
    if (items.length) {
      items.forEach(function(el){ el.classList.remove('reveal'); });
      gsap.set(items, { y: 60, opacity: 0 });
      ScrollTrigger.batch(items, { start: 'top 90%', once: true,
        onEnter: function(batch){ gsap.to(batch, { y: 0, opacity: 1, duration: 1.1, ease: 'power3.out', stagger: 0.12 }); } });
    }

    // Visit steps (About page) rise one after another
    var steps = gsap.utils.toArray('.visit .step, .steps > *');
    if (steps.length) {
      gsap.from(steps, { y: 40, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.15,
        scrollTrigger: { trigger: steps[0].parentNode, start: 'top 80%', once: true } });
    }


    // ---- Headings rise from behind a mask as they arrive ----
    gsap.utils.toArray('h1, h2').forEach(function(h){
      if (h.closest('.hero, .offer, .lightbox, .m-card')) return;
      gsap.fromTo(h, { clipPath: 'inset(0 0 100% 0)', y: 36 },
        { clipPath: 'inset(0 0 -20% 0)', y: 0, duration: 1.3, ease: 'power4.out',
          scrollTrigger: { trigger: h, start: 'top 90%', once: true },
          onComplete: function(){ gsap.set(h, { clearProps: 'clipPath,transform' }); } });
    });

    // ---- Price menus: rows ripple in on first view and every time a tab is switched ----
    var rippleRows = function(panel){
      var rows = panel.querySelectorAll('.svc, .svc-group > .eyebrow');
      gsap.fromTo(rows, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.055, overwrite: true });
    };
    gsap.utils.toArray('.panel.active').forEach(function(panel){
      gsap.set(panel.querySelectorAll('.svc, .svc-group > .eyebrow'), { opacity: 0 });
      ScrollTrigger.create({ trigger: panel, start: 'top 85%', once: true, onEnter: function(){ rippleRows(panel); } });
    });
    document.addEventListener('click', function(e){
      var b = e.target.closest('.tabs button'); if (!b) return;
      var scope = b.closest('.menu-section') || document;
      var panel = scope.querySelector('.panel[data-p="' + b.dataset.t + '"]');
      if (panel) rippleRows(panel);
    });

    // ---- Membership perks slide in one by one ----
    gsap.utils.toArray('.perks').forEach(function(list){
      gsap.from(list.children, { x: -30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12,
        scrollTrigger: { trigger: list, start: 'top 85%', once: true } });
    });

    // ---- Footer columns settle in ----
    gsap.utils.toArray('.foot').forEach(function(f){
      gsap.from(f.children, { y: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1,
        scrollTrigger: { trigger: f, start: 'top 95%', once: true } });
    });

    // Recalculate after fonts and images settle, and when the language changes layout
    window.addEventListener('load', function(){ ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ ScrollTrigger.refresh(); });

    return function(){ root.classList.remove('has-gsap'); };
  });

  // ---- Mouse-only touches (desktop / laptop with a precise pointer) ----
  mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', function(){
    root.classList.add('has-pointer-fx');

    // Custom cursor: a slim gold ring that trails the pointer and grows over anything clickable
    var ring = document.createElement('div'); ring.className = 'cursor-ring'; ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span></span>';
    var dot = document.createElement('div'); dot.className = 'cursor-dot'; dot.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring); document.body.appendChild(dot);
    gsap.set([ring, dot], { xPercent: -50, yPercent: -50, opacity: 0 });
    var rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    var dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    var label = ring.querySelector('span');
    var onMove = function(e){
      rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY);
      gsap.to([ring, dot], { opacity: 1, duration: 0.3, overwrite: 'auto' });
      var t = e.target.closest ? e.target : null;
      var view = t && t.closest('.g-open');
      var hot = t && t.closest('a, button, input, .tabs button, label');
      ring.classList.toggle('is-view', !!view);
      ring.classList.toggle('is-hot', !!hot && !view);
      label.textContent = view ? (root.dataset.lang === 'zh' ? '查看' : root.dataset.lang === 'ja' ? '見る' : 'View') : '';
    };
    var onLeave = function(){ gsap.to([ring, dot], { opacity: 0, duration: 0.3 }); };
    window.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);

    // Magnetic buttons: they lean gently towards the pointer
    var mags = gsap.utils.toArray('.btn');
    var magOff = [];
    mags.forEach(function(el){
      var mx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), my = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      var move = function(e){ var r = el.getBoundingClientRect(); mx(gsap.utils.clamp(-10, 10, (e.clientX - r.left - r.width / 2) * 0.12)); my(gsap.utils.clamp(-6, 6, (e.clientY - r.top - r.height / 2) * 0.2)); };
      var out = function(){ mx(0); my(0); };
      el.addEventListener('mousemove', move); el.addEventListener('mouseleave', out);
      magOff.push(function(){ el.removeEventListener('mousemove', move); el.removeEventListener('mouseleave', out); gsap.set(el, { clearProps: 'transform' }); });
    });

    // Service cards on the Home page tilt in 3D under the pointer
    gsap.utils.toArray('.pillar').forEach(function(card){
      var rX = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' }), rY = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' });
      card.addEventListener('mouseenter', function(){ card.classList.add('gs-tilt'); gsap.set(card, { transformPerspective: 900 }); gsap.to(card, { y: -10, duration: 0.6, ease: 'power3.out' }); });
      card.addEventListener('mousemove', function(e){ var r = card.getBoundingClientRect(); rY(((e.clientX - r.left) / r.width - 0.5) * 9); rX(-((e.clientY - r.top) / r.height - 0.5) * 7); });
      card.addEventListener('mouseleave', function(){ rX(0); rY(0); gsap.to(card, { y: 0, duration: 0.7, ease: 'power3.out' }); });
    });

    // Home hero: photo and the vertical そら shift slightly with the mouse for depth
    var hero = document.querySelector('.hero.lux');
    if (hero) {
      var hx = gsap.quickTo('.hero-media', 'x', { duration: 1.2, ease: 'power3' });
      var kx = gsap.quickTo('.hero.lux .kanji', 'x', { duration: 1.2, ease: 'power3' });
      hero.addEventListener('mousemove', function(e){ var p = e.clientX / window.innerWidth - 0.5; hx(p * -24); kx(p * 40); });
    }

    return function(){
      root.classList.remove('has-pointer-fx');
      window.removeEventListener('mousemove', onMove); document.removeEventListener('mouseleave', onLeave);
      ring.remove(); dot.remove(); magOff.forEach(function(f){ f(); });
    };
  });

  // ---- Membership black card: follows the cursor on hover; on phones it follows your finger
  //      and wobbles back into place when you let go (tap it for a little jiggle) ----
  mm.add('(prefers-reduced-motion: no-preference)', function(){
    var cleanups = [];
    gsap.utils.toArray('.card-stage').forEach(function(stage){
      var card = stage.querySelector('.m-card'); if (!card) return;
      var tilt = document.createElement('div'); tilt.className = 'm-tilt';
      card.parentNode.insertBefore(tilt, card); tilt.appendChild(card);
      var glare = document.createElement('div'); glare.className = 'm-glare'; card.appendChild(glare);
      stage.classList.add('is-interactive');

      var active = false, startX = 0, startY = 0, moved = 0;
      var aim = function(e){
        var r = tilt.getBoundingClientRect();
        var px = gsap.utils.clamp(-0.5, 0.5, (e.clientX - r.left) / r.width - 0.5);
        var py = gsap.utils.clamp(-0.5, 0.5, (e.clientY - r.top) / r.height - 0.5);
        gsap.to(tilt, { rotationY: px * 34, rotationX: -py * 26, scale: 1.04, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
        gsap.to(glare, { opacity: 1, '--gx': (px + 0.5) * 100 + '%', '--gy': (py + 0.5) * 100 + '%', duration: 0.4, overwrite: 'auto' });
      };
      var settle = function(){
        active = false;
        gsap.to(tilt, { rotationY: 0, rotationX: 0, scale: 1, duration: 1.6, ease: 'elastic.out(1, 0.3)', overwrite: 'auto' });
        gsap.to(glare, { opacity: 0, duration: 0.6, overwrite: 'auto' });
      };
      var jiggle = function(){
        (gsap.killTweensOf(tilt), gsap.timeline())
          .to(tilt, { rotationZ: -6, rotationY: 14, scale: 1.05, duration: 0.12, ease: 'power2.out' })
          .to(tilt, { rotationZ: 0, rotationY: 0, scale: 1, duration: 1.4, ease: 'elastic.out(1.1, 0.25)' });
      };

      var onMove = function(e){
        if (e.pointerType === 'mouse' || active) {
          if (e.pointerType !== 'mouse') moved = Math.max(moved, Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY));
          aim(e);
        }
      };
      var onDown = function(e){
        if (e.pointerType === 'mouse') return;
        active = true; moved = 0; startX = e.clientX; startY = e.clientY;
        aim(e);
      };
      var onUp = function(e){
        if (e.pointerType === 'mouse') return;
        if (active && moved < 8) { active = false; gsap.to(glare, { opacity: 0, duration: 0.6 }); jiggle(); }
        else settle();
      };
      var onLeave = function(e){ if (e.pointerType === 'mouse') settle(); };

      stage.addEventListener('pointermove', onMove);
      stage.addEventListener('pointerdown', onDown);
      stage.addEventListener('pointerup', onUp);
      stage.addEventListener('pointercancel', settle);
      stage.addEventListener('pointerleave', onLeave);
      stage.addEventListener('click', function(e){ if (e.detail && e.pointerType === 'mouse') jiggle(); });

      cleanups.push(function(){
        stage.classList.remove('is-interactive');
        gsap.killTweensOf([tilt, glare]);
        glare.remove(); tilt.parentNode.insertBefore(card, tilt); tilt.remove();
      });
    });
    return function(){ cleanups.forEach(function(f){ f(); }); };
  });
})();

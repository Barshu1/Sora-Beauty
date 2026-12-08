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

    // Recalculate after fonts and images settle, and when the language changes layout
    window.addEventListener('load', function(){ ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ ScrollTrigger.refresh(); });

    return function(){ root.classList.remove('has-gsap'); };
  });
})();

/* Sora Studio — offline support for the installed app.
   Pages: network first (so changes show straight away), falling back to the saved copy offline.
   Images, styles, scripts and fonts: served from the saved copy and refreshed in the background.
   Bump VERSION to clear old saved copies. */
var VERSION = 'sora-v19';
var CORE = [
  '/', '/nails', '/hair', '/facial', '/lashes', '/membership', '/about', '/contact',
  '/assets/style.css', '/assets/site.js', '/assets/i18n.js', '/assets/motion.js',
  '/assets/vendor/gsap.min.js', '/assets/vendor/ScrollTrigger.min.js',
  '/assets/logo-mark.png', '/assets/logo-mark-light.png', '/assets/favicon.png',
  '/assets/app/icon-192.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){ return c.addAll(CORE); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== VERSION; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

var cleanPath = function(url){
  var p = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  return p || '/';
};

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;   // maps, Instagram etc. go straight to the network
  if (sameOrigin && /^\/(api|staff)(\/|$)/.test(url.pathname)) return;   // staff till and its data are never saved offline

  if (req.mode === 'navigate') {
    var key = cleanPath(url);
    e.respondWith(fetch(req).then(function(res){
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function(c){ c.put(key, copy); }); }
      return res;
    }).catch(function(){
      return caches.match(key).then(function(r){ return r || caches.match('/'); });
    }));
    return;
  }

  e.respondWith(caches.match(req).then(function(cached){
    var fresh = fetch(req).then(function(res){
      if (res.ok || res.type === 'opaque') { var copy = res.clone(); caches.open(VERSION).then(function(c){ c.put(req, copy); }); }
      return res;
    }).catch(function(){ return cached; });
    return cached || fresh;
  }));
});

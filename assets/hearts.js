/* Hearts: one small, reusable heart with a count, for posts and projects.
   Counts are kept by Abacus (https://abacus.jasoncameron.dev), a free counter API, one counter per key.

   Markup:
     <button type="button" class="heart" data-heart-key="KEY">…svg…<span class="heart-n"></span></button>
       Clicking adds 1, shown instantly. On a post page the key can be left out: it's the post's slug.
   Only clicking a heart adds to its count. Opening a page or clicking a link adds nothing.

   Keys: a post's slug (e.g. developers-on-tiktok), or project-<name> (e.g. project-calendancer).
   Only the live site counts: anywhere else the numbers stay in this tab, so testing doesn't change them. */
(function () {
  var LIVE = location.hostname === 'rahul-sahu.github.io';
  var BASE = 'https://abacus.jasoncameron.dev/';
  var NS = 'rahul-sahu.github.io/';
  var pageSlug = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var counts = window.__heartCounts = window.__heartCounts || {};

  // Last numbers this browser saw, so returning visitors see counts at once while fresh ones load.
  var CACHE = 'hearts-v1';
  var cached = {};
  try { cached = JSON.parse(localStorage.getItem(CACHE)) || {}; } catch (e) {}
  function save(key) {
    if (!LIVE) return;
    try { cached[key] = counts[key]; localStorage.setItem(CACHE, JSON.stringify(cached)); } catch (e) {}
  }

  function clean(k) { return String(k || '').replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 64); }
  function keyOf(el) { return clean(el.getAttribute('data-heart-key') || pageSlug); }
  function url(action, key) { return BASE + action + '/' + NS + encodeURIComponent(key); }

  // fade: true when a loaded number first appears (clicks update instantly, without a fade).
  function show(key, fade) {
    var n = counts[key];
    document.querySelectorAll('.heart').forEach(function (b) {
      if (keyOf(b) !== key) return;
      var c = b.querySelector('.heart-n');
      if (!c) return;
      var text = n ? n.toLocaleString('en-US') : '';
      if (fade && !c.textContent && text) {
        c.classList.remove('fade-in');
        void c.offsetWidth; // restart the animation
        c.classList.add('fade-in');
      }
      c.textContent = text;
      b.setAttribute('aria-label', n ? 'Send a heart (' + n + ' so far)' : 'Send a heart');
    });
  }

  // Send one +1. Requests go one at a time per key, so fast clicking never loses a heart.
  var queues = {};
  function add(key) {
    counts[key] = (counts[key] || 0) + 1;
    show(key);
    save(key);
    if (!LIVE) return;
    var q = queues[key] = queues[key] || { waiting: 0, busy: false };
    q.waiting++;
    (function drain() {
      if (q.busy || !q.waiting) return;
      q.busy = true;
      q.waiting--;
      fetch(url('hit', key), { cache: 'no-store', keepalive: true })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (d) {
          q.busy = false;
          var v = d && typeof d.value === 'number' ? d.value + q.waiting : null;
          if (v != null && v > (counts[key] || 0)) { counts[key] = v; show(key); save(key); }
          drain();
        });
    })();
  }

  function pop(b) {
    b.classList.remove('pop');
    void b.offsetWidth; // restart the animation
    b.classList.add('pop');
  }

  // One listener for the whole page: a click on any heart adds 1 to its key.
  if (!window.__heartsBound) {
    window.__heartsBound = true;
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.heart');
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      add(keyOf(t));
      pop(t);
    }, true);
  }

  // Load the current count for every key on the page (reading doesn't add anything).
  var keys = {};
  document.querySelectorAll('.heart').forEach(function (b) { keys[keyOf(b)] = 1; });
  Object.keys(keys).forEach(function (key) {
    if (counts[key] == null && LIVE && typeof cached[key] === 'number') counts[key] = cached[key];
    show(key);
    if (!LIVE) return;
    fetch(url('get', key), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : { value: 0 }; })
      .catch(function () { return null; })
      .then(function (d) {
        if (!d || typeof d.value !== 'number') return;
        var q = queues[key];
        // The server's number wins, unless clicks from this page are still on their way.
        if (!(q && (q.busy || q.waiting)) || d.value > (counts[key] || 0)) { counts[key] = d.value; show(key, true); save(key); }
      });
  });
})();

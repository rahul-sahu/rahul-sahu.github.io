/* Hearts: one small, reusable heart with a count, for posts and projects.
   Counts are kept by Abacus (https://abacus.jasoncameron.dev), a free counter API, one counter per key.

   Markup:
     <button type="button" class="heart" data-heart-key="KEY">…svg…<span class="heart-n"></span></button>
       Clicking adds 1, shown instantly. On a post page the key can be left out: it's the post's slug.
     <a href="…" data-heart-for="KEY">…</a>
       A link to a post or project (a "descriptor"). Clicking it adds 1 to that key.
   Opening a page adds nothing.

   Keys: a post's slug (e.g. developers-on-tiktok), or project-<name> (e.g. project-calendancer).
   Only the live site counts: anywhere else the numbers stay in this tab, so testing doesn't change them. */
(function () {
  var LIVE = location.hostname === 'rahul-sahu.github.io';
  var BASE = 'https://abacus.jasoncameron.dev/';
  var NS = 'rahul-sahu.github.io/';
  var pageSlug = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var counts = window.__heartCounts = window.__heartCounts || {};

  function clean(k) { return String(k || '').replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 64); }
  function keyOf(el) { return clean(el.getAttribute('data-heart-key') || el.getAttribute('data-heart-for') || pageSlug); }
  function url(action, key) { return BASE + action + '/' + NS + encodeURIComponent(key); }

  function show(key) {
    var n = counts[key];
    document.querySelectorAll('.heart').forEach(function (b) {
      if (keyOf(b) !== key) return;
      var c = b.querySelector('.heart-n');
      if (c) c.textContent = n ? n.toLocaleString('en-US') : '';
      b.setAttribute('aria-label', n ? 'Send a heart (' + n + ' so far)' : 'Send a heart');
    });
  }

  // Send one +1. Requests go one at a time per key, so fast clicking never loses a heart.
  var queues = {};
  function add(key) {
    counts[key] = (counts[key] || 0) + 1;
    show(key);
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
          if (v != null && v > (counts[key] || 0)) { counts[key] = v; show(key); }
          drain();
        });
    })();
  }

  function pop(b) {
    b.classList.remove('pop');
    void b.offsetWidth; // restart the animation
    b.classList.add('pop');
  }

  // One listener for the whole page: heart clicks and descriptor clicks.
  if (!window.__heartsBound) {
    window.__heartsBound = true;
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.heart, [data-heart-for]');
      if (!t) return;
      if (t.classList.contains('heart')) {
        e.preventDefault();
        e.stopPropagation();
        add(keyOf(t));
        pop(t);
      } else {
        add(keyOf(t));
      }
    }, true);
  }

  // Load the current count for every key on the page (reading doesn't add anything).
  var keys = {};
  document.querySelectorAll('.heart').forEach(function (b) { keys[keyOf(b)] = 1; });
  Object.keys(keys).forEach(function (key) {
    if (counts[key] != null || !LIVE) { show(key); return; }
    fetch(url('get', key), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : { value: 0 }; })
      .catch(function () { return null; })
      .then(function (d) {
        if (d && typeof d.value === 'number' && d.value > (counts[key] || 0)) counts[key] = d.value;
        show(key);
      });
  });
})();

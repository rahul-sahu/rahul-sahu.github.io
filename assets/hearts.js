/* Hearts on blog posts.
   One shared count per post, kept by Abacus (https://abacus.jasoncameron.dev), a free counter API.
   Opening a post adds 1, and every click adds 1 (people can click as many times as they like).
   Only the live site counts: on localhost or a preview the count stays in this tab, so testing
   doesn't change the real numbers. */
(function () {
  var buttons = document.querySelectorAll('.heart');
  if (!buttons.length) return;

  var LIVE = location.hostname === 'rahul-sahu.github.io';
  var API = 'https://abacus.jasoncameron.dev/hit/rahul-sahu.github.io/';
  var slug = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var key = slug.replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 64);
  var count = null;   // last number shown
  var queue = 0;      // clicks waiting to be sent
  var sending = false;

  function show(n) {
    count = n;
    buttons.forEach(function (b) {
      var c = b.querySelector('.heart-n');
      if (c) c.textContent = n == null ? '' : n.toLocaleString('en-US');
      b.setAttribute('aria-label', n == null ? 'Send a heart' : 'Send a heart (' + n + ' so far)');
    });
  }

  function hit() {
    if (!LIVE || !key) return Promise.resolve(null);
    return fetch(API + encodeURIComponent(key), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { return d && typeof d.value === 'number' ? d.value : null; })
      .catch(function () { return null; });
  }

  // Send queued clicks one at a time, so fast clicking never loses a heart.
  function drain() {
    if (sending || !queue) return;
    sending = true;
    queue--;
    hit().then(function (v) {
      sending = false;
      // Trust the server only if it's ahead of what we've already shown.
      if (v != null && (count == null || v + queue > count)) show(v + queue);
      drain();
    });
  }

  function pop(b) {
    b.classList.remove('pop');
    void b.offsetWidth; // restart the animation
    b.classList.add('pop');
    var f = document.createElement('span');
    f.className = 'heart-float';
    f.textContent = '+1';
    b.appendChild(f);
    setTimeout(function () { f.remove(); }, 800);
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      show((count || 0) + 1);
      buttons.forEach(function (x) { x.classList.add('given'); });
      pop(b);
      queue++;
      drain();
    });
  });

  // Opening the post counts as one heart.
  show(null);
  hit().then(function (v) { show(v != null ? v + queue : (count || 0) + 1); });
})();

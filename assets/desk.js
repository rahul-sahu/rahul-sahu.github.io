/* The illustrated desk: pop-ups, and tap-to-preview on touch screens. */
(function () {
  if (!window.matchMedia || !matchMedia('(hover: none)').matches) return;
  var hint = document.querySelector('.hint');
  if (hint) Array.prototype.forEach.call(hint.childNodes, function (n) { if (n.nodeType === 3 && n.nodeValue.trim()) n.nodeValue = 'psst… tap things on my desk'; });
  var current = null;
  function clear() {
    document.querySelectorAll('.on').forEach(function (n) { n.classList.remove('on'); });
    document.querySelectorAll('.lab').forEach(function (l) { l.style.translate = ''; });
    current = null;
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('dialog')) return;
    var stamp = e.target.closest('.h-lived .lift');
    var el = stamp || e.target.closest('.hit:not(.h-lived)');
    if (!el) { clear(); return; }
    var opens = stamp || el.matches('a, button');
    if (el === current && opens) { clear(); return; }
    e.preventDefault();
    e.stopImmediatePropagation();
    var again = el === current;
    clear();
    if (again) return;
    el.classList.add('on');
    if (stamp) stamp.closest('.h-lived').classList.add('on');
    current = el;
    var lab = (stamp ? stamp.closest('.h-lived') : el).querySelector('.lab');
    if (lab) {
      var r = lab.getBoundingClientRect(), vw = document.documentElement.clientWidth, dx = 0;
      if (r.left < 8) dx = 8 - r.left; else if (r.right > vw - 8) dx = vw - 8 - r.right;
      lab.style.translate = dx ? dx + 'px 0' : '';
    }
  }, true);
})();
document.querySelectorAll('[data-open]').forEach(function (b) {
  b.addEventListener('click', function () {
    var d = document.getElementById('panel-' + b.dataset.open);
    if (d && d.showModal) d.showModal();
  });
});
document.querySelectorAll('dialog').forEach(function (d) {
  d.addEventListener('click', function (e) {
    var r = d.getBoundingClientRect();
    var outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (outside || e.target.closest('[data-close]')) d.close();
  });
});

/* Chess puzzle that flips up from the desk.
   Click the chessboard on the desk: the other things on the desk slide away and the board flips up
   to face you. Find the knight's best move (...Nd2+, a royal fork). "Back to desk" flips it back down.
   Only transform and opacity are animated, so it stays smooth. */
(function () {
  if (window.__chessPuzzle) return;
  window.__chessPuzzle = true;

  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FILES = 'abcdefgh';
  // Black to move, shown from Black's side. Checked with a search four moves deep: ...Nd2+ is the only
  // winning knight move. The d3 pawn matters: it blocks the h7 bishop, otherwise every knight move
  // would be a discovered check.
  var START = { b8: 'bK', e4: 'bN', h7: 'bB', c7: 'bP', b7: 'bP', a7: 'bP',
                b1: 'wK', f3: 'wQ', c4: 'wR', c1: 'wR', h2: 'wP', d3: 'wP', c3: 'wP', b2: 'wP', a2: 'wP' };
  var ME = 'b', THEM = 'w', FLIP = true; // FLIP: Black's side of the board at the bottom
  var KNIGHT_FROM = 'e4', ANSWER = 'd2', FORKED = ['b1', 'f3', 'c4'];
  var WRONG = {
    c3: 'Nxc3+ grabs a pawn with check, but the b2 pawn takes the knight.',
    g5: 'That attacks the queen, but she simply steps away.',
    d6: 'That attacks the rook, but it simply moves.',
    c5: 'The rook on c4 just takes the knight.',
    f2: 'The queen just takes the knight.', g3: 'The queen just takes the knight.', f6: 'The queen just takes the knight.'
  };
  var HINT = 'Hint: look for a move that gives check.';

  /* ---------- Pieces: the "Fantasy" set by Maurizio Monge (MIT licence, see assets/pieces/LICENSE.txt) ---------- */
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/chess\.js(\?.*)?$/, '');
  function pieceSrc(code) { return BASE + 'pieces/' + code + '.svg'; }
  function piece(code) { return '<img src="' + pieceSrc(code) + '" alt="" draggable="false" decoding="async">'; }
  // Fetch the pieces early (when someone hovers or focuses the board), so they're ready when it lands.
  var preloaded = false;
  function preload() {
    if (preloaded) return; preloaded = true;
    ['bK', 'bN', 'bB', 'bP', 'wK', 'wQ', 'wR', 'wP'].forEach(function (c) { var i = new Image(); i.src = pieceSrc(c); });
  }
  var NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };

  /* ---------- Board helpers ---------- */
  function fr(sq) { return [FILES.indexOf(sq[0]), +sq[1]]; }
  function sqName(f, r) { return FILES[f] + r; }
  // Column and row of a square on screen (0-7 from the left and from the top).
  function cell(sq) { var p = fr(sq); return FLIP ? [7 - p[0], p[1] - 1] : [p[0], 8 - p[1]]; }
  function place(el, sq) { var c = cell(sq); el.style.left = (c[0] * 12.5) + '%'; el.style.top = (c[1] * 12.5) + '%'; }
  function center(sq) { var c = cell(sq); return [c[0] * 12.5 + 6.25, c[1] * 12.5 + 6.25]; }
  function knightTargets(from, pos) {
    var p = fr(from), out = [];
    [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]].forEach(function (d) {
      var f = p[0] + d[0], r = p[1] + d[1];
      if (f < 0 || f > 7 || r < 1 || r > 8) return;
      var s = sqName(f, r);
      if (!pos[s] || pos[s][0] === THEM) out.push(s);
    });
    return out;
  }
  function squaresSvg() {
    var s = '<svg class="cz-sq" viewBox="0 0 800 800" aria-hidden="true">';
    for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++)
      s += '<rect x="' + f * 100 + '" y="' + r * 100 + '" width="100" height="100" fill="' + ((r + f) % 2 ? '#C9A27A' : '#F5EBD7') + '"/>';
    for (var i = 0; i < 8; i++) {
      s += '<text x="' + (i * 100 + 92) + '" y="792" text-anchor="end" font-family="Inter,sans-serif" font-weight="600" font-size="17" fill="' + (i % 2 ? '#8B6B4C' : '#A07C58') + '">' + FILES[FLIP ? 7 - i : i] + '</text>';
      s += '<text x="7" y="' + (i * 100 + 22) + '" font-family="Inter,sans-serif" font-weight="600" font-size="17" fill="' + (i % 2 ? '#A07C58' : '#8B6B4C') + '">' + (FLIP ? i + 1 : 8 - i) + '</text>';
    }
    return s + '</svg>';
  }

  /* ---------- Build the overlay (once per page) ---------- */
  var ui = null;
  function build() {
    if (ui && document.body.contains(ui.root)) return ui;
    var root = document.createElement('div');
    root.className = 'cz';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'cz-t');
    root.innerHTML =
      '<div class="cz-bg"></div>' +
      '<button type="button" class="cz-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 L8 12 L15 19"/></svg>Back to desk</button>' +
      '<div class="cz-stage">' +
        '<div class="cz-head"><h2 id="cz-t"></h2><p class="cz-msg" aria-live="polite"></p></div>' +
        '<div class="cz-board"><div class="cz-grid" role="group" aria-label="Chess puzzle board">' + squaresSvg() +
          '<p class="cz-sr">Black: king b8, knight e4, bishop h7, pawns a7, b7, c7. White: king b1, queen f3, rooks c4 and c1, pawns a2, b2, c3, d3, h2. Black to move.</p>' +
          '<svg class="cz-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>' +
        '</div></div>' +
        '<div class="cz-foot"><button type="button" class="cz-btn pri cz-play" hidden>Play it out</button><button type="button" class="cz-btn cz-reset" hidden>Try again</button></div>' +
        '<p class="cz-credit">Pieces: \u201cFantasy\u201d set by Maurizio Monge</p>' +
      '</div>';
    document.body.appendChild(root);
    ui = {
      root: root, bg: root.querySelector('.cz-bg'), back: root.querySelector('.cz-back'),
      head: root.querySelector('.cz-head'), credit: root.querySelector('.cz-credit'), title: root.querySelector('#cz-t'), msg: root.querySelector('.cz-msg'),
      board: root.querySelector('.cz-board'), grid: root.querySelector('.cz-grid'), lines: root.querySelector('.cz-lines'),
      foot: root.querySelector('.cz-foot'), play: root.querySelector('.cz-play'), reset: root.querySelector('.cz-reset')
    };
    ui.back.addEventListener('click', function () { requestClose(); });
    ui.reset.addEventListener('click', function () { resetPuzzle(true); });
    ui.play.addEventListener('click', playItOut);
    root.addEventListener('keydown', onKey);
    ui.grid.addEventListener('pointerdown', onPointerDown);
    ui.grid.addEventListener('click', onGridClick);
    return ui;
  }

  /* ---------- Puzzle state ---------- */
  var pos, els, selected, busy, wrongCount, solved;
  function say(title, msg) { ui.title.textContent = title; ui.msg.textContent = msg; }
  function clearDots() { ui.grid.querySelectorAll('.cz-dot').forEach(function (d) { d.remove(); }); }
  function resetPuzzle(animate) {
    ui.grid.querySelectorAll('.cz-p, .cz-dot').forEach(function (n) { n.remove(); });
    ui.lines.innerHTML = '';
    pos = {}; els = {}; selected = false; busy = false; wrongCount = 0; solved = false;
    Object.keys(START).forEach(function (sq) {
      var code = START[sq], isKnight = code === ME + 'N';
      var el = document.createElement(isKnight ? 'button' : 'div');
      el.className = 'cz-p';
      if (isKnight) { el.type = 'button'; el.setAttribute('aria-label', 'Black knight on e4. Select to move.'); }
      el.innerHTML = piece(code);
      el.dataset.code = code;
      place(el, sq);
      ui.grid.appendChild(el);
      pos[sq] = code; els[sq] = el;
    });
    say('Black to move', 'Find the best move for the knight.');
    ui.play.hidden = true; ui.reset.hidden = true;
    if (animate && !REDUCE) popPieces(0);
    if (animate) els[KNIGHT_FROM].focus({ preventScroll: true });
  }
  function popPieces(delay) {
    var list = Object.keys(els).map(function (k) { return els[k]; });
    // Bottom rows first, so the pieces seem to settle onto the board.
    list.sort(function (a, b) { return parseFloat(b.style.top) - parseFloat(a.style.top); });
    return Promise.all(list.map(function (el, i) {
      return el.animate([{ opacity: 0, transform: 'translateY(-14%) scale(.82)' }, { opacity: 1, transform: 'none' }],
        { duration: 300, delay: delay + i * 22, easing: 'cubic-bezier(.2,.8,.3,1.15)', fill: 'backwards' }).finished;
    }));
  }

  function select(on) {
    selected = on;
    var k = els[KNIGHT_FROM];
    clearDots();
    if (!k) return;
    k.classList.toggle('is-sel', on);
    if (!on) return;
    if (wrongCount) say('Black to move', wrongCount >= 2 ? HINT : 'Find the best move for the knight.');
    knightTargets(KNIGHT_FROM, pos).forEach(function (sq) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'cz-dot'; d.dataset.sq = sq;
      d.setAttribute('aria-label', 'Move knight to ' + sq + (pos[sq] ? ', capturing the ' + NAMES[pos[sq][1]] : ''));
      place(d, sq);
      ui.grid.appendChild(d);
      if (!REDUCE) d.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
    });
  }

  // Slide a piece from one square to another. Resolves when it lands.
  function slide(el, from, to, ms) {
    var a = cell(from), b = cell(to);
    place(el, to);
    if (REDUCE) return Promise.resolve();
    var dx = (a[0] - b[0]) * 100, dy = (a[1] - b[1]) * 100;
    return el.animate([{ transform: 'translate(' + dx + '%,' + dy + '%)' }, { transform: 'none' }],
      { duration: ms || 280, easing: 'cubic-bezier(.3,.7,.2,1)' }).finished;
  }

  function tryMove(to, fromDrag) {
    if (busy || solved) return;
    var k = els[KNIGHT_FROM];
    select(false);
    busy = true;
    var land = fromDrag ? (place(k, to), Promise.resolve()) : slide(k, KNIGHT_FROM, to);
    var victim = pos[to] ? els[to] : null;
    land.then(function () {
      if (to === ANSWER) return solve(k);
      if (victim) victim.animate([{ opacity: 1 }, { opacity: .2 }], { duration: 150, fill: 'forwards' });
      wrongCount++;
      say('Not quite', (WRONG[to] || 'That doesn’t attack anything useful.') + (wrongCount >= 2 ? ' ' + HINT : ''));
      setTimeout(function () {
        if (victim) victim.getAnimations().forEach(function (an) { an.reverse(); });
        slide(k, to, KNIGHT_FROM, 320).then(function () {
          if (victim) victim.getAnimations().forEach(function (an) { an.cancel(); });
          busy = false; k.focus({ preventScroll: true });
        });
      }, 900);
    });
  }

  function solve(k) {
    solved = true; busy = false;
    delete els[KNIGHT_FROM]; els[ANSWER] = k; pos[ANSWER] = ME + 'N'; delete pos[KNIGHT_FROM];
    k.setAttribute('aria-label', 'Black knight on d2');
    k.disabled = true; k.style.cursor = 'default';
    els.b1.classList.add('is-check');
    say('…Nd2+! A royal fork', 'Check, and the knight hits the king, queen and rook at once. The king has to move, so the queen is lost.');
    var a = center(ANSWER), cx = a[0], cy = a[1];
    FORKED.forEach(function (sq, i) {
      var b = center(sq);
      var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      ln.setAttribute('x1', cx); ln.setAttribute('y1', cy);
      ln.setAttribute('x2', b[0]); ln.setAttribute('y2', b[1]);
      ln.setAttribute('pathLength', '1');
      ln.style.strokeDasharray = '1'; ln.style.strokeDashoffset = REDUCE ? '0' : '1';
      ui.lines.appendChild(ln);
      setTimeout(function () {
        if (!REDUCE) ln.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
        els[sq].classList.add('is-hit');
      }, REDUCE ? 0 : 140 + i * 150);
    });
    ui.play.hidden = false; ui.reset.hidden = false;
    ui.play.focus({ preventScroll: true });
  }

  function playItOut() {
    if (busy) return;
    busy = true; ui.play.hidden = true;
    ui.lines.innerHTML = '';
    FORKED.forEach(function (sq) { els[sq].classList.remove('is-hit'); });
    var king = els.b1, knight = els[ANSWER], queen = els.f3;
    king.classList.remove('is-check');
    say('2. Ka1', 'The king steps out of check…');
    slide(king, 'b1', 'a1', 360).then(function () {
      return new Promise(function (r) { setTimeout(r, 420); });
    }).then(function () {
      say('2… Nxf3', '…and the knight takes the queen. Black is winning.');
      if (!REDUCE) queen.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 260, delay: 160, fill: 'forwards', easing: 'ease-in' });
      else queen.style.opacity = 0;
      return slide(knight, ANSWER, 'f3', 380);
    }).then(function () {
      queen.remove();
      busy = false;
      ui.reset.focus({ preventScroll: true });
    });
  }

  /* ---------- Clicks, taps and dragging on the board ---------- */
  function sqAt(x, y) {
    var r = ui.grid.getBoundingClientRect();
    var col = Math.floor((x - r.left) / r.width * 8), row = Math.floor((y - r.top) / r.height * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    return FLIP ? sqName(7 - col, row + 1) : sqName(col, 8 - row);
  }
  var suppressClick = false;
  function onGridClick(e) {
    if (suppressClick) { suppressClick = false; return; }
    if (busy || solved || state !== 'open') return;
    var dot = e.target.closest('.cz-dot');
    if (dot) { tryMove(dot.dataset.sq); return; }
    var p = e.target.closest('.cz-p');
    if (p && p === els[KNIGHT_FROM]) { select(!selected); return; }
    if (p && p.dataset.code[0] === ME) {
      say('Black to move', 'It’s the knight’s move. Tap the knight to see where it can go.');
      if (!REDUCE) els[KNIGHT_FROM].animate([{ transform: 'none' }, { transform: 'translateY(-10%)' }, { transform: 'none' }, { transform: 'translateY(-5%)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      return;
    }
    if (selected) select(false);
  }
  function onPointerDown(e) {
    var k = els[KNIGHT_FROM];
    if (busy || solved || state !== 'open' || !k || e.target.closest('.cz-p') !== k || e.button > 0) return;
    var r = ui.grid.getBoundingClientRect(), size = r.width / 8;
    var startX = e.clientX, startY = e.clientY, dragging = false, over = null;
    k.setPointerCapture(e.pointerId);
    function move(ev) {
      var dx = ev.clientX - startX, dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) < 6) return;
      if (!dragging) { dragging = true; if (!selected) select(true); k.classList.add('is-drag'); }
      k.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.08)';
      var sq = sqAt(ev.clientX, ev.clientY);
      if (over) over.classList.remove('is-over');
      over = sq ? ui.grid.querySelector('.cz-dot[data-sq="' + sq + '"]') : null;
      if (over) over.classList.add('is-over');
    }
    function up(ev) {
      k.removeEventListener('pointermove', move); k.removeEventListener('pointerup', up); k.removeEventListener('pointercancel', up);
      if (!dragging) return;
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      var sq = ev.type === 'pointerup' ? sqAt(ev.clientX, ev.clientY) : null;
      var ok = sq && knightTargets(KNIGHT_FROM, pos).indexOf(sq) > -1;
      var dropX = ev.clientX - startX, dropY = ev.clientY - startY;
      k.classList.remove('is-drag');
      k.style.transform = '';
      if (ok) {
        // Ease from where it was dropped into the centre of the square.
        var a = cell(KNIGHT_FROM), b = cell(sq);
        var offX = dropX - (b[0] - a[0]) * size, offY = dropY - (b[1] - a[1]) * size;
        tryMove(sq, true);
        if (!REDUCE) k.animate([{ transform: 'translate(' + offX + 'px,' + offY + 'px) scale(1.08)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      } else {
        if (!REDUCE) k.animate([{ transform: 'translate(' + dropX + 'px,' + dropY + 'px) scale(1.08)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.2,1)' });
      }
    }
    k.addEventListener('pointermove', move); k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); if (selected) select(false); else requestClose(); return; }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(ui.root.querySelectorAll('button:not([disabled]):not([hidden])'), function (b) { return b.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Opening and closing: the table flip ---------- */
  var state = 'closed', pendingClose = false, opener = null, deskAnims = [], pushed = false, scene = null;
  var TILT = 78; // degrees: how flat the board lies on the desk
  var DIAG = 38; // degrees: the diagonal turn halfway through the flip

  function deskBoard() { return scene && scene.querySelector('.cz-desk-board'); }
  function deskItems() {
    // Things on the desk, plus anything else on the page marked data-cz-away (like the home page title).
    return Array.prototype.slice.call(scene.querySelectorAll('svg .g:not(.g-chess), .h-lived, .hint'))
      .concat(Array.prototype.slice.call(document.querySelectorAll('[data-cz-away]')));
  }
  // Transform that puts the full-size board exactly over the little board on the desk.
  function flatTransform() {
    var from = deskBoard().getBoundingClientRect();
    var to = ui.board.getBoundingClientRect();
    var size = to.width;
    // In perspective the near edge looks wider, so scale a touch smaller than the bounding box.
    var s = from.width / (size * 1.1);
    var dx = (from.left + from.width / 2) - (to.left + to.width / 2);
    var dy = (from.top + from.height / 2) - (to.top + to.height / 2);
    return tf(dx, dy, s, 0, TILT);
  }
  // Same list of functions in every keyframe, so the browser blends them smoothly.
  // diag turns the board about its diagonal (bottom-left to top-right): the top-left corner swings
  // out toward the top left and the bottom-right corner toward the bottom right.
  function tf(x, y, s, diag, tilt) {
    return 'translate(' + x + 'px,' + y + 'px) scale(' + s + ') perspective(' + (ui.board.offsetWidth * 4) + 'px) rotate3d(1,-1,0,' + diag + 'deg) rotateX(' + tilt + 'deg)';
  }
  function deskOffset() {
    var from = deskBoard().getBoundingClientRect(), to = ui.board.getBoundingClientRect();
    return { x: (from.left + from.width / 2) - (to.left + to.width / 2), y: (from.top + from.height / 2) - (to.top + to.height / 2), s: from.width / (to.width * 1.1) };
  }
  // Each thing on the desk moves straight out from the centre of the desk, and fades.
  function awayFrame(el) {
    var r = el.getBoundingClientRect(), c = scene.getBoundingClientRect();
    var vx = (r.left + r.width / 2) - (c.left + c.width / 2), vy = (r.top + r.height / 2) - (c.top + c.height / 2);
    var len = Math.hypot(vx, vy) || 1, dist = Math.max(80, c.width * 0.2);
    return { translate: (vx / len * dist).toFixed(1) + 'px ' + (vy / len * dist).toFixed(1) + 'px', rotate: (vx < 0 ? -5 : 5) + 'deg', opacity: 0 };
  }
  function lockScroll(on) {
    var html = document.documentElement;
    if (on) {
      var sbw = window.innerWidth - html.clientWidth;
      html.style.overflow = 'hidden';
      if (sbw > 0) document.body.style.paddingRight = sbw + 'px';
    } else {
      html.style.overflow = ''; document.body.style.paddingRight = '';
    }
  }
  function fade(el, a, b, ms, delay, easing) {
    return el.animate([{ opacity: a }, { opacity: b }], { duration: ms, delay: delay || 0, easing: easing || 'ease', fill: 'both' });
  }

  function open(fromHit) {
    if (state !== 'closed') return;
    scene = fromHit.closest('.scene');
    if (!scene || !deskBoard()) return;
    state = 'opening'; opener = fromHit; pendingClose = false;
    build();
    resetPuzzle(false);
    lockScroll(true);
    fromHit.classList.remove('on');
    var chess = scene.querySelector('.g-chess');

    ui.root.classList.add('is-on');
    var pieces = ui.grid.querySelectorAll('.cz-p');
    pieces.forEach(function (p) { p.style.opacity = 0; });

    if (REDUCE) {
      chess.style.visibility = 'hidden';
      var f = fade(ui.root, 0, 1, 200);
      pieces.forEach(function (p) { p.style.opacity = ''; });
      f.finished.then(function () { f.cancel(); opened(); });
      return;
    }

    var start = flatTransform();
    var items = deskItems();
    var o = deskOffset();
    var board = ui.board.animate([
      { transform: start, offset: 0, easing: 'cubic-bezier(.45,0,.55,1)' },
      { transform: tf(o.x * .35, o.y * .35, .45 + o.s * .3, DIAG, 34), offset: .42, easing: 'cubic-bezier(.25,.6,.3,1)' },
      { transform: tf(0, 0, 1.015, -3, -2), offset: .84, easing: 'ease-in-out' },
      { transform: tf(0, 0, 1, 0, 0), offset: 1 }
    ], { duration: 900, fill: 'both' });
    chess.style.visibility = 'hidden';
    var bg = fade(ui.bg, 0, 1, 420, 140);
    var chrome = [fade(ui.head, 0, 1, 320, 760), fade(ui.back, 0, 1, 320, 760), fade(ui.foot, 0, 1, 320, 760), fade(ui.credit, 0, 1, 320, 760)];
    deskAnims = items.map(function (el, i) {
      var a = el.animate([awayFrame(el)], { duration: 460, delay: i * 22, easing: 'cubic-bezier(.3,.5,.4,1)', fill: 'forwards' });
      a.czFrame = a.effect.getKeyframes()[0];
      return a;
    });
    var imgs = Array.prototype.slice.call(ui.grid.querySelectorAll('.cz-p img'));
    var ready = Promise.race([
      Promise.all(imgs.map(function (i) { return i.decode ? i.decode().catch(function () {}) : Promise.resolve(); })),
      new Promise(function (r) { setTimeout(r, 2500); })
    ]);
    Promise.all([board.finished, ready]).then(function () {
      pieces.forEach(function (p) { p.style.opacity = ''; });
      return popPieces(0);
    }).then(function () {
      board.commitStyles && board.commitStyles(); board.cancel(); ui.board.style.transform = '';
      bg.cancel(); chrome.forEach(function (a) { a.cancel(); });
      opened();
    });
  }
  function opened() {
    state = 'open';
    if (pendingClose) { pendingClose = false; close(); return; }
    // An entry in the browser history, so the phone's back button closes the puzzle instead of leaving the page.
    try {
      if (location.hash !== '#chess') { history.pushState({ chess: 1 }, '', '#chess'); pushed = true; }
    } catch (e) { pushed = false; }
    els[KNIGHT_FROM] && els[KNIGHT_FROM].focus({ preventScroll: true });
  }

  function requestClose() {
    if (state === 'opening') { pendingClose = true; return; }
    if (state !== 'open') return;
    if (pushed) { pushed = false; try { history.back(); return; } catch (e) {} }
    close();
  }
  function close() {
    if (state !== 'open') return;
    state = 'closing';
    select(false);
    var chess = scene.querySelector('.g-chess');
    var done = function () {
      chess.style.visibility = '';
      ui.root.classList.remove('is-on');
      deskAnims.forEach(function (a) { a.cancel(); }); deskAnims = [];
      lockScroll(false);
      state = 'closed';
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
    if (REDUCE) {
      var f = fade(ui.root, 1, 0, 200);
      deskAnims.forEach(function (a) { a.cancel(); }); deskAnims = [];
      f.finished.then(function () { f.cancel(); done(); });
      return;
    }
    var pieces = Array.prototype.slice.call(ui.grid.querySelectorAll('.cz-p, .cz-lines'));
    pieces.forEach(function (p) { fade(p, 1, 0, 160); });
    var chrome = [fade(ui.head, 1, 0, 180), fade(ui.back, 1, 0, 180), fade(ui.foot, 1, 0, 180), fade(ui.credit, 1, 0, 180)];
    var end = flatTransform(), o = deskOffset();
    var board = ui.board.animate([
      { transform: tf(0, 0, 1, 0, 0), offset: 0, easing: 'cubic-bezier(.45,0,.75,.6)' },
      { transform: tf(o.x * .35, o.y * .35, .45 + o.s * .3, DIAG, 34), offset: .55, easing: 'cubic-bezier(.3,.4,.4,1)' },
      { transform: end, offset: 1 }
    ], { duration: 760, delay: 120, fill: 'both' });
    var bg = fade(ui.bg, 1, 0, 380, 300);
    // Bring the desk back: each thing slides home from where it went.
    var n = deskAnims.length;
    var back = deskAnims.map(function (a, i) {
      var el = a.effect.target, kf = a.effect.getKeyframes();
      var frame = { translate: kf[kf.length - 1].translate, rotate: kf[kf.length - 1].rotate, opacity: 0 };
      a.cancel();
      // Played in reverse from the away pose back to wherever the item normally sits.
      return el.animate([frame], { duration: 380, delay: 360 + (n - i) * 16, easing: 'cubic-bezier(.6,0,.7,.5)', direction: 'reverse', fill: 'backwards' });
    });
    deskAnims = back;
    board.finished.then(function () {
      // The little board on the desk takes over; the big one fades in the same instant.
      chess.style.visibility = '';
      var last = fade(ui.board, 1, 0, 90);
      return Promise.all([last.finished, bg.finished].concat(back.map(function (a) { return a.finished; })));
    }).then(function () {
      ui.board.getAnimations().forEach(function (a) { a.cancel(); });
      [ui.bg].concat(chrome.map(function (c) { return c.effect.target; })).forEach(function (n) { n.getAnimations().forEach(function (a) { a.cancel(); }); });
      ui.grid.querySelectorAll('.cz-p, .cz-lines').forEach(function (n) { n.getAnimations().forEach(function (a) { a.cancel(); }); });
      done();
    });
  }

  window.addEventListener('popstate', function () {
    if (state === 'open' && location.hash !== '#chess') { pushed = false; close(); }
  });
  // A bookmarked #chess link just shows the desk (the puzzle opens from the board).
  if (location.hash === '#chess') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }

  ['pointerover', 'focusin', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.target.closest && e.target.closest('.h-chess')) preload(); }, { passive: true });
  });
  document.addEventListener('click', function (e) {
    var hit = e.target.closest && e.target.closest('.h-chess');
    if (!hit || e.defaultPrevented) return;
    e.preventDefault();
    open(hit);
  });
})();

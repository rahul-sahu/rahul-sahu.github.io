/* Chess puzzle that flips up from the desk.
   Click the chessboard on the desk: the things on the desk slide away and the board flips up to face
   you. Black to move, checkmate in 3: 1...Nf2+ (a royal fork) 2.Kg1 Nxh3+ (double check, wins the rook)
   3.Kh1 Qxd1# (wins the queen, mate). White's replies play themselves. "Back to desk" flips it back.

   Smoothness: only transform and opacity are animated. Things drawn in the desk's SVG are copied into
   their own layers before they move, so a phone's graphics chip just slides finished pictures around
   instead of redrawing the desk every frame. */
(function () {
  if (window.__chessPuzzle) return;
  window.__chessPuzzle = true;

  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var FILES = 'abcdefgh';
  var FLIP = true; // Black's side of the board at the bottom

  /* ---------- The puzzle (every line checked with a mate search) ---------- */
  var START = { g8: 'bK', d4: 'bQ', d3: 'bN', a7: 'bP', b7: 'bP', f7: 'bP', g7: 'bP', h7: 'bP',
                h1: 'wK', d1: 'wQ', h3: 'wR', a2: 'wP', b2: 'wP', g2: 'wP', h2: 'wP' };
  // For each step: Black's legal moves for the pieces you may move, the answer, and White's reply.
  var STEPS = [
    { moves: { d3: ['e5', 'c5', 'f4', 'b4', 'f2', 'b2', 'e1', 'c1'] },
      answer: 'd3f2', reply: 'h1g1', check: 'h1', lines: [['f2', 'h1'], ['f2', 'd1'], ['f2', 'h3']],
      good: ['1… Nf2+ A royal fork', 'Check, and the knight hits the king, queen and rook at once.'],
      after: ['2. Kg1', 'The king has only one square. Your move.'],
      wrong: { b2: 'That grabs a pawn, but White gets time to defend.' },
      miss: 'Not quite. Look for a knight check.',
      hint: 'Hint: one knight check also hits the queen and the rook.',
      other: 'Start with the knight.' },
    { moves: { f2: ['g4', 'e4', 'h3', 'd3', 'h1', 'd1'] },
      answer: 'f2h3', reply: 'g1h1', check: 'g1', lines: [['h3', 'g1'], ['d4', 'g1']],
      good: ['2… Nxh3+ Double check!', 'The knight takes the rook, and moving it lets the queen check too. The king has to run.'],
      after: ['3. Kh1', 'Back into the corner. Finish it.'],
      wrong: { d1: 'That wins the queen, but the king walks away.', h1: 'Check, but the king just takes the knight.' },
      miss: 'Check, but White can escape or block it.',
      hint: 'Hint: move the knight so the queen gives check as well.',
      other: 'It’s the knight again.' },
    { moves: { d4: ['d8', 'd7', 'f6', 'd6', 'b6', 'e5', 'd5', 'c5', 'h4', 'g4', 'f4', 'e4', 'c4', 'b4', 'a4', 'e3', 'd3', 'c3', 'f2', 'd2', 'b2', 'g1', 'd1'],
               h3: ['g5', 'f4', 'f2', 'g1'] },
      answer: 'd4d1', final: true, check: 'h1',
      good: ['3… Qxd1# Checkmate!', 'The queen takes the queen, and it’s mate. The fork won the rook and the queen.'],
      wrong: { g1: 'Check, but the white queen takes yours.', f2: 'Close, but the king has g1.' },
      miss: 'Not mate yet. One queen move ends it.',
      hint: 'Hint: the white queen is still on d1.',
      other: 'Use the queen or the knight.' }
  ];
  var FACT = 'Rahul is rated in the top 0.1% of Rapid players on Chess.com. He loves chess puzzles: they help him think strategically about products.';
  var NAMES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
  var COLORS = { w: 'White', b: 'Black' };

  /* ---------- Pieces: the "Fantasy" set by Maurizio Monge (MIT licence, see assets/pieces/LICENSE.txt) ---------- */
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/chess\.js(\?.*)?$/, '');
  function pieceSrc(code) { return BASE + 'pieces/' + code + '.svg'; }

  /* ---------- Board geometry ---------- */
  function fr(sq) { return [FILES.indexOf(sq[0]), +sq[1]]; }
  function cell(sq) { var p = fr(sq); return FLIP ? [7 - p[0], p[1] - 1] : [p[0], 8 - p[1]]; } // column, row on screen
  function place(el, sq) { var c = cell(sq); el.style.left = (c[0] * 12.5) + '%'; el.style.top = (c[1] * 12.5) + '%'; }
  function center(sq) { var c = cell(sq); return [c[0] * 12.5 + 6.25, c[1] * 12.5 + 6.25]; }
  function sqAtCell(col, row) { return FLIP ? FILES[7 - col] + (row + 1) : FILES[col] + (8 - row); }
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

  /* ---------- The overlay (built once per page, ahead of time when possible) ---------- */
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
          '<p class="cz-sr">Black: king g8, queen d4, knight d3, pawns a7, b7, f7, g7, h7. White: king h1, queen d1, rook h3, pawns a2, b2, g2, h2. Black to move and checkmate in 3.</p>' +
          '<svg class="cz-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>' +
        '</div>' +
        '<div class="cz-done" hidden><p class="cz-fact"></p><div class="cz-done-btns"><button type="button" class="cz-btn pri cz-again">Try again</button><button type="button" class="cz-btn cz-leave">Back to desk</button></div></div>' +
        '</div>' +
      '</div>' +
      '<p class="cz-credit">Pieces: “Fantasy” set by Maurizio Monge</p>';
    document.body.appendChild(root);
    ui = {
      root: root, bg: root.querySelector('.cz-bg'), back: root.querySelector('.cz-back'),
      head: root.querySelector('.cz-head'), title: root.querySelector('#cz-t'), msg: root.querySelector('.cz-msg'),
      board: root.querySelector('.cz-board'), grid: root.querySelector('.cz-grid'), lines: root.querySelector('.cz-lines'),
      done: root.querySelector('.cz-done'), credit: root.querySelector('.cz-credit')
    };
    root.querySelector('.cz-fact').textContent = FACT;
    ui.back.addEventListener('click', function () { requestClose(); });
    root.querySelector('.cz-leave').addEventListener('click', function () { requestClose(); });
    root.querySelector('.cz-again').addEventListener('click', function () { resetPuzzle(true); });
    root.addEventListener('keydown', onKey);
    ui.grid.addEventListener('pointerdown', onPointerDown);
    ui.grid.addEventListener('click', onGridClick);
    resetPuzzle(false);
    return ui;
  }

  // Fetch the pieces and build the overlay early (when someone hovers or taps the board),
  // so nothing heavy happens in the same frame the animation starts.
  var preloaded = false;
  function preload() {
    if (preloaded) return; preloaded = true;
    ['bK', 'bQ', 'bN', 'bP', 'wK', 'wQ', 'wR', 'wP'].forEach(function (c) { var i = new Image(); i.src = pieceSrc(c); });
    var go = function () { build(); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 400 }); else setTimeout(go, 60);
  }

  /* ---------- Puzzle state ---------- */
  var pos, els, step, sel, busy, misses, solved;
  function say(title, msg) { ui.title.textContent = title; ui.msg.textContent = msg; }
  function clearDots() { ui.grid.querySelectorAll('.cz-dot').forEach(function (d) { d.remove(); }); }
  function clearMarks() {
    ui.lines.innerHTML = '';
    ui.grid.querySelectorAll('.is-check, .is-hit').forEach(function (n) { n.classList.remove('is-check', 'is-hit'); });
  }
  function makePiece(sq, code) {
    var mine = code[0] === 'b';
    var el = document.createElement(mine ? 'button' : 'div');
    el.className = 'cz-p';
    if (mine) el.type = 'button';
    el.innerHTML = '<img src="' + pieceSrc(code) + '" alt="" draggable="false" decoding="async">';
    el.dataset.code = code; el.dataset.sq = sq;
    label(el);
    place(el, sq);
    ui.grid.appendChild(el);
    return el;
  }
  function label(el) {
    var code = el.dataset.code, txt = COLORS[code[0]] + ' ' + NAMES[code[1]] + ' on ' + el.dataset.sq;
    if (el.tagName === 'BUTTON') el.setAttribute('aria-label', txt); else el.setAttribute('role', 'img'), el.setAttribute('aria-label', txt);
  }
  function resetPuzzle(animate) {
    ui.grid.querySelectorAll('.cz-p, .cz-dot').forEach(function (n) { n.remove(); });
    clearMarks();
    pos = {}; els = {}; step = 0; sel = null; busy = false; misses = 0; solved = false;
    Object.keys(START).forEach(function (sq) { pos[sq] = START[sq]; els[sq] = makePiece(sq, START[sq]); });
    say('Black to move', 'Checkmate in 3. Start with the knight.');
    if (!ui.done.hidden) {
      if (animate && !REDUCE) {
        var d = ui.done;
        d.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 180, easing: 'ease-in' }).finished.then(function () { d.hidden = true; });
      } else ui.done.hidden = true;
    }
    if (animate && !REDUCE) popPieces(0);
    if (animate) focusPiece();
  }
  function focusPiece() {
    var k = Object.keys(STEPS[step] ? STEPS[step].moves : {})[0];
    if (k && els[k]) els[k].focus({ preventScroll: true });
  }
  function popPieces(delay) {
    var list = Object.keys(els).map(function (k) { return els[k]; });
    list.sort(function (a, b) { return parseFloat(b.style.top) - parseFloat(a.style.top); }); // bottom rows first
    return Promise.all(list.map(function (el, i) {
      return el.animate([{ opacity: 0, transform: 'translateY(-14%) scale(.82)' }, { opacity: 1, transform: 'none' }],
        { duration: 300, delay: delay + i * 22, easing: 'cubic-bezier(.2,.8,.3,1.15)', fill: 'backwards' }).finished;
    }));
  }

  function canMove(sq) { return !busy && !solved && STEPS[step] && !!STEPS[step].moves[sq]; }
  function select(sq) {
    if (sel && els[sel]) els[sel].classList.remove('is-sel');
    clearDots();
    sel = sq && canMove(sq) ? sq : null;
    if (!sel) return;
    els[sel].classList.add('is-sel');
    if (misses) say('Black to move', misses >= 2 ? STEPS[step].hint : 'Try again.');
    STEPS[step].moves[sel].forEach(function (to) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'cz-dot' + (pos[to] ? ' is-cap' : ''); d.dataset.sq = to;
      d.setAttribute('aria-label', 'Move ' + NAMES[pos[sel][1]] + ' to ' + to + (pos[to] ? ', taking the ' + NAMES[pos[to][1]] : ''));
      place(d, to);
      ui.grid.appendChild(d);
      if (!REDUCE) d.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: 'ease-out' });
    });
  }

  // Slide a piece between squares. Resolves when it lands.
  function slide(el, from, to, ms) {
    var a = cell(from), b = cell(to);
    place(el, to);
    if (REDUCE) return Promise.resolve();
    return el.animate([{ transform: 'translate(' + (a[0] - b[0]) * 100 + '%,' + (a[1] - b[1]) * 100 + '%)' }, { transform: 'none' }],
      { duration: ms || 280, easing: 'cubic-bezier(.3,.7,.2,1)' }).finished;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // Make a move on the board for real (captures included).
  function commit(from, to, ms, dropped) {
    var el = els[from], victim = els[to];
    delete els[from]; els[to] = el;
    pos[to] = pos[from]; delete pos[from];
    el.dataset.sq = to; label(el);
    if (victim) {
      if (REDUCE) victim.remove();
      else victim.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 220, delay: dropped ? 0 : (ms || 280) * 0.55, easing: 'ease-in', fill: 'forwards' })
        .finished.then(function () { victim.remove(); });
    }
    if (dropped) { place(el, to); return Promise.resolve(); }
    return slide(el, from, to, ms);
  }
  function drawLines(pairs) {
    pairs.forEach(function (pr, i) {
      var a = center(pr[0]), b = center(pr[1]);
      var ln = document.createElementNS(SVGNS, 'line');
      ln.setAttribute('x1', a[0]); ln.setAttribute('y1', a[1]); ln.setAttribute('x2', b[0]); ln.setAttribute('y2', b[1]);
      ln.setAttribute('pathLength', '1');
      ln.style.strokeDasharray = '1'; ln.style.strokeDashoffset = REDUCE ? '0' : '1';
      ui.lines.appendChild(ln);
      setTimeout(function () {
        if (!REDUCE) ln.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 360, easing: 'ease-out', fill: 'forwards' });
        if (els[pr[1]] && pos[pr[1]][0] === 'w') els[pr[1]].classList.add('is-hit');
      }, REDUCE ? 0 : 120 + i * 140);
    });
  }

  function tryMove(from, to, dropped) {
    if (!canMove(from)) return;
    var S = STEPS[step];
    select(null);
    busy = true;
    if (from + to === S.answer) {
      misses = 0;
      commit(from, to, 300, dropped).then(function () {
        if (els[S.check]) els[S.check].classList.add('is-check');
        say(S.good[0], S.good[1]);
        if (S.final) return finish();
        drawLines(S.lines);
        return wait(REDUCE ? 900 : 1500).then(function () {
          clearMarks();
          var k = S.reply.slice(0, 2), t = S.reply.slice(2);
          return commit(k, t, 420);
        }).then(function () {
          step++; busy = false;
          say(S.after[0], S.after[1]);
          focusPiece();
        });
      });
      return;
    }
    // A wrong move: show it, explain, then put it back.
    misses++;
    var el = els[from], victim = els[to];
    var land = dropped ? (place(el, to), Promise.resolve()) : slide(el, from, to);
    land.then(function () {
      if (victim) victim.animate([{ opacity: 1 }, { opacity: .2 }], { duration: 150, fill: 'forwards' });
      say('Not quite', (S.wrong[to] || S.miss) + (misses >= 2 ? ' ' + S.hint : ''));
      return wait(1000);
    }).then(function () {
      if (victim) victim.getAnimations().forEach(function (an) { an.reverse(); });
      return slide(el, to, from, 320);
    }).then(function () {
      if (victim) victim.getAnimations().forEach(function (an) { an.cancel(); });
      busy = false;
      el.focus({ preventScroll: true });
    });
  }

  function finish() {
    solved = true; busy = false;
    var k = els[STEPS[2].check];
    if (k && !REDUCE) k.animate([{ transform: 'none' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'none' }], { duration: 600, delay: 150, easing: 'ease-out' });
    return wait(REDUCE ? 200 : 900).then(function () {
      ui.done.hidden = false;
      if (!REDUCE) ui.done.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
      ui.done.querySelector('.cz-again').focus({ preventScroll: true });
    });
  }

  /* ---------- Clicks, taps and dragging on the board ---------- */
  function sqAt(x, y) {
    var r = ui.grid.getBoundingClientRect();
    var col = Math.floor((x - r.left) / r.width * 8), row = Math.floor((y - r.top) / r.height * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    return sqAtCell(col, row);
  }
  var suppressClick = false;
  function onGridClick(e) {
    if (suppressClick) { suppressClick = false; return; }
    if (busy || solved || state !== 'open') return;
    var dot = e.target.closest('.cz-dot');
    if (dot && sel) { tryMove(sel, dot.dataset.sq); return; }
    var p = e.target.closest('.cz-p');
    if (p && canMove(p.dataset.sq)) { select(sel === p.dataset.sq ? null : p.dataset.sq); return; }
    if (p && p.dataset.code[0] === 'b') {
      say('Black to move', STEPS[step].other);
      var first = els[Object.keys(STEPS[step].moves)[0]];
      if (first && !REDUCE) first.animate([{ transform: 'none' }, { transform: 'translateY(-10%)' }, { transform: 'none' }, { transform: 'translateY(-5%)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      return;
    }
    select(null);
  }
  function onPointerDown(e) {
    var p = e.target.closest('.cz-p');
    if (!p || state !== 'open' || e.button > 0 || !canMove(p.dataset.sq)) return;
    var from = p.dataset.sq, size = ui.grid.getBoundingClientRect().width / 8;
    var startX = e.clientX, startY = e.clientY, dragging = false, over = null;
    p.setPointerCapture(e.pointerId);
    function move(ev) {
      var dx = ev.clientX - startX, dy = ev.clientY - startY;
      if (!dragging && Math.hypot(dx, dy) < 6) return;
      if (!dragging) { dragging = true; if (sel !== from) select(from); p.classList.add('is-drag'); }
      p.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.08)';
      var sq = sqAt(ev.clientX, ev.clientY);
      if (over) over.classList.remove('is-over');
      over = sq ? ui.grid.querySelector('.cz-dot[data-sq="' + sq + '"]') : null;
      if (over) over.classList.add('is-over');
    }
    function up(ev) {
      p.removeEventListener('pointermove', move); p.removeEventListener('pointerup', up); p.removeEventListener('pointercancel', up);
      if (!dragging) return;
      suppressClick = true; setTimeout(function () { suppressClick = false; }, 0);
      var sq = ev.type === 'pointerup' ? sqAt(ev.clientX, ev.clientY) : null;
      var ok = sq && STEPS[step].moves[from].indexOf(sq) > -1;
      var dropX = ev.clientX - startX, dropY = ev.clientY - startY;
      p.classList.remove('is-drag'); p.style.transform = '';
      if (ok) {
        var a = cell(from), b = cell(sq);
        var offX = dropX - (b[0] - a[0]) * size, offY = dropY - (b[1] - a[1]) * size;
        tryMove(from, sq, true);
        if (!REDUCE) p.animate([{ transform: 'translate(' + offX + 'px,' + offY + 'px) scale(1.08)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      } else if (!REDUCE) {
        p.animate([{ transform: 'translate(' + dropX + 'px,' + dropY + 'px) scale(1.08)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.2,1)' });
      }
    }
    p.addEventListener('pointermove', move); p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); if (sel) select(null); else requestClose(); return; }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(ui.root.querySelectorAll('button:not([disabled])'), function (b) { return b.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Opening and closing: the table flip ---------- */
  var state = 'closed', pendingClose = false, opener = null, pushed = false, scene = null, movers = [];
  var TILT = 78; // degrees: how flat the board lies on the desk
  var DIAG = 38; // degrees: the diagonal turn halfway through the flip

  function deskBoard() { return scene && scene.querySelector('.cz-desk-board'); }
  // Transform list used in every keyframe (same functions each time, so the browser blends them smoothly).
  // diag turns the board about its diagonal: the top-left corner swings out toward the top left and the
  // bottom-right corner toward the bottom right.
  function tf(x, y, s, diag, tilt) {
    return 'translate(' + x + 'px,' + y + 'px) scale(' + s + ') perspective(' + (ui.board.offsetWidth * 4) + 'px) rotate3d(1,-1,0,' + diag + 'deg) rotateX(' + tilt + 'deg)';
  }
  function deskOffset() {
    var from = deskBoard().getBoundingClientRect(), to = ui.board.getBoundingClientRect();
    // In perspective the near edge looks wider, so scale a touch smaller than the bounding box.
    return { x: (from.left + from.width / 2) - (to.left + to.width / 2), y: (from.top + from.height / 2) - (to.top + to.height / 2), s: from.width / (to.width * 1.1) };
  }

  // Everything that leaves the desk. SVG groups get copied into their own little SVG layer first.
  function makeMovers() {
    var c = scene.getBoundingClientRect(), list = [];
    var svg = scene.querySelector('svg .g') && scene.querySelector('svg .g').ownerSVGElement;
    var defs = svg && svg.querySelector('defs');
    var holder = document.createElement('div');
    holder.className = 'cz-layers';
    scene.appendChild(holder);
    var sr = svg ? svg.getBoundingClientRect() : null;
    if (svg) scene.querySelectorAll('svg .g:not(.g-chess)').forEach(function (g) {
      var gr = g.getBoundingClientRect();
      var layer = document.createElementNS(SVGNS, 'svg');
      layer.setAttribute('viewBox', svg.getAttribute('viewBox'));
      if (svg.getAttribute('preserveAspectRatio')) layer.setAttribute('preserveAspectRatio', svg.getAttribute('preserveAspectRatio'));
      layer.setAttribute('aria-hidden', 'true');
      layer.setAttribute('class', svg.getAttribute('class') || '');
      layer.style.cssText = 'position:absolute;left:' + (sr.left - c.left) + 'px;top:' + (sr.top - c.top) + 'px;width:' + sr.width + 'px;height:' + sr.height + 'px;overflow:visible;pointer-events:none;will-change:transform,opacity;' +
        'transform-origin:' + (gr.left - sr.left + gr.width / 2) + 'px ' + (gr.top - sr.top + gr.height / 2) + 'px';
      if (defs) layer.appendChild(defs.cloneNode(true));
      layer.appendChild(g.cloneNode(true));
      holder.appendChild(layer);
      list.push({ el: layer, orig: g, rect: gr });
    });
    Array.prototype.slice.call(scene.querySelectorAll('.h-lived, .hint')).concat(Array.prototype.slice.call(document.querySelectorAll('[data-cz-away]')))
      .forEach(function (el) { list.push({ el: el, rect: el.getBoundingClientRect(), html: true }); });
    // Out from the centre of the desk.
    list.forEach(function (m) {
      var vx = (m.rect.left + m.rect.width / 2) - (c.left + c.width / 2), vy = (m.rect.top + m.rect.height / 2) - (c.top + c.height / 2);
      var len = Math.hypot(vx, vy) || 1, dist = Math.max(80, c.width * 0.2);
      m.away = { translate: (vx / len * dist).toFixed(1) + 'px ' + (vy / len * dist).toFixed(1) + 'px', rotate: (vx < 0 ? -5 : 5) + 'deg', opacity: 0 };
      if (m.html) m.el.style.willChange = 'transform, opacity';
    });
    return { list: list, holder: holder };
  }
  function lockScroll(on) {
    var html = document.documentElement;
    if (on) {
      var sbw = window.innerWidth - html.clientWidth;
      html.style.overflow = 'hidden';
      if (sbw > 0) document.body.style.paddingRight = sbw + 'px';
    } else { html.style.overflow = ''; document.body.style.paddingRight = ''; }
  }
  function fade(el, a, b, ms, delay, easing) {
    return el.animate([{ opacity: a }, { opacity: b }], { duration: ms, delay: delay || 0, easing: easing || 'ease', fill: 'both' });
  }
  function nextFrame() { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); }

  var M = null;
  function open(fromHit) {
    if (state !== 'closed') return;
    scene = fromHit.closest('.scene');
    if (!scene || !deskBoard()) return;
    state = 'opening'; opener = fromHit; pendingClose = false;
    preload(); build();
    if (step !== 0 || solved || Object.keys(pos).length !== Object.keys(START).length) resetPuzzle(false);
    fromHit.classList.remove('on');
    var chess = scene.querySelector('.g-chess');
    lockScroll(true);

    if (REDUCE) {
      ui.root.classList.add('is-on');
      chess.style.visibility = 'hidden';
      var f = fade(ui.root, 0, 1, 200);
      f.finished.then(function () { f.cancel(); opened(); });
      return;
    }

    // Set everything up first (copies, layers, hidden overlay), then animate from the next frame,
    // so the first frames of the animation don't have to wait for that work.
    M = makeMovers();
    ui.root.classList.add('is-on', 'is-anim');
    var pieces = ui.grid.querySelectorAll('.cz-p');
    pieces.forEach(function (p) { p.style.opacity = 0; });
    [ui.head, ui.back, ui.credit].forEach(function (n) { n.style.opacity = 0; });
    ui.bg.style.opacity = 0;
    var o = deskOffset();
    var start = tf(o.x, o.y, o.s, 0, TILT);
    ui.board.style.transform = start;
    M.list.forEach(function (m) { if (m.orig) m.orig.style.visibility = 'hidden'; });
    chess.style.visibility = 'hidden';

    nextFrame().then(function () {
      var board = ui.board.animate([
        { transform: start, offset: 0, easing: 'cubic-bezier(.45,0,.55,1)' },
        { transform: tf(o.x * .35, o.y * .35, .45 + o.s * .3, DIAG, 34), offset: .42, easing: 'cubic-bezier(.25,.6,.3,1)' },
        { transform: tf(0, 0, 1.015, -3, -2), offset: .84, easing: 'ease-in-out' },
        { transform: tf(0, 0, 1, 0, 0), offset: 1 }
      ], { duration: 900, fill: 'both' });
      var bg = fade(ui.bg, 0, 1, 420, 140);
      var chrome = [ui.head, ui.back, ui.credit].map(function (n) { return fade(n, 0, 1, 320, 760); });
      M.list.forEach(function (m, i) {
        m.anim = m.el.animate([{ translate: '0px 0px', rotate: '0deg', opacity: 1 }, m.away], { duration: 460, delay: i * 22, easing: 'cubic-bezier(.3,.5,.4,1)', fill: 'forwards' });
      });
      var imgs = Array.prototype.slice.call(ui.grid.querySelectorAll('.cz-p img'));
      var ready = Promise.race([
        Promise.all(imgs.map(function (i) { return i.decode ? i.decode().catch(function () {}) : Promise.resolve(); })),
        wait(2500)
      ]);
      return Promise.all([board.finished, ready]).then(function () {
        ui.board.style.transform = ''; board.cancel();
        pieces.forEach(function (p) { p.style.opacity = ''; });
        return popPieces(0);
      }).then(function () {
        bg.cancel(); chrome.forEach(function (a) { a.cancel(); });
        ui.bg.style.opacity = ''; [ui.head, ui.back, ui.credit].forEach(function (n) { n.style.opacity = ''; });
        ui.root.classList.remove('is-anim');
        opened();
      });
    });
  }
  function opened() {
    state = 'open';
    if (pendingClose) { pendingClose = false; close(); return; }
    // An entry in the browser history, so the phone's back button closes the puzzle instead of leaving the page.
    try { if (location.hash !== '#chess') { history.pushState({ chess: 1 }, '', '#chess'); pushed = true; } } catch (e) { pushed = false; }
    focusPiece();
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
    select(null);
    var chess = scene.querySelector('.g-chess');
    var done = function () {
      chess.style.visibility = '';
      if (M) {
        M.list.forEach(function (m) { if (m.orig) m.orig.style.visibility = ''; if (m.anim) m.anim.cancel(); if (m.html) m.el.style.willChange = ''; });
        M.holder.remove(); M = null;
      }
      ui.root.classList.remove('is-on', 'is-anim');
      lockScroll(false);
      state = 'closed';
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
    if (REDUCE) {
      var f = fade(ui.root, 1, 0, 200);
      f.finished.then(function () { f.cancel(); done(); });
      return;
    }
    ui.root.classList.add('is-anim');
    var fading = Array.prototype.slice.call(ui.grid.querySelectorAll('.cz-p, .cz-lines'));
    if (!ui.done.hidden) fading.push(ui.done);
    fading.forEach(function (p) { fade(p, 1, 0, 160); });
    var chrome = [ui.head, ui.back, ui.credit].map(function (n) { return fade(n, 1, 0, 180); });
    var o = deskOffset();
    var board = ui.board.animate([
      { transform: tf(0, 0, 1, 0, 0), offset: 0, easing: 'cubic-bezier(.45,0,.75,.6)' },
      { transform: tf(o.x * .35, o.y * .35, .45 + o.s * .3, DIAG, 34), offset: .55, easing: 'cubic-bezier(.3,.4,.4,1)' },
      { transform: tf(o.x, o.y, o.s, 0, TILT), offset: 1 }
    ], { duration: 760, delay: 120, fill: 'both' });
    var bg = fade(ui.bg, 1, 0, 380, 300);
    // Bring the desk back: each thing slides home from where it went.
    var n = M ? M.list.length : 0;
    var back = M ? M.list.map(function (m, i) {
      if (m.anim) m.anim.cancel();
      m.anim = m.el.animate([m.away, { translate: '0px 0px', rotate: '0deg', opacity: 1 }], { duration: 380, delay: 360 + (n - i) * 16, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      return m.anim;
    }) : [];
    board.finished.then(function () {
      // The little board on the desk takes over; the big one fades out in the same instant.
      chess.style.visibility = '';
      var last = fade(ui.board, 1, 0, 90);
      return Promise.all([last.finished, bg.finished].concat(back.map(function (a) { return a.finished; })));
    }).then(function () {
      ui.board.getAnimations().forEach(function (a) { a.cancel(); });
      ui.bg.getAnimations().forEach(function (a) { a.cancel(); });
      chrome.forEach(function (a) { a.cancel(); });
      fading.forEach(function (n) { n.getAnimations().forEach(function (a) { a.cancel(); }); });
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

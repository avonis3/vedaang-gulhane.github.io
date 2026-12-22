(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var small = matchMedia('(max-width: 900px)');
  var root = document.documentElement, wide = root.classList.contains('wide'); // wide: a phone or tablet showing the desktop design
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- The name: letters share one line, and widen near the cursor ---------- */
  var name = document.querySelector('.name'), hero = $('top');
  var lines = [].slice.call(name.querySelectorAll('.line')).map(function (el) {
    var chars = el.textContent.split(''); el.textContent = '';
    var spans = chars.map(function (c) { var s = document.createElement('span'); s.textContent = c; el.appendChild(s); return s; });
    return { el: el, spans: spans, base: 100, w: spans.map(function () { return 100; }) };
  });
  function lineWidth(l, wd) { l.spans.forEach(function (s) { s.style.fontStretch = wd + '%'; }); return l.spans.reduce(function (n, s) { return n + s.getBoundingClientRect().width; }, 0); }
  function fit() {
    var room = hero.clientWidth - 2 * parseFloat(getComputedStyle(hero).paddingLeft), phone = small.matches;
    name.style.fontSize = '100px';
    // as tall as the screen allows, then solve for the width that fills the row
    var tight = Math.max.apply(0, lines.map(function (l) { return lineWidth(l, phone ? 54 : 62); })) / 100;
    var fs = Math.min(room / tight, hero.clientHeight * (phone ? .165 : root.classList.contains('phone') ? .255 : .3));
    name.style.fontSize = fs + 'px';
    lines.forEach(function (l) {
      var a = lineWidth(l, 75), b = lineWidth(l, 125);
      l.base = Math.max(phone ? 51 : 56, Math.min(144, 75 + (room - a) / (b - a) * 50));
      l.w = l.spans.map(function () { return l.base; });
      lineWidth(l, l.base);
    });
    if (phone) { // the photo stands on the bottom edge, its hair reaching into the surname (hair starts 12.8% down the picture)
      var low = lines[1].el.offsetTop + name.offsetTop + fs * .42;
      hero.style.setProperty('--box', Math.round(Math.min((hero.clientHeight - low) / .872, innerWidth * 1.42)) + 'px');
    }
  }
  var ptr = null;
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') ptr = { x: e.clientX, y: e.clientY }; }, { passive: true });
  var moved = 0, odd = false; addEventListener('scroll', function () { moved = performance.now(); }, { passive: true });
  function stretch(ms) {
    requestAnimationFrame(stretch);
    if (calm.matches || small.matches || scrollY > hero.offsetHeight) return;
    if (wide && ((odd = !odd) || ms - moved < 250)) return; // lighter on phones: every other frame, never while scrolling // re-setting type every frame is too much for a phone
    lines.forEach(function (l, li) {
      var n = l.spans.length, room = innerWidth, g = [], sum = 0;
      for (var i = 0; i < n; i++) {
        var c = (i + .5) / n, d;
        if (ptr) { d = (ptr.x / room - c) / .17; } else { d = (((Math.sin(ms / 2600 + li * 1.4) + 1) / 2) - c) / .2; }
        g[i] = Math.exp(-d * d); sum += g[i];
      }
      var amp = Math.min(46, 150 - l.base, (l.base - 50) * 2.2);
      l.spans.forEach(function (s, i) {
        var want = Math.max(50, Math.min(150, l.base + amp * (g[i] - sum / n) * 1.25));
        l.w[i] += (want - l.w[i]) * .12; s.style.fontStretch = l.w[i].toFixed(1) + '%';
      });
    });
  }
  // phones fire resize whenever the address bar moves; only a new width matters
  var fitW = 0; function refit() { if (small.matches && innerWidth === fitW) return; fitW = innerWidth; fit(); }
  refit(); addEventListener('resize', refit);
  if (document.fonts) document.fonts.load('900 100px Anybody', 'Vedaang').then(fit);
  requestAnimationFrame(stretch);

  /* ---------- Nav gets out of the way on the way down ---------- */
  var nav = $('nav'), lastY = scrollY;
  addEventListener('scroll', function () {
    var y = scrollY; if (Math.abs(y - lastY) < 6) return;
    nav.classList.toggle('away', y > lastY && y > innerHeight * .5); lastY = y; home();
  }, { passive: true });
  function home() { nav.classList.toggle('home', small.matches && scrollY < innerHeight * .7); }
  home();

  /* ---------- Messages since you arrived: 50M over a 30 day month ---------- */
  var perMs = 50e6 / (30 * 864e5), tick = $('ticker'), nf = new Intl.NumberFormat('en-IN');
  function count() { tick.textContent = nf.format(Math.floor(performance.now() * perMs)); }
  count(); setInterval(count, calm.matches ? 1000 : 60);

  /* ---------- Reorder chat ---------- */
  var thread = $('thread'), replies = $('replies'), turn = 0;
  function say(who, text) { var p = document.createElement('p'); p.className = 'msg ' + who; p.textContent = text; thread.appendChild(p); while (thread.children.length > 5) thread.firstChild.remove(); }
  function ask(list) {
    replies.textContent = '';
    list.forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = o[0];
      b.addEventListener('click', function () { var kb = document.activeElement === b; o[1](o[0], kb); }); replies.appendChild(b);
    });
  }
  function answer(text, bot, next, kb) {
    var id = ++turn; say('me', text); replies.textContent = '';
    setTimeout(function () { if (id !== turn) return; say('bot', bot); ask(next); if (kb && replies.firstChild) replies.firstChild.focus({ preventScroll: true }); }, calm.matches ? 0 : 650);
  }
  var again = [['Start again', function () { begin(); }]];
  function begin() {
    turn++; thread.textContent = '';
    say('bot', 'Hi! Running low? Last time you ordered 10 boxes of nitrile gloves and 5 packs of syringes.');
    ask([
      ['Reorder the same', function (t, kb) { answer(t, 'Done. Same items, same address, and you never opened the app.', again, kb); }],
      ['Change the gloves', function (t, kb) {
        answer(t, 'Sure. How many boxes this time?', ['10', '20', '30'].map(function (q) {
          return [q, function (t2, kb2) { answer(t2 + ' boxes', 'Got it, ' + q + ' boxes of gloves and 5 packs of syringes. Order placed.', again, kb2); }];
        }), kb);
      }]
    ]);
  }
  begin();

  /* ---------- Phones: 1x to 80x, and nobody to 3 million, driven by your thumb ---------- */
  var grow = $('grow'), block = $('grow-block'), growN = $('grow-n'), rise = $('rise'), riseN = $('rise-n'), dots = $('rise-dots');
  var ctx = dots.getContext('2d'), DOTS = 3000, drawn = 0, side = 0, us = new Intl.NumberFormat('en-US'), queued = false;
  function through(el, end) { var r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / ((r.height - innerHeight) * end))); }
  function sizeDots() {
    var px = Math.round(dots.clientWidth * Math.min(devicePixelRatio || 1, 3));
    if (px && px !== side) { dots.width = dots.height = side = px; drawn = 0; }
  }
  function drawDots(n) {
    if (n < drawn) { ctx.clearRect(0, 0, side, side); drawn = 0; }
    if (n === drawn) return;
    var g = Math.PI * (3 - Math.sqrt(5)), R = side / 2, d = side * .0066;
    ctx.fillStyle = '#D91C30'; ctx.beginPath();
    for (var i = drawn; i < n; i++) {
      var r = Math.sqrt((i + .5) / DOTS) * (R - d), x = R + Math.cos(i * g) * r, y = R + Math.sin(i * g) * r;
      ctx.moveTo(x + d, y); ctx.arc(x, y, d, 0, 6.2832);
    }
    ctx.fill(); drawn = n;
  }
  function chapters() {
    queued = false;
    if (!small.matches) return;
    var a = calm.matches ? 1 : through(grow, .8), s = 1 + (Math.sqrt(80) - 1) * a; // s is the block's side, in starting squares
    block.style.transform = 'scale(' + (s / Math.sqrt(80)).toFixed(4) + ')';
    growN.textContent = Math.round(s * s) + 'x';
    grow.firstElementChild.classList.toggle('done', a > .97);
    var b = calm.matches ? 1 : through(rise, .86), n = Math.round(DOTS * b * b);
    sizeDots(); drawDots(n); riseN.textContent = us.format(n * 1000);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(chapters); } }
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); chapters();

  /* ---------- Desktop: the dots ---------- */
  var asked = false;
  function desk() {
    home(); queue();
    if (small.matches || asked) return; asked = true;
    ['portrait.js', 'swarm.js?v=10'].forEach(function (src) { var s = document.createElement('script'); s.src = src; s.async = false; s.onerror = function () { document.documentElement.classList.add('no-gl'); }; document.body.appendChild(s); });
  }
  desk(); small.addEventListener('change', desk);

  /* ---------- Desktop: the count climbs while the dots gather into the disc ---------- */
  var zero = $('zero'), zeroN = $('zero-n'), shownN = -1;
  function climb() {
    requestAnimationFrame(climb);
    if (small.matches) return;
    var top = zero.getBoundingClientRect().top, H = root.clientHeight; if (top > H * 1.5 || top < -H * 1.5) return;
    var want = calm.matches ? 3e6 : 3e6 * Math.max(0, Math.min(1, (H * (wide ? .85 : .7) - top) / (H * (wide ? .4 : .52))));
    var next = shownN < 0 || calm.matches ? want : shownN + (want - shownN) * .09;
    if (Math.abs(want - next) < 900) next = want;
    if (next !== shownN) { shownN = next; zeroN.textContent = us.format(Math.round(next / 100) * 100); }
  }
  requestAnimationFrame(climb);

  /* ---------- Phones: results you tap or swipe ---------- */
  var tabs = [].slice.call($('tabs').children), deck = $('ledger');
  function mark(n) { tabs.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n); }); }
  tabs.forEach(function (b, i) { b.addEventListener('click', function () { deck.scrollTo({ left: deck.children[i].offsetLeft - deck.children[0].offsetLeft, behavior: calm.matches ? 'auto' : 'smooth' }); }); });
  deck.addEventListener('scroll', function () { mark(Math.round(deck.scrollLeft / (deck.children[1].offsetLeft - deck.children[0].offsetLeft))); }, { passive: true });

  /* ---------- Copy email ---------- */
  var copy = $('copy'), ct;
  copy.addEventListener('click', function () {
    var done = function (ok) { copy.textContent = ok ? 'Copied' : 'Select it above'; clearTimeout(ct); ct = setTimeout(function () { copy.textContent = 'Copy email'; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText('vedugulhane3@gmail.com').then(function () { done(true); }, function () { done(false); }); else done(false);
  });
})();

(function () {
  'use strict';
  var small = matchMedia('(max-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (id) { return document.getElementById(id); }, all = function (q) { return [].slice.call(document.querySelectorAll(q)); };

  /* ---------- The giant word: every line fills the row ---------- */
  var giant = document.querySelector('.giant'), lines = [].slice.call(giant.children), peek = document.querySelector('.top .peek');
  function width(l, wd) { l.style.fontStretch = wd + '%'; return l.getBoundingClientRect().width; }
  function fit() {
    var sec = giant.closest('.sec'), pad = parseFloat(getComputedStyle(sec).paddingLeft), room = sec.clientWidth - 2 * pad, phone = small.matches, H = innerHeight;
    if (!phone && !peek) room *= .58; // the intro sits beside the city name
    giant.style.fontSize = '100px';
    var tight = Math.max.apply(0, lines.map(function (l) { return width(l, 54); })) / 100;
    var fs = Math.min(room / tight, Math.max(560, H) * (peek ? (phone ? .165 : .255) : (phone ? .25 : .4)));
    if (peek && !phone) fs = Math.min(fs, (document.querySelector('.top-say').offsetTop - giant.offsetTop - 14) / 1.66); // two lines must clear the intro below
    giant.style.fontSize = fs + 'px';
    lines.forEach(function (l) { var a = width(l, 75), b = width(l, 125); width(l, Math.max(51, Math.min(phone || !peek ? 150 : 144, 75 + (room - a) / (b - a) * 50))); });
    if (peek) { // head and shoulders above the red card: hair starts 12.8% down the picture, the card cuts it at 68%
      var low = giant.offsetTop + fs * (phone ? 1.25 : .5), card = document.querySelector('.wall-card').offsetTop;
      sec.style.setProperty('--box', Math.round(Math.min((card - low) / .552, innerWidth * (phone ? 1.25 : .62))) + 'px');
    }
  }
  var was = 0; function refit() { if (small.matches && innerWidth === was) return; was = innerWidth; fit(); }
  refit(); addEventListener('resize', refit);
  if (document.fonts) document.fonts.load('900 100px Anybody', 'Hà Nội').then(fit);

  /* ---------- Nav: by the thumb on phones, out of the way while reading ---------- */
  var nav = $('nav'), last = scrollY;
  function home() { nav.classList.toggle('home', small.matches && scrollY < innerHeight * .7); }
  addEventListener('scroll', function () { var y = scrollY; if (Math.abs(y - last) < 6) return; nav.classList.toggle('away', small.matches && y > last); last = y; home(); }, { passive: true });
  small.addEventListener('change', home); home();

  if (!$('bill')) return;

  /* ---------- Money ---------- */
  var RATE = 26000, cur = 'usd';
  function vndOf(el) { return el.dataset.vnd ? +el.dataset.vnd : +el.dataset.usd * RATE; }
  function vnd(v) { var step = v >= 1e5 ? 1e4 : 1e3; return (Math.round(v / step) * step).toLocaleString('en-US') + '₫'; }
  function usd(v, full) { return '$' + (full || v % 1 ? v.toFixed(2) : v); }

  /* ---------- The bill adds itself up ---------- */
  var bill = $('bill'), scene = bill.querySelector('.bill-scene'), rows = [].slice.call($('bill-list').children), sum = $('bill-n'), queued = false;
  function tally() {
    queued = false;
    var r = bill.getBoundingClientRect(), p = calm.matches ? 1 : Math.max(0, Math.min(1, -r.top / ((r.height - innerHeight) * .82)));
    var x = p * rows.length, u = 0, v = 0;
    rows.forEach(function (li, i) {
      var part = Math.max(0, Math.min(1, x - i)), el = li.querySelector('.price');
      li.classList.toggle('on', part > .02); u += +el.dataset.usd * part; v += vndOf(el) * part;
    });
    sum.textContent = cur === 'vnd' ? vnd(v) : usd(u, true);
    scene.classList.toggle('done', p > .985);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(tally); } }
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);

  function currency(c) {
    cur = c;
    all('.price').forEach(function (el) { el.textContent = c === 'vnd' ? vnd(vndOf(el)) : usd(+el.dataset.usd, el.closest('.bill')); });
    all('[data-cur]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.cur === c); });
    sum.classList.toggle('long', c === 'vnd'); tally();
    try { localStorage.setItem('avo-cur', c); } catch (e) {}
  }
  all('[data-cur]').forEach(function (b) { b.addEventListener('click', function () { currency(b.dataset.cur); }); });
  var kept; try { kept = localStorage.getItem('avo-cur'); } catch (e) {}
  currency(kept === 'vnd' ? 'vnd' : 'usd');

  /* ---------- Filters ---------- */
  var spots = all('.spot'), chips = all('[data-filter]');
  function filter(f) {
    spots.forEach(function (s) { s.hidden = f !== 'all' && s.dataset.tags.split(' ').indexOf(f) < 0; });
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.filter === f); });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      filter(c.dataset.filter);
      var bar = document.querySelector('.bar'), list = document.querySelector('.spots'), gap = list.getBoundingClientRect().top - bar.offsetHeight;
      if (gap < 0) scrollBy({ top: gap, behavior: 'instant' }); // stay at the top of the shorter list
    });
  });

  /* ---------- A link to a place opens it ---------- */
  function reveal() { var s = location.hash && $(location.hash.slice(1)); if (s && s.classList.contains('spot')) { filter('all'); s.open = true; s.scrollIntoView(); } }
  addEventListener('hashchange', reveal); reveal();
  all('.bill-list a').forEach(function (a) { a.addEventListener('click', function () { if (location.hash === a.hash) reveal(); }); });

  /* ---------- Share ---------- */
  var said = $('said');
  function say(t) { said.textContent = t; said.classList.add('show'); setTimeout(function () { said.classList.remove('show'); }, 2200); }
  $('share').addEventListener('click', function () {
    if (navigator.share) { navigator.share({ title: 'Hanoi guide: exact places and prices', url: location.href }).catch(function () {}); return; }
    var no = function () { say('Copy the link from the address bar'); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { say('Link copied'); }, no); else no();
  });
})();

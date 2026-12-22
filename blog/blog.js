(function () {
  'use strict';
  var small = matchMedia('(max-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement, wide = root.classList.contains('wide') && !small.matches; // a phone or tablet showing the desktop design
  var $ = function (id) { return document.getElementById(id); }, all = function (q) { return [].slice.call(document.querySelectorAll(q)); };

  /* ---------- A guide's giant city name: every line fills the row ---------- */
  var giant = document.querySelector('.giant'), lines = giant ? [].slice.call(giant.children) : [];
  function width(l, wd) { l.style.fontStretch = wd + '%'; return l.getBoundingClientRect().width; }
  function fitGiant() {
    var sec = giant.closest('.sec'), pad = parseFloat(getComputedStyle(sec).paddingLeft), room = sec.clientWidth - 2 * pad, phone = small.matches;
    if (!phone) room *= .58; // the intro sits beside the city name
    giant.style.fontSize = '100px';
    var tight = Math.max.apply(0, lines.map(function (l) { return width(l, 54); })) / 100;
    giant.style.fontSize = Math.min(room / tight, Math.max(560, wide ? sec.clientHeight : innerHeight) * (phone ? .25 : .4)) + 'px';
    lines.forEach(function (l) { var a = width(l, 75), b = width(l, 125); width(l, Math.max(51, Math.min(150, 75 + (room - a) / (b - a) * 50))); });
  }

  /* ---------- The list: a long city name shrinks until it fits its block ---------- */
  var cities = all('.post-city');
  function fitCity(c) {
    c.style.setProperty('--fit', 1);
    var tall = parseFloat(getComputedStyle(c).fontSize) * 1.4; // two smaller lines take about the room of one big one
    for (var f = .96; f > .3 && (c.scrollWidth > c.clientWidth || c.offsetHeight > tall); f -= .04) c.style.setProperty('--fit', f.toFixed(2));
  }
  function fit() { if (giant) fitGiant(); cities.forEach(fitCity); }
  var was = 0; function refit() { if (small.matches && innerWidth === was) return; was = innerWidth; fit(); }
  refit(); addEventListener('resize', refit);
  if (document.fonts) document.fonts.load('900 100px Anybody', 'Hà Nội Hồ Chí Minh').then(fit);

  /* ---------- Nav: by the thumb on phones, out of the way while reading ---------- */
  var nav = $('nav'), last = scrollY;
  function home() { nav.classList.toggle('home', small.matches && scrollY < (giant ? innerHeight * .7 : 60)); }
  addEventListener('scroll', function () { var y = scrollY; if (Math.abs(y - last) < 6) return; nav.classList.toggle('away', small.matches && y > last); last = y; home(); }, { passive: true });
  small.addEventListener('change', home); home();

  if (!$('bill')) return;

  /* ---------- Money ---------- */
  var RATE = 26000, cur = 'usd';
  function vndOf(el) { return el.dataset.vnd ? +el.dataset.vnd : +el.dataset.usd * RATE; }
  function vnd(v) { var step = v >= 1e5 ? 1e4 : 1e3; return (Math.round(v / step) * step).toLocaleString('en-US') + '₫'; }
  function usd(v, full) { return '$' + (full || v % 1 ? v.toFixed(2) : v); }

  /* ---------- The bill adds itself up ---------- */
  var bill = $('bill'), scene = bill.querySelector('.bill-scene'), rows = [].slice.call($('bill-list').children), sum = $('bill-n'), queued = false, began = 0;
  function tally() {
    queued = false;
    var r = bill.getBoundingClientRect(), p = calm.matches ? 1 : wide ? (began ? Math.min(1, Math.max(0, performance.now() - began) / 2600) : 0) : Math.max(0, Math.min(1, -r.top / ((r.height - innerHeight) * .82)));
    if (wide && began && p < 1) queue();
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

  if (wide) { // on phones the whole bill is on screen at once, so it plays by itself
    var watch = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { watch.disconnect(); began = performance.now() + 500; queue(); } }, { threshold: .5 }); watch.observe(scene);
  }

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

  /* ---------- The skyline lights up when you reach it ---------- */
  var worth = $('worth');
  if (worth) { var dusk = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { dusk.disconnect(); worth.classList.add('lit'); } }, { threshold: .45 }); dusk.observe(worth); }

  /* ---------- Share ---------- */
  var said = $('said');
  function say(t) { said.textContent = t; said.classList.add('show'); setTimeout(function () { said.classList.remove('show'); }, 2200); }
  $('share').addEventListener('click', function () {
    if (navigator.share) { navigator.share({ title: document.title.split(' | ')[0], url: location.href }).catch(function () {}); return; }
    var no = function () { say('Copy the link from the address bar'); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { say('Link copied'); }, no); else no();
  });
})();

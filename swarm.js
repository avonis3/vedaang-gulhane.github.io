/* app.js loads this file wherever the desktop design shows.
   The swarm: 30,000 dots drawn in one WebGL call.
   Every section has a .stage element. The dots take that stage's shape and
   sit exactly on its box, and fly to the next one as it scrolls into view. */
(function () {
  'use strict';
  var N = 30000;
  var canvas = document.getElementById('swarm');
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var small = matchMedia('(max-width: 900px)'), photo = document.querySelector('.me'), shown = -1;
  var gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl || !window.PORTRAIT) { document.documentElement.classList.add('no-gl'); return; }

  /* ---------- shapes: x, y in -1..1 of the stage box, size as a share of its width ---------- */
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var R = rng(1801);
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = R() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pack(pts) { // pad to N with zero-size dots hiding under real ones
    var out = new Float32Array(N * 4), n = pts.length;
    for (var i = 0; i < N; i++) {
      var p = pts[i < n ? i : (R() * n | 0)];
      out[i * 4] = p[0]; out[i * 4 + 1] = p[1]; out[i * 4 + 2] = i < n ? p[2] : 0; out[i * 4 + 3] = p[3] || 0;
    }
    return out;
  }

  function portrait() {
    var P = window.PORTRAIT, raw = atob(P.data), pts = [];
    for (var j = 0; j < P.rows; j++) for (var i = 0; i < P.cols; i++) {
      var d = raw.charCodeAt(j * P.cols + i) / 255;
      if (d < .03) continue;
      pts.push([((i + (j % 2 ? .5 : 0) + .25) / P.cols) * 2 - 1, ((j + .5) / P.rows) * 2 - 1, .0067 * Math.sqrt(d)]);
    }
    return pack(shuffle(pts).slice(0, N));
  }
  function lanes() { // z is in CSS px here, w is the lane
    var pts = [];
    for (var i = 0; i < N; i++) {
      var l = i % 6, on = i < 1500;
      pts.push([R(), ((l + .5) / 6) * 2 - 1 + (R() - .5) * .16, on ? 9 + R() * 13 : 0, l]);
    }
    return pack(pts);
  }
  function blocks() { // one cell on the left, eighty on the right, same size
    var pts = [], cw = 2 / 12, ch = 2 / 8, k = 19, cells = [[0, 7]];
    for (var c = 2; c < 12; c++) for (var r = 0; r < 8; r++) cells.push([c, r]);
    cells.forEach(function (q) {
      for (var a = 0; a < k; a++) for (var b = 0; b < k; b++)
        pts.push([-1 + cw * (q[0] + .05 + .9 * (a + .5) / k), -1 + ch * (q[1] + .05 + .9 * (b + .5) / k), .0037]);
    });
    return pack(shuffle(pts));
  }
  function loop() { // x: place along the track, y: offset across it in px
    var pts = [];
    for (var i = 0; i < N; i++) { var o = R() + R() + R() - 1.5; pts.push([R(), o * 9, i < 6500 ? 1.4 + R() * 2.4 : 0, .6 + R() * .8]); }
    return pack(pts);
  }
  function crowd() {
    var pts = [], g = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) { var r = Math.sqrt((i + .5) / N) * .995, t = i * g; pts.push([Math.cos(t) * r, Math.sin(t) * r, .0037]); }
    return pack(shuffle(pts));
  }
  function none() { var pts = []; for (var i = 0; i < N; i++) pts.push([R() * 2 - 1, R() * 2 - 1, 0]); return pack(pts); }
  function scatter() { var pts = []; for (var i = 0; i < N; i++) pts.push([(R() * 2 - 1) * 1.9, (R() * 2 - 1) * 1.1 - .2, .001 + R() * .0025]); return pack(pts); }
  function bubble() {
    var w = 800, h = 600, c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000';
    var l = 10, t = 10, r = 790, b = 470, q = 90;
    x.beginPath(); x.moveTo(l + q, t); x.arcTo(r, t, r, b, q); x.arcTo(r, b, l, b, q);
    x.lineTo(250, b); x.lineTo(80, 590); x.lineTo(112, b); x.arcTo(l, b, l, t, q); x.arcTo(l, t, r, t, q); x.closePath(); x.fill();
    x.globalCompositeOperation = 'destination-out';
    x.font = '900 400px Anybody, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillText('hi', w / 2, 385);
    var d = x.getImageData(0, 0, w, h).data, count = 0;
    for (var i = 3; i < d.length; i += 4) if (d[i] > 128) count++;
    var s = Math.sqrt(count / N) * 1.003, pts = [];
    for (var yy = s / 2; yy < h; yy += s) for (var xx = s / 2; xx < w; xx += s)
      if (d[((yy | 0) * w + (xx | 0)) * 4 + 3] > 128) pts.push([xx / w * 2 - 1, yy / h * 2 - 1, s / w * 1.02]);
    return pack(shuffle(pts).slice(0, N));
  }

  // kind: 0 fixed, 1 lanes, 2 loop, 3 slow spin. px: sizes are already in px
  var SHAPES = {
    scatter: { make: scatter, kind: 0 }, portrait: { make: portrait, kind: 10 }, lanes: { make: lanes, kind: 1, px: 1 },
    blocks: { make: blocks, kind: 0 }, loop: { make: loop, kind: 2, px: 1 }, crowd: { make: crowd, kind: 3 },
    none: { make: none, kind: 0 }, bubble: { make: bubble, kind: 0 }
  };

  /* ---------- program ---------- */
  var VS = [
    'precision highp float;',
    'attribute vec4 a, b; attribute vec4 seed;',
    'uniform vec4 stA, stB;',            // centre x, y, half w, half h in CSS px
    'uniform vec4 kd;',                  // kind A, kind B, size unit A, size unit B
    'uniform vec2 res; uniform float mixv, time, dpr, pull, halo, swing; uniform vec2 mouse; uniform float pulse[6];',
    'varying float vPill, vLane, vPs;',
    'vec2 track(float s, vec2 h, float r) {',   // walk around a rounded rectangle
    '  float sx = 2.*(h.x-r), sy = 2.*(h.y-r), q = 1.5707963*r; float d = fract(s)*(2.*(sx+sy)+4.*q);',
    '  if (d < sx) return vec2(-h.x+r+d, -h.y); d -= sx;',
    '  if (d < q) { float t = d/r; return vec2(h.x-r+sin(t)*r, -h.y+r-cos(t)*r); } d -= q;',
    '  if (d < sy) return vec2(h.x, -h.y+r+d); d -= sy;',
    '  if (d < q) { float t = d/r; return vec2(h.x-r+cos(t)*r, h.y-r+sin(t)*r); } d -= q;',
    '  if (d < sx) return vec2(h.x-r-d, h.y); d -= sx;',
    '  if (d < q) { float t = d/r; return vec2(-h.x+r-sin(t)*r, h.y-r+cos(t)*r); } d -= q;',
    '  if (d < sy) return vec2(-h.x, h.y-r-d); d -= sy;',
    '  float t = d/r; return vec2(-h.x+r-cos(t)*r, -h.y+r-sin(t)*r);',
    '}',
    'vec3 place(vec4 p, float k, vec4 st, float unit) {',
    '  float size = p.z*unit; vec2 q = p.xy*st.zw;',
    '  if (k > .5 && k < 1.5) {',
    '    float x = fract(p.x + time*(.045+.02*mod(p.w*3.,5.)/5.+seed.x*.02));',
    '    q = vec2((x*2.-1.)*st.z, p.y*st.w + sin(time*.9+seed.y*6.28)*2.);',
    '    float pl = 0.; int l = int(p.w+.5);',
    '    for (int i=0;i<6;i++) if (i==l) pl = pulse[i];',
    '    float g = (x-pl)/.05; size *= smoothstep(0.,.03,x) * (1.+1.5*exp(-g*g)*step(0.,pl));',
    '  } else if (k > 1.5 && k < 2.5) {',
    '    vec2 h = st.zw + p.y; q = track(p.x + time*.022*p.w, h, min(44., h.y));',
    '  } else if (k > 2.5 && k < 3.5) {',
    '    float t = time*.03; q = mat2(cos(t),sin(t),-sin(t),cos(t))*q;',
    '  }',
    '  return vec3(st.xy+q, size);',
    '}',
    'void main() {',
    '  float m = smoothstep(0., 1., clamp((mixv - seed.x*.42)/.58, 0., 1.));',
    '  vec3 A = place(a, kd.x, stA, kd.z), B = place(b, kd.y, stB, kd.w);',
    '  vec3 p = mix(A, B, m); float arc = sin(3.14159*m);',
    '  p.xy += (seed.yz-.5)*arc*swing + vec2(sin(seed.w*6.28+time*.6), cos(seed.w*6.28+time*.5))*arc*40.;',
    '  p.z = max(p.z, arc*(1.2+seed.w*1.6)*step(.45,seed.y));',
    '  if (halo > 0.) { float w = kd.y > 9. ? pow(m,6.) : 0.; w = max(w, kd.x > 9. ? pow(1.-m,6.) : 0.); bool on = kd.y > 9. ? b.z > 0. : a.z > 0.; p.z = (on && w > .02) ? halo*w : 0.; }',
    '  vec2 d = p.xy - mouse; float L = length(d); float f = max(0., 1.-L/130.);',
    '  p.xy += d/max(L,1.)*f*f*64.*pull;',
    '  float la = (halo > 0.) ? 0. : step(.5,kd.x)*step(kd.x,1.5), lb = (halo > 0.) ? 0. : step(.5,kd.y)*step(kd.y,1.5);',
    '  vPill = mix(la, lb, m); vLane = la > .5 ? a.w : b.w;',
    '  vPs = p.z*dpr; gl_PointSize = p.z < .05 ? 0. : max(vPs+1., 1.);',
    '  gl_Position = p.z < .05 ? vec4(2.,2.,0.,1.) : vec4(p.x/res.x*2.-1., 1.-p.y/res.y*2., 0., 1.);',
    '}'].join('\n');
  var FS = [
    'precision highp float;',
    'uniform vec3 inkT, inkB; uniform vec2 dark; uniform float edge, buf, vis; varying float vPill, vLane, vPs;',
    'void main() {',
    '  vec2 q = (gl_PointCoord-.5)*(vPs+1.); float r = vPs*.5;',
    '  float hh = mix(r, r*.42, smoothstep(.5,1.,vPill));',   // dot becomes a message-shaped pill
    '  vec2 e = abs(q)-vec2(r-hh,0.); float s = length(max(e,0.))-hh;',
    '  float al = clamp(.5-s, 0., 1.) * min(1., vPs/1.2); if (al < .01) discard;',
    '  bool below = (buf-gl_FragCoord.y) > edge; vec3 c = below ? inkB : inkT; float dk = below ? dark.y : dark.x;',
    '  float hue = mod(floor(vLane+.5), 3.); vec3 lc = hue < .5 ? vec3(1.,.718,.835) : hue < 1.5 ? vec3(1.) : vec3(.93,.24,.31);',
    '  c = mix(c, lc, vPill*dk); gl_FragColor = vec4(c*al, al)*vis;',
    '}'].join('\n');
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var pr = gl.createProgram();
  try {
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  } catch (e) { console.error(e); document.documentElement.classList.add('no-gl'); return; }
  gl.useProgram(pr);
  var U = {}; ['stA', 'stB', 'kd', 'res', 'mixv', 'time', 'dpr', 'pull', 'halo', 'mouse', 'pulse', 'inkT', 'inkB', 'dark', 'edge', 'buf', 'swing', 'vis'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
  var locA = gl.getAttribLocation(pr, 'a'), locB = gl.getAttribLocation(pr, 'b'), locS = gl.getAttribLocation(pr, 'seed');
  [locA, locB, locS].forEach(function (l) { gl.enableVertexAttribArray(l); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function upload(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
  var seeds = new Float32Array(N * 4); for (var i = 0; i < N * 4; i++) seeds[i] = R();
  gl.bindBuffer(gl.ARRAY_BUFFER, upload(seeds)); gl.vertexAttribPointer(locS, 4, gl.FLOAT, false, 0, 0);
  function buffer(name) { var s = SHAPES[name]; return s.buf || (s.buf = upload(s.make())); }
  function bind(loc, name) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer(name)); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0); }

  /* ---------- page ---------- */
  var INK = { ink: [.137, .039, .173], pink: [1, .718, .835], red: [.851, .11, .188] };
  function rgb(v) { v = v.trim(); return [1, 3, 5].map(function (i) { return parseInt(v.substr(i, 2), 16) / 255; }); }
  var secs = [].slice.call(document.querySelectorAll('.sec')).map(function (el) { return { el: el, ink: INK[el.dataset.ink], dark: el.hasAttribute('data-lanes') ? 1 : 0, ground: rgb(getComputedStyle(el).getPropertyValue('--ground')) }; });
  var stages = [].slice.call(document.querySelectorAll('.stage')).map(function (el) { return { el: el, form: el.dataset.form, sec: el.closest('.sec') }; });
  var W = 0, H = 0, D = 1, dirty = true;
  var root = document.documentElement, wide = root.classList.contains('wide'), sawW = 0, sawH = 0;
  function size() {
    if (wide) { // the canvas sits in the page, a bit taller than the screen, and moves only when you near its edge
      var cw = root.clientWidth, ch = root.clientHeight;
      if (cw === sawW && Math.abs(ch - sawH) < sawH * .2) return; // just the address bar
      sawW = cw; sawH = ch; W = cw; H = Math.min(Math.round(ch * 1.35), root.scrollHeight);
      D = Math.min(1.3, 4096 / H); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); gl.viewport(0, 0, canvas.width, canvas.height); dirty = true; return;
    }
    W = canvas.clientWidth; H = canvas.clientHeight; D = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); gl.viewport(0, 0, canvas.width, canvas.height); dirty = true;
  }
  addEventListener('resize', size); size();

  var mouse = { x: -999, y: -999, tx: -999, ty: -999, pull: 0, want: 0 };
  addEventListener('pointermove', function (e) {
    if (mouse.want === 0) { mouse.x = e.clientX; mouse.y = e.clientY; }
    mouse.tx = e.clientX; mouse.ty = e.clientY; mouse.want = 1;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { mouse.want = 0; });
  addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') mouse.want = 0; });
  addEventListener('pointercancel', function () { mouse.want = 0; });
  addEventListener('scroll', function () { dirty = true; }, { passive: true });

  var pulseAt = [-9, -9, -9, -9, -9, -9], pulses = new Float32Array(6);
  window.swarmPulse = function (l) { pulseAt[l] = performance.now() / 1000; };

  function box(el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; }
  // px-sized shapes shrink a little on narrow screens so the lanes don't clog
  function unit(s, b) { return s.kind === 1 ? Math.max(.56, Math.min(1, b[2] / 500)) : s.px ? 1 : b[2] * 2; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  var cur = ['', ''], born = 0, clock = 0, last = 0;

  function frame(ms) {
    requestAnimationFrame(frame);
    if (small.matches) return;
    var now = ms / 1000, gap = last ? now - last : 0, dt = Math.min(.05, gap); last = now;
    if (calm.matches && !dirty) return;
    dirty = false;
    if (!born) born = now;
    if (!calm.matches) clock += dt;

    // which two shapes are we between?
    var k = 0, t = 0;
    for (var i = stages.length - 1; i > 0; i--) {
      t = clamp((H * .84 - stages[i].sec.getBoundingClientRect().top) / (H * .7));
      if (t > 0) { k = i; break; }
    }
    var A = stages[Math.max(0, k - 1)], B = stages[k], from = A.form, to = B.form, sa = box(A.el), sb = box(B.el);
    if (k === 0) {
      if (gap > .25) born = -9; // too slow to animate: go straight to the photo
      var intro = calm.matches ? 1 : clamp((now - born - .15) / 2);
      from = 'scatter'; t = 1 - Math.pow(1 - intro, 2.2);
    }
    if (calm.matches) t = t > .5 ? 1 : 0;
    // dots gather into the photo, and the photo breaks into dots on the way down
    var see = k === 0 ? clamp((intro - .8) / .2) : k === 1 ? 1 - clamp(t / .1) : 0;
    if (see !== shown) { photo.style.opacity = shown = see; canvas.style.opacity = Math.min(1, (1 - see) * 2); }
    if (cur[0] !== from) { bind(locA, from); cur[0] = from; }
    if (cur[1] !== to) { bind(locB, to); cur[1] = to; }

    // ink flips where one section's ground meets the next
    var top = secs[0], bot = secs[0], edge = 1e6;
    for (i = 0; i < secs.length; i++) {
      var y = secs[i].el.getBoundingClientRect().top;
      if (y <= 0) { top = bot = secs[i]; } else if (y < H) { bot = secs[i]; edge = y; break; } else break;
    }

    mouse.x += (mouse.tx - mouse.x) * .22; mouse.y += (mouse.ty - mouse.y) * .22; mouse.pull += ((calm.matches ? 0 : mouse.want) - mouse.pull) * .1;
    for (i = 0; i < 6; i++) { var p = (now - pulseAt[i]) / 1.6; pulses[i] = p >= 0 && p <= 1.1 ? p : -1; }

    var SA = SHAPES[from], SB = SHAPES[to];
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4fv(U.stA, sa); gl.uniform4fv(U.stB, sb);
    gl.uniform4f(U.kd, SA.kind, SB.kind, unit(SA, sa), unit(SB, sb));
    gl.uniform2f(U.res, W, H); gl.uniform1f(U.mixv, t); gl.uniform1f(U.time, clock); gl.uniform1f(U.dpr, D);
    gl.uniform2f(U.mouse, mouse.x, mouse.y); gl.uniform1f(U.pull, mouse.pull); gl.uniform1fv(U.pulse, pulses);
    gl.uniform1f(U.swing, H * .5); gl.uniform1f(U.vis, 1);
    gl.uniform1f(U.edge, edge * D); gl.uniform1f(U.buf, canvas.height); gl.uniform2f(U.dark, top.dark, bot.dark);
    if (from === 'portrait' || to === 'portrait') {
      gl.uniform1f(U.halo, (to === 'portrait' ? sb : sa)[2] * 2 * .0125);
      gl.uniform3fv(U.inkT, top.ground); gl.uniform3fv(U.inkB, bot.ground);
      gl.drawArrays(gl.POINTS, 0, N);
    }
    gl.uniform1f(U.halo, 0);
    gl.uniform3fv(U.inkT, top.ink); gl.uniform3fv(U.inkB, bot.ink);
    gl.drawArrays(gl.POINTS, 0, N);
  }

  /* ---------- Phones and tablets: zoomed out, several sections are on screen at once,
     so every stage gathers its own dots the first time it comes into view ---------- */
  var at = 0, SOME = { lanes: 1500, loop: 6500 }; // the other dots in these shapes have no size
  function tall(ms) {
    requestAnimationFrame(tall);
    if (small.matches) return;
    var now = ms / 1000, gap = last ? now - last : 0; last = now;
    if (!calm.matches) clock += Math.min(.05, gap);
    var vv = window.visualViewport, seenTop = vv ? vv.pageTop : scrollY, seenH = vv ? vv.height : innerHeight, end = root.scrollHeight - H;
    if ((seenTop < at + 80 && at > 0) || (seenTop + seenH > at + H - 80 && at < end)) {
      var to = Math.round(Math.max(0, Math.min(end, seenTop + seenH / 2 - H / 2)));
      if (to !== at) { at = to; canvas.style.transform = 'translateY(' + at + 'px)'; dirty = true; }
    }
    var o = canvas.getBoundingClientRect(), draw = [], busy = dirty;
    stages.forEach(function (s) {
      if (s.form === 'none') return;
      var b = box(s.el); b[0] -= o.left; b[1] -= o.top;
      if (b[1] + b[3] < 0 || b[1] - b[3] > H) return;
      var mid = b[1] + at;
      if (!s.born && mid > seenTop - b[3] && mid - b[3] * .5 < seenTop + seenH * .96) s.born = now;
      var x = calm.matches ? 1 : s.born ? clamp((now - s.born - .15) / 2) : 0;
      if (s.form === 'portrait') {
        if (s.born && gap > .25 && x < 1) { s.born = -9; x = 1; } // too slow to animate: go straight to the photo
        var see = clamp((x - .8) / .2);
        if (see !== shown) { photo.style.opacity = shown = see; busy = true; }
        if (see === 1) return;
        draw.push({ s: s, b: b, t: 1 - Math.pow(1 - x, 2.2), vis: Math.min(1, (1 - see) * 2) }); busy = true; return;
      }
      if (!x) return;
      if (x < 1 || (SHAPES[s.form].kind && !calm.matches)) busy = true;
      draw.push({ s: s, b: b, t: x, vis: 1 });
    });
    if (!busy) return;
    dirty = false;
    gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
    pulses.fill(-1);
    draw.forEach(function (d) {
      var S = SHAPES[d.s.form], sec = secs.filter(function (q) { return q.el === d.s.sec; })[0], r = d.s.sec.getBoundingClientRect(), n = SOME[d.s.form] || N;
      gl.scissor(0, Math.round((H - (r.bottom - o.top)) * D), canvas.width, Math.round(r.height * D)); // dots stay on their own ground
      bind(locA, 'scatter'); bind(locB, d.s.form);
      gl.uniform4fv(U.stA, d.b); gl.uniform4fv(U.stB, d.b);
      gl.uniform4f(U.kd, 0, S.kind, unit(SHAPES.scatter, d.b), unit(S, d.b));
      gl.uniform2f(U.res, W, H); gl.uniform1f(U.mixv, d.t); gl.uniform1f(U.time, clock); gl.uniform1f(U.dpr, D); gl.uniform1f(U.swing, 420);
      gl.uniform2f(U.mouse, -999, -999); gl.uniform1f(U.pull, 0); gl.uniform1fv(U.pulse, pulses);
      gl.uniform1f(U.edge, 1e6); gl.uniform1f(U.buf, canvas.height); gl.uniform2f(U.dark, sec.dark, sec.dark); gl.uniform1f(U.vis, d.vis);
      if (d.s.form === 'portrait') {
        gl.uniform1f(U.halo, d.b[2] * 2 * .0125); gl.uniform3fv(U.inkT, sec.ground); gl.uniform3fv(U.inkB, sec.ground); gl.drawArrays(gl.POINTS, 0, n);
      }
      gl.uniform1f(U.halo, 0); gl.uniform3fv(U.inkT, sec.ink); gl.uniform3fv(U.inkB, sec.ink); gl.drawArrays(gl.POINTS, 0, n);
    });
  }
  // the speech bubble is cut from the display font, so wait for it before building anything lazily
  document.documentElement.classList.add('gl');
  var go = function () { dirty = true; requestAnimationFrame(wide ? tall : frame); };
  if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('900 100px Anybody', 'hi'), new Promise(function (r) { setTimeout(r, 1500); })]).then(go, go); else go();
  canvas.addEventListener('webglcontextlost', function () { document.documentElement.classList.add('no-gl'); });
})();

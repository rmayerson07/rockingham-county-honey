/* Motion layer for the static site. No libraries, no network calls.
   See motion.css for how it is switched off. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('anim')) return;
  window.__motion = true; // tells the fallback in index.html that we arrived
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const make = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.append(e); return e; };
  const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const SIZE = { 1: [96, 83, -1], 2: [112, 110, 1], 3: [104, 89, -1] }; // width, height, which way it faces

  /* ---- bees, cut from the hive engraving ---- */
  function bee(kind, width, parent) {
    const [w, h, face] = SIZE[kind], el = make('span', 'bee b' + kind, parent);
    el.setAttribute('aria-hidden', 'true'); el.style.width = width + 'px'; el.style.height = width * h / w + 'px';
    for (const part of ['body', 'wing']) { const im = make('img', part[0], el); im.alt = ''; im.src = `assets/bee-${kind}-${part}.webp`; }
    let dir = 1, px = null;
    return { el, put(x, y, tilt = 0) {
      if (px !== null && Math.abs(x - px) > .25) dir += (Math.sign(x - px) - dir) * .16; px = x;
      const d = dir < 0 ? -1 : 1;
      el.style.transform = `translate(${x - width / 2}px,${y - width * h / w / 2}px) scaleX(${d * face}) rotate(${tilt * face}deg)`;
    } };
  }
  const visible = new Map(), watch = new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting)), { rootMargin: '80px' });
  const flying = []; // [element that must be on screen, step(time)]
  const fly = (el, step) => { watch.observe(el); flying.push([el, step]); };

  /* hero: the three bees leave the engraving and circle the hive; two more cross the photo */
  const skep = $('.hero-skep');
  if (skep) {
    const box = make('div', 'hero-skep live'); skep.replaceWith(box); skep.className = ''; box.append(skep); skep.src = 'assets/skep-hive.webp';
    const crew = [[1, .81, .17, 0], [2, .13, .28, 2], [3, .87, .52, 4]].map(([k, x, y, p]) => ({ b: bee(k, 34, box), x, y, p }));
    const burst = [];
    fly(box, t => {
      const w = box.clientWidth, h = box.clientHeight;
      for (const c of crew) c.b.put(c.x * w + Math.cos(t * .9 + c.p) * w * .2 + Math.sin(t * 2.1 + c.p) * 6, c.y * h + Math.sin(t * 1.3 + c.p) * h * .13, Math.sin(t * 1.7 + c.p) * 8);
      for (let i = burst.length - 1; i >= 0; i--) { const q = burst[i], u = t - q.t; if (u > 2.4) { q.b.el.remove(); burst.splice(i, 1); continue; }
        q.b.put(w * .3 + Math.cos(q.a) * u * q.v, h * .78 + Math.sin(q.a) * u * q.v - u * 30 + Math.sin(u * 7 + q.a) * 12, Math.sin(u * 6) * 12); q.b.el.style.opacity = clamp(u * 6) * clamp((2.4 - u) * 2); }
    });
    box.addEventListener('click', () => { if (burst.length < 16) for (let i = 0; i < 8; i++) burst.push({ b: bee(1 + i % 3, 22 + Math.random() * 14, box), a: Math.PI + i / 7 * Math.PI + Math.random() * .3, v: 90 + Math.random() * 110, t: performance.now() / 1000 }); });
    const art = $('.hero-art'), sky = make('div', 'sky', art), pair = [[bee(3, 46, sky), 0, 1], [bee(2, 38, sky), 3.4, .78]];
    fly(art, t => { const w = art.clientWidth, h = art.clientHeight; for (const [b, p, v] of pair) { const u = t * .42 * v + p; b.put(w * (.5 + .47 * Math.sin(u)) , h * (.42 + .36 * Math.sin(u * 1.62 + p)) + Math.sin(t * 3 + p) * 6, Math.cos(u * 1.62 + p) * 12); } });
  }

  /* a bee with a dotted trail in the space above a section */
  const NS = 'http://www.w3.org/2000/svg';
  function flight(sec, i, dark) {
    if (!sec) return;
    const strip = make('div', 'flight' + (dark ? ' on-dark' : '')); sec.prepend(strip);
    const id = 'trail' + i, svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<mask id="${id}" maskUnits="userSpaceOnUse" x="-60" y="-20" width="4000" height="160"><path fill="none" stroke="#fff" stroke-width="8"/></mask><path fill="none" stroke="${dark ? '#d2b67c' : '#9a6e1d'}" stroke-width="2" stroke-linecap="round" stroke-dasharray=".1 9" mask="url(#${id})"/>`;
    strip.append(svg); const [m, line] = svg.querySelectorAll('path'), b = bee(1 + i % 3, 40, strip); let len = 0, W = 0, start = null;
    const lay = () => { W = strip.clientWidth; const c = W * (i % 2 ? .62 : .36), r = 24, L = -50, R = W + 50;
      // one lazy wave, a loop, and out the other side
      const d = `M${L} 62C${c * .3} 14 ${c * .6} 86 ${c - 8} 70C${c + 58} 62 ${c + 52} ${60 - r * 2} ${c + 14} ${60 - r * 2}C${c - 26} ${60 - r * 2} ${c - 20} 72 ${c + 40} 70C${c + (R - c) * .4} 66 ${c + (R - c) * .6} 22 ${R} 46`;
      m.setAttribute('d', d); line.setAttribute('d', d); len = m.getTotalLength(); m.style.strokeDasharray = len; };
    new ResizeObserver(lay).observe(strip); lay();
    fly(strip, t => {
      start ??= t + .4; const T = 5.5 + W / 420, u = (t - start) / T; if (u < 0) return; if (u > 2.1) { start = t; return; }
      const back = i % 2, p = clamp(u), at = back ? len * (1 - p) : len * p, q = m.getPointAtLength(at);
      m.style.strokeDashoffset = back ? -(len * (1 - p)) : len * (1 - p); line.style.opacity = u < 1 ? .75 : clamp(1.7 - u) ;
      b.el.style.opacity = u < 1 ? 1 : 0; b.put(q.x, q.y - 6, Math.sin(t * 5) * 6);
    });
  }
  flight($('#honey'), 1); flight($('#promise'), 2, true); flight($('#visit'), 3); flight($('.news'), 4);
  const bye = $('.foot-bottom .script'); if (bye) bee(2, 28, bye).el.classList.add('light');

  /* ---- honey thread under the nav ---- */
  const nav = $('header.nav'), thread = nav && make('div', 'thread', nav), fill = thread && make('i', '', thread), bead = thread && make('b', '', thread);

  /* ---- living photos: the photo's own pixels, moved on the graphics card ----
     A small map image says what may move: red = sky, green = grass, leaves and flowers.
     People, the path, the jars and their labels are black in the map, so they never move.
     If anything here fails, the ordinary photo underneath simply stays visible. */
  const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `assets/${n}.webp`; });
  const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
  const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D photo, map, sky, moth; uniform float t, amp, hasSky, hasMoth; uniform vec2 size; uniform vec4 box;
void main(){
  vec4 m = texture(map, uv);
  float gust = .55 + .45*sin(uv.x*6. - t*.8 + 1.5*sin(uv.y*4.+t*.2));
  vec2 d = vec2(sin(t*1.45+uv.x*8.+uv.y*5.) + .45*sin(t*2.6+uv.x*24.+uv.y*13.), .22*sin(t*1.9+uv.x*19.)) * m.g*gust*amp/size;
  vec3 c = texture(photo, uv+d).rgb;
  if(hasSky > .5){
    float k = .32;                                             // the sky picture covers the top 32% of the photo
    if(uv.y < k && m.r > 0.){
      vec2 q = vec2(uv.x, uv.y/k), w = .005*vec2(sin(q.y*9.+t*.13)-sin(q.y*9.), sin(q.x*8.+t*.17)-sin(q.x*8.));
      vec3 still = texture(sky, q).rgb, moved = texture(sky, q + w - vec2(t*.013, 0.)).rgb;
      c = mix(c + m.r*(moved-still), moved, smoothstep(.9, 1., m.r));
    }
    float s = sin(uv.x*5.-t*.17+uv.y*3.) * sin(uv.x*2.3-t*.11+uv.y*7.+1.);   // cloud shadow crossing the field
    c *= 1. - .13*smoothstep(.05,.75,s)*smoothstep(.3,.4,uv.y)*min(1.,t*.25);
  }
  if(hasMoth > .5){ vec2 q = (uv*size-box.xy)/box.zw; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 b = texture(moth,q); c = c*(1.-b.a)+b.rgb; } }
  o = vec4(c,1.);
}`;
  function mothPainter(gap, body, wing) {
    const K = 3, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 160 * K; cv.height = 130 * K;
    const RX = 75, RY = 58; // where the wing meets the body, in the cut-out's own pixels
    const flap = (a, alpha, fore) => { g.save(); g.globalAlpha = alpha; g.translate(RX, RY); g.rotate(a); g.scale(1, fore); g.drawImage(wing, -RX, -RY, 160, 130); g.restore(); };
    return { cv, draw(t) {
      g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, 160, 130); g.drawImage(gap, 0, 0, 160, 130);
      const cyc = t % 9, away = cyc > 5.2 && cyc < 7.4 ? Math.sin((cyc - 5.2) / 2.2 * Math.PI) ** 2 : 0; // backs off the bloom, then returns to feed
      const x = Math.sin(t * 2.3) * 1.5 + away * 17, y = Math.sin(t * 3.1) * 1.8 - away * 13, r = Math.sin(t * 1.9) * .035 - away * .13;
      g.save(); g.translate(RX + x, RY + y); g.rotate(r); g.translate(-RX, -RY);
      const ph = t * TAU * 8.5, at = p => .16 + .62 * Math.sin(p);
      g.filter = 'brightness(.62)'; flap(at(ph - .5) - .3, .55, .8); g.filter = 'none';                       // far wing
      g.drawImage(body, 0, 0, 160, 130);
      for (const [dp, al] of [[-.55, .3], [-.28, .45], [0, .85]]) flap(at(ph + dp), al, .72 + .28 * Math.abs(Math.cos(ph + dp)));
      g.restore();
    } };
  }
  function alive(shot, im, opt, layers) {
    const start = async () => {
      const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: false, alpha: false }); if (!gl) return;
      const [map, sky, ...bug] = await Promise.all([load(opt.map), opt.sky ? load(opt.sky) : null, ...(opt.moth ? ['moth-gap', 'moth-body', 'moth-wing'].map(load) : [])]);
      if (!im.complete || !im.naturalWidth) { im.loading = 'eager'; await im.decode(); }
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      const U = n => gl.getUniformLocation(prog, n), W = im.naturalWidth, H = im.naturalHeight, moth = opt.moth && mothPainter(...bug);
      const tex = (unit, name, src, mip) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(U(name), unit);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
      tex(0, 'photo', im, true); tex(1, 'map', map, true); if (sky) tex(2, 'sky', sky, true); else gl.uniform1i(U('sky'), 1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (moth) { moth.draw(0); tex(3, 'moth', moth.cv); } else gl.uniform1i(U('moth'), 1);
      gl.uniform2f(U('size'), W, H); gl.uniform1f(U('amp'), opt.amp); gl.uniform1f(U('hasSky'), sky ? 1 : 0); gl.uniform1f(U('hasMoth'), moth ? 1 : 0); gl.uniform4f(U('box'), 500, 510, 160, 130);
      const T = U('t'), fit = () => { const k = Math.min(1, Math.max(shot.clientWidth / W, shot.clientHeight / H) * 1.08 * Math.min(2, devicePixelRatio || 1)); cv.width = Math.round(W * k); cv.height = Math.round(H * k); gl.viewport(0, 0, cv.width, cv.height); };
      new ResizeObserver(fit).observe(shot); fit(); cv.setAttribute('aria-hidden', 'true'); cv.style.transform = im.style.transform; im.after(cv); layers.push(cv);
      cv.addEventListener('webglcontextlost', () => { cv.style.display = 'none'; });
      let last = 0, clock = 0;
      fly(shot, now => { const gap = moth ? .014 : .03; if (now - last < gap) return; clock += Math.min(.1, now - last); last = now;
        if (moth) { moth.draw(clock); gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, moth.cv); }
        gl.uniform1f(T, clock); gl.drawArrays(gl.TRIANGLES, 0, 3); cv.classList.add('on'); });
    };
    const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); start().catch(() => {}); } }, { rootMargin: '700px' }); near.observe(shot);
  }

  /* ---- photos ---- */
  const shots = [];
  for (const [sel, glow, live] of [['.hero-frame', '52% 57%', { map: 'hero-map', amp: 3.2 }], ['.story-photo', 0, { map: 'meadow-map', sky: 'meadow-sky', amp: 3.4 }], ['.product-photo', '31% 76%', { map: 'product-map', amp: 3.6 }], ['.extra-photo'], ['.visit-photo', 0, { map: 'thistle-map', moth: true, amp: 3.2 }]]) {
    const im = $(sel + ' img'); if (!im) continue;
    const shot = make('div', 'shot'); im.replaceWith(shot); shot.append(im); const layers = [im]; shots.push([shot, layers]); if (live) alive(shot, im, live, layers);
    if (glow) { make('span', 'glow', shot).style.background = `radial-gradient(ellipse 24% 27% at ${glow},rgba(255,205,70,1),rgba(255,190,40,.55) 55%,transparent)`; make('span', 'glint', shot); }
  }

  /* ---- comb filling behind Hive to Jar ---- */
  const promise = $('.promise');
  if (promise) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); promise.prepend(cv);
    let W, H, cells = [], t0 = null; const R = 34;
    const lay = () => { W = promise.clientWidth; H = promise.clientHeight; const d = Math.min(2, devicePixelRatio || 1); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); cells = [];
      for (let r = -1; r * R * 1.5 < H + R; r++) for (let c = -1; c * R * 1.732 < W + R; c++) { const x = (c + (r & 1 ? .5 : 0)) * R * 1.732, y = r * R * 1.5, n = Math.abs(Math.sin(r * 91.7 + c * 47.3) * 9973) % 1; cells.push([x, y, n, clamp((x / W - (W < 760 ? .1 : .38)) * 1.5) * (.35 + .65 * n)]); } };
    new ResizeObserver(lay).observe(promise); lay();
    const hex = (x, y, r) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.sin(i / 6 * TAU) * r, y + Math.cos(i / 6 * TAU) * r); g.closePath(); };
    let last = 0;
    fly(promise, t => {
      const b = promise.getBoundingClientRect(); if (t0 === null) { if (b.top > innerHeight * .75) return; t0 = t; } if (t - last < .04) return; last = t;
      g.clearRect(0, 0, W, H); const u = (t - t0) / 5;
      for (const [x, y, n, a] of cells) { if (a <= 0) continue; const f = clamp(u * 1.7 - (1 - x / W) * .7 - n * .6);
        hex(x, y, R - 1.5); g.strokeStyle = `rgba(210,182,124,${.13 * a})`; g.lineWidth = 1; g.stroke();
        if (f > 0) { const s = .5 + .5 * Math.sin(t * .8 - (x + y) / 170); hex(x, y, (R - 5) * Math.sqrt(f)); g.fillStyle = `rgba(189,138,44,${a * (.13 + .12 * s)})`; g.fill(); } }
    });
  }

  /* ---- reveals ---- */
  // handwritten bits start fully clipped, which an observer reads as off screen, so their parent is watched instead
  const pens = new Map(), seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { (pens.get(e.target) || [e.target]).forEach(x => x.classList.add('in')); e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -9% 0px', threshold: .08 });
  const rv = (sel, cls = '', step = .1, base = 0) => $$(sel).forEach((e, i) => { e.classList.add('rv', ...cls.split(' ').filter(Boolean)); e.style.setProperty('--d', base + i * step + 's'); if (cls === 'pen') { const up = e.parentElement; pens.set(up, [...(pens.get(up) || []), e]); seen.observe(up); } else seen.observe(e); });
  rv('.story-photo,.product-photo,.extra-photo', 'frame', 0); rv('.visit-photo', 'frame', 0); $('.visit-photo')?.style.setProperty('--r', '-3deg');
  rv('.story-photo .tag', 'pop', 0, .7); rv('.product-photo .seal', 'pop', 0, .7);
  rv('.story-copy > :not(.sig)', '', .12); rv('.sig', 'pen', 0, .35);
  rv('#honey .sec-head', '', 0); rv('.product-copy > *', '', .08); rv('.tasting span', '', .13, .3); rv('.extra-copy,.extra-buy', '', .15);
  rv('.promise .sec-head', '', 0); rv('.pcol', '', .18); rv('.visit-copy > *', '', .08); rv('.news .inner > *', '', .1);
  rv('.sec-head h2 .script,.news h2 .script', 'pen', 0, .45);

  /* hero numbers count up to what the page already says */
  $$('.hero-meta b').forEach(b => { const m = b.textContent.match(/^(\d+)(%?)$/); if (!m) return; const end = +m[1], a = performance.now() + 1100, text = b.textContent; b.textContent = '0' + m[2];
    const run = n => { const u = clamp((n - a) / 1300); b.textContent = u < 1 ? Math.round(end * (1 - (1 - u) ** 3)) + m[2] : text; if (u < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); });

  /* ---- one loop for all of it ---- */
  let lastY = -1;
  requestAnimationFrame(function loop(now) {
    const t = now / 1000, y = scrollY;
    for (const [el, step] of flying) if (visible.get(el)) step(t);
    if (y !== lastY) { lastY = y; const max = root.scrollHeight - innerHeight, p = max > 0 ? clamp(y / max) : 0;
      if (thread) { fill.style.transform = `scaleX(${p})`; bead.style.transform = `translateX(${p * (nav.clientWidth - 5)}px)`; bead.style.opacity = clamp(p * 40); }
      for (const [s, im] of shots) { const b = s.getBoundingClientRect(); if (b.bottom < -50 || b.top > innerHeight + 50) continue; const move = `translateY(${((b.top + b.height / 2) / innerHeight - .5) * -.055 * b.height}px)`; for (const l of im) l.style.transform = move; } }
    requestAnimationFrame(loop);
  });
})();

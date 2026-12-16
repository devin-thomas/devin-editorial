(() => {
'use strict';
const doc = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- entrance (fail-safe) ---------- */
let readied = false;
const ready = () => { if (readied) return; readied = true; requestAnimationFrame(() => doc.classList.add('is-ready')); };
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);
setTimeout(ready, 900);

/* ---------- clock ---------- */
const clocks = document.querySelectorAll('[data-clock]');
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' });
const tick = () => { const t = fmt.format(new Date()) + ' CT'; clocks.forEach((c) => (c.textContent = t)); };
tick(); setInterval(tick, 20000);

/* ---------- nav state ---------- */
const nav = document.getElementById('nav');
const lightSections = [...document.querySelectorAll('.look, .commission')];
const navState = () => {
  const y = scrollY;
  nav.classList.toggle('is-solid', y > innerHeight * 0.6);
  const probe = 40;
  const light = lightSections.some((s) => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom >= probe; });
  nav.classList.toggle('is-light', light);
};
addEventListener('scroll', navState, { passive: true }); navState();

/* mobile sheet */
const burger = document.querySelector('.nav__burger');
const sheet = document.getElementById('sheet');
const setSheet = (open) => {
  burger.setAttribute('aria-expanded', String(open));
  sheet.hidden = !open; document.body.style.overflow = open ? 'hidden' : '';
  nav.classList.toggle('is-light', false);
};
burger.addEventListener('click', () => setSheet(burger.getAttribute('aria-expanded') !== 'true'));
sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setSheet(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) setSheet(false); });
addEventListener('resize', () => { if (innerWidth > 820 && !sheet.hidden) setSheet(false); });

/* ---------- reveals ---------- */
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
}), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.reveal').forEach((el, i) => {
  const sib = el.parentElement ? [...el.parentElement.children].filter((c) => c.classList.contains('reveal')).indexOf(el) : 0;
  el.style.transitionDelay = Math.min(sib, 6) * 0.08 + 's';
  io.observe(el);
});

/* count-up */
const cio = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const el = e.target, to = +el.dataset.count; if (reduce) return;
  const t0 = performance.now(), dur = 1700;
  const step = (t) => { const k = clamp((t - t0) / dur, 0, 1); const v = Math.round(to * (1 - Math.pow(1 - k, 4))); el.textContent = v.toLocaleString('en-US'); if (k < 1) requestAnimationFrame(step); };
  el.textContent = '0'; requestAnimationFrame(step);
}), { threshold: 0.4 });
document.querySelectorAll('[data-count]').forEach((el) => cio.observe(el));

/* ---------- preface word reveal ---------- */
const big = document.querySelector('[data-words]');
if (big) {
  const wrap = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrap(n);
    });
  };
  wrap(big);
  const ws = [...big.querySelectorAll('.w')], N = ws.length;
  let last = -1, pend = false;
  const upd = () => {
    pend = false;
    const r = big.getBoundingClientRect(), vh = innerHeight;
    const p = reduce ? 1 : clamp((0.85 * vh - r.top) / (0.55 * vh + r.height * 0.6), 0, 1);
    if (Math.abs(p - last) < 0.001) return; last = p;
    ws.forEach((w, i) => { const a = i / N - 0.08, b = i / N + 0.06; w.style.opacity = (0.14 + 0.86 * clamp((p - a) / (b - a), 0, 1)).toFixed(3); });
  };
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('resize', upd); upd();
}

/* ---------- covers marquee: duplicate for seamless loop ---------- */
const row = document.querySelector('.covers__row');
if (row && !reduce) [...row.children].forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelector('img').alt = ''; row.appendChild(c); });

/* ---------- HERO PLATES ---------- */
const PLATES = [
  { key: 'nocturne', label: 'Plate I — Nocturne', desc: 'Long exposure. The light moves; he doesn’t.', focal: [0.55, 0.42], num: 'I' },
  { key: 'resonance', label: 'Plate II — Resonance', desc: 'Seated in a field of suspended light.', focal: [0.36, 0.4], num: 'II' },
  { key: 'gilded', label: 'Plate III — Gilded', desc: 'Sculpted gold wings on a white wall.', focal: [0.42, 0.3], num: 'III' },
  { key: 'kyoto', label: 'Plate IV — Kyoto', desc: 'Black on black, under the five-storey pagoda.', focal: [0.58, 0.47], num: 'IV' },
];
const HOLD = 7000;
const hero = document.querySelector('.hero');
const tabs = [...document.querySelectorAll('.plates button')];
const bars = tabs.map((t) => t.querySelector('.bar b'));
const cap = document.querySelector('.hero__caption');
const capL = document.querySelector('[data-plate-label]');
const capD = document.querySelector('[data-plate-desc]');
const numEl = document.querySelector('[data-plate-num]');
const imgs = [...document.querySelectorAll('.hero__fallback img')];
let cur = 0, t0 = performance.now(), heroVisible = true, paused = false;
const big2x = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2) > 1500;
const src = (i) => '/assets/plates/' + PLATES[i].key + (big2x ? '-l' : '-s') + '.webp';

const setUI = (i) => {
  tabs.forEach((t, j) => t.setAttribute('aria-selected', String(j === i)));
  bars.forEach((b, j) => { if (j !== i) b.style.transform = 'scaleX(0)'; });
  cap.classList.add('swap');
  setTimeout(() => { capL.textContent = PLATES[i].label; capD.textContent = PLATES[i].desc; numEl.textContent = PLATES[i].num; cap.classList.remove('swap'); }, 320);
};

/* WebGL */
const canvas = document.getElementById('gl');
let gl = null, prog, texs = [], texSize = [], loaded = [], uni = {}, trans = null;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = [
'precision highp float;varying vec2 v;',
'uniform sampler2D tA,tB;uniform vec2 sA,sB,fA,fB,res,mouse;uniform float prog,time,zA,zB;',
'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}',
'vec2 cover(vec2 uv,vec2 img,vec2 f,float z){float rs=res.x/res.y,ri=img.x/img.y;vec2 sc=rs>ri?vec2(1.,ri/rs):vec2(rs/ri,1.);sc/=z;vec2 o=clamp(f-sc*.5,vec2(0.),vec2(1.)-sc);return o+uv*sc;}',
'void main(){',
' vec2 uv=v; vec2 par=mouse*vec2(.012,.01);',
' float nz=fbm(uv*vec2(3.,2.)+time*.04);',
' float d=(1.-uv.x)*.62+nz*.38; d=uv.x*.62+nz*.38;',
' float m=smoothstep(d-.09,d+.09,prog*1.2-.1);',
' vec2 ua=cover(uv+par+vec2(m*.035,0.),sA,fA,zA);',
' vec2 ub=cover(uv+par*1.4-vec2((1.-m)*.05,0.),sB,fB,zB);',
' vec3 a=texture2D(tA,ua).rgb; vec3 b=texture2D(tB,ub).rgb;',
' vec3 c=mix(a,b,m);',
' float edge=m*(1.-m)*4.; c+=vec3(.79,.64,.42)*edge*.16;',
' c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,.92);',
' c=c*vec3(1.02,1.,.96)+vec3(.012,.010,.008);',
' float vg=smoothstep(1.25,.35,length((uv-.5)*vec2(1.1,1.)));c*=mix(.72,1.,vg);',
' c+=(h(uv*res+fract(time*7.3)*91.)-.5)*.045;',
' gl_FragColor=vec4(c,1.);}'
].join('\n');
const tryGL = () => {
  try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
  if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  try {
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
  } catch (e) { console.warn('GL fallback', e); gl = null; return false; }
  gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['tA', 'tB', 'sA', 'sB', 'fA', 'fB', 'res', 'mouse', 'prog', 'time', 'zA', 'zB'].forEach((k) => (uni[k] = gl.getUniformLocation(prog, k)));
  gl.uniform1i(uni.tA, 0); gl.uniform1i(uni.tB, 1);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  return true;
};
const loadTex = (i) => new Promise((res) => {
  if (loaded[i]) return res();
  const im = new Image(); im.decoding = 'async'; im.src = src(i);
  im.onload = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texs[i] = t; texSize[i] = [im.naturalWidth, im.naturalHeight]; loaded[i] = true; res();
  };
  im.onerror = () => res();
});
const resize = () => {
  if (!gl) return;
  const dpr = Math.min(devicePixelRatio || 1, innerWidth < 820 ? 2 : 1.75);
  const r = canvas.getBoundingClientRect();
  canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
};
let zoomA = 1.08, born = performance.now();
const draw = (now) => {
  const time = now / 1000;
  mouse.x = lerp(mouse.x, mouse.tx, 0.06); mouse.y = lerp(mouse.y, mouse.ty, 0.06);
  let p = 0, a = cur, b = cur;
  if (trans) { p = clamp((now - trans.t) / 1500, 0, 1); p = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; a = trans.from; b = trans.to; if (p >= 1) { trans = null; } }
  const settle = 1 - Math.pow(1 - clamp((now - born) / 1800, 0, 1), 3);
  const kb = (k) => 1.035 + 0.03 * clamp((now - k) / (HOLD + 1500), 0, 1);
  const zA = (trans ? kb(trans.ka) : kb(t0)) + (1 - settle) * 0.06;
  const zB = trans ? 1.035 : zA;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[a]);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[b]);
  const fa = PLATES[a].focal, fb = PLATES[b].focal;
  gl.uniform2f(uni.sA, ...texSize[a]); gl.uniform2f(uni.sB, ...texSize[b]);
  gl.uniform2f(uni.fA, fa[0], 1 - fa[1]); gl.uniform2f(uni.fB, fb[0], 1 - fb[1]);
  gl.uniform2f(uni.res, canvas.width, canvas.height); gl.uniform2f(uni.mouse, mouse.x, mouse.y);
  gl.uniform1f(uni.prog, trans ? p : 0); gl.uniform1f(uni.time, time); gl.uniform1f(uni.zA, zA); gl.uniform1f(uni.zB, zB);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
};
let kaPrev = t0;
const go = async (i, user) => {
  if (i === cur && !trans) return;
  if (trans) return;
  const from = cur; cur = i; setUI(i);
  if (gl) { await loadTex(i); trans = { from, to: i, t: performance.now(), ka: kaPrev }; }
  else { imgs.forEach((im, j) => im.classList.toggle('on', j === i)); }
  t0 = performance.now() + (gl ? 1500 : 600); kaPrev = t0;
  if (user) paused = false;
};
tabs.forEach((t, i) => t.addEventListener('click', () => go(i, true)));
document.querySelector('.plates').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const n = (cur + (e.key === 'ArrowRight' ? 1 : 3)) % 4; go(n, true); tabs[n].focus();
});
/* swipe on hero (touch) */
let sx = null, sy = null;
hero.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
hero.addEventListener('touchend', (e) => {
  if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go((cur + (dx < 0 ? 1 : 3)) % 4, true);
}, { passive: true });
if (finePointer) hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); mouse.tx = ((e.clientX - r.left) / r.width - .5) * 2; mouse.ty = -((e.clientY - r.top) / r.height - .5) * 2; });
new IntersectionObserver((es) => { heroVisible = es[0].isIntersecting; }, { threshold: 0.02 }).observe(hero);
document.addEventListener('visibilitychange', () => { if (!document.hidden) t0 = performance.now(); });

const loop = (now) => {
  requestAnimationFrame(loop);
  if (!heroVisible || document.hidden) return;
  const k = clamp((now - t0) / HOLD, 0, 1);
  if (bars[cur]) bars[cur].style.transform = 'scaleX(' + (trans ? 0 : k).toFixed(4) + ')';
  if (!reduce && !paused && k >= 1 && !trans) go((cur + 1) % 4, false);
  if (gl && loaded[cur]) draw(now);
};
imgs[0].classList.add('on');
if (tryGL()) {
  resize(); addEventListener('resize', resize);
  loadTex(0).then(() => { born = performance.now(); doc.classList.add('gl-on'); [1, 2, 3].forEach((i) => setTimeout(() => loadTex(i), 600 + i * 250)); });
}
requestAnimationFrame(loop);

/* ---------- LOOKBOOK depth runway ---------- */
const look = document.getElementById('lookbook');
const stage = document.getElementById('stage');
const cards = [...stage.querySelectorAll('.card')];
const capEl = document.getElementById('lookcap');
const roll = document.getElementById('roll');
const track = document.getElementById('looktrack');
const CAPS = ['Denim, black cap', 'Camouflage, veiled', 'Dotonbori, after dark', 'Courtyard, cap in hand', 'After hours, chain', 'The desk, headphones on', 'Amber, in motion'];
const N = cards.length;
const D = [-1, 0, 1, 2, 3, 4, 5];
const DESK = { KX: [1.18, .70, .5, .375, .29, .225, .17], KF: [1.12, .9, .79, .72, .67, .635, .61], KH: [1.1, .74, .53, .41, .32, .25, .19], KB: [0, 0, 1.5, 3.5, 6.5, 10, 14], KO: [1, 1, 1, 1, .85, .5, 0] };
const MOB = { KX: [-.5, .5, .72, .84, .92, .98, 1.02], KF: [.84, .84, .755, .70, .665, .64, .62], KH: [.52, .5, .36, .28, .22, .17, .13], KB: [0, 0, 1, 2, 3, 4, 5], KO: [0, 1, 1, .9, .6, .3, 0] };
const interp = (arr, d) => { const x = clamp(d, -1, 5) + 1; const i = Math.min(5, Math.floor(x)); const f = x - i; return arr[i] + (arr[i + 1] - arr[i]) * f; };
let lp = 0, ltarget = 0, lastFront = -1, W = 0, H = 0, T = DESK, baseH = 0, lookActive = false, ringX = 0, ringY = 0, rtx = 0, rty = 0;
const lsize = () => {
  W = stage.clientWidth; H = stage.clientHeight; T = W < 820 ? MOB : DESK;
  baseH = H * (W < 820 ? 0.62 : 0.86);
  cards.forEach((c) => { c.style.height = baseH + 'px'; c.style.width = baseH * 0.75 + 'px'; });
  lp = ltarget; paint(true);
};
const paint = (force) => {
  cards.forEach((c, i) => {
    const d = i - lp;
    if (d < -1.4 || d > 5.2) { if (c.style.visibility !== 'hidden') c.style.visibility = 'hidden'; return; }
    c.style.visibility = '';
    const s = interp(T.KH, d) / (baseH / H);
    const x = interp(T.KX, d) * W - baseH * 0.375;
    const y = interp(T.KF, d) * H - baseH;
    c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
    const bl = interp(T.KB, d) / Math.max(s, .2);
    const f = bl > 0.15 ? 'blur(' + bl.toFixed(1) + 'px)' : 'none';
    if (c._f !== f) { c.style.filter = f; c._f = f; }
    const o = T === MOB ? (d < -.6 ? clamp(1 + (d + .6) * 2.5, 0, 1) : interp(T.KO, d)) : (d < -.15 ? clamp(1 + (d + .15) * 1.9, 0, 1) : interp(T.KO, d));
    c.style.opacity = o.toFixed(3);
    c.style.zIndex = String(100 - Math.round(d * 10));
  });
  const front = clamp(Math.round(lp), 0, N - 1);
  if (front !== lastFront) { lastFront = front; capEl.style.opacity = 0; setTimeout(() => { capEl.textContent = CAPS[front]; capEl.style.opacity = 1; }, 180); }
  const rh = roll.firstElementChild.getBoundingClientRect().height || 64;
  roll.style.transform = 'translateY(' + (-clamp(lp, 0, N - 1) * rh).toFixed(2) + 'px)';
  track.style.transform = 'scaleX(' + (clamp(lp, 0, N - 1) / (N - 1)).toFixed(4) + ')';
};
const lscroll = () => {
  const r = look.getBoundingClientRect();
  const span = look.offsetHeight - innerHeight;
  const k = clamp(-r.top / span, 0, 1);
  const eased = k * (N - 1);
  ltarget = Math.round(eased) + (eased - Math.round(eased)) * 0.35 * 0 + (eased - Math.round(eased));
  lookActive = r.top < innerHeight && r.bottom > 0;
};
let lt = performance.now();
const lloop = (now) => {
  requestAnimationFrame(lloop);
  const dt = Math.min(50, now - lt); lt = now;
  if (!lookActive) return;
  const before = lp;
  lp = reduce ? ltarget : lp + (ltarget - lp) * (1 - Math.exp(-dt * 0.0072));
  if (Math.abs(ltarget - lp) < 0.0004) lp = ltarget;
  if (lp !== before) paint();
  if (finePointer) { ringX += (rtx - ringX) * .32; ringY += (rty - ringY) * .32; ring.style.transform = 'translate3d(' + ringX + 'px,' + ringY + 'px,0)'; }
};
const ring = document.querySelector('.ring');
if (finePointer) {
  stage.addEventListener('pointerenter', () => ring.classList.add('on'));
  stage.addEventListener('pointerleave', () => ring.classList.remove('on'));
  stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); rtx = e.clientX - r.left; rty = e.clientY - r.top; });
  stage.addEventListener('click', (e) => {
    const c = e.target.closest('.card'); if (!c) return;
    const i = +c.dataset.i; const span = look.offsetHeight - innerHeight;
    scrollTo({ top: look.offsetTop + span * (i / (N - 1)), behavior: reduce ? 'auto' : 'smooth' });
  });
}
addEventListener('scroll', lscroll, { passive: true });
addEventListener('resize', () => { lscroll(); lsize(); });
lscroll(); lsize(); requestAnimationFrame(lloop);
})();

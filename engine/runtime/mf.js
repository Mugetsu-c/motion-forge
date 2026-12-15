// motion-forge runtime: everything a film page needs, frame-pure (the picture depends only on t).
// A film page: import * as MF from '/engine/runtime/mf.js'; MF.film({width,height,fps,duration,setup,render}).
// render(t, ctx, f) draws frame t (seconds) on ctx (2D context of the 1080x1920 canvas). No Date.now, no Math.random.

// ---------- math & timing ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
/** progress of t inside [a, b] -> 0..1 (clamped) */
export const seg = (t, a, b) => clamp((t - a) / (b - a));
/** map t from [a,b] to [c,d] with optional easing */
export const remap = (t, a, b, c, d, e = ease.linear) => lerp(c, d, e(seg(t, a, b)));
/** 0 -> 1 -> 0 window: in over [a, a+fi], hold, out over [b-fo, b] */
export const win = (t, a, b, fi = 0.2, fo = 0.2) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));

export const ease = {
  linear: k => k,
  inQuad: k => k * k, outQuad: k => 1 - (1 - k) ** 2, inOutQuad: k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2,
  inCubic: k => k ** 3, outCubic: k => 1 - (1 - k) ** 3, inOutCubic: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2,
  inExpo: k => k === 0 ? 0 : 2 ** (10 * k - 10), outExpo: k => k === 1 ? 1 : 1 - 2 ** (-10 * k),
  inOutExpo: k => k === 0 ? 0 : k === 1 ? 1 : k < .5 ? 2 ** (20 * k - 10) / 2 : (2 - 2 ** (-20 * k + 10)) / 2,
  outQuint: k => 1 - (1 - k) ** 5, inOutQuint: k => k < .5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2,
  /** overshoot s=1.70158 ~ 10 %, s=1.0 ~ 6 % */
  outBack: (k, s = 1.70158) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2,
  outElastic: k => k === 0 || k === 1 ? k : 2 ** (-10 * k) * Math.sin((k * 10 - .75) * (2 * Math.PI) / 3) + 1,
};

/** damped spring 0 -> 1 started at t0; freq in Hz, damp 0..1 (0.3 bouncy, 0.8 calm) */
export function spring(t, t0 = 0, freq = 2.2, damp = 0.45) {
  const x = t - t0; if (x <= 0) return 0;
  const w = 2 * Math.PI * freq, z = clamp(damp, 0.01, 0.99), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + (z * w / wd) * Math.sin(wd * x));
}

/** i-th item of a staggered group: progress with delay i*step */
export const stagger = (t, a, i, step, dur, e = ease.outCubic) => e(seg(t, a + i * step, a + i * step + dur));

/** deterministic PRNG (mulberry32) */
export function rng(seed = 1) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r(); r.pick = arr => arr[Math.floor(r() * arr.length)]; r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  return r;
}
/** smooth 1D value noise, -1..1, deterministic */
export function noise(x, seed = 0) {
  const h = n => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u);
}
/** hand-held drift: {x,y,r} small offsets for a living hold */
export const drift = (t, amp = 6, speed = 0.35, seed = 0) => ({
  x: noise(t * speed, seed) * amp, y: noise(t * speed, seed + 7) * amp, r: noise(t * speed, seed + 13) * amp * 0.0015,
});

// ---------- words (voice timings) ----------
/** W = await MF.words('/project/audio/voice.words.json'); W('МОУШН') -> start sec of 1st match; W('код', 2) -> 2nd; W.end('код') */
export async function words(url) {
  const data = await (await fetch(url)).json();
  const list = (data.words || data).map(w => ({ ...w, key: norm(w.text || w.word) }));
  const find = (q, n = 1) => {
    const k = norm(q); let c = 0;
    for (const w of list) if (w.key === k) { if (++c === n) return w; }  // exact word first
    c = 0; for (const w of list) if (w.key.startsWith(k)) { if (++c === n) return w; }  // then a form of it (пример → примера)
    throw new Error(`word not found: ${q} #${n}`);
  };
  const W = (q, n) => find(q, n).start; W.end = (q, n) => find(q, n).end; W.list = list;
  return W;
}
const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');

// ---------- assets ----------
const cache = new Map();
export function image(url) {
  if (!cache.has(url)) cache.set(url, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image: ' + url)); i.src = url; }));
  return cache.get(url);
}
/** frames extracted by `mf.py frames clip.mp4` -> dir/%05d.jpg ; returns {count, at(t, fps)} */
export async function sequence(dir, count, ext = 'jpg') {
  const imgs = await Promise.all(Array.from({ length: count }, (_, i) => image(`${dir}/${String(i + 1).padStart(5, '0')}.${ext}`)));
  return { count, imgs, at: (t, fps = 30, loop = true) => imgs[loop ? Math.floor(t * fps) % count : Math.min(count - 1, Math.floor(t * fps))] };
}
export async function font(family, url, descriptors = {}) {
  const f = new FontFace(family, `url(${url})`, descriptors); await f.load(); document.fonts.add(f); return f;
}

// ---------- canvas helpers ----------
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
/** draw img covering box (like CSS object-fit: cover); zoom>1 pushes in; ox/oy -1..1 pan */
export function cover(ctx, img, x, y, w, h, { zoom = 1, ox = 0, oy = 0 } = {}) {
  const iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih) * zoom, dw = iw * s, dh = ih * s;
  ctx.drawImage(img, x + (w - dw) / 2 + ox * (dw - w) / 2, y + (h - dh) / 2 + oy * (dh - h) / 2, dw, dh);
}
/** run fn with a transform around (cx, cy): scale, rotation (rad), alpha */
export function withT(ctx, { x = 0, y = 0, cx = 0, cy = 0, s = 1, sx = s, sy = s, r = 0, a = 1, blend } = {}, fn) {
  ctx.save(); ctx.globalAlpha *= a; if (blend) ctx.globalCompositeOperation = blend;
  ctx.translate(x + cx, y + cy); ctx.rotate(r); ctx.scale(sx, sy); ctx.translate(-cx, -cy); fn(ctx); ctx.restore();
}
/**
 * text with tracking and per-character reveal.
 * opts: x,y, size, weight, family, color, align('left'|'center'|'right'), tracking (em), reveal 0..1 (chars),
 * revealMode 'fade'|'rise'|'type', lineHeight, maxWidth (wraps on spaces), stroke {color,width}
 * returns {width, height, lines}
 */
export function text(ctx, str, o = {}) {
  const { x = 0, y = 0, size = 64, weight = 700, family = 'Inter Tight', color = '#fff', align = 'left', tracking = 0,
    reveal = 1, revealMode = 'rise', lineHeight = 1.08, maxWidth = 1e9, stroke, italic = false, baseline = 'alphabetic' } = o;
  ctx.save(); ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px "${family}"`; ctx.textBaseline = baseline;
  const tr = tracking * size, measure = s => [...s].reduce((w, ch) => w + ctx.measureText(ch).width + tr, 0) - (s ? tr : 0);
  const lines = []; for (const para of String(str).split('\n')) {
    let line = ''; for (const wd of para.split(' ')) { const tryL = line ? line + ' ' + wd : wd; if (measure(tryL) > maxWidth && line) { lines.push(line); line = wd; } else line = tryL; }
    lines.push(line);
  }
  const total = lines.reduce((n, l) => n + [...l].length, 0); let shown = reveal * total, idx = 0, maxW = 0;
  lines.forEach((line, li) => {
    const w = measure(line); maxW = Math.max(maxW, w);
    let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; const cy = y + li * size * lineHeight;
    for (const ch of line) {
      const k = clamp(shown - idx); idx++;
      if (k > 0) {
        ctx.save(); const dy = revealMode === 'rise' ? (1 - ease.outCubic(k)) * size * 0.35 : 0;
        ctx.globalAlpha *= revealMode === 'type' ? (k > 0 ? 1 : 0) : ease.outCubic(k);
        if (stroke) { ctx.lineWidth = stroke.width; ctx.strokeStyle = stroke.color; ctx.lineJoin = 'round'; ctx.strokeText(ch, cx, cy + dy); }
        ctx.fillStyle = color; ctx.fillText(ch, cx, cy + dy); ctx.restore();
      }
      cx += ctx.measureText(ch).width + tr;
    }
  });
  ctx.restore(); return { width: maxW, height: lines.length * size * lineHeight, lines };
}

// ---------- finishing (post) ----------
let grainTile;
/** film grain; amount 0..0.2 */
export function grain(ctx, t, amount = 0.06, fps = 30) {
  if (!grainTile) { grainTile = canvas(256, 256); const g = grainTile.getContext('2d'), d = g.createImageData(256, 256), r = rng(7); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
  const f = Math.floor(t * fps), r = rng(f + 1), W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save(); ctx.globalAlpha = amount; ctx.globalCompositeOperation = 'overlay';
  ctx.translate(-Math.floor(r() * 256), -Math.floor(r() * 256)); ctx.fillStyle = ctx.createPattern(grainTile, 'repeat'); ctx.fillRect(0, 0, W + 256, H + 256);
  ctx.restore();
}
export function vignette(ctx, amount = 0.45, color = '0,0,0') {
  const W = ctx.canvas.width, H = ctx.canvas.height, g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, `rgba(${color},0)`); g.addColorStop(1, `rgba(${color},${amount})`); ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
export function flash(ctx, a, color = '#fff') { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.fillStyle = color; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
let splitBuf;
/** chromatic aberration: shift R and B channels by px (horizontal) */
export function rgbSplit(ctx, px = 6) {
  if (px < 0.5) return; const W = ctx.canvas.width, H = ctx.canvas.height;
  splitBuf ||= canvas(W, H); const b = splitBuf.getContext('2d'); b.clearRect(0, 0, W, H); b.drawImage(ctx.canvas, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5;
  ctx.drawImage(tint(splitBuf, '#ff0000'), px, 0); ctx.drawImage(tint(splitBuf, '#0000ff'), -px, 0); ctx.restore();
}
const tintBufs = {};
function tint(src, color) {
  const c = tintBufs[color] ||= canvas(src.width, src.height), g = c.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-over'; return c;
}

// ---------- 3D (Three.js) ----------
/** const T = await MF.three({width,height,fov}); T.THREE, T.scene, T.camera, T.renderer; T.draw(ctx) composites the 3D layer */
export async function three({ width = 1080, height = 1920, fov = 35, alpha = true, shadows = false } = {}) {
  const THREE = await import('three');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 500);
  const loadTex = async url => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { THREE, scene, camera, renderer, loadTex, draw(ctx, x = 0, y = 0) { renderer.render(scene, camera); ctx.drawImage(renderer.domElement, x, y); } };
}
/** load a .glb/.gltf model (from mf.py assets: Poly Pizza, Poly Haven...) */
export async function gltf(url) {
  const { GLTFLoader } = await import('/engine/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  return (await new GLTFLoader().loadAsync(url)).scene;
}

// ---------- the film contract ----------
/**
 * MF.film({ width, height, fps, duration, background: '#fff', motionBlur: 4 | {samples, shutter}, setup: async (ctx) => {}, render: (t, ctx, frame) => {} })
 * The renderer calls window.__MF.frame(i) for every frame and reads the canvas.
 * In a normal browser the page plays itself (scrub with the URL hash #t=12.5) for a quick look.
 */
export function film(spec) {
  const { width = 1080, height = 1920, fps = 30, duration, background = '#fff' } = spec;
  const motionBlur = typeof spec.motionBlur === 'number' ? { samples: spec.motionBlur } : spec.motionBlur;
  // transparent pixels end up on `background` (JPEG has no alpha): set it to the style's page colour on dark styles
  const flatten = () => { ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = background; ctx.fillRect(0, 0, width, height); ctx.restore(); return out; };
  const out = canvas(width, height); out.id = 'mf'; document.body.style.margin = 0; document.body.style.background = '#111'; document.body.appendChild(out);
  out.style.height = '100vh';
  const ctx = out.getContext('2d', { willReadFrequently: true }); // CPU canvas: the GPU path kept old frames under 'overlay' (Chromium bug)
  const acc = motionBlur ? canvas(width, height) : null;
  const draw = (t, f) => { ctx.save(); ctx.clearRect(0, 0, width, height); spec.render(t, ctx, f); ctx.restore(); };
  const ready = (async () => { await spec.setup?.(ctx); await document.fonts.ready; })();
  window.__MF = {
    meta: { width, height, fps, duration, frames: Math.round(duration * fps) },
    ready,
    async frame(i) {
      await ready; const t = i / fps;
      if (!motionBlur || !(motionBlur.samples >= 2)) { draw(t, i); return flatten(); }
      const n = motionBlur.samples, sh = (motionBlur.shutter ?? 0.5) / fps, a = acc.getContext('2d');
      a.clearRect(0, 0, width, height);
      for (let k = 0; k < n; k++) { draw(t + sh * (k / n - 0.5), i); a.globalAlpha = 1 / (k + 1); a.drawImage(out, 0, 0); }
      a.globalAlpha = 1; ctx.clearRect(0, 0, width, height); ctx.drawImage(acc, 0, 0); return flatten();
    },
  };
  if (!navigator.webdriver) ready.then(() => {
    const t0 = parseFloat((location.hash.match(/t=([\d.]+)/) || [])[1] || 0), start = performance.now();
    const loop = () => { const t = (t0 + (performance.now() - start) / 1000) % duration; draw(t, Math.floor(t * fps)); requestAnimationFrame(loop); };
    loop();
  });
}

// ---------- bundled fonts (OFL, Cyrillic) ----------
const V = { weight: '100 900' };
// family -> [[file, descriptors], ...]; variable fonts cover all weights with one file
const FONT_FILES = {
  'Inter Tight': [['InterTight.ttf', V]], 'Unbounded': [['Unbounded.ttf', V]], 'Montserrat': [['Montserrat.ttf', V]],
  'Onest': [['Onest.ttf', V]], 'Oswald': [['Oswald.ttf', V]], 'JetBrains Mono': [['JetBrainsMono.ttf', V]],
  'Playfair Display': [['PlayfairDisplay.ttf', V], ['PlayfairDisplay-Italic.ttf', { weight: '400 900', style: 'italic' }]],
  'Rubik Mono One': [['RubikMonoOne.ttf', {}]], 'Caveat': [['Caveat.ttf', V]], 'PT Mono': [['PTMono.ttf', {}]],
  'PT Serif': [['PTSerif-Regular.ttf', { weight: '400' }], ['PTSerif-Bold.ttf', { weight: '700' }], ['PTSerif-Italic.ttf', { weight: '400', style: 'italic' }]],
  'Manrope': [['Manrope.ttf', V]], 'Martian Mono': [['MartianMono.ttf', V]], 'Sofia Sans Extra Condensed': [['SofiaSansExtraCondensed.ttf', V]],
  'Golos Text': [['GolosText.ttf', V]], 'IBM Plex Sans': [['IBMPlexSans.ttf', V]], 'Tektur': [['Tektur.ttf', V]],
  'IBM Plex Mono': [['IBMPlexMono-Regular.ttf', { weight: '400' }], ['IBMPlexMono-SemiBold.ttf', { weight: '600' }]],
};
/** await MF.fonts() loads every bundled family; MF.fonts(['Onest']) loads some. Others: MF.font(family, url, descriptors) */
export async function fonts(list = Object.keys(FONT_FILES)) {
  const miss = list.filter(f => !FONT_FILES[f]); if (miss.length) throw new Error('not bundled: ' + miss.join(', ') + ' (use MF.font)');
  await Promise.all(list.flatMap(f => FONT_FILES[f].map(([file, d]) => font(f, `/engine/fonts/${file}`, d))));
}

// Time remaps and 2D camera moves. Time remaps return a new scene time t' (feed it to your scene).
import { MF } from './_kit.js';
const { seg, ease, noise, clamp } = MF;

/**
 * C10 freeze frames ("motion off" trick of sky-parallax): holds = [[from, to], ...] scene time stops inside each hold.
 * Returns { t: sceneTime, frozen: bool }. Pair with transitions.flash at each hold start.
 */
export function freeze(t, holds) {
  let lost = 0;
  for (const [a, b] of holds) { if (t >= b) lost += b - a; else if (t >= a) return { t: a - lost, frozen: true }; }
  return { t: t - lost, frozen: false };
}

/** C9 speed ramp: piecewise speeds [[from, speed], ...] -> scene time. e.g. [[0,1],[3,0.25],[4,2]] */
export function ramp(t, keys) {
  let st = 0;
  for (let i = 0; i < keys.length; i++) {
    const [a, sp] = keys[i], b = keys[i + 1]?.[0] ?? Infinity;
    if (t <= a) break; st += (Math.min(t, b) - a) * sp;
  }
  return st;
}

/** F11 on twos/threes: hand-made 12 fps feel */
export const onTwos = (t, fps = 30, n = 2) => Math.floor(t * fps / n) * n / fps;

/** C4 shake decaying from `at`: returns {x,y,r} */
export function shake(t, { at, amp = 8, decay = 6, freq = 14, seed = 1 }) {
  if (t < at) return { x: 0, y: 0, r: 0 }; const e = Math.exp(-(t - at) * decay), s = (t - at) * freq;
  return { x: noise(s, seed) * amp * e, y: noise(s, seed + 5) * amp * e, r: noise(s, seed + 9) * 0.01 * e };
}

/** C5 punch-in: scale 1 -> s over 2-3 frames at `at`, hold (no spring back) */
export const punch = (t, { at, s = 1.15, dur = 0.08 }) => 1 + (s - 1) * ease.outCubic(seg(t, at, at + dur));

/** C11 crash zoom ×1.5-2 over 4-6 frames power4.in */
export const crash = (t, { at, s = 1.8, dur = 0.18 }) => 1 + (s - 1) * ease.inQuint(seg(t, at, at + dur));

/** apply a 2D camera {x,y,s,r} around frame center for everything drawn inside fn */
export function camera(ctx, cam, fn) {
  const W = ctx.canvas.width, H = ctx.canvas.height; ctx.save();
  ctx.translate(W / 2 + (cam.x || 0), H / 2 + (cam.y || 0)); ctx.rotate(cam.r || 0); ctx.scale(cam.s || 1, cam.s || 1); ctx.translate(-W / 2, -H / 2);
  fn(ctx); ctx.restore();
}

/** C2 parallax: layer offset = camX * k (k: bg 0.1-0.3, mid 0.5-0.7, fg 1.2-1.6) */
export const parallax = (cam, k) => ({ x: (cam.x || 0) * k, y: (cam.y || 0) * k });

/** C1 dolly zoom: distance that keeps an object of height h the same size at fov (deg) */
export const dollyDistance = (h, fovDeg) => h / (2 * Math.tan(fovDeg * Math.PI / 360));

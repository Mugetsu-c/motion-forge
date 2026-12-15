// Transitions between two scenes. Scenes are functions (g, t) => void drawing a full frame.
// Pattern: if (t < cut - d) A(ctx,t) else if (t > cut + d) B(ctx,t) else T.whip(ctx, t, {at: cut, A, B});
import { MF, buf, snap } from './_kit.js';
const { seg, ease, clamp, rng } = MF;

/** T1 whip-pan: A leaves, B arrives, directional smear. opts: at (cut time, fastest frame), dur 0.26, dir 'left'|'right'|'up'|'down', samples 8 */
export function whip(ctx, t, { at, A, B, dur = 0.26, dir = 'left', samples = 8 }) {
  const W = ctx.canvas.width, H = ctx.canvas.height, v = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  const span = dir === 'left' || dir === 'right' ? W : H;
  const off = k => k < 0.5 ? ease.inCubic(k * 2) * 0.5 : 0.5 + ease.outCubic((k - 0.5) * 2) * 0.5; // fastest at the cut
  const k = seg(t, at - dur / 2, at + dur / 2), sa = snap('whipA', ctx, A, t), sb = snap('whipB', ctx, B, t);
  ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  for (let s = 0; s < samples; s++) {
    const kk = clamp(k + (s / samples - 0.5) * 0.12), o = off(kk) * span;
    ctx.globalAlpha = 1 / (s + 1); // running average of the samples
    ctx.drawImage(sa, v[0] * o, v[1] * o); ctx.drawImage(sb, v[0] * (o - span), v[1] * (o - span));
  }
  ctx.restore();
}

/** T2 flash: white (or color) frames peaking at `at`, exponential decay over `decay` s */
export function flash(ctx, t, { at, color = '#fff', peak = 1, decay = 0.16, pre = 0.033 }) {
  const a = t < at ? seg(t, at - pre, at) * peak : peak * Math.exp(-(t - at) / (decay / 3));
  if (t > at - pre && a > 0.01) MF.flash(ctx, a, color);
}

/** T3 dip cut: darken A ~40 % over the last 3 frames before `at` */
export function dip(ctx, t, { at, amount = 0.4 }) { if (t < at && t > at - 0.1) MF.flash(ctx, seg(t, at - 0.1, at) * amount, '#000'); }

/** T6 iris: B opens in a circle from (x,y) over dur (draw A first, then call this) */
export function iris(ctx, t, { at, B, x = 540, y = 960, dur = 0.3, e = ease.inOutCubic, ring }) {
  const k = e(seg(t, at, at + dur)); if (k <= 0) return;
  const R = Math.hypot(Math.max(x, ctx.canvas.width - x), Math.max(y, ctx.canvas.height - y)) * k;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip(); B(ctx, t); ctx.restore();
  if (ring && k < 1) { ctx.save(); ctx.strokeStyle = ring; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
}

/** T7 mask wipe with soft edge. angle in degrees (0 = left->right) */
export function wipe(ctx, t, { at, B, dur = 0.45, angle = 0, soft = 40, e = ease.inOutQuad }) {
  const k = e(seg(t, at, at + dur)); if (k <= 0) return;
  const W = ctx.canvas.width, H = ctx.canvas.height, [c, g] = buf('wipe', W, H); B(g, t);
  const a = angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), L = Math.abs(W * dx) + Math.abs(H * dy);
  const gr = g.createLinearGradient(W / 2 - dx * L / 2, H / 2 - dy * L / 2, W / 2 + dx * L / 2, H / 2 + dy * L / 2), w = soft / L, s = k * (1 + 2 * w) - w;
  gr.addColorStop(0, '#000'); gr.addColorStop(clamp(s - w), '#000'); gr.addColorStop(clamp(s + w), 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = gr; g.fillRect(0, 0, W, H); ctx.drawImage(c, 0, 0);
}

/** T9 color flood: radial wave of color from (x,y) under the foreground. Call between background and foreground. */
export function colorFlood(ctx, t, { at, color, x = 540, y = 960, dur = 0.4 }) {
  const k = ease.inOutQuad(seg(t, at, at + dur)); if (k <= 0) return;
  const R = Math.hypot(1080, 1920) * k; ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** T10 blur swap around `at`: A blurs out, B blurs in */
export function blurSwap(ctx, t, { at, A, B, dur = 0.16, blur = 10 }) {
  const before = t < at, k = before ? seg(t, at - dur, at) : 1 - seg(t, at, at + dur), S = snap('bs', ctx, before ? A : B, t);
  ctx.save(); ctx.filter = `blur(${(k * blur).toFixed(1)}px)`; ctx.globalAlpha = 1 - k * 0.7; ctx.drawImage(S, 0, 0); ctx.restore();
}

/** T12 glitch cut: 3-6 frames of shifted slices + RGB split, seeded per frame */
export function glitch(ctx, t, { at, dur = 0.16, strength = 1, slices = 14, seed = 1 }) {
  if (t < at - dur / 2 || t > at + dur / 2) return;
  const W = ctx.canvas.width, H = ctx.canvas.height, [c, g] = buf('gl', W, H); g.drawImage(ctx.canvas, 0, 0);
  const r = rng(Math.floor(t * 30) * 13 + seed);
  for (let i = 0; i < slices; i++) {
    const y = r() * H, h = 8 + r() * 120, dx = (r() - 0.5) * 160 * strength;
    ctx.drawImage(c, 0, y, W, h, dx, y, W, h);
  }
  MF.rgbSplit(ctx, 10 * strength);
}

/** T14 blinds: B revealed through N rotating slats, stagger */
export function blinds(ctx, t, { at, B, n = 10, dur = 0.35, stagger = 0.03, vertical = false }) {
  const W = ctx.canvas.width, H = ctx.canvas.height, [c, g] = buf('bl', W, H); B(g, t);
  for (let i = 0; i < n; i++) {
    const k = ease.outCubic(seg(t, at + i * stagger, at + i * stagger + dur)); if (k <= 0) continue;
    if (vertical) { const w = W / n, x = i * w; ctx.drawImage(c, x, 0, w * k, H, x, 0, w * k, H); }
    else { const h = H / n, y = i * h; ctx.drawImage(c, 0, y, W, h * k, 0, y, W, h * k); }
  }
}

/** T15 torn paper: A tears along a jagged seam and the halves part (rotation ±3°, shadow), B underneath */
export function tornPaper(ctx, t, { at, A, B, dur = 0.55, seed = 3, vertical = true }) {
  const k = ease.inOutCubic(seg(t, at, at + dur)), W = ctx.canvas.width, H = ctx.canvas.height;
  B(ctx, t); if (k >= 1) return;
  const S = snap('torn', ctx, A, t), r = rng(seed), pts = [];
  const len = vertical ? H : W; for (let s = 0; s <= len; s += 26) pts.push([s, (r() - 0.5) * 46]);
  const half = (side) => {
    ctx.save(); const d = (vertical ? W : H) * 0.62 * k * side;
    ctx.translate(vertical ? d : 0, vertical ? 0 : d); ctx.rotate(side * 0.05 * k);
    ctx.beginPath();
    if (vertical) { ctx.moveTo(side < 0 ? 0 : W, 0); pts.forEach(([s, j]) => ctx.lineTo(W / 2 + j, s)); ctx.lineTo(side < 0 ? 0 : W, H); }
    else { ctx.moveTo(0, side < 0 ? 0 : H); pts.forEach(([s, j]) => ctx.lineTo(s, H / 2 + j)); ctx.lineTo(W, side < 0 ? 0 : H); }
    ctx.closePath(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 30; ctx.fillStyle = '#EFE8DA'; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.clip(); ctx.drawImage(S, 0, 0); ctx.restore();
  };
  half(-1); half(1);
}

/** pixel wave (house effect of product-breakdown): dots sweep from (x,y); behind the wave B shows. */
export function pixelWave(ctx, t, { at, B, x = 540, y = 960, dur = 0.6, cell = 36, color = '#19D3B5', width = 220 }) {
  const W = ctx.canvas.width, H = ctx.canvas.height, maxR = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  const R = ease.inOutCubic(seg(t, at, at + dur)) * (maxR + width); if (R <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, Math.max(0, R - width * 0.5), 0, Math.PI * 2); ctx.clip(); B(ctx, t); ctx.restore();
  ctx.save(); ctx.fillStyle = color;
  for (let gy = cell / 2; gy < H; gy += cell) for (let gx = cell / 2; gx < W; gx += cell) {
    const d = Math.hypot(gx - x, gy - y), band = 1 - Math.abs(d - R) / width; if (band <= 0) continue;
    const s = cell * 0.42 * band; ctx.fillRect(gx - s, gy - s, s * 2, s * 2);
  }
  ctx.restore();
}

/** T5/T11 container grows to full frame: rect from box -> frame, radius -> 0 */
export function grow(ctx, t, { at, dur = 0.65, box, draw, radius = 32, e = ease.inOutCubic }) {
  const k = e(seg(t, at, at + dur)), W = ctx.canvas.width, H = ctx.canvas.height;
  const x = box.x * (1 - k), y = box.y * (1 - k), w = box.w + (W - box.w) * k, h = box.h + (H - box.h) * k;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, radius * (1 - k)); ctx.clip(); draw(ctx, t, { x, y, w, h, k }); ctx.restore();
}

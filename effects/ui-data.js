// UI and data atoms: chip, button press, prompt box, callout, cursor, corner brackets, phone frame, chat bubble,
// line draw, bar grow, donut, node graph, before/after, odometer, card fan.
import { MF } from './_kit.js';
import { typewriter } from './text-fx.js';
const { seg, ease, clamp, spring, lerp } = MF;

/** rounded label chip with optional icon glyph; appears with spring scale at `at`, leaves at `out` (40 % faster) */
export function chip(ctx, t, { at, out, x, y, text, size = 40, bg = '#19D3B5', color = '#07212A', icon, pad = 22, r = 22, family = 'Inter Tight', weight = 700, anchor = 'left' }) {
  const kin = spring(t, at, 2.6, 0.72), kout = out != null ? ease.inCubic(seg(t, out, out + 0.18)) : 0, k = kin * (1 - kout); if (k <= 0.01) return null;
  ctx.save(); ctx.font = `${weight} ${size}px "${family}"`; const tw = ctx.measureText(text).width, iw = icon ? size * 1.1 : 0;
  const w = tw + iw + pad * 2, h = size * 1.7, x0 = anchor === 'center' ? x - w / 2 : anchor === 'right' ? x - w : x;
  ctx.translate(x0 + w / 2, y + h / 2); ctx.scale(k, k); ctx.globalAlpha *= clamp(k * 1.4); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(0, 0, w, h, r); ctx.fill();
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; if (icon) ctx.fillText(icon, pad, h / 2 + 2); ctx.fillText(text, pad + iw, h / 2 + 2);
  ctx.restore(); return { x: x0, y, w, h };
}

/** U3 button press: returns scale for a button pressed at `at` (1 -> 0.94 -> 1 with back.out) */
export const press = (t, at) => t < at ? 1 : t < at + 0.07 ? lerp(1, 0.94, seg(t, at, at + 0.07)) : lerp(0.94, 1, ease.outBack(seg(t, at + 0.07, at + 0.32), 1.4));

/** U1 prompt box: white field, typed prompt, send button pressed at `pressAt`. highlights: [{word, color}] */
export function promptBox(ctx, t, { at, x = 90, y = 1200, w = 900, text, cps = 26, pressAt, size = 42, button = '✦ Создать', accent = '#19D3B5', ink = '#111', bg = '#fff', family = 'Inter Tight' }) {
  const k = ease.outExpo(seg(t, at - 0.35, at)); if (k <= 0) return;
  const h = size * 5.2; ctx.save(); ctx.translate(0, (1 - k) * 260); ctx.globalAlpha *= k;
  ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14; ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y, w, h, 34); ctx.fill(); ctx.shadowColor = 'transparent';
  typewriter(ctx, t, { text, at, cps, x: x + 40, y: y + size * 1.6, size, weight: 500, family, color: ink, maxWidth: w - 80, caretUntil: pressAt });
  const s = pressAt ? press(t, pressAt) : 1; ctx.font = `700 ${size * 0.8}px "${family}"`; const bw = ctx.measureText(button).width + 60, bh = size * 1.5;
  ctx.translate(x + w - bw / 2 - 28, y + h - bh / 2 - 26); ctx.scale(s, s); ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); ctx.fill();
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(button, 0, 2); ctx.restore();
}

/** U4 callout: dot on target -> line draws -> label chip; leaves faster */
export function callout(ctx, t, { at, out, from, to, text, color = '#19D3B5', ink = '#07212A', size = 34, family = 'Inter Tight' }) {
  const kd = spring(t, at, 3, 0.7), kl = ease.outExpo(seg(t, at + 0.08, at + 0.38)), ko = out != null ? ease.inCubic(seg(t, out, out + 0.2)) : 0;
  if (kd <= 0.01 || ko >= 1) return; ctx.save(); ctx.globalAlpha *= 1 - ko;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(from[0], from[1], 11 * kd, 0, 7); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(lerp(from[0], to[0], kl), lerp(from[1], to[1], kl)); ctx.stroke();
  ctx.restore(); if (kl > 0.9) chip(ctx, t, { at: at + 0.3, out, x: to[0], y: to[1] - size * 0.85, text, size, bg: color, color: ink, family, anchor: to[0] > from[0] ? 'left' : 'right' });
}

/** U2 cursor on a quadratic curve from p0 to p1 between a and b (power2.inOut), arrow glyph drawn in code */
export function cursor(ctx, t, { a, b, p0, p1, bend = 120, color = '#111', size = 46 }) {
  if (t < a - 0.2) return; const k = ease.inOutQuad(seg(t, a, b)), cx = (p0[0] + p1[0]) / 2 + bend, cy = (p0[1] + p1[1]) / 2 - bend;
  const x = (1 - k) ** 2 * p0[0] + 2 * (1 - k) * k * cx + k * k * p1[0], y = (1 - k) ** 2 * p0[1] + 2 * (1 - k) * k * cy + k * k * p1[1];
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 46, size / 46); ctx.fillStyle = color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.lineTo(10, 30); ctx.lineTo(18, 46); ctx.lineTo(25, 43); ctx.lineTo(17, 27); ctx.lineTo(30, 27); ctx.closePath(); ctx.stroke(); ctx.fill();
  ctx.restore(); return [x, y];
}

/** corner brackets around a box (house effect of product-breakdown) */
export function brackets(ctx, t, { at, x, y, w, h, color = '#19D3B5', len = 46, width = 6, out }) {
  const k = ease.outBack(seg(t, at, at + 0.3), 1.2), ko = out != null ? seg(t, out, out + 0.15) : 0; if (k <= 0 || ko >= 1) return;
  const g = (1 - k) * 40; ctx.save(); ctx.globalAlpha *= (1 - ko) * clamp(k * 2); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    const px = cx - sx * g, py = cy - sy * g; ctx.beginPath(); ctx.moveTo(px, py + sy * len); ctx.lineTo(px, py); ctx.lineTo(px + sx * len, py); ctx.stroke();
  }
  ctx.restore();
}

/** phone frame drawn in code; content(g, box) draws the screen. */
export function phone(ctx, { x, y, w, h, content, body = '#0b0b0d', edge = '#3a3a40', r = 70 }) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30; ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = edge; ctx.lineWidth = 4; ctx.stroke();
  const b = 18, sx = x + b, sy = y + b, sw = w - 2 * b, sh = h - 2 * b; ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, r - b); ctx.clip(); content(ctx, { x: sx, y: sy, w: sw, h: sh });
  ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(x + w / 2 - 70, sy + 16, 140, 38, 19); ctx.fill(); ctx.restore();
}

/** U7 chat bubble (left = other, right = me), spring in */
export function bubble(ctx, t, { at, x, y, text, side = 'left', w = 640, size = 38, bg, color, family = 'Inter Tight' }) {
  const k = spring(t, at, 2.8, 0.75); if (k <= 0.01) return 0; bg ??= side === 'left' ? '#E9E9EB' : '#0A84FF'; color ??= side === 'left' ? '#111' : '#fff';
  ctx.save(); ctx.font = `500 ${size}px "${family}"`; const lines = MF.text(ctx, text, { size, maxWidth: w - 60, reveal: 0, family, weight: 500 }).lines;
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 56, th = lines.length * size * 1.25 + 34, x0 = side === 'left' ? x : x - tw;
  ctx.translate(x0 + (side === 'left' ? 0 : tw), y + th); ctx.scale(k, k); ctx.translate(-(x0 + (side === 'left' ? 0 : tw)), -(y + th));
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x0, y, tw, th, 34); ctx.fill();
  MF.text(ctx, text, { x: x0 + 28, y: y + 17 + size, size, color, family, weight: 500, maxWidth: w - 60, lineHeight: 1.25 }); ctx.restore(); return th;
}

/** G2 line draw along a polyline with a head dot; returns head point */
export function lineDraw(ctx, t, { at, dur = 0.6, points, color = '#E8F1FF', width = 5, head = true, dash, e = ease.inOutCubic }) {
  const k = e(seg(t, at, at + dur)); if (k <= 0) return null;
  const seglen = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])), total = seglen.reduce((a, b) => a + b, 0);
  let left = total * k, hp = points[0]; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(...points[0]);
  for (let i = 0; i < seglen.length && left > 0; i++) { const f = Math.min(1, left / seglen[i]); hp = [lerp(points[i][0], points[i + 1][0], f), lerp(points[i][1], points[i + 1][1], f)]; ctx.lineTo(...hp); left -= seglen[i]; }
  ctx.stroke(); if (head && k < 1) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(hp[0], hp[1], width * 1.8, 0, 7); ctx.fill(); }
  ctx.restore(); return hp;
}

/** pulse travelling along a polyline (G4), phase 0..1 */
export function pulse(ctx, phase, { points, color = '#FFD23F', r = 12 }) {
  const seglen = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])), total = seglen.reduce((a, b) => a + b, 0);
  let d = (phase % 1) * total; for (let i = 0; i < seglen.length; i++) { if (d <= seglen[i]) { const f = d / seglen[i], x = lerp(points[i][0], points[i + 1][0], f), y = lerp(points[i][1], points[i + 1][1], f);
    ctx.save(); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); return [x, y]; } d -= seglen[i]; }
}

/** G1 bars from a baseline; values 0..1, one accent index */
export function bars(ctx, t, { at, x, y, w, h, values, color = '#111', accent = '#FF3D00', accentIndex = -1, gap = 0.3, stagger = 0.06 }) {
  const bw = w / values.length; values.forEach((v, i) => { const k = ease.outExpo(seg(t, at + i * stagger, at + i * stagger + 0.5)), bh = h * v * k;
    ctx.fillStyle = i === accentIndex ? accent : color; ctx.fillRect(x + i * bw + bw * gap / 2, y - bh, bw * (1 - gap), bh); });
}

/** G3 donut arc from -90° */
export function donut(ctx, t, { at, x, y, r = 160, width = 36, value = 0.7, color = '#FF3D00', track = 'rgba(0,0,0,.1)' }) {
  const k = ease.outCubic(seg(t, at, at + 0.8)); ctx.save(); ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.strokeStyle = track; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * value * k); ctx.stroke(); ctx.restore();
}

/** G5 before/after: divider at fraction p (0..1) with round handle; draws A left, B right */
export function beforeAfter(ctx, t, { p, A, B, handle = '#19D3B5' }) {
  const W = ctx.canvas.width, H = ctx.canvas.height, x = W * clamp(p);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x, H); ctx.clip(); A(ctx, t); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(x, 0, W - x, H); ctx.clip(); B(ctx, t); ctx.restore();
  ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, 0, 6, H); ctx.fillStyle = handle; ctx.beginPath(); ctx.arc(x, H / 2, 44, 0, 7); ctx.fill();
  ctx.fillStyle = '#07212A'; ctx.font = '800 40px "Inter Tight"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('‹ ›', x, H / 2 + 2); ctx.restore();
}

/** X6 odometer: digits roll to value at `at` */
export function odometer(ctx, t, { at, dur = 1.2, value, x, y, size = 160, color = '#111', family = 'Inter Tight', weight = 800 }) {
  const s = String(value), k = ease.outExpo(seg(t, at, at + dur)); ctx.save(); ctx.font = `${weight} ${size}px "${family}"`; ctx.fillStyle = color;
  const cw = ctx.measureText('0').width; ctx.beginPath(); ctx.rect(x - 10, y - size * 0.9, cw * s.length + 20, size * 1.05); ctx.clip();
  [...s].forEach((ch, i) => { if (!/\d/.test(ch)) { ctx.fillText(ch, x + i * cw, y); return; } const target = +ch + 10 * (s.length - i), pos = target * clamp(k + i * 0.02), d = pos % 10, f = pos - Math.floor(pos);
    ctx.fillText(String(Math.floor(d)), x + i * cw, y - f * size); ctx.fillText(String((Math.floor(d) + 1) % 10), x + i * cw, y + (1 - f) * size); });
  ctx.restore();
}

/** D1 card fan (2D): cards rotate around a bottom pivot, stagger, spring 0.75; pick = index lifted at pickAt */
export function cardFan(ctx, t, { at, cards, cx = 540, cy = 1500, w = 300, h = 450, spread = 48, stagger = 0.06, pick = -1, pickAt = 1e9, r = 26, draw }) {
  const n = cards.length;
  cards.forEach((c, i) => {
    const k = spring(t, at + i * stagger, 2.1, 0.75), ang = (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread) * Math.PI / 180 * k, lift = i === pick ? ease.outBack(seg(t, pickAt, pickAt + 0.35)) * 120 : 0;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.translate(0, -h * 0.55 - lift); ctx.globalAlpha *= clamp(k * 3);
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, r); ctx.fillStyle = '#222'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.clip();
    if (draw) draw(ctx, c, { x: -w / 2, y: -h / 2, w, h }, i); else MF.cover(ctx, c, -w / 2, -h / 2, w, h);
    ctx.restore();
  });
}

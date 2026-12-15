// Finish / texture passes. Call after the scene. Grain, vignette, flash, rgbSplit live in the runtime (MF.grain ...).
import { MF, buf } from './_kit.js';
const { rng, clamp } = MF;

/** F2 halftone: redraw `src` (image/canvas) as a dot screen into box. cell px, angle deg, ink/paper colors */
export function halftone(ctx, src, { x = 0, y = 0, w = 1080, h = 1920, cell = 12, angle = 30, ink = '#1C1B22', paper = null, gamma = 1.0 }) {
  const sw = Math.ceil(w / cell) + 4, sh = Math.ceil(h / cell) + 4, [s, g] = buf('ht-src', sw, sh);
  g.drawImage(src, -2, -2, sw, sh); const d = g.getImageData(0, 0, sw, sh).data;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (paper) { ctx.fillStyle = paper; ctx.fillRect(x, y, w, h); }
  ctx.fillStyle = ink; const a = angle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), R = Math.hypot(w, h);
  ctx.beginPath();
  for (let v = -R; v < R; v += cell) for (let u = -R; u < R; u += cell) {
    const px = w / 2 + u * ca - v * sa, py = h / 2 + u * sa + v * ca; if (px < -cell || py < -cell || px > w + cell || py > h + cell) continue;
    const ix = clamp(Math.round(px / cell) + 2, 0, sw - 1), iy = clamp(Math.round(py / cell) + 2, 0, sh - 1), o = (iy * sw + ix) * 4;
    if (d[o + 3] < 20) continue; const lum = (0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2]) / 255;
    const r = cell * 0.62 * Math.pow(1 - lum, gamma); if (r < 0.4) continue;
    ctx.moveTo(x + px + r, y + py); ctx.arc(x + px, y + py, r, 0, Math.PI * 2);
  }
  ctx.fill(); ctx.restore();
}

/** F3 riso: two ink layers (multiply) misregistered by `shift` px. src should be a cut-out or photo */
export function riso(ctx, src, { x = 0, y = 0, w, h, inks = ['#2E56E0', '#F2483B'], shift = 3, cell = 9 }) {
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  halftone(ctx, src, { x: x - shift, y, w, h, cell, angle: 15, ink: inks[0] });
  halftone(ctx, src, { x: x + shift, y: y + shift * 0.5, w, h, cell, angle: 75, ink: inks[1], gamma: 1.6 });
  ctx.restore();
}

/** F4 scanlines with slow drift */
export function scanlines(ctx, t, { gap = 3, alpha = 0.1, speed = 20, color = '#000' } = {}) {
  const H = ctx.canvas.height, W = ctx.canvas.width, off = (t * speed) % (gap * 2);
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; for (let y = -gap * 2 + off; y < H; y += gap * 2) ctx.fillRect(0, y, W, gap); ctx.restore();
}

let paperTile;
/** F10 paper: procedural fibre texture multiplied over the frame + gate weave (returns {x,y} weave to apply to content) */
export function paper(ctx, t, { color = '#EFE8DA', strength = 0.5, weave = 1 } = {}) {
  if (!paperTile) {
    paperTile = MF.canvas(512, 512); const g = paperTile.getContext('2d'), r = rng(5); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(90,80,60,${r() * 0.08})`; g.lineWidth = r() * 1.2; const x = r() * 512, y = r() * 512, a = r() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r() * 26, y + Math.sin(a) * r() * 26); g.stroke(); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(60,50,40,${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = strength;
  for (let y = 0; y < ctx.canvas.height; y += 512) for (let x = 0; x < ctx.canvas.width; x += 512) ctx.drawImage(paperTile, x, y);
  ctx.restore();
  const f = Math.floor(t * 12), r = rng(f + 3); return { x: (r() - 0.5) * 2 * weave, y: (r() - 0.5) * 2 * weave };
}

/** F7 light leak: warm additive blobs drifting; strength 0..1 */
export function lightLeak(ctx, t, { strength = 0.5, seed = 2, colors = ['255,140,60', '255,70,40', '255,210,120'] } = {}) {
  if (strength <= 0) return; const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  colors.forEach((c, i) => {
    const x = W * (0.5 + 0.6 * MF.noise(t * 0.25 + i * 3, seed)), y = H * (0.5 + 0.6 * MF.noise(t * 0.2 + i * 5, seed + 1)), R = H * (0.35 + 0.15 * i);
    const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${c},${0.55 * strength})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
  ctx.restore();
}

/** F13 dust & scratches, seeded per frame */
export function dust(ctx, t, { amount = 18, color = 'rgba(255,255,255,0.5)', fps = 30 } = {}) {
  const r = rng(Math.floor(t * fps) * 7 + 1), W = ctx.canvas.width, H = ctx.canvas.height; ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color;
  for (let i = 0; i < amount; i++) { const x = r() * W, y = r() * H; if (r() < 0.8) { ctx.beginPath(); ctx.arc(x, y, r() * 2.5, 0, 7); ctx.fill(); } else { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 6, y + r() * 160); ctx.stroke(); } }
  ctx.restore();
}

/** F14 duotone: map luminance of the whole frame to two colors (shadows, highlights) */
export function duotone(ctx, { dark = '#0D3B6E', light = '#E8F1FF', amount = 1 } = {}) {
  const W = ctx.canvas.width, H = ctx.canvas.height, [c, g] = buf('duo', W, H);
  g.drawImage(ctx.canvas, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = light; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen'; g.fillStyle = dark; g.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = amount; ctx.drawImage(c, 0, 0); ctx.restore();
}

/** F9 bloom (2D): blur the bright frame and add it back */
export function bloom(ctx, { radius = 24, strength = 0.35, threshold = 0.6 } = {}) {
  const W = ctx.canvas.width, H = ctx.canvas.height, [c, g] = buf('bloom', W >> 1, H >> 1);
  g.filter = `brightness(${1 / Math.max(0.05, 1 - threshold)}) contrast(1.6) blur(${radius / 2}px)`; g.drawImage(ctx.canvas, 0, 0, W >> 1, H >> 1);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = strength; ctx.drawImage(c, 0, 0, W, H); ctx.restore();
}

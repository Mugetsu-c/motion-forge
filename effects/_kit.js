// Shared helpers for effect modules. Effects import { MF } from './_kit.js'.
export * as MF from '/engine/runtime/mf.js';
import { canvas } from '/engine/runtime/mf.js';
const bufs = new Map();
/** reusable offscreen canvas by key (no allocation per frame) */
export function buf(key, w, h) {
  let c = bufs.get(key);
  if (!c || c.width !== w || c.height !== h) { c = canvas(w, h); bufs.set(key, c); }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, w, h);
  return [c, g];
}
/** draw a scene function into a full-frame buffer and return it */
export function snap(key, ctx, drawFn, t) {
  const [c, g] = buf(key, ctx.canvas.width, ctx.canvas.height); drawFn(g, t); return c;
}

// Text effects: word-stagger, grey-to-ink, typewriter, slot-machine, fit-width-word, mask-rise, decode-scramble, kinetic-underline, marker-highlight.
// All: draw(ctx, t, opts) with absolute time t and opts.at = start second. Fonts must be loaded (MF.fonts()).
import { MF } from './_kit.js';
const { clamp, seg, ease } = MF;

function setFont(ctx, o) { ctx.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 800} ${o.size ?? 96}px "${o.family ?? 'Inter Tight'}"`; }
/** lay out words in lines (wrap at maxWidth); returns [{word, x, y, w}] relative to anchor */
export function layout(ctx, text, o) {
  setFont(ctx, o); const size = o.size ?? 96, lh = size * (o.lineHeight ?? 1.05), space = ctx.measureText(' ').width, max = o.maxWidth ?? 900;
  const lines = [[]]; let lw = 0;
  for (const line of String(text).split('\n')) {
    if (lines.at(-1).length) { lines.push([]); lw = 0; }
    for (const w of line.split(' ').filter(Boolean)) {
      const ww = ctx.measureText(w).width;
      if (lw && lw + space + ww > max) { lines.push([]); lw = 0; }
      lines.at(-1).push({ word: w, w: ww }); lw += (lw ? space : 0) + ww;
    }
  }
  const out = []; lines.forEach((ln, i) => {
    const total = ln.reduce((s, x) => s + x.w, 0) + space * (ln.length - 1);
    let x = o.align === 'center' ? -total / 2 : o.align === 'right' ? -total : 0;
    for (const it of ln) { out.push({ ...it, x, y: i * lh, line: i }); x += it.w + space; }
  });
  return out;
}

/** X1 word-stagger: words arrive one by one (blur 8px->0 + alpha, or rise). opts: text,x,y,at,step(0.09),dur(0.35),mode('blur'|'rise'|'scale'),out(sec)? */
export function wordStagger(ctx, t, o) {
  const words = layout(ctx, o.text, o), step = o.step ?? 0.09, dur = o.dur ?? 0.35, mode = o.mode ?? 'blur';
  ctx.save(); setFont(ctx, o); ctx.textBaseline = 'alphabetic';
  words.forEach((w, i) => {
    const k = ease.outExpo(seg(t, o.at + i * step, o.at + i * step + dur));
    const ko = o.out != null ? 1 - ease.inCubic(seg(t, o.out + i * step * 0.5, o.out + i * step * 0.5 + dur * 0.55)) : 1;
    const a = k * ko; if (a <= 0.001) return;
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = (o.accent && o.accent.words?.includes(i)) ? o.accent.color : (o.color ?? '#fff');
    let dx = o.x + w.x, dy = o.y + w.y;
    if (mode === 'blur') ctx.filter = `blur(${((1 - k) * (o.blur ?? 8)).toFixed(2)}px)`;
    if (mode === 'rise') dy += (1 - k) * (o.size ?? 96) * 0.5;
    if (mode === 'scale') { ctx.translate(dx + w.w / 2, dy); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); dx = -w.w / 2; dy = 0; }
    ctx.fillText(w.word, dx, dy); ctx.restore();
  });
  ctx.restore(); return words;
}

/** X2 grey-to-ink: all words visible in grey, they turn to ink one by one (position still). */
export function greyToInk(ctx, t, o) {
  const words = layout(ctx, o.text, o), step = o.step ?? 0.085;
  ctx.save(); setFont(ctx, o);
  words.forEach((w, i) => {
    const a = o.times ? o.times[Math.min(i, o.times.length - 1)] : o.at + i * step;  // times: per-word start (spoken word sync)
    const k = seg(t, a, a + 0.12);
    ctx.fillStyle = mixHex(o.grey ?? '#BDB8AE', o.color ?? '#111', k); ctx.fillText(w.word, o.x + w.x, o.y + w.y);
  });
  ctx.restore(); return words;
}

/** X4 typewriter with caret (caret blinks only when idle). opts: text,x,y,at,cps(22),caret(true),caretColor */
export function typewriter(ctx, t, o) {
  const n = Math.floor(clamp((t - o.at) * (o.cps ?? 22), 0, [...o.text].length)), shown = [...o.text].slice(0, n).join('');
  const r = MF.text(ctx, shown, { ...o, reveal: 1 });
  const done = n >= [...o.text].length, idle = t < o.at || done;
  if (o.caret !== false && t >= o.at - 0.4 && (!idle || Math.floor(t * 2) % 2 === 0) && (!o.caretUntil || t < o.caretUntil)) {
    setFont(ctx, o); const lines = r.lines.length ? r.lines : [''], last = lines.at(-1);
    const lw = ctx.measureText(last).width, size = o.size ?? 64;
    const cx = (o.align === 'center' ? o.x + lw / 2 : o.x + lw) + 4, cy = o.y + (lines.length - 1) * size * (o.lineHeight ?? 1.08);
    ctx.save(); ctx.fillStyle = o.caretColor ?? o.color ?? '#fff'; ctx.fillRect(cx, cy - size * 0.78, Math.max(3, size * 0.06), size * 0.92); ctx.restore();
  }
  return { n, done };
}

/** X5 slot-machine: one word rolls through options (0.1 s each, vertical + blur) then lands with overshoot. */
export function slotMachine(ctx, t, o) {
  const words = o.words, step = o.step ?? 0.1, size = o.size ?? 140, final = words.length - 1;
  const p = (t - o.at) / step; ctx.save(); setFont(ctx, o); ctx.textAlign = o.align ?? 'center'; ctx.fillStyle = o.color ?? '#111';
  ctx.beginPath(); ctx.rect(o.x - 2000, o.y - size * 0.95, 4000, size * 1.2); ctx.clip();
  if (p >= final) {
    const k = seg(t, o.at + final * step, o.at + final * step + 0.35), y = o.y + (1 - ease.outBack(k, 1.4)) * size * 0.6;
    ctx.fillText(words[final], o.x, y);
  } else if (p >= 0) {
    const i = Math.floor(p), f = p - i; ctx.filter = `blur(${(size * 0.04).toFixed(1)}px)`;
    ctx.fillText(words[i], o.x, o.y - f * size * 1.1); ctx.fillText(words[Math.min(i + 1, final)], o.x, o.y + (1 - f) * size * 1.1);
  }
  ctx.restore();
}

/** X11: font size so the word fills `width` px */
export function fitSize(ctx, word, width, o = {}) { setFont(ctx, { ...o, size: 100 }); return 100 * width / ctx.measureText(word).width; }

/** X3 mask-rise: lines rise from behind a mask, stagger 0.08 s */
export function maskRise(ctx, t, o) {
  const lines = String(o.text).split('\n'), size = o.size ?? 96, lh = size * (o.lineHeight ?? 1.05);
  ctx.save(); setFont(ctx, o); ctx.textAlign = o.align ?? 'left'; ctx.fillStyle = o.color ?? '#fff';
  lines.forEach((ln, i) => {
    const k = ease.outExpo(seg(t, o.at + i * (o.step ?? 0.08), o.at + i * (o.step ?? 0.08) + (o.dur ?? 0.5)));
    const ko = o.out != null ? ease.inCubic(seg(t, o.out, o.out + 0.3)) : 0;
    const y = o.y + i * lh; ctx.save(); ctx.beginPath(); ctx.rect(o.x - 1200, y - size * 0.92, 2400, size * 1.12); ctx.clip();
    ctx.fillText(ln, o.x, y + (1 - k) * size * 1.1 - ko * size * 1.1); ctx.restore();
  });
  ctx.restore();
}

/** X7 decode-scramble: random glyphs settle left to right (seeded) */
export function decode(ctx, t, o) {
  const chars = [...o.text], dur = o.dur ?? 0.8, glyphs = o.glyphs ?? 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789#%&*', f = Math.floor(t * 30);
  const k = seg(t, o.at, o.at + dur), r = MF.rng(f * 31 + 7);
  const s = chars.map((c, i) => (i / chars.length < k || c === ' ') ? c : glyphs[Math.floor(r() * glyphs.length)]).join('');
  if (t >= o.at) MF.text(ctx, s, { ...o, reveal: 1 });
}

/** X8 kinetic underline from left edge, 0.25 s expo.out */
export function underline(ctx, t, o) {
  const k = ease.outExpo(seg(t, o.at, o.at + (o.dur ?? 0.25)));
  ctx.save(); ctx.fillStyle = o.color ?? '#FF3D00'; ctx.fillRect(o.x, o.y, o.w * k, o.h ?? 10); ctx.restore();
}
/** X9 marker highlight behind a word box {x,y,w,h} (draw BEFORE the text) */
export function marker(ctx, t, o) {
  const k = ease.outCubic(seg(t, o.at, o.at + (o.dur ?? 0.3))); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 0.9; ctx.fillStyle = o.color ?? '#FFD23F';
  ctx.beginPath(); ctx.roundRect(o.x - 8, o.y, (o.w + 16) * k, o.h, o.r ?? 6); ctx.fill(); ctx.restore();
}

export function mixHex(a, b, k) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join('');
}

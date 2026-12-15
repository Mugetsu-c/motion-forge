// Modular type for the canvas runtime. Coordinates in canvas pixels, times in seconds.
import { MF } from './_kit.js';
import { fitSize, maskRise } from './text-fx.js';
import { lineDraw } from './ui-data.js';

/** Draw pixel-aligned rules and return the column coordinate function (0…columns). */
export function typeGrid(ctx, t, { at = 0, columns = 5, margin = 80, rows = [], color = '#D6D0C2', dur = .42, step = .032 } = {}) {
  const {width, height} = ctx.canvas;
  const col = i => margin + (width - 2 * margin) * i / columns;
  function rule(i, a, b) {
    lineDraw(ctx, t, {at: at + step*i, dur, points: i%2 ? [a,b] : [b,a], color, width: 1, head: false});
  }
  for (let i = 0; i <= columns; i++) {
    const x = Math.round(col(i)) + .5;
    rule(i, [x,0], [x,height]);
  }
  rows.forEach((y,i) => rule(i, [0,Math.round(y)+.5], [width,Math.round(y)+.5]));
  return col;
}

/** Swap stock and ink, preserving the spot colour. Returns the foreground palette. */
export function pageGround(ctx, { paper, ink, ...rest }, inverted = false) {
  const palette = inverted ? {paper: ink, ink: paper, ...rest} : {paper, ink, ...rest};
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  return palette;
}

/** Show one item at a time. Only digits that change roll, even on a random seek. */
export function rollingList(ctx, t, { items, number, verb, noun, dur = .34, step = .1 }) {
  const index = items.findLastIndex(item => item.at <= t);
  if (index < 0) return;
  const item = items[index], {x,y,size} = number;
  const k = MF.ease.outQuint(MF.seg(t, item.at, item.at + dur));
  const digits = String(items.length).padStart(2,'0').length;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.beginPath(); ctx.rect(x-5,y-.78*size,ctx.canvas.width,size*.83); ctx.clip();
  const before = String(index).padStart(digits,'0');
  const after = String(index+1).padStart(digits,'0');
  ctx.font = `${number.weight} ${size}px "${number.family}"`;
  const cell = ctx.measureText('0').width;
  for (let i=0; i<digits; i++) {
    const pos = {...number, x:x+i*cell};
    const roll = !index || before[i] !== after[i];
    const travel = .85*size;
    if (index && roll && k<1) MF.text(ctx,before[i],{...pos,y:y-k*travel});
    MF.text(ctx,after[i],{...pos,y:roll ? y+(1-k)*travel : y});
  }
  ctx.restore();
  const next = items[index+1];
  const exit = next ? MF.ease.inCubic(MF.seg(t,next.at-dur*.55,next.at)) : 0;
  for (const [style,text,at] of [[verb,item.verb,item.at],[noun,item.noun,item.nounAt ?? item.at+step]]) {
    if (t < at) continue;
    ctx.save();
    const fontSize = style.width ? fitSize(ctx,text,style.width,style) : style.size;
    ctx.font = `${style.weight} ${fontSize}px "${style.family}"`;
    ctx.textBaseline = 'alphabetic';
    const {actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent} = ctx.measureText(text);
    const y = style.y ?? style.top + ascent;
    // A fixed aperture for each printed line. A large noun may never rise into the verb.
    const height = ascent + descent + 4;
    ctx.beginPath(); ctx.rect(0,y-ascent-2,ctx.canvas.width,height); ctx.clip();
    maskRise(ctx,t,{...style,text,at,dur,size:fontSize,y:y-exit*height});
    ctx.restore();
  }
}

/** Scale into a fitted line. Limit the horizontal overshoot separately for tight margins. */
export function typeSlam(ctx,t,{text,at,x,y,width,capHeight,family,weight=900,color,scale=1.4,dur=.32,maxWidth=Infinity}) {
  if (t < at) return;
  ctx.save();
  const size = fitSize(ctx,text,width,{family,weight});
  ctx.font = `${weight} ${size}px "${family}"`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
  const s = MF.remap(t,at,at+dur,scale,1,MF.ease.outQuint);
  const m = ctx.measureText(text);
  const h = capHeight ?? m.actualBoundingBoxAscent;
  const sx = Math.min(s,maxWidth/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight));
  const sy = s*h/m.actualBoundingBoxAscent;
  // Optical centering keeps overhanging glyphs inside maxWidth.
  ctx.translate(x,y-h/2);
  ctx.scale(sx,sy);
  ctx.fillText(text,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,m.actualBoundingBoxAscent/2);
  ctx.restore();
}

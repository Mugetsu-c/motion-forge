// Dimensioned line art. All distances in canvas pixels, angles in radians.
import { MF } from './_kit.js';
import { lineDraw, callout, pulse } from './ui-data.js';
const { seg, ease, withT } = MF;
const ink = '#E8F1FF', secondary = '#7FC8FF', gold = '#FFD23F';
const tau = Math.PI * 2;

export function graphPaper(ctx, t, { step = 20, parallax = 12, seed = 1,
  paper = '#0D3B6E', glow = '#164C86', grid = secondary } = {}) {
  if (!(step>0 && Number.isFinite(step))) throw new RangeError('step must be positive and finite');
  const { width:w, height:h } = ctx.canvas, r = MF.rng(seed);
  const g = ctx.createRadialGradient(w/2,h*.47,0,w/2,h*.47,Math.hypot(w,h)*.52);
  g.addColorStop(0,glow); g.addColorStop(1,paper);
  ctx.save();
  ctx.fillStyle = g; ctx.fillRect(0,0,w,h);
  ctx.translate(w/2 + parallax*Math.sin(t*.57+r()*tau), h/2 + parallax*Math.sin(t*.41+r()*tau));
  ctx.strokeStyle = grid;
  const n=Math.ceil((Math.max(w,h)/2+Math.abs(parallax))/step);
  const alpha=ctx.globalAlpha;
  for (const major of [false,true]) {
    ctx.beginPath();
    for (let i=-n; i<=n; ++i) {
      if ((i%5===0) !== major) continue;
      ctx.moveTo(i*step,-h); ctx.lineTo(i*step,h);
      ctx.moveTo(-w,i*step); ctx.lineTo(w,i*step);
    }
    ctx.globalAlpha=alpha*(major ? .30 : .15); ctx.lineWidth = major ? 1.6 : 1;
    ctx.stroke();
  }
  ctx.restore();
}

// Draw the diamond first. The front edges stay on the baseline as the lid rises.
// The optional symbol is drawn in the local coordinate system of the lid.
export function isoBlock(ctx,t,{ at,x,y,w=240,depth=26,width=4,color=ink,
  hatch=secondary,lift=0,symbol }) {
  if (t <= at) return;
  const a=w/2, b=a/Math.sqrt(3), extrude=at+.3;
  const d=depth*ease.outCubic(seg(t,extrude,extrude+.32));
  withT(ctx,{x,y,a:ease.outQuad(seg(t,at,at+.25))},g=>{
    const stroke=(points,start,weight=width,c=color)=>lineDraw(g,t,{at:start,dur:.3,
      points,color:c,width:weight,head:false,e:ease.outQuad});
    if (d>0) {
      for (const side of [-1,1]) {
        const n=Math.ceil(a/(side<0 ? 9 : 14));
        for (let i=0;i<n;i++) {
          const u=i/n, v=(i+1)/n;
          stroke([[side*a*u,b*(1-u)],[side*a*v,b*(1-v)-d]],extrude+i*.007,2.4,hatch);
        }
        stroke([[side*a,-d],[side*a,0],[0,b],[0,b-d]],extrude);
      }
      if (lift>0) {
        stroke([[-a,-d],[0,b-d],[a,-d]],extrude,3,hatch);
        for (const [px,py] of [[-a,0],[0,b],[a,0]]) {
          lineDraw(g,t,{at:extrude,dur:.32,points:[[px,py-d],[px,py-d-lift]],
            dash:[5,7],width:2,color:hatch,head:false,e:ease.outQuad});
        }
      }
    }
    withT(g,{y:-d-lift},top=>{
      stroke([[0,b],[-a,0],[0,-b],[a,0],[0,b]],at);
      symbol?.(top,t,at+.1);
    });
  });
  return { top:[x,y-b-d-lift], bottom:[x,y+b] };
}

// Project an arc to a polyline shared by stroke, arrow and pulse.
export function loopArrow(ctx,t,{ at,x,y,rx,ry=rx,start=-Math.PI/2,sweep=tau,dur=.6,
  width=4,color=ink,head=18,phase,accent=gold }) {
  if(t<=at) return;
  const n=Math.max(8,Math.ceil(Math.abs(sweep)*32));
  const points=Array.from({length:n+1},(_,i)=>{
    const a=start+sweep*i/n; return [x+rx*Math.cos(a),y+ry*Math.sin(a)];
  });
  const tip=lineDraw(ctx,t,{at,dur,points,color,width,head:false,e:ease.outQuad});
  if(head && t>at+dur-.09) {
    const a=start+sweep, r=Math.atan2(ry*Math.cos(a),-rx*Math.sin(a))+(sweep<0?Math.PI:0);
    const h=head*ease.outCubic(seg(t,at+dur-.09,at+dur+.08));
    withT(ctx,{x:tip[0],y:tip[1],r},g=>lineDraw(g,t,{at,dur:.3,width,color,head:false,
      points:[[-h,h*.63],[0,0],[-h,-h*.63]],e:ease.outQuad}));
  }
  if(phase>=0 && phase<1) {
    // Same distance parametrisation as pulse, even on a tall ellipse.
    withT(ctx,{a:1-ease.inCubic(phase)},g=>lineDraw(g,phase,{
      at:0,dur:1,points,width,color:accent,head:false,e:ease.linear
    }));
    return pulse(ctx,phase,{points,color:accent,r:width*3.2});
  }
  return tip;
}

// Bare leader with optional target and two oblique end ticks, no label plate.
export function dimension(ctx,t,{ at,from,x1,x2,y,tick=12,color=secondary,width=3 }) {
  if(t<=at) return;
  if(from) {
    // Keep the stock dot and leader, suppress the filled chip in line drawings.
    callout(ctx,Math.min(t,at+.299),{at,from,to:[x1,y],color,text:''});
  }
  const start=at+(from ? .19 : 0);
  const draw=(points,a)=>lineDraw(ctx,t,{at:a,dur:.38,points,width,color,head:false,e:ease.outCubic});
  draw([[x1-18,y],[x2+18,y]],start);
  for(const x of [x1,x2]) draw([[x-tick*.58,y+tick],[x+tick*.58,y-tick]],start+(x===x1?0:.18));
}

// Archive collage. Coordinates are centres, angles in degrees, times in seconds.
import { MF, buf } from './_kit.js';
import { onTwos, shake } from './time-camera.js';
import { fitSize, typewriter } from './text-fx.js';

const rad = Math.PI / 180;
const ink = '#1C1B22', blue = '#2E56E0', red = '#F2483B', stock = '#fff9eb';
const mono = { family: 'PT Mono', weight: 400 };
const display = { family: 'Rubik Mono One', weight: 400 };

function dot(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fill();
}

/** Printed thumbtack with an offset underprint, paper shadow and a nick of light. */
export function pin(ctx,t,{x,y,at=0,r=19,color=red,angle=0}) {
  if (t < at) return;
  MF.withT(ctx,{x,y,r:angle*rad,s:t-at < .067 ? 1.32 : 1},g=>{
    dot(g,4,9,r+1,'#1c1b2244');
    dot(g,1,4,r,ink);
    dot(g,0,0,r,stock);
    dot(g,-1,-1,r*.9,color);
    dot(g,-r*.32,-r*.38,r*.21,stock);
    dot(g,r*.24,r*.45,r*.11,ink);
  });
}

/** A ruled card. Optional flip from numbered back, then type value on its rule. */
export function dossier(ctx,t,{x,y,w=760,h=166,angle=0,number='01',label,value='',at=0,
  flip=.32,fillAt=at+flip,accent=blue,paper=stock,color=ink,drawBack}) {
  if(t<at) return;
  const k=flip ? MF.ease.inOutCubic(MF.seg(t,at,at+flip)) : 1;
  const face=k>=.5, a=w*.154;
  MF.withT(ctx,{x,y,r:angle*rad,sy:Math.max(.02,Math.abs(Math.cos(Math.PI*k)))},g=>{
    if(!face && drawBack) return drawBack(g,{w,h,number});
    g.translate(-w/2,-h/2);
    g.shadowColor='#26191250'; g.shadowOffsetY=10; g.shadowBlur=16;
    g.fillStyle=face?paper:accent; g.fillRect(0,0,w,h); g.shadowColor='transparent';
    g.fillStyle=face?accent:paper; g.fillRect(0,0,a,h);
    MF.text(g,String(number),{...mono,x:a/2,y:h*.5+a*.16,size:a*.52,color:face?paper:accent,align:'center'});
    if(!face) {
      g.fillStyle=paper;
      for(let i=a+18;i<w-12;i+=13) g.fillRect(i,14,3,h-28);
      return;
    }
    g.fillStyle='#8c8577aa'; g.fillRect(a+24,h*.75,w-a-56,2);
    g.fillRect(a+24,h*.75+7,w-a-56,1);
    const size=label?Math.min(h*.37,fitSize(g,label,w*.414,display)):0;
    if(label) MF.text(g,label,{...display,x:a+24,y:h*.61,size,color});
    if(value && t>=fillAt) typewriter(g,t,{text:value,at:fillAt-1/22,cps:22,x:w*.624,y:h*.62,
      color:accent,family:'PT Serif',weight:700,caretUntil:fillAt+[...value].length/22,
      size:Math.min(h*.35,fitSize(g,value,w*.33,{family:'PT Serif',weight:700}))});
  });
}

/** Rubber impression with deterministic ink dropout, double rule and a three-frame hit. */
export function stamp(ctx,t,{x,y,text,at=0,w=550,h=118,angle=-9,color=red,seed=1,
  family='Rubik Mono One',weight=400,wear=.07,strike=1.24}) {
  if(t<at) return;
  const [plate,g]=buf('collage-stamp',Math.ceil(w),Math.ceil(h));
  g.save(); g.strokeStyle=color;
  for(const [inset,width] of [[5,8],[15,2]]) {
    g.lineWidth=width; g.strokeRect(inset,inset,w-2*inset,h-2*inset);
  }
  const size=Math.min((h-38)*1.2,fitSize(g,text,w-54,{family,weight}));
  MF.text(g,text,{x:w/2,y:h/2+size*.36,align:'center',size,family,weight,color});
  const rng=MF.rng(seed); g.globalCompositeOperation='destination-out';
  for(let i=0;i<w*h*wear/4;i++) g.fillRect(rng()*w,rng()*h,rng.range(1,5),rng.range(1,3));
  g.restore();
  const k=MF.seg(t,at,at+.1);
  MF.withT(ctx,{x,y,r:angle*rad,s:1+(strike-1)*(1-k)**2,a:.6+.4*k,blend:'multiply'},c=>c.drawImage(plate,-w/2,-h/2));
}

/** Precompose once per source during setup. src = transparent print, mask = optional original silhouette. */
export function cutoutSlap(src,{mask=src,border=8,paper='#fffdf6',fps=10,seed=1,drift=.5}={}) {
  const pad=border+44,w=src.width,h=src.height;
  const matte=MF.canvas(w+2*pad,h+2*pad),g=matte.getContext('2d');
  for(let i=0;i<24;i++) g.drawImage(mask,pad+border*Math.cos(i*Math.PI/12),pad+border*Math.sin(i*Math.PI/12),w,h);
  g.drawImage(mask,pad,pad,w,h); g.globalCompositeOperation='source-in';
  g.fillStyle=paper; g.fillRect(0,0,matte.width,matte.height);
  const plate=MF.canvas(matte.width,matte.height),p=plate.getContext('2d');
  p.shadowColor='#21172870'; p.shadowBlur=20; p.shadowOffsetY=14; p.shadowOffsetX=6;
  p.drawImage(matte,0,0); p.shadowColor='transparent'; p.drawImage(src,pad,pad);
  return (ctx,t,{at=0,x,y,angle=0,scale=1})=>{
    if(t<at) return;
    const age=onTwos(t-at,2*fps,2), hit=age<1/fps;
    const j=hit?shake(t,{at,amp:12,decay:14,seed}):{x:0,y:0,r:0};
    MF.withT(ctx,{x:x+j.x,y:y+j.y,s:scale*(hit?1.12:1),r:j.r+(angle+drift*Math.sin(age*2))*rad},
      c=>c.drawImage(plate,-plate.width/2,-plate.height/2));
  };
}

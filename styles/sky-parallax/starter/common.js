import * as THREE from 'three';
export const sat=x=>Math.max(0,Math.min(1,x));
export const step=(x,a,b)=>sat((x-a)/(b-a));
export const ease=x=>x*x*(3-2*x);
export const rad=Math.PI/180;
export function stage(cfg,fov,aa=false){
 const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(fov,cfg.width/cfg.height,.05,150);
 const renderer=globalThis.cpuRenderer??new THREE.WebGLRenderer({preserveDrawingBuffer:true,alpha:true,antialias:aa});
 renderer.setSize(cfg.width,cfg.height);
 return {scene,cam,renderer};
}
export function canvas(w,h){
 if(globalThis.skia)return skia.createCanvas(w,h);
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
export function mapOf(c){
 const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;
 m.anisotropy=2;
 return m;
}
export async function photo(name){
 if(globalThis.skia)return skia.loadImage('assets/'+name);
 const i=new Image();i.src='../assets/'+name;await i.decode();return i;
}
export function plane(w,h,map,props={}){
 return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,...props}));
}

// Optional browser inspection of a single raw 3D pass, before the Python grade.
export async function inspect(create, scene){
 window.setup=create;
 if(location.hash==='#batch')return;
 const cfg=await (await fetch('config.json')).json(), t=cfg.time;
 const frame=await create(cfg);
 const slider=document.createElement('input'), stamp=document.createElement('output');
 const at=s=>Math.round(s*cfg.fps);
 slider.type='range';slider.min=scene==='wall'?at(t.wallIn):0;
 slider.max=scene==='wall'?at(t.fan)-1:at(t.freeze);
 slider.value=at(scene==='wall'?t.peak:t.hero);
 const picture=frame(+slider.value);
 document.body.style.cssText='margin:0;display:grid;place-items:center;background:'+cfg.color.ink+';color:'+cfg.color.white;
 picture.style.cssText='height:90vh;width:auto;max-width:100vw;object-fit:contain';
 slider.style.width='min(90vw,55vh)';
 document.body.append(picture,slider,stamp);
 slider.oninput=()=>{frame(+slider.value);stamp.value=slider.value+' / '+(+slider.value/cfg.fps).toFixed(2)+' s'};
 slider.oninput();
}

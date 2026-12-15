import * as T from 'three';
import {stage,plane,photo,step,rad,ease,mapOf,canvas} from './common.js';
import {pillars} from './stone-v3.js';
const {sin,cos,PI}=Math;

function ace(scene,[front,back],w,h){
 const card=new T.Group();scene.add(card);
 const shape=new T.Shape(),x=w/2,y=h/2,r=.168,b=.025;
 shape.moveTo(-x+r,-y);
 shape.lineTo(x-r,-y);shape.absarc(x-r,-y+r,r,-PI/2,0);
 shape.lineTo(x,y-r);shape.absarc(x-r,y-r,r,0,PI/2);
 shape.lineTo(-x+r,y);shape.absarc(-x+r,y-r,r,PI/2,PI);
 shape.lineTo(-x,-y+r);shape.absarc(-x+r,-y+r,r,PI,PI*1.5);
 const base=new T.ExtrudeGeometry(shape,{curveSegments:12,depth:b,bevelThickness:.009,bevelSize:.01,bevelSegments:3});
 base.translate(0,0,-b*.5);
 const edge=new T.Mesh(base,new T.MeshStandardMaterial({color:'#CB9649',metalness:.34,roughness:.58}));
 card.add(edge);
 const sides=[];
 for(const [i,image] of [front,back].entries()){
  const g=new T.ShapeGeometry(shape,16),uv=g.attributes.uv,p=g.attributes.position;
  for(let j=0;j<p.count;j++)uv.setXY(j,p.getX(j)/w+.5,p.getY(j)/h+.5);
  const tex=mapOf(image);tex.anisotropy=8;
  const mat=new T.MeshStandardMaterial({map:tex,roughness:.58,metalness:.025,bumpMap:tex,bumpScale:.0019,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.225});
  const side=new T.Mesh(g,mat);side.position.z=(i?-1:1)*(b/2+.0095);
  side.rotation.y=i*PI;card.add(side);sides.push(side);
 }
 card.children.forEach(m=>m.layers.set(1));return card;
}
function skyPrint(img){
 const c=canvas(img.width,img.height),g=c.getContext('2d');g.drawImage(img,0,0);
 const l=g.getImageData(0,0,c.width,c.height),a=l.data;
 const stops=[18,116,185,255],colors=[[17,55,73],[21,127,148],[88,197,207],[255,244,220]];
 for(let j=0;j<a.length;j+=4){
  let v=.25*a[j]+.55*a[j+1]+.2*a[j+2],k=v<116?0:v<185?1:2,u=step(v,stops[k],stops[k+1]);
  for(let i=0;i<3;i++)a[j+i]=colors[k][i]*(1-u)+colors[k+1][i]*u;
 }
 g.putImageData(l,0,0);return mapOf(c);
}
export async function create(cfg){
 const {time:D,color:C,width:W,height:H}=cfg;
 const {scene,cam,renderer}=stage(cfg,35,true);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const key=new T.DirectionalLight(0xffe3c1,3.04),fill=new T.DirectionalLight(0xb8dfff,1.51);
 const hemi=new T.HemisphereLight(0xe7f3ff,0xb6988b,1.34);
 fill.position.set(5,3,-3);key.castShadow=true;
 key.shadow.mapSize.set(1536,1536);key.shadow.radius=3;key.shadow.normalBias=.014;key.shadow.bias=-.00016;
 Object.assign(key.shadow.camera,{near:.5,far:32,left:-6.8,right:6.8,bottom:-7.2,top:7.2});
 key.shadow.camera.updateProjectionMatrix();
 for(const l of [hemi,key,fill]){l.layers.enableAll();scene.add(l)}
 const [air,mist,...images]=await Promise.all(['sky/v1','cloud/v1','card/v2','cardback/v1'].map(s=>photo(s+'.png')));
 const sky=plane(15.7,27.9,skyPrint(air));scene.add(sky);sky.position.z=-19;
 const cloudMap=mapOf(mist),clouds=[8.3,6.8,5.8].map((w,i)=>{
  const s=new T.Sprite(new T.SpriteMaterial({map:cloudMap,transparent:true,depthWrite:false,opacity:[.73,.66,.72][i],rotation:[-.05,.12,-.15][i]}));
  scene.add(s);s.scale.set(w,w*.62,1);return s;
 });
 const w=2.63,h=4.5,card=ace(scene,images,w,h),animate=pillars(scene,C);
 const c=canvas(W,H),g=c.getContext('2d',{alpha:false});
 return f=>{
  const t=Math.min(f/cfg.fps,D.freeze),wide=f>=Math.round(D.wide*cfg.fps);
  const up=1-(1-step(t,0,D.rise))**3,p=ease(step(t,D.rush,D.dollyEnd));
  const zoom=wide?.569:p*p*(3-2*p),drift=step(t,D.dollyEnd,D.freeze);
  const share=wide?.62:.387+.084*step(t,0,D.rush)+.227*zoom+.069*drift;
  const dz=h/(share*2*Math.tan(17.5*rad));
  cam.position.set(.39*sin(t*1.43)+.16*cos(t*.81),.255*cos(t*1.31),dz);
  cam.lookAt(.05*sin(t*1.53),.054*cos(t*1.22),0);
  sky.position.x=.24*t-1;
  clouds[0].position.set(-5.57+.65*t,5.42-.26*t,-11);
  clouds[1].position.set(4.89-.55*t,-1.32+.2*sin(t*1.6),-8);
  clouds[2].position.set(-4.96+.39*t,-3.96+.26*t,-5.4);
  key.position.set(-6.3+3.5*sin(t*1.58+.42),6.7+2.4*cos(t*1.47),7.85+1.6*sin(t*1.46));
  animate(t,zoom);
  const swing=.139*ease(step(t,D.rockStart,D.off))*sin((t-D.rockPeak)*3.14);
  card.position.set(-.25*(1-up)+.065*sin(1.82*t+.25)+.076*Math.exp(-(((t-5.86)/.67)**2)),
   -5.44*(1-up)+.122*cos(t*1.88)-swing,.11*sin(2.45*t));
  const flip=t<D.edge?PI*(1-.5*step(t,0,D.edge)):PI/2*(1-step(t,D.edge,D.face))**1.58;
  const yaw=flip+(1-step(flip,0,1.3))*(.075+.166*sin(t*2.12));
  const roll=rad*(-14+9*up+(4.55-1.45*zoom)*cos(t*1.62)+zoom*2.75-1.25*(1-zoom));
  card.rotation.set(.075*sin(t*1.83),yaw,roll,'ZXY');
  // Optical planes share a lens. Focus stays locked on the edges of the card.
  for(const [layer,radius] of [[0,.65+zoom*.65],[1,0],[2,3.3+zoom*2.1]]){
   cam.layers.set(layer);
   renderer.shadowMap.enabled=layer!==1;
   renderer.render(scene,cam);
   if(layer===0){g.filter='none';g.fillStyle=C.sky;g.fillRect(0,0,W,H)}
   g.filter=radius?'blur('+radius+'px)':'none';g.drawImage(renderer.domElement,0,0);
  }
  return c;
 };
}

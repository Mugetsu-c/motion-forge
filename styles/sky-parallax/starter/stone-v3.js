import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvas,mapOf,rad} from './common.js';
const {sin,cos,PI,sqrt,abs,max,pow}=Math, tau=2*PI;

// Periodic multiscale stone. A second map carries pores and weathering into the normals.
export function finishStone(color,kind){
 const n=768,c=canvas(n,n),b=canvas(n,n),ctx=c.getContext('2d',{willReadFrequently:true}),bctx=b.getContext('2d');
 let seed=17+kind*17;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function fields(){
  const f=new Float32Array(n*n);
  let amp=1;
  for(let p=4;p<=512;p*=2){
   const layer=canvas(p,p),g=layer.getContext('2d'),m=g.createImageData(p,p);
   for(let j=0;j<p*p;j++){const z=rand()*255;m.data.set([z,z,z,255],4*j)}
   g.putImageData(m,0,0);
   const edge=canvas(p+2,p+2),h=edge.getContext('2d');
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)h.drawImage(layer,1+i*p,1+j*p);
   ctx.drawImage(edge,1,1,p,p,0,0,n,n);
   const a=ctx.getImageData(0,0,n,n).data;
   for(let j=0;j<n*n;j++)f[j]+=(a[4*j]/255-.5)*amp;
   amp*=.81;
  }return f;
 }
 const f=fields(),q=fields(),a=ctx.createImageData(n,n),e=bctx.createImageData(n,n);
 const base=new T.Color(color).convertLinearToSRGB().multiplyScalar(255);
 for(let j=0;j<n*n;j++){
  let x=j%n/n,y=(j/n|0)/n,z=f[j],v=q[j],noise=rand()-.5;
  const vein=abs(sin(tau*(2*x-y+.39*z+.14*v)));
  const crack=pow(max(0,1-abs(v-.07*z)/.036),2)*max(0,.45+z);
  const marble=kind===1?pow(max(0,1-vein/.24),2)*(.5+.42*v)*.62:0;
  const grit=rand()<.028 ? -rand()*.43:0;
  const lime=Math.min(1,max(0,3*(z+.14*noise-.54))*1.4+marble+.07*max(0,v+.25));
  const t=1+.33*z+.215*v+noise*.3+grit-.47*crack;
  const k=kind===2?.45:1;
  const ch=(u,o)=>(kind===1?1.23:1)*t*(u+(o-u)*lime*k);
  a.data.set([ch(base.r,251),ch(base.g,220),ch(base.b,167),255],4*j);
  const l=138+z*64+v*35+noise*45+grit*150-85*crack+lime*15;
  e.data.set([l,l,l,255],4*j);
 }
 ctx.putImageData(a,0,0);bctx.putImageData(e,0,0);
 const map=mapOf(c),bump=new T.CanvasTexture(b);
 for(const m of [map,bump])m.wrapS=m.wrapT=T.RepeatWrapping;
 return new T.MeshStandardMaterial({map,vertexColors:true,roughness:kind===1?.58:.83,roughnessMap:bump,
  bumpMap:bump,bumpScale:kind===1?.012:.018});
}
function tint(g,light=1){
 const a=g.attributes.position,cs=[];
 for(let j=0;j<a.count;j++){
  const l=typeof light==='function'?light(a.getX(j),a.getY(j),a.getZ(j)):light;
  cs.push(l,l,l);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cs,3));return g;
}
function lathe(seq){
 return new T.LatheGeometry(seq.map(([y,r])=>new T.Vector2(r,y)),72);
}
function joined(parts){
 const g=mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p));
 g.computeBoundingSphere();return g;
}
function crown(){
 const parts=[];
 const box=(w,h,d,y,r,l)=>parts.push(tint(new RoundedBoxGeometry(w,h,d,2,r).translate(0,y,0),l));
 // Abacus, bevels, shadow lines and a convex echinus with egg-and-dart carving.
 box(2.54,.143,1.79,.464,.035,1.05);box(2.46,.052,1.69,.369,.022,.63);
 box(2.42,.114,1.63,.303,.045,.94);box(1.78,.32,1.37,.131,.05,.62);
 parts.push(tint(lathe([[-.55,0],[-.55,.64],[-.52,.771],[-.463,.788],[-.438,.735],[-.417,.716],
  [-.38,.732],[-.37,.803],[-.323,.82],[-.296,.804],[-.27,.724],[-.12,.79],[.12,.835],[.127,.9],[.19,.944],[.235,.94],[.27,.86],[.27,0]]),
  (x,y,z)=>y>-.295&&y<.15?.38:y<-.43?.91:.8));
 for(let i=0;i<21;i++){
  const a=tau*i/21;
  parts.push(tint(new T.SphereGeometry(1,10,10).scale(.112,.193,.105).translate(0,-.092,.756).rotateY(a),.95));
  parts.push(tint(new T.ConeGeometry(.046,.29,5).rotateX(PI).translate(0,-.074,.795).rotateY(a+PI/21),.78));
 }
 for(const sign of [-1,1]){
  const x=sign*.913;
  // A turned stone bolster bridges the opposed scrolls.
  parts.push(tint(lathe([[-.864,0],[-.864,.386],[-.852,.422],[-.8,.428],[-.755,.403],[-.723,.377],[-.68,.391],
   [-.628,.379],[-.56,.34],[-.32,.308],[-.16,.27],[-.098,.289],[-.08,.307],[.08,.307],[.098,.289],[.16,.27],
   [.32,.308],[.56,.34],[.628,.379],[.68,.391],[.723,.377],[.755,.403],[.8,.428],[.852,.422],[.864,.386],[.864,0]])
    .rotateX(PI/2).translate(x,-.044,0),(u,y,z)=>abs(z)>.86?.55:.88));
  for(const side of [-1,1]){
   const path=[];
   for(let i=0;i<=82;i++){
    const s=i/82,ang=PI*.5-tau*1.76*s,r=.372*(1-s)+.027;
    path.push(new T.Vector3(x+sign*r*cos(ang),-.044+r*sin(ang),side*(.86+.019*s)));
   }
   parts.push(tint(new T.TubeGeometry(new T.CatmullRomCurve3(path),96,.052,10,false),1.18));
   parts.push(tint(new T.SphereGeometry(.078,14,10).translate(x,-.044,.884*side),1.07));
   parts.push(tint(new T.TorusGeometry(.393,.028,8,48).translate(x,-.044,.854*side),.98));
  }
 }
 // Small dentils catch alternating light beneath the tablet.
 for(const sign of [-1,1])for(let i=-3;i<=3;i++){
  parts.push(tint(new RoundedBoxGeometry(.104,.092,.109,1,.011).translate(i*.149,.21,sign*.782),.98));
 }
 for(const side of [-1,1])for(let i=-10;i<=10;i++){
  parts.push(tint(new T.SphereGeometry(.034,8,6).scale(1,.86,.83).translate(i*.081,.311,.821*side),1.1));
 }
 return joined(parts);
}
function shaft(length,broken,phase){
 const a=[],uv=[],colors=[],ix=[],row=20*14;
 const rings=[[0,0],[.035,.35],[.092,.89],[.18,1],[.32,1],[.64,1],[.86,1],[.97,broken?1:.7],[1,broken?.97:0]];
 function chip(theta){
  return broken?.415*sin(theta+phase)+.081*cos(5*theta)+.051*sin(13*theta-phase)+.032*sin(31*theta)+.022*cos(62*theta+phase):0;
 }
 rings.forEach(([v,depth],i)=>{
  for(let j=0;j<=row;j++){
   const u=j/row,theta=tau*u,d=abs((j%14)/7-1),groove=sqrt(max(0,1-(d/.87)**2));
   const falloff=depth*groove,r=.706+.067*v+.022*sin(v*PI)-.087*falloff+.003*cos(45*theta+13*v);
   const y=-.468-length*v+chip(theta)*v**3;
   a.push(r*sin(theta),y,r*cos(theta));uv.push(2*u,y*.455);
   const l=(1.36-.75*falloff)*(i===0?.48:i===1?.75:1);
   colors.push(l,l,l);
   const k=i*(row+1)+j;
   if(i>0&&j>0)ix.push(k-row-2,k-1,k,k-row-2,k,k-row-1);
  }
 });
 const g=new T.BufferGeometry();
 for(const [n,m,size] of [['position',a,3],['uv',uv,2],['color',colors,3]])g.setAttribute(n,new T.Float32BufferAttribute(m,size));
 g.setIndex(ix);g.computeVertexNormals();
 if(!broken)return joined([g,tint(lathe([[-.55,.1],[-.55,.875],[-.526,.936],[-.403,.94],[-.354,.879],[-.338,.816],
  [-.312,.8],[-.273,.902],[-.203,.91],[-.163,.849],[-.144,.742],[-.087,.757],[-.057,.833],[.007,.842],[.034,.765],[.1,.74]])
   .translate(0,-.468-length,0),.95)]);
 // Close the jagged fracture with two irregular courses of triangular facets.
 const pts=[],tex=[],idx=[],offset=a.length-3*(row+1);
 for(let p=0;p<=2;p++)for(let j=0;j<=row;j++){
  const k=offset+3*j,theta=tau*j/row,w=[1,.72+.1*sin(theta*7),0][p];
  const x=a[k]*w,y=a[k+1]*w+(-.52-length)*(1-w)+(p===1?.09*sin(theta*17):0),z=a[k+2]*w;
  pts.push(x,y,z);tex.push(x,z);
  const q=p*(row+1)+j;
  if(p&&j)idx.push(q-row-2,q-1,q,q-row-2,q,q-row-1);
 }
 const cap=new T.BufferGeometry();cap.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 cap.setAttribute('uv',new T.Float32BufferAttribute(tex,2));cap.setIndex(idx);
 const chips=cap.toNonIndexed();chips.computeVertexNormals();
 return joined([g,tint(chips,1.62)]);
}
export function pillars(scene,C){
 const rock=[finishStone(C.stone,0),finishStone(C.jade,1)],cream=finishStone('#D6C6AE',2),cap=crown();
 function pillar(type,len,broken,scale,phase){
  const col=new T.Group();scene.add(col);
  for(const [g,mat] of [[shaft(len,broken,phase),rock[type]],[cap,cream]]){
   const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;col.add(m);
  }
  col.scale.setScalar(scale);return col;
 }
 const left=pillar(0,3.28,true,1.20,.4),right=pillar(0,4.15,true,1.37,3);
 const far=pillar(1,2.85,false,.852,0),near=pillar(1,3.6,false,1.12,0);
 near.children.forEach(m=>m.layers.set(2));
 const place=(col,x,y,z,roll,turn,lean)=>{
  col.position.set(x,y,z);
  col.rotation.set(lean*rad,turn*rad,roll*rad,'ZXY');
 };
 return (t,d)=>{
  place(left,-2.43-.18*sin(t*1.5)+.17*d,2.53+.22*cos(t*1.32)-.36*d,-2.24+.37*sin(t*1.03),
    -18+7*cos(t*1.38),34*sin(t*1.43-.33),-11+14*sin(t*1.55));
  place(right,2.69+.245*cos(1.64*t)-.11*d,-1.43+.29*sin(t*1.55),-1.84+.32*cos(t*1.28),
    -17+6*sin(t*1.41),-38*cos(t*1.17),4+9*cos(t*1.21));
  place(far,-1.94-.295*sin(t*1.36),-2.69+.27*cos(t*1.8),-4.48+.56*cos(t*.94),
    19+9*sin(t*1.41),42*sin(t*1.37+.34),13+15*sin(t*1.35));
  place(near,2.03+.18*cos(t*1.36)-.14*d,2.6+.235*sin(t*1.39)-.57*d,1.76+.22*cos(1.4*t),
    147+10*cos(t*1.37),-14+29*sin(t*1.45),-13+15*sin(t*1.86));
 };
}

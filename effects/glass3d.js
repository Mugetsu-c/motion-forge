// All positions are in scene units. Create once after MF.fonts(), pose before each draw.
import { MF } from './_kit.js';
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export async function glassStudio({ width=864, height=960, fov=36, accent='#FF9A62',
  tint='#9FE6FF', ior=1.46, roughness=.09, thickness=.85, resolution=.55 }={}) {
  const G = await MF.three({width,height,fov});
  const {scene, renderer} = G;
  renderer.transmissionResolutionScale = resolution;
  const env = new RoomEnvironment(), pm = new T.PMREMGenerator(renderer);
  // Narrow strip lights preserve the internal print through the glossy surface.
  for(const box of env.children) if(box.material?.emissiveIntensity>1) {
    box.material.emissiveIntensity*=.48; box.scale.y*=.38;
  }
  scene.environment = pm.fromScene(env, .025, .1, 100, {size:128}).texture;
  pm.dispose(); env.dispose();
  const rim = new T.PointLight(accent), key = new T.PointLight(tint);
  scene.add(rim, key);
  const glass = new T.MeshPhysicalMaterial({color:tint, transmission:1, ior, roughness,
    thickness, envMapIntensity:1.5, attenuationColor:tint, attenuationDistance:2});
  const chrome = new T.MeshStandardMaterial({metalness:1, roughness:.08, color:tint, envMapIntensity:2.2});
  function light(t, intensity=1) {
    scene.environmentRotation.y = t*.37+.93;
    rim.position.set(4*Math.sin(t*1.7),-2.8,2.8);
    key.position.set(-6, 3.7+1.2*Math.cos(t), -.6);
    rim.intensity = intensity*100;
    key.intensity = intensity*150;
  }
  function backdrop(ctx, x=ctx.canvas.width/2, y=ctx.canvas.height/2, radius=ctx.canvas.width) {
    const fill = ctx.createRadialGradient(x,y,0,x,y,radius);
    fill.addColorStop(0,'#16202E'); fill.addColorStop(1,'#0A0C11');
    ctx.fillStyle=fill; ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
  }
  return Object.assign(G,{glass, chrome, accent, tint, light, backdrop});
}

// One transmission draw call for a whole set of identically sized slabs.
// Individual Object3Ds carry the printed faces and are also the pose handles.
export function glassSlabs(G, labels, {w=3.5,h=1.85,d=.52,r=.25,size=.76,
  family='Manrope', weight=700, inside=false, detail=true}={}) {
  const root = new T.Group();
  const shell = new T.InstancedMesh(new RoundedBoxGeometry(w,h,d,4,r),G.glass,labels.length);
  root.add(shell); shell.frustumCulled=false;
  const plate = new T.PlaneGeometry(w-.14,h-.14);
  const edge = new T.PlaneGeometry(w-.04,h-.04);
  function printMap(front, label) {
    const W = Math.round((front?w-.04:w-.14)*160), H = Math.round((front?h-.04:h-.14)*160);
    const c=MF.canvas(W,H), g=c.getContext('2d',{willReadFrequently:true});
    const rad = r*160;
    MF.rrect(g,4,4,W-8,H-8,rad); g.clip();
    if (!front) {
      const ink = g.createRadialGradient(W*.38,H*.45,0,W*.45,H*.4,W*.62);
      ink.addColorStop(0,'#08111e'); ink.addColorStop(.68,'#142739'); ink.addColorStop(1,'#58839b');
      g.fillStyle=ink; g.fillRect(0,0,W,H);
      g.strokeStyle='#b7ecff'; g.lineWidth=7; g.stroke();
      g.strokeStyle='#7cc7e958'; g.lineWidth=2;
      MF.rrect(g,17,17,W-34,H-34,rad*.86); g.stroke();
      if(detail) {
        g.fillStyle='#9FE6FFaa';
        for(let j=0;j<22;j++) g.fillRect(W/2+(j-10.5)*12,H-42,2,j%7?7:14);
      }
    } else {
      if(!inside) {
        // Absorbing film behind the lettering keeps the softboxes off the text.
        g.save(); g.translate(W/2,H/2); g.scale(W/2,H/2);
        const shade=g.createRadialGradient(0,0,0,0,0,1);
        shade.addColorStop(0,'#091321e8'); shade.addColorStop(.76,'#091321d8');
        shade.addColorStop(1,'#09132100'); g.fillStyle=shade; g.fillRect(-1,-1,2,2);
        g.restore();
      }
      g.lineWidth=7; g.strokeStyle='#f4ffffce'; g.stroke();
      g.lineWidth=2; g.strokeStyle='#d5f7ff99';
      MF.rrect(g,13,13,W-26,H-26,rad*.9); g.stroke();
      if(detail){
        // Paired registration marks on the near face.
        g.fillStyle='#e2faffb0';
        for(const x of [W*.14,W*.86]) for(const y of [22,H-25])
          g.fillRect(x-12,y,24,3);
      }
    }
    if (front&&!inside) {
      g.font=weight+' '+Math.round(size*160)+'px "'+family+'"';
      g.textAlign='center'; g.textBaseline='alphabetic'; g.fillStyle='#F2F5F8';
      const m=g.measureText(label);
      g.fillText(label,W/2,H/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,W*.83);
    }
    // Resolve glyphs in a fixed order, before a seek can trigger a lazy upload.
    const map = new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;
    G.renderer.initTexture(map);
    return map;
  }
  // The frost and luminous bevel are shared. Only the lettering differs per face.
  const frost=printMap(false);
  const hot=new T.Color(G.accent);
  const outline=MF.canvas(Math.round((w-.04)*160), Math.round((h-.04)*160));
  const line=outline.getContext('2d');
  MF.rrect(line,8,8,outline.width-16,outline.height-16,r*160);
  line.shadowBlur=21; line.lineWidth=6;
  line.strokeStyle=line.shadowColor='white'; line.stroke();
  const bevel=new T.CanvasTexture(outline);
  const items = labels.map(label=>{
    const item = new T.Group();
    root.add(item);
    const back=new T.MeshBasicMaterial({map:frost,toneMapped:false,alphaTest:.5});
    const face=new T.MeshBasicMaterial({map:printMap(true,label),toneMapped:false,
      transparent:true,alphaTest:.001,depthWrite:false});
    const glow=new T.MeshBasicMaterial({map:bevel,color:hot,toneMapped:false,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const base=new T.Mesh(plate,back), print=new T.Mesh(edge,face), rim=new T.Mesh(edge,glow);
    base.position.z=-d*.5-.004;
    print.position.z=d*.5+.004;
    rim.position.z=d*.5+.006;
    rim.visible=false;
    item.add(base,print,rim);
    if(inside) {
      // A separate etched plane keeps its aspect ratio when the shell stretches.
      const c=MF.canvas(1536,320), g=c.getContext('2d',{willReadFrequently:true});
      g.font=weight+' '+Math.round(size*1536/w)+'px "'+family+'"';
      g.fillStyle='#F2F5F8'; g.textAlign='center'; g.textBaseline='middle';
      g.fillText(label,768,160,1300);
      const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;
      G.renderer.initTexture(map);
      const inscription=new T.Mesh(new T.PlaneGeometry(w,w*320/1536),
        new T.MeshBasicMaterial({map,toneMapped:false,alphaTest:.45}));
      inscription.position.z=-d*.24; item.add(inscription); item.inscription=inscription;
    }
    item.highlight = (p=0)=>{
      rim.visible=p>0; glow.opacity=.78*p;
      face.color.set('#ffffff').lerp(hot,p);
      back.color.set('#ffffff').lerp(hot,p).multiplyScalar(1+p*1.6);
    };
    return item;
  });
  function sync() {
    let n=0;
    for (const item of items) if (item.visible) {
      item.updateMatrix(); shell.setMatrixAt(n++, item.matrix);
    }
    shell.count=n; shell.instanceMatrix.needsUpdate=true;
  }
  G.scene.add(root);
  return {root, items, sync};
}

// Seed a text silhouette from its non-empty pixels. Each point travels by way of
// a tilted, revolving current; no integration or previous-frame positions.
export function typeCloud(G, {mask, width=8, count=9000, seed=1, origin, size=3,
  colors=[G.tint,G.accent], spread=1}){
  const r=MF.rng(seed), w=mask.width,h=mask.height;
  const data=mask.getContext('2d').getImageData(0,0,w,h).data, pixels=[];
  for(let i=0;i<w*h;i++) if(data[i*4+3]>128) pixels.push(i);
  if(!pixels.length) throw Error('typeCloud: empty mask');
  const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array(count*3),3);
  geo.setAttribute('position',pos);
  const rgb=new T.BufferAttribute(new Float32Array(count*3),3); geo.setAttribute('color',rgb);
  const points=Array.from({length:count},(_,i)=>{
    const j=pixels[Math.floor((i+r())/count*pixels.length)];
    const x=(j%w+r()-w/2)*width/w, y=(h/2-Math.floor(j/w)-r())*width/w;
    const ink=new T.Color(r()<.94 ? colors[y>0?0:1] : '#F2F5F8');
    rgb.setXYZ(i,ink.r,ink.g,ink.b);
    return {a:origin?origin(i,r):[0,0,0],x,y,phase:r()*Math.PI*2,
      radius:spread*(1+Math.sqrt(r())*4.2), band:r.int(0,2)-1, delay:r()*.17, jitter:r()-.5};
  });
  const sprite=MF.canvas(32,32), dot=sprite.getContext('2d');
  dot.fillStyle='white'; dot.beginPath(); dot.arc(16,16,15,0,Math.PI*2); dot.fill();
  const mat=new T.PointsMaterial({map:new T.CanvasTexture(sprite),size,vertexColors:true,transparent:true,depthWrite:false,
    sizeAttenuation:false,toneMapped:false});
  const mesh=new T.Points(geo,mat); mesh.frustumCulled=false; G.scene.add(mesh);
  function pose(t, burst, gather, opacity=1) {
    mat.opacity=opacity;
    points.forEach(({a,x,y,phase,radius,band,delay,jitter},i)=>{
      const b=MF.ease.outCubic(MF.seg(burst,delay,1));
      const k=MF.ease.inOutCubic(MF.seg(gather,delay+.09*(.5-x/width),1));
      const u=phase+t*(1.6+band*.32);
      const X=radius*Math.cos(u), Z=radius*Math.sin(u);
      // The two halves of the mask ride different waves before they interlock.
      const side=y>0?1:-1;
      const Y=.28*X+1.24*Math.sin(u*2+band*.64+t+side)+band*.63+jitter*.4+
        side*(.54+1.18*Math.sin(.74*X-2*t));
      pos.setXYZ(i,MF.lerp(MF.lerp(a[0],X,b),x,k),MF.lerp(MF.lerp(a[1],Y,b),y,k),
        MF.lerp(MF.lerp(a[2],Z,b),jitter*.08,k));
    });
    pos.needsUpdate=true;
  }
  return {mesh,pose};
}

// A staggered exploded view, interpolating position + Euler angles per part.
// Each row is [x,y,z,rx,ry,rz] in the local coordinates of the parent.
export function explodeSlabs(items, t, {at,from,to,duration=.55,step=.05}) {
  items.forEach((part,i)=>{
    const k=MF.stagger(t,at,i,step,duration,MF.ease.outQuint);
    const [x,y,z,rx,ry,rz]=from[i].map((v,j)=>MF.lerp(v,to[i][j],k));
    part.position.set(x,y,z);
    part.rotation.set(rx,ry,rz);
  });
}

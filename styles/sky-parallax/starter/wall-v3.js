import * as THREE from 'three';
import {stage,canvas,mapOf,plane,photo,step,rad,ease} from './common.js';
const {sin,cos,PI,exp,pow}=Math, tau=2*PI;
// A lane is an independent stack. Integers are procedural designs, strings are supplied sources.
const lanes=[
 [6,'p3',1,24,8,13,'p1',12,21,42,10,25,33,34,27,38,'4',11,45,46,47,48,52],
 ['5',0,4,'3',15,26,19,22,14,'2',32,43,3,29,35,30,'8',18,50,53,54,55,57],
 [5,7,'1',2,17,'6',20,23,16,36,'7',31,37,28,39,40,41,9,56,59,60,62,64]
];
const words=['ГЛИТЧ','ВОЛНА','3D','МОРФ','ЧАСТИЦЫ','РИТМ','СДВИГ','ПАРАЛЛАКС','ГЛУБИНА','СВЕТ','КИНО','ФОРМА'];
function art(c,n,C,t){
 const w=c.width,h=c.height,g=c.getContext('2d');
 const scheme=[C.cyan,C.rose,C.lilac,C.orange,C.blue,C.yellow,C.violet,C.white,C.gold];
 const a=scheme[(n*7+2)%9], b=scheme[(n*5+4)%9], u=t*1.9+n*4;
 const gradient=(x,y,X,Y,...colors)=>{const gr=g.createLinearGradient(x,y,X,Y);colors.forEach((k,i)=>gr.addColorStop(i/(colors.length-1),k));return gr};
 const disc=(x,y,r,col)=>{g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=col;g.fill()};
 const glow=(x,y,r,col)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col+'99');gr.addColorStop(1,col+'00');disc(x,y,r,gr)};
 const line=(arr,col,weight=2)=>{g.strokeStyle=col;g.lineWidth=weight;g.beginPath();arr.forEach(([x,y])=>g.lineTo(x,y));g.stroke()};
 g.save();g.fillStyle=C.black;g.fillRect(0,0,w,h);g.translate(w/2,h/2);
 if(n<12){
  const light=[1,5,8,11].includes(n);
  g.fillStyle=light?C.gray:n===2?C.indigo:C.dark;g.fillRect(-w,-h,2*w,2*h);
  if(!light)glow(60*sin(u),10,300,n===0?C.violet:b);
  g.textAlign='center';g.textBaseline='middle';g.font='850 100px Tight';
  const k=w*.86/g.measureText(words[n]).width;
  g.scale(k,k);
  if(n===0||n===6){
   for(let j=0;j<12;j++){g.save();g.beginPath();g.rect(-w,-60+j*10,2*w,10.5);g.clip();
    for(let d of [-1,1,0]){g.fillStyle=[C.rose,C.white,C.cyan][d+1];g.fillText(words[n],d*5+10*Math.pow(sin(j*3.7+u*2),9),0)}
    g.restore()}
  }else if(n%3===2){
   for(let i=17;i>=0;i--){g.fillStyle=i===0?(light?C.ink:C.white):i%2?C.violet:a;
    g.fillText(words[n],i*1.5*cos(u),i*2.4-14)}
  }else{
   for(let i=-4;i<=4;i++){g.lineWidth=1.2;g.strokeStyle=light?C.ink+'80':C.white+'77';
    if(i===0){g.fillStyle=light?C.ink:C.white;g.fillText(words[n],0,0)}
    else g.strokeText(words[n],sin(u+i)*30,i*88)}
  }
 }else if(n===12||n===36||n===45){
  // Three different section curves keep adjacent pieces visually distinct.
  glow(0,0,315,n===12?C.blue:n===36?C.rose:C.violet);
  const ink=gradient(-120,-160,145,160,a,C.white,b);
  g.rotate(n===12?.22*sin(u):n===36?-.45:.32);
  if(n===12){
   for(let i=0;i<26;i++){
    const q=(i/26+t*.16)%1;
    g.beginPath();g.roundRect(-135+68*q,-147+106*q,230,205,57);
    g.strokeStyle=ink;g.lineWidth=1+4*q;g.stroke();g.rotate(.061);
   }
  }else if(n===36){
   for(let j=0;j<9;j++){
    g.beginPath();g.arc(0,0,28+17*j,j*.92+u,j*.92+u+4.6);
    g.lineCap='round';g.strokeStyle=ink;g.lineWidth=11;g.stroke();
   }
  }else{
   for(let i=-25;i<=25;i++){
    const x=i*7.5;
    line([[x,-h*.42],[x+48*cos(u+.16*i),-38],[x-33*sin(u+.17*i),38],[x,h*.42]],ink,2.7);
   }
  }
 }else if(n===42){
  glow(0,0,350,C.violet);
  for(let j=0;j<32;j++){g.beginPath();g.ellipse(42*cos(j*.22+u),j*10-155,153,64,.55*sin(j*.19+u),0,tau);
   g.lineWidth=3;g.strokeStyle=gradient(-155,-160,140,160,C.indigo,C.cyan,C.lilac,C.rose);g.stroke()}
 }else if(n===43){
  glow(40,0,314,C.indigo);
  for(let j=0;j<126;j++){
   let path=[];for(let x=-240;x<=240;x+=7){const y=j*7-430;
    path.push([x,y+Math.exp(-x*x/22200)*cos(x*.027+u+j*.042)*115+sin(x*.011-j*.027)*24])}
   line(path,gradient(-230,0,230,0,C.indigo,C.cyan,C.white,C.violet,C.rose),2)
  }
 }else if(n===38){
  glow(0,0,260,C.blue);
  for(let j=-14;j<=14;j++){
   const lat=j/15,r=Math.sqrt(1-lat*lat)*155;
   g.beginPath();g.ellipse(0,lat*150,r,r*(.12+.09*sin(u)),0,0,tau);g.strokeStyle=gradient(-170,0,160,0,C.cyan,C.white,C.blue);g.lineWidth=3;g.stroke();
  }
 }else if(n===39){
  glow(0,0,280,C.rose);
  for(let j=0;j<620;j++){const th=j*2.4+u*.5,r=7*Math.sqrt(j);
   disc(r*cos(th),r*sin(th),2.9+1.55*sin(th*5+u),j%3?C.orange:C.gold)}
 }else if(n===37){
  g.fillStyle=gradient(-200,-150,160,200,C.indigo,C.rose,C.gold);g.fillRect(-w,-h,2*w,2*h);
  for(let j=0;j<18;j++){g.beginPath();g.moveTo(-250,h);for(let x=-240;x<=240;x+=4)g.lineTo(x,50*sin(x*.013+u*.4+j*.14)+j*16-100);g.lineTo(260,h);
   g.fillStyle=gradient(0,-h/2,0,h/2,C.indigo,C.dark);g.fill();g.strokeStyle=C.lilac;g.lineWidth=1.5;g.stroke()}
 }else if(n===40){
  glow(0,0,280,C.violet);g.rotate(u*.33);
  for(let j=0;j<15;j++){g.rotate(tau/15);g.fillStyle=gradient(0,0,0,165,C.cyan,C.blue);g.beginPath();g.roundRect(-16,18,32,147,16);g.fill()}
 }else switch(n%10){
 case 0: // Glassy spheres
  glow(-110,30,270,b);
  for(let j=4;j>=0;j--){
   const r=[128,36,51,22,36][j],x=j?172*cos(u*.5+j*2):0,y=j?h*.34*sin(u*.5+j*2):0;
   const gr=g.createRadialGradient(x-r*.38,y-r*.5,0,x,y,r);
   [C.white,a,b,C.dark,a].forEach((col,i)=>gr.addColorStop([0,.18,.55,.93,1][i],col));disc(x,y,r,gr);
  }break;
 case 1: // Kinetic typographic checkerboard
  g.rotate(.25*sin(u));g.fillStyle=n===31?C.rose:C.white;g.fillRect(-500,-500,1000,1000);
  for(let i=-18;i<19;i++)for(let j=-15;j<16;j++){
    if((i+j)%2===0){g.fillStyle=C.ink;g.fillRect(j*34+13*sin(u+i*.6),i*34,35,35)}}
  g.rotate(-.15);g.fillStyle=C.indigo;g.fillRect(-145,-54,290,108);g.font='800 72px Tight';g.textAlign='center';g.fillStyle=C.white;g.fillText(n===21?'ПИКСЕЛИ':n===31?'ФАЗА':'СЛОИ',0,25,248);break;
 case 2:
  glow(0,0,240,C.violet);g.rotate(n);
  for(let j=0;j<38;j++){g.beginPath();g.ellipse(0,0,45+j*2,130+j*.7,u*.4+j*.078,0,tau);g.strokeStyle=gradient(-124,0,124,0,a,C.white,b);g.lineWidth=2;g.stroke()}break;
 case 3:
  for(let j=0;j<36;j++){const s=(j+t*5)%36/36;g.save();g.scale(s**2,s**2);g.rotate(u*.5+s*3);g.lineWidth=4;
   g.strokeStyle=j%4?a:b;g.shadowBlur=12;g.shadowColor=a;g.strokeRect(-420,-420,840,840);g.restore()}break;
 case 4:
  glow(0,5,340,b);
  for(let j=0;j<48;j++){
   let path=[];for(let x=-240;x<=240;x+=4)path.push([x,(j-24)*4+80*cos(x/75+u+j*.09)+23*sin(x/35+j*.1+u)]);
   line(path,gradient(-210,0,210,0,a,C.white,b),1.65)
  }break;
 case 5:
  if(n===25){g.fillStyle=C.gray;g.fillRect(-w,-h,2*w,2*h)}
  for(let i=-6;i<=6;i++){
   let y=(.62+.33*sin(i*.63+u))*h*.62;
   g.fillStyle=gradient(0,-y,0,h*.3,a,C.indigo);g.beginPath();g.roundRect(i*31-13,h*.31-y,26,y,13);g.fill()}
  line([[-210,h*.31],[210,h*.31]],C.silver);break;
 case 6:
  glow(0,0,230,b);
  for(let i=0;i<1550;i++){
   let angle=i*2.4+u,r=145+32*sin(i*33.3+u+angle*4),v=cos(i*2.53+u*.4);
   disc(r*cos(angle)*v,r*sin(angle),i%7?1:3,i%4?C.white:a)
  }break;
 case 7:
  g.fillStyle=gradient(0,-h/2,0,h/2,C.black,C.violet,C.orange,C.black);g.fillRect(-w,-h,2*w,2*h);
  disc(0,0,116,gradient(0,-120,0,100,C.white,C.gold,C.rose));
  g.fillStyle=C.ink;g.fillRect(-250,38,500,h);
  for(let j=-16;j<=16;j++)line([[j*9,37],[j*150,h/2]],C.violet,2);
  for(let j=0;j<14;j++){let y=37+((j+t*2)%14/14)**3*h*.56;line([[-250,y],[250,y]],C.lilac,1.4)}break;
 case 8:
  glow(0,0,280,C.blue);
  g.rotate(-.55);
  for(let j=0;j<14;j++){g.save();g.translate(0,(j-6.5)*21);g.scale(.38+.6*Math.abs(cos(.24*j+u)),1);g.beginPath();g.ellipse(0,0,180,42,0,0,tau);g.fillStyle=gradient(-180,0,180,0,C.dark,a,C.white,b,C.dark);g.fill();g.restore()}break;
 case 9:
  g.rotate(u*.15);glow(0,0,380,C.violet);
  for(let j=0;j<65;j++){
   let th=j*tau/65, r=90+65*(.5+.5*sin(6*th+u));
   line([[cos(th)*44,sin(th)*44],[cos(th)*r,sin(th)*r]],j%3?C.white:b,4)}
 }
 g.restore();
}

// Physical tile corners, with planar UVs for horizontal and vertical pieces.
function tile(w,h,m){
 const x=w/2,y=h/2,r=.155;
 const s=new THREE.Shape();
 s.moveTo(-x+r,-y);
 s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
 s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
 s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);
 s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
 const geom=new THREE.ShapeGeometry(s,5),{position:p,uv}=geom.attributes;
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/w,.5+p.getY(i)/h);
 return new THREE.Mesh(geom,new THREE.MeshBasicMaterial({map:m}));
}

// Graphite frame and brushed metallic return, cut to the same size as the panel.
function mount(stack,w,h){
 const side=canvas(64,2048),g=side.getContext('2d');
 const ramp=g.createLinearGradient(0,0,64,0);
 for(const [x,c] of [[0,'#81739b'],[.07,'#0d0a10'],[.25,'#292238'],[.75,'#42365b'],[.94,'#140f21'],[1,'#e6e3ff']])
  ramp.addColorStop(x,c);
 g.fillStyle=ramp;g.fillRect(0,0,64,2048);
 g.globalCompositeOperation='screen';
 for(let j=0;j<15;j++){
  const y=2048*j/14, glow=g.createRadialGradient(0,y,0,0,y,15+117*sin(j*6.77)**2);
  const col=['#ffc695','#dc33ff','#686dff','#ff3961','#fffcfc'][j%5];
  glow.addColorStop(0,col+'cd');glow.addColorStop(1,col+'00');
  g.fillStyle=glow;g.fillRect(0,y-145,64,290);
 }
 const polished=new THREE.MeshBasicMaterial({map:mapOf(side)}),frame=new THREE.MeshBasicMaterial({color:0x131119});
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,.61),[polished,polished,polished,frame,frame,frame]);
 body.position.set(0,-h/2+.1,-.305);stack.add(body);
 for(const sign of [-1,1]){
  const rail=plane(.034,h,mapOf(side));
  rail.position.set(sign*(w/2-.026),.1-h/2,.007);
  stack.add(rail);
 }
 const lip=plane(w,.044,null,{color:0xdccdec});
 lip.position.set(0,.079,.012);stack.add(lip);
}

export async function create(cfg){
 const T=cfg.time,C=cfg.color,{cam,scene,renderer}=stage(cfg,40,true);
 const font=new FontFace('Tight','url(../assets/fonts/InterTight.ttf)',{weight:'100 900'});
 document.fonts.add(await font.load());
 const rig=new THREE.Group(),stack=new THREE.Group();
 rig.add(stack);scene.add(rig);
 const W=3.06,plate=3*W+.16,list=[],heights=[];
 await Promise.all(lanes.map(async(lane,ix)=>{
  let y=0;
  for(const [j,name] of lane.entries()){
   const still=typeof name==='string';
   let ratio=still||name>=42?1.47:([.73,.86,1.21,.66,1.27,.78,1.4,.75,1.12][(j*5+ix*2)%9]);
   if(!still&&name<12&&name!==2)ratio=.71;
   const h=ratio*W,c=canvas(456,Math.round(456*ratio));
   if(still){
    const pilot=name.startsWith('p');
    const img=await photo(pilot?'pilot-frames/v3-'+{p1:'18.6',p3:'15.6'}[name]+'.jpg':'tile'+name+'/v1.png');
    const sw=img.width,sh=sw*ratio;
    c.getContext('2d').drawImage(img,0,(img.height-sh)/2,sw,sh,0,0,c.width,c.height);
   }
   const m=mapOf(c),mesh=tile(W-.077,h-.077,m);
   mesh.position.set(W*(ix-1),-y-h/2,.024);
   mesh.name=(still?'tile_image':'tile_art')+name;
   stack.add(mesh);list.push({mesh,y,h,m,c,name,still});y+=h;
  }
  heights[ix]=y;
 }));
 mount(stack,plate,Math.max(...heights)+.18);
 console.log('tile heights',heights.join(' '));
 const run=T.peak-T.wallFull,speed=38,vmax=58;
 function pos(t){
  // Cubic Hermite approach continuous in position and speed with the main flight.
  if(t<T.wallFull){
   const u=step(t,T.wallIn,T.wallFull);
   return -13.5+18.9*ease(u)+(u-1)*u*u*speed*(T.wallFull-T.wallIn);
  }
  const d=t-T.wallFull;
  return 5.4+(d<run?speed*d+(vmax-speed)*d*d/(2*run):
   run*(speed+vmax)/2+vmax*T.brake*(1-exp(-(d-run)/T.brake)));
 }
 const v=new THREE.Vector3();
 function project(x,y){
  v.set(x,y,0).applyMatrix4(rig.matrixWorld).project(cam);
  return [Math.round((1+v.x)*cfg.width/2),Math.round((1-v.y)*cfg.height/2)];
 }
 return frame=>{
  const t=frame/cfg.fps,s=pos(t),u=step(t,T.wallIn,T.fan),r=ease(step(t,T.wallIn,T.peak)), enter=ease(step(t,T.wallIn,T.wallFull));
  cam.position.set(-2.3*(1-enter)+.20*sin(u*5)+.24,0,29.55+2.15*ease(u));
  rig.rotation.set(-.105+.04*sin(u*5),(-17-8*r+3*sin(u*6))*rad,(16-7.4*r+1.1*sin(u*5))*rad,'ZYX');
  stack.position.y=s;
  for(const {mesh,y,h,m,c,name,still} of list){
   mesh.visible=y<s+15&&y+h>s-15;
   if(mesh.visible&&!still){art(c,name,C,t);m.needsUpdate=true}
  }
  renderer.render(scene,cam);
  console.log('slab',frame,project(-plate/2,0)[0],project(plate/2,0)[0],960-project(0,s-pos(t-1/cfg.fps))[1]);
  return renderer.domElement;
 }
}

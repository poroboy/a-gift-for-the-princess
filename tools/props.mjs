import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const {sin,cos,PI}=Math;
const V=T.Vector3, gold=0xffcd67, red=0xc62544, wine=0x801b37, paper=0xffedc9;
const ease=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function material(color,options={}){
  const metal=color===gold;
  return new T.MeshPhongMaterial({color,shininess:metal?32:22,
    specular:metal?0xffe9b9:color===red?0xd48488:0x221413,...options});
}
function mesh(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat.isMaterial?mat:material(mat));m.position.set(x,y,z);parent.add(m);return m;
}
function box(parent,w,h,d,mat,x=0,y=0,z=0,round=.025){
  return mesh(parent,new RoundedBoxGeometry(w,h,d,2,round),mat,x,y,z);
}
function disk(parent,r,z,mat,d=.03){
  const m=mesh(parent,new T.CylinderGeometry(r,r,d,48),mat,0,0,z);
  m.rotation.x=PI/2;return m;
}
function wire(parent,pts,r,mat){
  const path=new T.CatmullRomCurve3(pts.map(p=>new V(...p)));
  return mesh(parent,new T.TubeGeometry(path,Math.max(12,pts.length*3),r,6,false),mat);
}
function shape(parent,points,mat,z=.01,bevel=.006,depth=.012){
  const path=points instanceof T.Shape?points:new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return mesh(parent,new T.ExtrudeGeometry(path,{depth,bevelEnabled:bevel>0,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:16}),mat,0,0,z);
}
function heart(parent,r,mat,z){
  const p=new T.Shape();p.moveTo(0,-.98);p.bezierCurveTo(-.32,-.6,-1.1,-.27,-1,.38);
  p.bezierCurveTo(-.92,.98,-.28,.94,0,.53);p.bezierCurveTo(.28,.94,.92,.98,1,.38);
  p.bezierCurveTo(1.1,-.27,.32,-.6,0,-.98);
  const m=shape(parent,p,mat,z,.055,.1);m.scale.setScalar(r);return m;
}
function seal(parent,x,y,z,r){
  const g=group(parent,x,y,z);g.scale.setScalar(r);
  const wax=material(0xbb1935,{specular:0xc04452,shininess:22});
  const outline=[];
  for(let i=0;i<64;i++){
    const t=2*PI*i/64,k=.95+.024*cos(7*t)+.025*sin(5*t);
    outline.push([k*cos(t),k*sin(t)]);
  }
  shape(g,outline,wax,0,.07,.08);
  disk(g,.78,.142,0x93152c,.035);
  mesh(g,new T.TorusGeometry(.78,.089,12,64),wax,0,0,.16);
  mesh(g,new T.TorusGeometry(.627,.019,8,48),gold,0,0,.18);
  heart(g,.445,gold,.2);
  return g;
}
function crown(parent,x,y,z,s){
  const g=group(parent,x,y,z);g.scale.setScalar(s);
  const p=new T.Shape();p.moveTo(-.78,-.38);p.lineTo(-1,.4);p.quadraticCurveTo(-.32,-.16,0,.72);
  p.quadraticCurveTo(.32,-.16,1,.4);p.lineTo(.78,-.38);p.closePath();
  shape(g,p,gold,0,.055,.045);
  box(g,1.57,.115,.1,gold,0,-.55,.02,.04);
  for(const i of [-1,0,1])mesh(g,new T.SphereGeometry(.12,16,12),gold,i,i?.48:.84,.05);
  heart(g,.244,red,.13);
}
function texture(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
function print(parent,w,h,z,draw,res=900){
  const map=texture(res,Math.round(res*h/w),draw);
  return mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.04,depthWrite:false}),0,0,z);
}
function ornaments(c,w,h,ink){
  c.save();c.strokeStyle=c.fillStyle=ink;
  for(const i of [-1,1])for(const j of [-1,1]){
    c.save();c.translate(i<0?w:0,j<0?h:0);c.scale(i,j);
    c.lineWidth=4;c.beginPath();c.moveTo(0,125);c.quadraticCurveTo(18,14,125,0);c.stroke();
    for(let k=0;k<2;k++){
      c.save();if(k)c.transform(0,1,1,0,0,0);
      c.beginPath();c.moveTo(5,126);c.bezierCurveTo(14,54,86,30,70,70);
      c.bezierCurveTo(59,94,27,56,40,37);c.stroke();
      for(let t=0;t<4;t++){
        c.beginPath();c.ellipse(12+t*2,35+t*17,4,10,-.42,0,PI*2);c.fill();
      }
      c.restore();
    }
    c.beginPath();c.moveTo(29,9);c.lineTo(39,29);c.lineTo(29,48);c.lineTo(19,29);c.fill();
    c.restore();
  }
  c.restore();
}
function goldInk(c,w){
  const g=c.createLinearGradient(0,0,w,w*.36);
  ['#c68330','#fff5aa','#e3a945','#fff0a8','#dc9b46','#fff4b2'].forEach((a,i)=>g.addColorStop(i/5,a));
  return g;
}
function coverArt(c,w,h){
  const ink=goldInk(c,w);
  c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=6;c.strokeRect(4,4,w-8,h-8);
  c.lineWidth=2;c.strokeRect(18,18,w-36,h-36);
  ornaments(c,w,h,ink);
  c.save();c.textAlign='center';c.shadowColor='#450d1e';c.shadowOffsetY=5;c.shadowBlur=2;
  c.font='600 60px Cinzel, Georgia, serif';c.letterSpacing='6px';c.fillText('A Gift for the',w*.5,h*.318,w*.82);
  c.font='700 132px Cinzel, Georgia, serif';c.letterSpacing='1px';c.fillText('Princess',w*.5,h*.442,w*.89);
  c.restore();
  for(const y of [.513,.902]){
    c.save();c.translate(w*.5,h*y);c.lineWidth=3;
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(s*40,0);c.lineTo(s*210,0);c.stroke();
      for(const x of [50,210]){c.beginPath();c.arc(x*s,0,5,0,2*PI);c.fill()}
    }
    c.rotate(PI/4);c.fillRect(-12,-12,24,24);c.restore();
  }
  for(const s of [-1,1])for(const [x,y,a] of [[.23,.175,22],[.314,.143,10],[.293,.2,7],[.32,.83,11],[.25,.89,6],[.19,.85,7]]){
    c.save();c.translate(w*(.5+x*s),h*y);
    c.beginPath();c.moveTo(0,-a);c.lineTo(a*.2,-a*.2);c.lineTo(a*.72,0);c.lineTo(a*.2,a*.2);c.lineTo(0,a);c.lineTo(-a*.2,a*.2);c.lineTo(-a*.72,0);c.lineTo(-a*.2,-a*.2);c.fill();c.restore();
  }
}
function makeBook(root){
  const leather=texture(512,512,(c,w,h)=>{
    const pixels=c.createImageData(w,h);let seed=421;
    for(let i=0;i<pixels.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const k=(seed/4294967296-.5)*23;
      pixels.data.set([139+k,32+k*.62,58+k*.73,255],i);
    }c.putImageData(pixels,0,0);
  });
  leather.wrapS=leather.wrapT=T.RepeatWrapping;leather.repeat.set(2,3);
  const hide=material(0xffffff,{map:leather,bumpMap:leather,bumpScale:.09,shininess:12,specular:0x381d23});
  const body=group(root);
  box(body,3,4.14,.12,hide,0,0,-.234,.06);
  box(body,2.86,3.99,.36,0xf6d5a2,-.012,0,0,.032);
  for(let k=0;k<10;k++){
    const z=-.15+k*.032;
    box(body,2.85,3.994,.006,k%3?0xc99957:0xffefbf,-.004,0,z,.002);
  }
  const mark=shape(body,[[-.11,0],[.11,0],[.11,-.66],[0,-.55],[-.11,-.66]],gold,-.04);
  mark.position.set(.92,-1.79,-.05);
  print(body,2.78,3.96,.186,(c,w,h)=>{
    c.fillStyle='#fff0d9';c.fillRect(0,0,w,h);
    c.translate(48,54);c.strokeStyle='#c28e54';c.lineWidth=4;c.strokeRect(0,0,w-96,h-108);
    ornaments(c,w-96,h-108,'#c28e54');c.translate(-48,-54);
    c.fillStyle='#9c5e3b';c.font='600 54px Cinzel, Georgia, serif';c.textAlign='center';c.fillText('Once upon a time…',w*.5,h*.52,w*.8);
  });
  const hinge=group(body,-1.44,0,.235),front=group(hinge,1.44);
  box(front,3,4.14,.118,hide,0,0,0,.056);
  box(front,.26,4.135,.17,wine,-1.391,0,0,.08);
  for(const y of [-1.79,-1.58,1.58,1.79])box(front,.267,.05,.18,gold,-1.39,y,0,.02);
  const art=print(front,2.42,3.71,.065,coverArt);art.position.x=.112;
  crown(front,.11,1.19,.084,.286);
  const refresh=()=>coverArtClear(art.material.map);
  function coverArtClear(tex){const c=tex.image.getContext('2d');c.clearRect(0,0,tex.image.width,tex.image.height);coverArt(c,tex.image.width,tex.image.height);tex.needsUpdate=true;}
  document.fonts?.ready.then(refresh);
  const sash=group(body,.105,-.76,.35);
  const ties=[-1,1].map(s=>{
    const knot=group(sash);const len=1.526-s*.105;
    box(knot,len,.322,.068,gold,s*len/2,0,0,.028);
    for(const y of [-.123,.123])box(knot,len,.012,.01,0xbe7431,s*len/2,y,.035,.004);
    return knot;
  });
  const stamp=seal(sash,0,0,.077,.425);
  // A pair of clipped copies shares a fracture plane down the middle.
  const halves=[-1,1].map(s=>{
    const half=stamp.clone();
    sash.add(half);
    const plane=new T.Plane();
    half.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.clippingPlanes=[plane]}});
    half.visible=false;
    return {half,plane,s};
  });
  const normal=new V(),point=new V();
  return (t,ms,motion)=>{
    const release=ease((ms-200)/650),opening=ease((ms-895)/1230),fly=ease((ms-2140)/1000);
    const idle=(1-release)*motion;
    root.rotation.set(.125+.045*idle*sin(t*.83),-.285+.11*idle*sin(t*.8),-.04+.019*idle*cos(t));
    root.rotation.y*=1-opening;root.rotation.z*=1-opening;
    root.scale.setScalar(1+fly*1.7);
    hinge.rotation.y=-2.97*opening;
    root.position.x=.18*opening;
    stamp.visible=ms<221;
    stamp.scale.setScalar(.425*(1+.036*idle*cos(t*2.7)-.11*sin(PI*ease(ms/220))));
    ties.forEach((band,i)=>{
      const s=i?1:-1;
      band.position.set(s*release*2,-release*release*2.2,0);
      band.rotation.z=s*release*.84;
      band.visible=release<1;
    });
    for(const {half,plane,s} of halves){
      half.visible=ms>=221&&release<1;
      if(!half.visible)continue;
      half.position.set(s*release*.97,-3.1*release*release,.077+release*.56);
      half.rotation.z=s*release*1.87;
      half.scale.setScalar(.425*(1-release**3));
      half.updateWorldMatrix(true,false);
      normal.set(s,.13*s,0).transformDirection(half.matrixWorld);
      plane.setFromNormalAndCoplanarPoint(normal,point.setFromMatrixPosition(half.matrixWorld));
    }
  };
}

// Sweep a slightly crowned satin strip along each loop of the bow.
function ribbon(parent,control,width,axis){
  const curve=new T.CatmullRomCurve3(control.map(p=>new V(...p)));
  const verts=[],faces=[],trim=[[],[]],N=44,M=8;
  for(let i=0;i<=N;i++){
    const t=i/N,p=curve.getPoint(t),d=curve.getTangent(t);
    const v=axis.clone().addScaledVector(d,-axis.dot(d)).normalize().applyAxisAngle(d,.35*sin(t*PI*2));
    const n=d.clone().cross(v);
    for(let j=0;j<=M;j++){
      const u=j/M*2-1;
      const pt=p.clone().addScaledVector(v,u*width*(.57+.43*sin(PI*t))).addScaledVector(n,.042*(1-u*u));
      verts.push(...pt.toArray());
      if(j===0||j===M)trim[j?1:0].push(pt.toArray());
      const a=i*(M+1)+j,b=a+M+1;
      if(i<N&&j<M)faces.push(a,b,a+1,b,b+1,a+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);g.computeVertexNormals();
  mesh(parent,g,material(red,{side:T.DoubleSide,shininess:18,specular:0xff9a9a}));
  trim.forEach(line=>wire(parent,line,.011,gold));
}
function makeGift(root){
  const gift=group(root),lid=group(gift,0,.49),bow=group(lid,0,.25);
  const cream=material(0xffedd5,{specular:0x6c4a2a}),silk=material(red,{shininess:18,specular:0xa63855});
  box(gift,2.55,.12,2.36,cream,0,-1.15,0);
  for(const s of [-1,1]){
    box(gift,2.55,1.54,.09,cream,0,-.38,1.14*s);
    box(gift,.09,1.54,2.26,cream,1.226*s,-.38,0);
    box(gift,2.575,.038,2.39,gold,0,s<0?-1.076:.22,0);
    box(gift,.422,1.60,.04,silk,0,-.406,1.20*s);
    box(gift,.04,1.60,.422,silk,s*1.29,-.406,0);
    for(const k of [-1,1]){
      box(gift,.012,1.59,.016,gold,k*.165,-.4,1.225*s);
      box(gift,.016,1.59,.012,gold,s*1.315,-.4,k*.165);
    }
    for(const y of [-.937,.083])box(gift,2.555,.016,2.385,0xe9b06b,0,y,0);
    for(const [x,y,r] of [[.74,-.42,.14],[.48,-.69,.05],[1.02,-.19,.05]]){
      const star=shape(gift,[[0,r],[.21*r,.21*r],[.73*r,0],[.21*r,-.21*r],[0,-r],[-.21*r,-.21*r],[-.73*r,0],[-.21*r,.21*r]],gold,1.195,.004);
      star.position.set(s*x,y,1.196);
    }
  }
  const shadow=print(gift,2.53,1.38,1.191,(c,w,h)=>{
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#95463185');shade.addColorStop(.15,'#95463100');shade.addColorStop(.8,'#95463100');shade.addColorStop(1,'#c7764826');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
  },320);shadow.position.y=-.405;
  const light=box(gift,2.34,.02,2.14,new T.MeshBasicMaterial({color:0xfff3bd}),0,.328,0);
  box(lid,2.75,.416,2.56,paper,0,0,0,.064);
  box(lid,2.762,.042,2.572,gold,0,-.13,0);
  box(lid,2.757,.016,2.57,gold,0,-.06,0);
  box(lid,.444,.442,2.59,silk,0,0,0);
  box(lid,2.778,.44,.444,silk,0,0,0);
  for(const s of [-1,1]){
    box(lid,.012,.446,2.6,gold,s*.168,0,0);
    box(lid,2.79,.446,.012,gold,0,0,s*.168);
  }
  const loops=[-1,1].map(s=>{
    const loop=group(bow);
    ribbon(loop,[[0,.13,0],[.40*s,.50,-.04],[.93*s,.71,-.09],[1.18*s,.53,0],[1.13*s,.24,.13],[.73*s,.10,.15],[.12*s,.12,.07]],.245,new V(.06,-.08,1));
    ribbon(loop,[[.13*s,.10,.07],[.32*s,.125,.40],[.54*s,.08,.86],[.72*s,.02,1.23],[.78*s,-.14,1.38],[.89*s,-.6,1.43]],.207,new V(1,0,0));
    return loop;
  });
  const knot=box(bow,.52,.45,.60,silk,0,.235,.103,.15);
  const jewel=group(bow,0,.24,.423);
  heart(jewel,.129,gold,0);
  const charm=seal(gift,0,-.387,1.24,.201);
  return(t,ms,motion)=>{
    const untie=ease(ms/610),lift=ease((ms-430)/840);
    root.rotation.set(.30+.16*lift,-.342+.14*motion*sin(t*1.8),.024*motion*sin(t*2));
    root.position.y=-.15;
    loops.forEach((loop,i)=>{
      const s=i?1:-1;
      loop.position.set(s*untie*1.68,untie*.33,untie*.34);
      loop.rotation.z=-s*untie*1.05;
      loop.scale.set(1+untie*.5,1-untie*.89,1-untie*.8);
      loop.visible=untie<.98;
    });
    [knot,jewel].forEach(m=>m.scale.setScalar(1-untie));
    lid.position.set(-1.66*lift,.49+3.68*lift,-.54*lift);
    lid.rotation.set(.65*lift,.37*lift,.73*lift);
    light.visible=lift>.02;
    shadow.material.opacity=1-lift;
    charm.rotation.z=.07*motion*sin(t*2);
  };
}
function makeMail(root){
  const env=group(root),flap=group(env,0,.692,.094);
  box(env,2.34,1.408,.09,0xe9b277,0,0,-.08,.042);
  const card=box(env,2.16,1.27,.028,0xfffae8,0,0,-.009);
  const ink=print(env,2.12,1.22,.008,(c,w,h)=>{
    c.strokeStyle='#c18c42';c.lineWidth=6;c.strokeRect(18,18,w-36,h-36);
    c.fillStyle='#ad2647';c.font='112px Georgia';c.textAlign='center';c.fillText('♥',w/2,h*.55);
  },512);
  for(const s of [-1,1]){
    shape(env,[[1.16*s,.685],[.01*s,-.16],[1.16*s,-.685]],0xf7d4a5,.02,.01);
  }
  shape(env,[[-1.15,-.68],[0,.159],[1.15,-.68]],0xffe9c1,.048,.012);
  wire(env,[[-1.14,-.66,.07],[0,.14,.07],[1.14,-.66,.07]],.012,0xc38845);
  const f=new T.Shape();
  f.moveTo(-1.15,0);f.lineTo(1.15,0);f.lineTo(.113,-.84);f.quadraticCurveTo(0,-.928,-.113,-.84);f.closePath();
  shape(flap,f,0xfff0d4,0,.012);
  for(const s of [-1,1]){
    wire(flap,[[1.015*s,-.033,.028],[.54*s,-.415,.028],[.06*s,-.784,.028]],.011,gold);
  }
  const stamp=seal(flap,0,-.759,.056,.28);
  return(t,ms,motion)=>{
    const pop=ease(ms/160),open=ease((ms-95)/310),rise=ease((ms-315)/370);
    root.rotation.set(-.11+.062*motion*cos(t*1.8),.23*motion*sin(t*1.5),-.078+.048*motion*cos(t*1.6));
    env.position.y=-rise*.54;
    flap.position.z=.094-open*.17;
    flap.rotation.x=-PI*open;
    stamp.scale.setScalar(.28*(1-pop));
    for(const m of [card,ink])m.position.y=rise*1.49;
  };
}

// Each chapter reuses the same canvas and renderer. The cake has its own canvas
// because it rises into view while the box is still moving out of frame.
const recipes={book:[makeBook,4.5,6.21],gift:[makeGift,4.9,6.3],mail:[makeMail,3.64,3.35]};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,current,raf=0,unavailable=false;
const models={};
function stop(){
  cancelAnimationFrame(raf);
  if(!current)return;
  current.host.classList.remove('prop-live');
  renderer.domElement.remove();current=null;
}
function show(kind,host,reverse=false){
  stop();
  if(unavailable)return false;
  try{
    if(!renderer){
      const canvas=document.createElement('canvas');
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
      if(!gl){unavailable=true;return false}
      renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
      renderer.localClippingEnabled=true;
      canvas.className='prop-model';canvas.setAttribute('aria-hidden','true');
      canvas.addEventListener('webglcontextlost',()=>{stop();unavailable=true});
    }
    const [make,w,h]=recipes[kind];
    if(!models[kind]){
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,50);
      camera.position.z=12;
      const rig=group(scene);
      const main=new T.DirectionalLight(0xfff3de,2.18);
      main.position.set(-4,6,6);
      const rim=new T.DirectionalLight(0xffecd4,1.6);rim.position.set(4,2,-3);
      const glow=new T.DirectionalLight(0xffe4ce,.61);glow.position.set(3,.2,5);
      scene.add(new T.HemisphereLight(0xfff9ff,0xffcabc,1.39),main,rim,glow);
      models[kind]={scene,camera,pose:make(rig)};
    }
    const {scene,camera,pose}=models[kind];
    const width=kind==='mail'?520:kind==='book'?936:740;
    renderer.setSize(width,Math.round(width*h/w),false);
    const canvas=renderer.domElement;
    host.appendChild(canvas);
    const item=current={host,kind,opened:null};
    const start=performance.now();
    let last=-100;
    function frame(now){
      if(current!==item)return;
      const time=now-start;
      const ms=item.opened!==null?(reduced?5000:now-item.opened):reverse&&!reduced?Math.max(0,3060-time):-1;
      const moving=ms>0;
      if(now-last>(moving?15:42)||reduced){
        last=now;
        pose(time/1000,ms,reduced?0:1);
        renderer.render(scene,camera);
      }
      if(!reduced)raf=requestAnimationFrame(frame);
    }
    frame(start);item.frame=frame;host.classList.add('prop-live');
    if(reduced&&kind==='book')document.fonts.ready.then(()=>frame(performance.now()));
    return true;
  }catch(error){console.warn('Using illustrated version',error);stop();unavailable=true;return false}
}
function open(kind){
  if(current?.kind!==kind)return false;
  current.opened=performance.now();
  if(reduced)current.frame(current.opened);
  return true;
}
window.StoryProps={show,open,stop};

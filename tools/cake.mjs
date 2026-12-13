/* A miniature strawberry celebration cake. All dimensions in cake units.
   Merge the sugar work into one indexed geometry for mobile GPUs. */
import * as T from 'three';
import bake from './cake-light.mjs';

const {sin,cos,PI,pow,max,min,sqrt}=Math, tau=2*PI;
const V=T.Vector3, ivory=0xfff1d6, gold=0xffbc48, blush=0xff99ad, ruby=0xe9345a;
const candleTops=[
  [-.81,3.02,.08,0xf9819b],[-.415,3.17,-.08,0xb797ec],[0,3.42,.08,0xffb645],
  [.415,3.17,-.08,0x80cfca],[.81,3.02,.08,0xf9819b]
];
const half=2.39, elevation=.292, center=1.50;

function makeCake(){
  const points=[], normals=[], colors=[], finish=[], indices=[];
  // Surface finishes: matte icing, glossy fruit, polished gold and satin pearl.
  function add(g,hex,gloss=0,occlusion=1){
    const off=points.length/3, col=new T.Color(hex);
    const p=g.attributes.position.array, n=g.attributes.normal.array;
    for(let i=0;i<p.length;i+=3){
      const ao=typeof occlusion==='function'?occlusion(p[i],p[i+1],p[i+2]):occlusion;
      points.push(p[i],p[i+1],p[i+2]);normals.push(n[i],n[i+1],n[i+2]);
      colors.push(col.r*ao,col.g*ao,col.b*ao);finish.push(gloss);
    }
    if(g.index) for(const i of g.index.array)indices.push(off+i);
    else for(let i=0;i<p.length/3;i++)indices.push(off+i);
  }
  function round(x,y,z,r,h,d,c,m=0,angle=0,steps=14){
    const g=new T.SphereGeometry(1,steps,Math.max(5,steps/2|0));
    add(g.scale(r,h,d).rotateY(angle).translate(x,y,z),c,m);
  }
  function bead(x,y,z,r,c=ivory,m=3){round(x,y,z,r,r,r,c,m)}
  function circle(n,r,fn,phase=0){
    for(let i=0;i<n;i++){let a=i*tau/n+phase;fn(r*sin(a),r*cos(a),a,i)}
  }
  function ring(r,y,t,c,m=0){
    add(new T.TorusGeometry(r,t,10,112).rotateX(PI/2).translate(0,y,0),c,m);
  }
  function pipe(list,r,c,m=0,steps=32){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(list),steps,r,7,false),c,m);
  }
  function lathe(profile,c,m=0,ao=1,steps=112,x=0,z=0){
    const fine=[];
    profile.forEach(([r,h],i)=>{
      if(i&&steps>=100){
        const [r0,h0]=profile[i-1],count=Math.ceil(Math.hypot(r-r0,h-h0)/.031);
        if(Math.min(r,r0)>.32)for(let j=1;j<count;j++)fine.push(new T.Vector2(r0+(r-r0)*j/count,h0+(h-h0)*j/count));
      }
      fine.push(new T.Vector2(r,h));
    });
    add(new T.LatheGeometry(fine,steps>=100?224:steps).translate(x,0,z),c,m,ao);
  }
  // A closed ring for each row, with shared vertices at the seam.
  function surface(n,rows,get){
    const coords=[],faces=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
      coords.push(...get(tau*i/n,j/rows,j));
      const a=j*n+i,b=j*n+(i+1)%n;
      if(j<rows)faces.push(a,b,a+n,b,b+n,a+n);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(faces);g.computeVertexNormals();
    return g;
  }
  // Porcelain plate with a gilt rim, fluted skirt and foot.
  lathe([[0,-.19],[1.37,-.19],[1.49,-.16],[1.53,-.105],[1.88,-.106],[2.10,-.055],[2.21,.02],[2.225,.067],[2.19,.094],[2.12,.10],[1.94,.023],[1.76,.014],[0,.014]],0xffeadc,3,(x,y,z)=>.5+.5*min(1,max(0,(Math.hypot(x,z)-1.83)*3.4)));
  ring(2.192,.088,.027,gold,2);ring(2.206,.02,.011,gold,2);ring(1.48,-.144,.019,gold,2);
  ring(2.078,.073,.012,0xd59066,2);
  function tier(r,b,t,c,glaze,n){
    lathe([[0,b],[r-.06,b],[r-.01,b+.02],[r,b+.065],[r,b+.14],[r,b+.26],[r,t-.46],[r,t-.32],[r,t-.19],[r,t-.09],[r-.04,t-.045],[0,t-.045]],c,0,(x,y)=>{
      const u=min(1,max(0,(y-b)/.25)),v=min(1,max(0,(t-y-.10)/.36));
      return (.55+.45*u)*(.57+.43*v);
    });
    const steps=9+Math.ceil(r/.034);
    const smoothstep=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
    add(surface(n*20,steps,(a,f,j)=>{
      const lobe=pow(.5+.5*cos(n*a),2.1);
      const gap=r<1.2?smoothstep(.0,.24,Math.abs(sin(a/2))):1;
      const drop=.10+.04*gap+(.18+.045*cos(n*a*.5)+.03*cos(3*a))*lobe*gap;
      const rim=[[r-.022,-drop+.04],[r+.008,-drop+.008],[r+.035,-drop],[r+.058,-drop+.015],[r+.065,-drop+.046],[r+.063,-drop*.55],[r+.058,-.058],[r+.041,-.024],[r+.01,0],[r-.075,.011],[r-.21,.012],[r-.33,.012],[r-.54,.012],[r-.82,.012],[0,.012]];
      const [radius,height]=j<10?rim[j]:[(r-.075)*(steps-j)/(steps-9),.012];
      return [radius*sin(a),t+height,radius*cos(a)]
    }),glaze,1,(x,y,z)=>y<t-.05?.93:1-.35*Math.exp(-(((Math.hypot(x,z)-r+.29)/.21)**2)));
  }
  tier(1.82,.012,1.13,0xfe81a5,0xfff1d8,20);
  tier(1.115,1.13,2.22,0xffd9bd,0xff8eaa,16);
  // Swiss meringue dollops with six twisted ridges.
  function cream(x,y,z,r,h,a,c){
    const g=surface(30,12,(p,t)=>{
      const rad=r*pow(1-t,.65)*(.88+.26*sin(PI*min(1,t*1.8)))*(1+.17*cos(6*p));
      return [rad*sin(p+2*t)+r*.44*t**4,h*t,rad*cos(p+2*t)];
    });
    add(g.rotateY(a).translate(x,y,z),c,0,(_,v)=>.63+.37*min(1,(v-y)/h*2.6));
  }
  function strawberry(x,y,z,a){
    const base=.214;
    const berryRadius=t=>base*sqrt(max(0,1-((t-.33)/.67)**2))*(1.08-.40*t);
    const g=surface(42,24,(p,t)=>{
      let r=berryRadius(t)*(t===1?0:1);
      for(let j=0;j<4;j++){
        const ds=(t-.18-.2*j)*.435;
        const da=Math.sin((p-j*.51)*(9-j)/2)*.11;
        r-=.012*Math.exp(-(ds*ds+da*da)/.00068);
      }
      return [sin(p)*r,.435*t,cos(p)*r];
    });
    add(g.rotateX(.19).rotateY(a).translate(x,y,z),0xf42d43,1,(x1,h)=>.57+.43*min(1,(h-y)*4));
    for(let j=0;j<4;j++){
      const t=.18+.20*j;
      circle(9-j,berryRadius(t)-.006,(dx,dz,p)=>{
        const v=new V(dx,t*.435,dz).applyAxisAngle(new V(1,0,0),.19).applyAxisAngle(new V(0,1,0),a);
        round(x+v.x,y+v.y,z+v.z,.012,.020,.009,0xffc777,0,p+a,6);
      },j*.51);
    }
  }
  circle(12,1.50,(x,z,a)=>{
    cream(x,1.12,z,.192,.385,a+.4,0xfff4dd);
  });
  circle(12,1.506,(x,z,a)=>strawberry(x,1.145,z,a),PI/12);
  circle(54,1.843,(x,z,a,i)=>round(x,.103,z,.119,.092,.12,i%2?0xffedce:0xfff7e9,0,a));
  ring(1.825,.212,.018,gold,2);
  // Pearl swags and tiny ruby hearts.
  function heart(a,r,y,size){
    const shape=new T.Shape();
    shape.moveTo(0,.34);shape.bezierCurveTo(-.36,1.02,-1.33,.45,0,-.64);
    shape.bezierCurveTo(1.33,.45,.36,1.02,0,.34);
    const gem=new T.ExtrudeGeometry(shape,{depth:.135,bevelSegments:3,steps:1,bevelSize:.058,bevelThickness:.085,curveSegments:9});
    add(gem.scale(size,size,size).rotateY(a).translate(r*sin(a),y,r*cos(a)),ruby,1);
  }
  circle(10,1.84,(x,z,a)=>{
    const arc=[];
    for(let j=0;j<=20;j++){
      const t=j/20,p=a+tau*t/10,h=.775-.283*sin(PI*t);
      arc.push(new V(1.835*sin(p),h,1.835*cos(p)));
      if(j%2===0&&j>1&&j<19)bead(1.847*sin(p),h-.089,1.847*cos(p),.039,ivory);
    }
    pipe(arc,.03,ivory,3);
    heart(a,1.858,.672,.159);
    bead(x,.488,z,.039,gold,2);
    bead(x,.363,z,.021,gold,2);
  });
  // Raised gold tiara with a heart-shaped stone, facing the reader.
  const crown=new T.Shape();
  crown.moveTo(-.355,-.166);crown.lineTo(-.46,.175);
  crown.quadraticCurveTo(-.16,-.04,0,.297);crown.quadraticCurveTo(.16,-.04,.46,.175);
  crown.lineTo(.355,-.166);crown.closePath();
  add(new T.ExtrudeGeometry(crown,{depth:.042,bevelSize:.017,bevelThickness:.016,bevelSegments:3}).translate(0,1.72,1.108),gold,2);
  for(const x of [-.46,0,.46])bead(x,x?1.90:2.038,1.148,.052,gold,2);
  pipe([new V(-.35,1.51,1.145),new V(0,1.5,1.164),new V(.35,1.51,1.145)],.027,gold,2);
  heart(0,1.17,1.727,.142);
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const a=s*(.56+j*.145);bead(1.13*sin(a),1.74-j*.05,1.13*cos(a),.039-j*.006,gold,2);
  }
  circle(22,.986,(x,z,a,i)=>cream(x,2.212,z,.132,.205,a,i%2?ivory:0xfff8e6));
  circle(22,.977,(x,z,a,i)=>bead(x,2.32,z,.042,i%2?gold:0xff7691,i%2?2:1),PI/22);
  // Spiral confectionery candles. DOM flames are projected from the wick tips.
  for(const [x,tip,z,color] of candleTops){
    const b=2.224,top=tip-.074;
    round(x,b+.032,z,.122,.064,.122,ivory,0);
    lathe([[0,b],[.073,b],[.073,top-.018],[.068,top],[0,top]],color,0,1,24,x,z);
    const helix=[];
    for(let j=0;j<=64;j++){
      const t=j/64,a=(top-b)*tau*t/.258;
      helix.push(new V(x+.072*sin(a),b+.052+t*(top-b-.088),z+.072*cos(a)));
    }
    pipe(helix,.015,0xfff9e9,3,76);
    add(new T.TorusGeometry(.072,.01,6,24).rotateX(PI/2).translate(x,top-.02,z),gold,2);
    lathe([[.012,top-.01],[.012,tip],[0,tip]],0x542c32,0,1,8,x,z);
  }
  const mesh=new T.BufferGeometry();
  for(const [name,array,size] of [['position',points,3],['normal',normals,3],['tint',colors,3],['gloss',finish,1]])
    mesh.setAttribute(name,new T.Float32BufferAttribute(array,size));
  mesh.setIndex(indices);
  return mesh;
}

function finishMaterial(){
  return new T.ShaderMaterial({
    uniforms:{
      fire:{value:candleTops.map(([x,y,z])=>new T.Vector4(x,y+.145,z,0))},
      dusk:{value:0},
    },
    vertexShader:`
      attribute vec3 tint;
      attribute float gloss;
      attribute vec2 shade;
      varying vec3 N, color, pos, localN;
      varying vec2 occlusion;
      varying float m;
      void main(){
        N=normalMatrix*normal;
        localN=normal;
        pos=position;
        color=tint;
        m=gloss;
        occlusion=shade;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 N, color, pos, localN;
      varying vec2 occlusion;
      varying float m;
      uniform vec4 fire[5];
      uniform float dusk;
      float sat(float x){return clamp(x,0.,1.);}
      // Smooth highlight rolloff preserves colour in vanilla and white icing.
      vec3 film(vec3 c){
        c=max(vec3(0.),c);
        return c*(1.+c*.225)/(.84+c);
      }
      float grain(vec3 p){
        vec3 q=fract(p*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z)-.5;
      }
      void main(){
        vec3 n=normalize(N),ln=normalize(localN);
        vec3 key=normalize(vec3(-.76,.85,.76));
        vec3 rim=normalize(vec3(.68,.7,-.66));
        vec3 view=vec3(0.,0.,1.);
        vec3 refl=reflect(-view,n);
        float ao=.16+.84*occlusion.x;
        float shadow=.075+.925*occlusion.y;
        float diff=sat((dot(n,key)+.14)/1.14);
        float edge=pow(1.-sat(n.z),3.);
        float rimLight=sat(dot(n,rim));
        float rough=grain(floor(pos*162.));
        float berry=step(.9,m)*step(m,1.4)*step(color.g,.095);
        float spec=m<.5?.038:(m>2.5?.31:.245);
        vec3 sky=mix(vec3(.32,.12,.12),vec3(.57,.46,.58),sat(n.y*.48+.5));
        vec3 fill=mix(vec3(1.),vec3(.54,.46,.66),dusk);
        vec3 illum=sky*fill*ao;
        illum+=vec3(1.,.84,.71)*diff*shadow*mix(1.33,.66,dusk);
        illum+=vec3(1.,.57,.36)*pow(rimLight,1.65)*ao*mix(1.03,.75,dusk);
        illum+=vec3(.32,.15,.11)*sat(-n.y)*ao;
        float shine=pow(sat(dot(n,normalize(key+view))),m<.5?14.:58.)*shadow;
        float strip=pow(sat(dot(n,normalize(rim+view))),36.)*ao;
        vec3 highlights=spec*vec3(1.,.86,.72)*(shine+strip*1.35);
        vec3 warmth=vec3(0.);
        float bounce=0.;
        float hotWax=0.;
        for(int i=0;i<5;i++){
          vec3 l=fire[i].xyz-pos;
          float r2=dot(l,l);
          float incidence=sat((dot(ln,normalize(l))+.18)/1.18);
          float transmit=1.-smoothstep(.07,.55,r2);
          float heat=fire[i].w/(.072+r2);
          warmth+=vec3(1.,.445,.105)*heat*(.49*incidence+.019)*ao;
          hotWax+=fire[i].w*transmit;
          bounce+=fire[i].w*max(0.,ln.y*.85+.22)*exp(-.85*r2);
        }
        illum+=warmth;
        vec3 c=color*illum;
        c+=vec3(1.,.51,.165)*bounce*ao*(.18+color*.55);
        c+=highlights+vec3(1.,.61,.38)*edge*ao*.125;
        c+=vec3(1.,.455,.078)*hotWax*(.17+color*.44);
        c+=berry*vec3(.105,.002,.001)*ao+berry*highlights*1.47;
        if(m>1.5&&m<2.5){
          // Broad reflected softboxes, thin cool horizon, warm lower bounce.
          float band=.24+.34*smoothstep(-.06,.29,refl.y)
                    +.36*smoothstep(.20,.53,-refl.y);
          float gleam=.5+.5*cos(11.*pos.x+4.*pos.y+3.*refl.x);
          float softbox=pow(gleam,4.)*.93+.25*gleam;
          c=color*(band+softbox+.16*diff+.68*warmth)*vec3(1.,.84,.55)*ao;
          c+=vec3(1.,.83,.44)*(1.9*shine+strip*2.6+edge*.4+.38*pow(gleam,10.));
        }
        // The plaque casts a small, soft shadow onto the lower tier.
        vec2 border=abs(pos.xy-vec2(0.,.61))-vec2(.81,.14);
        float plaque=smoothstep(.14,.34,length(max(border,vec2(0.))));
        c*=mix(1.,.55+.45*plaque,step(1.45,pos.z)*step(pos.y,1.08));
        c*=1.+rough*(m<.5?.076:.033);
        gl_FragColor=vec4(film(c),1.);
        #include <colorspace_fragment>
      }`
  });
}

function addPlaque(cake){
  const board = new T.Group();
  board.position.set(0,.621,1.954);
  board.rotation.x=-.17;
  cake.add(board);
  function layer(w,h,r,z,c){
    const path=new T.Shape();
    path.moveTo(-w/2+r,-h/2);path.lineTo(w/2-r,-h/2);
    path.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);path.lineTo(w/2,h/2-r);
    path.quadraticCurveTo(w/2,h/2,w/2-r,h/2);path.lineTo(-w/2+r,h/2);
    path.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);path.lineTo(-w/2,-h/2+r);
    path.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
    const mesh=new T.Mesh(new T.ExtrudeGeometry(path,{depth:.018,bevelThickness:.012,bevelSize:.014,bevelSegments:3}),new T.MeshPhongMaterial({color:c,shininess:34,specular:0x483524}));
    mesh.position.z=z;board.add(mesh);
  }
  layer(2.055,.744,.235,-.09,0xa55930);
  layer(2.04,.71,.22,-.055,0xffce6b);
  layer(1.99,.655,.19,-.019,0xdea253);
  layer(1.96,.628,.178,.019,0xfff4d8);
  const sheet=document.createElement('canvas');sheet.width=980;sheet.height=310;
  const c=sheet.getContext('2d');c.textAlign='center';c.fillStyle='#993449';
  c.font='bold italic 105px Georgia, serif';c.fillText('Happy Birthday',490,114,745);
  c.fillStyle='#aa2147';c.font='bold italic 125px Georgia, serif';
  c.fillText('Princess Lin',490,252,710);
  c.fillStyle='#e06473';c.font='72px Georgia';c.fillText('♥',74,188);c.fillText('♥',906,188);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(1.96,.62),new T.MeshBasicMaterial({map,transparent:true}));face.position.z=.06;board.add(face);
}

function mount(box,flames,reduced){
  const canvas=box.querySelector('canvas'), poster=box.querySelector('img');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const dim=Math.ceil(Math.min(864,Math.max(820,Math.min(innerWidth,425)*devicePixelRatio*1.12)));
  renderer.setSize(dim,dim,false);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-half,half,half,-half,.1,30);
  camera.position.set(0,center+10*sin(elevation),10*cos(elevation));
  camera.lookAt(0,center,0);
  const geometry=makeCake();
  const occlusion=Uint8Array.from(atob(bake),c=>c.charCodeAt(0));
  if(occlusion.length!==geometry.attributes.position.count*2)throw Error('Rebuild the cake lighting');
  geometry.setAttribute('shade',new T.BufferAttribute(occlusion,2,true));
  const cake=new T.Mesh(geometry,finishMaterial());
  const key=new T.DirectionalLight(0xffedd3,2.1);
  key.position.set(-4,6,5);
  const ambient=new T.HemisphereLight(0xfff3ec,0xe09db4,1.58);
  scene.add(key,ambient);
  addPlaque(cake);
  scene.add(cake);
  const tip=new V(), defaultWicks=flames.map(f=>[f.style.left,f.style.top]);
  let frame=0,prev=0,active=false,drag=null,offset=0,angle=0,lit=0,dusk=0,night=false,locked=false,epoch=0;
  function paint(a){
    cake.rotation.y=a;
    const target=night?1:0;
    dusk=reduced||Math.abs(dusk-target)<.01?target:dusk+.135*(target-dusk);
    cake.material.uniforms.dusk.value=dusk;
    const now=performance.now()*.006;
    cake.material.uniforms.fire.value.forEach((v,i)=>{
      const on=flames[i].classList.contains('lit-in')&&!flames[i].classList.contains('out');
      v.w=on?(reduced?1:1+.038*sin(now+i*3)+.024*cos(now*2.4+i)):0;
    });
    key.intensity=2.42-.96*dusk+.19*lit;
    ambient.intensity=1.80-.37*dusk;
    renderer.render(scene,camera);
    candleTops.forEach(([x,y,z],i)=>{
      tip.set(x,y,z).applyMatrix4(cake.matrixWorld).project(camera);
      flames[i].style.left=(50+tip.x*50)+'%';
      flames[i].style.top=(50-tip.y*50)+'%';
    });
  }
  function tick(t){
    if(!active||gl.isContextLost())return;
    if(t-prev>1000/28){
      prev=t;
      const target=offset+(locked||drag||reduced?0:.115*sin((t-epoch)/1550));
      angle+= (target-angle)*(drag||reduced?1:.18);
      paint(angle);
    }
    if((!locked&&(!reduced||drag))||dusk!==(night?1:0))frame=requestAnimationFrame(tick);
  }
  function schedule(){cancelAnimationFrame(frame);if(active)frame=requestAnimationFrame(tick)}
  function stop(){
    active=false;cancelAnimationFrame(frame);drag=null;
    box.classList.remove('turnable');
  }
  function fallback(){
    stop();canvas.hidden=true;poster.hidden=false;
    flames.forEach((f,i)=>{[f.style.left,f.style.top]=defaultWicks[i]});
  }
  canvas.addEventListener('webglcontextlost',fallback);
  canvas.addEventListener('pointerdown',e=>{
    if(!active||locked||drag||!e.isPrimary)return;
    drag={id:e.pointerId,x:e.clientX,initial:angle};
    canvas.setPointerCapture(e.pointerId);
    schedule();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||locked)return;
    offset=Math.max(-.50,Math.min(.50,drag.initial+(e.clientX-drag.x)/canvas.clientWidth*2.6));
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;offset=angle;epoch=performance.now()});
  return {
    start(){
      if(gl.isContextLost())return fallback();
      locked=false;night=false;offset=angle=lit=dusk=0;
      epoch=performance.now();active=true;
      paint(0);
      canvas.hidden=false;poster.hidden=true;
      box.classList.add('turnable');schedule();
    },
    night(value){night=value;schedule()},
    light(value){lit=value;if(active&&(locked||reduced))paint(angle)},
    freeze(){
      locked=true;drag=null;box.classList.remove('turnable');
      cancelAnimationFrame(frame);
      if(dusk!==(night?1:0))schedule();
    },
    stop
  };
}
window.PrincessCake={mount};
import './props.mjs';

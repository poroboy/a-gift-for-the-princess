/* The cake uses 33 offline Cycles camera views. Project the wick endpoints
   through the SAME orthographic camera for each view, even on non-WebGL phones. */
(()=>{
  const frames=["assets/studio-cake/cake00.webp", "assets/studio-cake/cake01.webp", "assets/studio-cake/cake02.webp", "assets/studio-cake/cake03.webp", "assets/studio-cake/cake04.webp", "assets/studio-cake/cake05.webp", "assets/studio-cake/cake06.webp", "assets/studio-cake/cake07.webp", "assets/studio-cake/cake08.webp", "assets/studio-cake/cake09.webp", "assets/studio-cake/cake10.webp", "assets/studio-cake/cake11.webp", "assets/studio-cake/cake12.webp", "assets/studio-cake/cake13.webp", "assets/studio-cake/cake14.webp", "assets/studio-cake/cake15.webp", null, "assets/studio-cake/cake17.webp", "assets/studio-cake/cake18.webp", "assets/studio-cake/cake19.webp", "assets/studio-cake/cake20.webp", "assets/studio-cake/cake21.webp", "assets/studio-cake/cake22.webp", "assets/studio-cake/cake23.webp", "assets/studio-cake/cake24.webp", "assets/studio-cake/cake25.webp", "assets/studio-cake/cake26.webp", "assets/studio-cake/cake27.webp", "assets/studio-cake/cake28.webp", "assets/studio-cake/cake29.webp", "assets/studio-cake/cake30.webp", "assets/studio-cake/cake31.webp", "assets/studio-cake/cake32.webp"];
  const candleTops=[[-.81,3.02,.08],[-.415,3.17,-.08],[0,3.42,.08],[.415,3.17,-.08],[.81,3.02,.08]];
  const {sin,cos,PI}=Math;
  function mount(box,flames,reduced){
    const canvas=box.querySelector('canvas'),poster=box.querySelector('img');
    const ctx=canvas.getContext('2d'); if(!ctx)return null;
    const size=840;
    canvas.width=canvas.height=size;
    let current=16,desired=16,active=false,frozen=false,drag=null,dusk=0,target=0,raf=0;
    const cache=new Map();
    function load(i){
      if(i<0||i>32)return;
      if(cache.has(i))return cache.get(i);
      const img=new Image();
      img.onload=()=>{if(active&&i===desired)draw()};
      img.src=i===16?poster.src:frames[i];
      cache.set(i,img);
      return img;
    }
    function draw(){
      if(!active)return;
      const im=load(desired);
      if(im.naturalWidth)current=desired;
      const image=load(current);
      if(!image.naturalWidth)return;
      ctx.globalCompositeOperation='source-over';
      ctx.clearRect(0,0,size,size);ctx.drawImage(image,0,0,size,size);
      canvas.hidden=false;poster.hidden=true;
      ctx.globalCompositeOperation='source-atop';
      if(dusk>.001){
        const fall=ctx.createLinearGradient(0,0,0,size);
        fall.addColorStop(0,'rgba(50,20,40,'+dusk*.06+')');
        fall.addColorStop(.92,'rgba(31,8,39,'+dusk*.165+')');
        ctx.fillStyle=fall;ctx.fillRect(0,0,size,size);
      }
      const a=(current-16)*PI/144;
      for(const [i,[x,h,z]] of candleTops.entries()){
        const f=flames[i],xx=x*cos(a)+z*sin(a),depth=z*cos(a)-x*sin(a);
        const u=.5+xx/4.78,v=.5-((h-1.50)*cos(.292)-depth*sin(.292))/4.78;
        f.style.left=u*100+'%';f.style.top=v*100+'%';
        if(!f.classList.contains('lit-in')||f.classList.contains('out'))continue;
        const glow=ctx.createRadialGradient(size*u,size*v,0,size*u,size*v,size*.166);
        glow.addColorStop(0,'rgba(255,238,148,.84)');
        glow.addColorStop(.32,'rgba(255,162,47,.21)');
        glow.addColorStop(1,'rgba(255,174,54,0)');
        ctx.fillStyle=glow;ctx.fillRect(0,0,size,size);
      }
    }
    function tint(){
      dusk=reduced||Math.abs(target-dusk)<.012?target:dusk+(target-dusk)*.12;
      draw();if(dusk!==target&&active)raf=requestAnimationFrame(tint);
    }
    function stop(){
      active=false;drag=null;cancelAnimationFrame(raf);box.classList.remove('turnable');cache.clear();
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!active||frozen||!e.isPrimary)return;
      drag={id:e.pointerId,x:e.clientX,origin:current};canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag||frozen||e.pointerId!==drag.id)return;
      const value=drag.origin+Math.round(52*(e.clientX-drag.x)/canvas.clientWidth);
      const i=Math.min(32,Math.max(0,value));
      if(i===desired)return;
      desired=i;draw();
      for(let j=1;j<=3;j++){load(i+j);load(i-j)}
      for(const key of cache.keys())if(Math.abs(key-i)>4&&key!==current)cache.delete(key);
    });
    canvas.addEventListener('lostpointercapture',()=>drag=null);
    return {
      start(){
        active=true;frozen=false;current=desired=16;dusk=target=0;
        poster.hidden=false;canvas.hidden=true;box.classList.add('turnable');draw();
        for(let i=1;i<=3;i++){load(16+i);load(16-i)}
      },
      night(value){target=value?1:0;cancelAnimationFrame(raf);tint()},
      light:draw,
      freeze(){frozen=true;drag=null;desired=current;box.classList.remove('turnable')},
      stop
    };
  }
  window.PrincessCake={mount};
})();

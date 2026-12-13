/* Original 24-bar waltz, rendered from bell and harp partials. No audio downloads. */
(() => {
  const button = document.createElement('button');
  button.className = 'music-button';
  button.type = 'button';
  button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M9 17V6l11-2v11M9 9l11-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5" fill="currentColor"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5" fill="currentColor"/><path class="quiet" d="M3 3 21 21" stroke="white" stroke-width="4"/><path class="quiet" d="M3 3 21 21"/></svg>';
  document.querySelector('.page').append(button);
  const beat = 60 / 76;
  // Six eighth-note slots per measure. Zero leaves room for the bell to ring.
  const phrases = [
    [[50,57,62,66],[78,0,81,0,76,74]], [[45,57,61,64],[73,0,0,0,69,0]],
    [[47,54,59,62],[71,0,74,0,78,0]], [[42,54,57,61],[76,0,0,73,0,0]],
    [[43,50,59,62],[71,0,74,0,76,78]], [[50,57,62,66],[81,0,78,0,0,0]],
    [[40,52,55,59],[79,0,76,0,74,0]], [[45,52,57,61],[73,0,0,0,0,0]],
    [[50,57,62,66],[78,0,81,0,86,0]], [[49,57,61,64],[85,0,0,81,0,0]],
    [[47,54,59,62],[83,0,81,0,78,0]], [[45,54,57,62],[76,0,0,74,0,0]],
    [[43,50,59,62],[71,0,74,78,81,0]], [[42,50,57,62],[78,0,0,0,74,0]],
    [[40,52,55,59],[76,0,79,0,78,76]], [[45,52,57,61],[73,0,0,0,0,0]],
    [[47,54,59,62],[74,0,78,0,81,0]], [[43,50,55,59],[83,0,81,0,79,0]],
    [[50,57,62,66],[78,0,0,74,0,0]], [[49,57,61,64],[76,0,73,0,69,0]],
    [[43,50,59,62],[71,0,74,0,79,0]], [[45,52,57,61],[76,0,0,73,0,0]],
    [[50,57,62,66],[74,0,0,0,0,0]], [[50,57,62,66],[0,0,0,0,0,0]]
  ];
  let ctx, bus, next, bar=0, timer, enabled=false, wanted=true, speaking=false;
  const cache = new Map();
  function note(midi, time, strength, bell){
    const key=midi+(bell?128:0);
    if(!cache.has(key)){
      const f=440*2**((midi-69)/12), sr=24000;
      const buffer=ctx.createBuffer(1, sr*4, sr), s=buffer.getChannelData(0);
      const decay=bell?1.5+f/850:1.85;
      for(let j=0;j<s.length;j++){
        const t=j/sr, w=t*2*Math.PI*f;
        const body=Math.sin(w)+.23*Math.sin(w*1.0022);
        const over=bell ? .18*Math.sin(2.002*w)+.095*Math.sin(4.17*w)+.035*Math.sin(6.28*w):
          .32*Math.sin(2*w)+.13*Math.sin(3.001*w)+.04*Math.sin(4*w);
        const env=(1-Math.exp(-t*(bell?270:100)))*Math.exp(-decay*t)*Math.min(1,(4-t)*6);
        s[j]=.65*env*(body+over*Math.exp(-5*t));
      }
      cache.set(key,buffer);
    }
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=cache.get(key);gain.gain.value=strength;src.connect(gain).connect(bus);src.start(time);
  }
  function queue(){
    if(!enabled||document.hidden)return;
    if(next<ctx.currentTime)next=ctx.currentTime+.05;
    while(next<ctx.currentTime+.6){
      const [chord,melody]=phrases[bar];
      [0,1,2,3,2].forEach((k,j)=>{
        if(bar===23)return;
        note(chord[k],next+j*beat/2+.014*(j%2),[.54,.25,.30,.28,.18][j],false);
      });
      melody.forEach((n,j)=>{if(n)note(n,next+j*beat/2+.015,.63*(j%2 ? .72:1),true)});
      next+=3*beat;bar=(bar+1)%phrases.length;
    }
  }
  function level(){
    if(!bus)return;
    const t=ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(!enabled||document.hidden?0:speaking ? .018 : .072,t,speaking ? .085 : .28);
  }
  function label(){
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-label',enabled?'ปิดเพลงคลอ':'เปิดเพลงคลอ');
  }
  function sync(){
    const playing=wanted && ctx?.state==='running';
    if(playing===enabled)return;
    enabled=playing;
    clearInterval(timer);
    level();label();
    if(enabled){queue();timer=setInterval(queue,250);}
  }
  function start(){
    if(!wanted||document.hidden||enabled)return;
    if(!window.AudioContext&&!window.webkitAudioContext){button.hidden=true;return;}
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
        for(const [time,amount] of [[.095,.16],[.215,.095],[.40,.052]]){
          const delay=ctx.createDelay(),g=ctx.createGain();
          delay.delayTime.value=time;g.gain.value=amount;bus.connect(delay).connect(g).connect(ctx.destination);
        }
        next=ctx.currentTime+.08;
        ctx.addEventListener('statechange',sync);
      }
      // A suspended context may leave resume() pending until a user gesture.
      if(ctx.state!=='running')ctx.resume().then(sync,sync);
      sync();
    }catch(e){label();}
  }
  label();
  button.addEventListener('click',()=>{
    wanted=!enabled;
    if(wanted)start();
    else sync();
  });
  for(const event of ['pointerup','click','keydown'])document.addEventListener(event,e=>{
    if(!button.contains(e.target))start();
  },true);
  document.addEventListener('visibilitychange',()=>{level();if(!document.hidden){start();queue();}});
  for(const ev of ['play','pause','ended','error'])document.addEventListener(ev,e=>{
    if(e.target.matches?.('.letter audio')){speaking=ev==='play';level();}
  },true);
  start();
})();

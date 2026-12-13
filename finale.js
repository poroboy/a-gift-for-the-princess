/* Finale: chat bubbles → tap the gift → a cake rises → hold to make a wish →
   tap the candles to blow them out (one by one, or all at once) → confetti + "Happy Birthday".
   Usage: Finale.open({ bg: 'backdrop.webp', charDir: 'assets/characters/', onReplay() {} }) */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduced ? Math.min(ms, 150) : ms));
  const anim = (el, frames, opts) => el.animate(frames, { fill: 'forwards', ...opts }).finished.catch(() => {});

  /* ---------- copy (edit the words here) ---------- */
  const TEXT = {
    wishTitle: 'Make a wish',
    wishMsg:   'Press and hold, close your eyes, and make a wish',
    wishDone:  'May every wish come true',
    blowTitle: 'Blow out the candles!',
    blowMsg:   'Tap each candle, or blow them all out at once',
    blowAll:   'Blow them all out',
    endTitle:  'Happy Birthday',
    replay:    'อ่านอีกครั้ง',
  };

  // Cue times in seconds follow the recording, including the pauses between thoughts.
  const lines = [
    [0.68, 'แฮปปี้เบิร์ดเดย์นะคะ หนู'],
    [3.22, 'เจ้าหญิงของพี่'],
    [5.30, 'ก็ไม่รู้ว่าจะชอบ\nของขวัญชิ้นนี้หรือเปล่า'],
    [8.28, 'แต่ก็ตั้งใจทำอยู่นะคะ'],
    [11.40, 'ก็ขอให้ปีนี้เป็นปีที่ดีสำหรับหนูนะ'],
    [14.60, 'ขอให้หนูมีความสุขเยอะ ๆ'],
    [16.52, 'ยิ้มได้ทุกวันเลยค่ะ'],
    [18.62, 'แล้วก็ขอให้ทุกอย่าง'],
    [20.15, 'เป็นไปตามที่หนูตั้งใจ\nหวังไว้เนาะ'],
    [23.58, 'แล้วก็…'],
    [24.98, 'ดีใจนะคะ'],
    [25.95, 'ดีใจนะคะ ที่ได้รู้จักหนู'],
    [28.65, 'จุ๊บ ๆ ♡'],
  ];

  /* ---------- the gift (SVG, lid animates separately) ---------- */
  const GIFT_SVG = `
  <svg viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <linearGradient id="gBoxF" x1="0" x2="1"><stop offset="0" stop-color="#fbf1e1"/><stop offset=".7" stop-color="#f6e6cf"/><stop offset="1" stop-color="#e9d2b2"/></linearGradient>
      <linearGradient id="gRib" x1="0" x2="1"><stop offset="0" stop-color="#e46e64"/><stop offset=".5" stop-color="#f08a7f"/><stop offset="1" stop-color="#cf5248"/></linearGradient>
    </defs>
    <g stroke="#9a6650" stroke-width="2" stroke-linejoin="round">
      <g class="g-box">
        <rect x="42" y="98" width="116" height="84" rx="7" fill="url(#gBoxF)"/>
        <rect x="89" y="98" width="22" height="84" fill="url(#gRib)"/>
        <rect x="48" y="104" width="7" height="70" rx="3.5" fill="#fff" opacity=".45" stroke="none"/>
      </g>
      <g class="g-lid">
        <path d="M100 76 C 84 40, 50 48, 59 70 C 65 83, 88 81, 100 76 Z" fill="url(#gRib)"/>
        <path d="M100 76 C 116 40, 150 48, 141 70 C 135 83, 112 81, 100 76 Z" fill="url(#gRib)"/>
        <path d="M70 66 C 74 58, 84 56, 92 64" stroke="#fff" stroke-width="2.5" fill="none" opacity=".5" stroke-linecap="round"/>
        <rect x="34" y="76" width="132" height="27" rx="7" fill="#fdf5e9"/>
        <rect x="89" y="76" width="22" height="27" fill="url(#gRib)"/>
        <circle cx="100" cy="75" r="9" fill="#d65a50"/>
      </g>
    </g>
  </svg>`;

  // The poster and projected wick coordinates come from the same 3D camera.
  const wicks = [{"x":33.0544,"y":20.0287},{"x":41.318,"y":16.0599},{"x":50,"y":12.0147},{"x":58.682,"y":16.0599},{"x":66.9456,"y":20.0287}];
  let model;
  function startCake() {
    try {
      if (model === undefined) model = window.PrincessCake?.mount(els.cake, els.flames, reduced) || null;
      model?.start();
    } catch (e) {
      console.warn('3D cake unavailable, using the rendered cake.', e);
      model?.stop();
      model = null;
      els.cake.querySelector('canvas').hidden = true;
      els.cake.querySelector('img').hidden = false;
      els.flames.forEach((f,i) => {
        f.style.left = wicks[i].x + '%';
        f.style.top = wicks[i].y + '%';
      });
    }
  }
  function setLight(value) {
    root.style.setProperty('--light', value);
    model?.light(value);
  }

  const STAR = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0z"/></svg>';
  const HEART = '<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>';

  /* ---------- DOM ---------- */
  let root, els, opts, running = 0, state = 'idle';
  function build() {
    root = document.createElement('div');
    root.className = 'finale';
    root.hidden = true;
    root.innerHTML = `
      <div class="f-bg"><img alt=""></div>
      <div class="f-dim"></div>
      <div class="f-light"></div>
      <div class="f-wishveil"></div>
      <canvas class="f-confetti"></canvas>
      <div class="f-stage">
        <div class="f-gift" role="button" aria-label="Open the gift">${GIFT_SVG}<div class="f-rays"></div></div>
        <div class="f-cake">
          <img class="cake-model" src="assets/cake.webp" alt="เค้กสตรอว์เบอร์รีสองชั้นประดับมงกุฎทองพร้อมป้าย Happy Birthday Princess Lin">
          <canvas class="cake-model" hidden role="img" aria-label="เค้กสตรอว์เบอร์รีสองชั้นพร้อมป้าย Happy Birthday Princess Lin ลากซ้ายขวาเพื่อหมุน"></canvas>
        </div>
        <div class="f-kwrap">
          <img class="f-knight" alt="" draggable="false">
        </div>
      </div>
      <div class="f-ui">
        <h2 class="f-title"></h2>
        <p class="f-sub"></p>
        <p class="f-msg"></p>
        <section class="letter" hidden>
          <button class="letter-open" type="button">
            <svg viewBox="0 0 146 92" aria-hidden="true">
              <rect x="13" y="8" width="120" height="76" rx="6" fill="#f5d6a9" stroke="#b67941" stroke-width="2"/>
              <path d="M15 81 68 38Q73 34 78 38L131 81Q130 84 126 84H20Q16 84 15 81Z" fill="#ffedcc" stroke="#c6955e" stroke-width="1.6"/>
              <path d="M14 12Q15 8 20 8H126Q131 8 132 12L79 54Q73 59 67 54Z" fill="#fff7e7" stroke="#c6955e" stroke-width="1.6"/>
              <path d="M22 16 73 55 124 16" fill="none" stroke="#edcb94" stroke-dasharray="3 3"/>
              <circle cx="73" cy="51" r="15" fill="#8c283a"/>
              <circle cx="73" cy="49" r="14" fill="#c64b58" stroke="#eb7b78" stroke-width="2"/>
              <path d="M73 57C57 47 68 39 73 46C78 39 89 47 73 57" fill="#ffe0a1"/>
              <path fill="#fffded" d="M12 18 15 27 24 30 15 33 12 42 9 33 0 30 9 27ZM132 50 135 58 143 61 135 64 132 72 129 64 121 61 129 58Z"/>
            </svg>
            <span lang="en">A message from the little knight</span>
            <small>แตะเปิดจดหมายเพื่อฟังเสียง</small>
          </button>
          <div class="letter-player" hidden>
            <div class="letter-rule" aria-hidden="true">♥</div>
            <div class="f-speech" aria-live="polite" aria-atomic="true"></div>
            <div class="letter-progress" aria-hidden="true"><i></i></div>
            <button class="f-btn solid letter-toggle" type="button">หยุดชั่วคราว</button>
          </div>
          <audio preload="none" src="assets/letter.mp3"></audio>
        </section>
        <button class="f-hold" hidden aria-label="Press and hold to make a wish">
          <svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="45"/><circle class="prog" cx="50" cy="50" r="45" stroke-dasharray="283" stroke-dashoffset="283"/></svg>🙏
        </button>
        <button class="f-btn f-blowall" hidden></button>
        <button class="f-btn f-replay" hidden></button>
        <p class="f-note"></p>
      </div>`;
    document.querySelector('.page').appendChild(root);
    const q = s => root.querySelector(s);
    els = {
      bg: q('.f-bg img'), gift: q('.f-gift'), lid: q('.g-lid'), box: q('.g-box'), rays: q('.f-rays'),
      cake: q('.f-cake'), knight: q('.f-knight'), kwrap: q('.f-kwrap'), speech: q('.f-speech'), title: q('.f-title'), sub: q('.f-sub'),
      msg: q('.f-msg'), hold: q('.f-hold'), prog: q('.f-hold .prog'), blowAll: q('.f-blowall'),
      replay: q('.f-replay'), note: q('.f-note'), canvas: q('.f-confetti'),
      letter: q('.letter'), envelope: q('.letter-open'), player: q('.letter-player'),
      voice: q('audio'), toggle: q('.letter-toggle'), progress: q('.letter-progress i'),
    };
    els.blowAll.textContent = TEXT.blowAll;
    els.replay.textContent = TEXT.replay;
    // flames sit on each wick; back candles first so front ones overlap them
    els.flames = wicks.map((w, i) => {
      const f = document.createElement('button');
      f.className = 'flame unlit';
      f.setAttribute('aria-label', 'Blow out candle ' + (i + 1));
      f.style.left = w.x + '%';
      f.style.top = w.y + '%';
      f.style.zIndex = Math.round(w.y);
      f.innerHTML = '<div class="flame-in"></div>';
      f.addEventListener('click', () => { if (state === 'blow') extinguish(i); });
      els.cake.appendChild(f);
      return f;
    });
    els.blowAll.addEventListener('click', blowAll);
    els.replay.addEventListener('click', () => { close(); opts.onReplay && opts.onReplay(); });
    els.knight.addEventListener('click', () => {
      els.knight.classList.remove('jump'); void els.knight.offsetWidth; els.knight.classList.add('jump');
      hearts(els.knight);
    });
    els.knight.addEventListener('animationend', e => { if (e.animationName === 'kJump') els.knight.classList.remove('jump'); });
    setupHold();
    setupLetter();
  }

  /* ---------- helpers ---------- */
  function say(el, text, step = .05) {
    el.innerHTML = '';
    if (!text) return;
    text.split(/(\s+)/).forEach((w, n) => {
      const s = document.createElement('span');
      s.textContent = w;
      s.style.animationDelay = (reduced ? 0 : n * step) + 's';
      el.appendChild(s);
    });
  }
  function centerOf(el) {
    const r = el.getBoundingClientRect(), p = root.getBoundingClientRect();
    return { x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2, r, p };
  }
  function burstAt(x, y, n = 14, palette = ['#ffd36e', '#fff1b8', '#ef8fa2']) {
    for (let i = 0; i < n; i++) {
      const b = document.createElement('div');
      b.className = 'burst';
      const isHeart = Math.random() < .3;
      b.innerHTML = isHeart ? HEART : STAR;
      b.style.color = isHeart ? '#ef8fa2' : palette[i % palette.length];
      const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110;
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.style.setProperty('--dx', Math.cos(a) * d + 'px');
      b.style.setProperty('--dy', Math.sin(a) * d + 'px');
      const sz = 10 + Math.random() * 14;
      b.style.width = b.style.height = sz + 'px';
      root.appendChild(b);
      b.addEventListener('animationend', () => b.remove());
    }
  }
  function hearts(el) {
    const c = centerOf(el);
    for (let i = 0; i < 5; i++) {
      const h = document.createElement('div');
      h.className = 'heart';
      h.innerHTML = HEART;
      h.style.left = (c.r.left - c.p.left + c.r.width * (.3 + Math.random() * .4)) + 'px';
      h.style.top = (c.r.top - c.p.top + c.r.height * .1) + 'px';
      h.style.setProperty('--dx', (Math.random() * 90 - 45) + 'px');
      h.style.setProperty('--rot', (Math.random() * 40 - 20) + 'deg');
      h.style.animationDelay = (i * .08) + 's';
      root.appendChild(h);
      h.addEventListener('animationend', () => h.remove());
    }
  }

  /* ---------- the knight's letter ---------- */
  let cue = -1, voiceFrame = 0;
  function letterPose(pose) {
    els.knight.src = opts.charDir + pose + '.webp';
    if (!reduced) els.knight.animate(
      [{ opacity: .45, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 380, easing: 'ease-out' }
    );
  }
  function caption(words) {
    const line = document.createElement('span');
    line.textContent = words;
    els.speech.replaceChildren(line);
  }
  function syncLetter() {
    const { voice, progress } = els;
    if (state !== 'listening') return;
    const fraction = voice.duration ? voice.currentTime / voice.duration : 0;
    progress.style.transform = 'scaleX(' + fraction + ')';
    let next = -1;
    while (next + 1 < lines.length && lines[next + 1][0] <= voice.currentTime) next++;
    if (next !== cue) {
      cue = next;
      if (cue >= 0) caption(lines[cue][1]);
      if (cue === lines.length - 1 && !reduced) hearts(els.knight);
    }
  }
  function setupLetter() {
    const { voice, envelope, toggle, player } = els;
    function frame() {
      syncLetter();
      if (!voice.paused && state === 'listening') voiceFrame = requestAnimationFrame(frame);
    }
    function failed() {
      if (state !== 'listening') return;
      state = 'failed';
      caption('เปิดเสียงไม่ได้ ลองอีกครั้งนะ');
      toggle.textContent = 'ลองฟังอีกครั้ง';
    }
    function play() {
      if (state !== 'listening') {
        if (voice.error) voice.load();
        if (voice.currentTime) voice.currentTime = 0;
        letterPose('hug-letter');
        cue = -1;
        els.speech.replaceChildren();
        els.progress.style.transform = 'scaleX(0)';
      }
      state = 'listening';
      const run = running;
      // Keep play inside the original touch/click, including on mobile Safari.
      voice.play().catch(e => {
        if (run === running && e.name !== 'AbortError') failed();
      });
    }
    envelope.addEventListener('click', async () => {
      if (state !== 'sealed') return;
      if (!reduced) {
        const c = centerOf(envelope.querySelector('svg'));
        burstAt(c.x, c.y, 12);
      }
      const run = running;
      play();
      if (window.StoryProps?.open('mail') && !reduced) {
        envelope.classList.add('unsealing');
        await wait(690);
        if (run !== running) return;
      }
      window.StoryProps?.stop();
      envelope.classList.remove('unsealing');
      envelope.hidden = true;
      player.hidden = false;
      toggle.focus({ preventScroll: true });
    });
    toggle.addEventListener('click', () => {
      if (voice.paused) play();
      else voice.pause();
    });
    voice.addEventListener('play', () => {
      toggle.textContent = 'หยุดชั่วคราว';
      cancelAnimationFrame(voiceFrame);
      frame();
    });
    voice.addEventListener('pause', () => {
      cancelAnimationFrame(voiceFrame);
      if (state === 'listening') toggle.textContent = 'ฟังต่อ';
    });
    voice.addEventListener('error', failed);
    voice.addEventListener('ended', () => {
      if (state !== 'listening') return;
      state = 'signed';
      letterPose('bow');
      els.progress.style.transform = 'scaleX(1)';
      caption('สุขสันต์วันเกิดนะ เจ้าหญิง\nจากอัศวินตัวเล็ก ๆ ♡');
      toggle.textContent = 'ฟังอีกครั้ง';
      if (!reduced) hearts(els.knight);
    });
  }
  async function presentLetter(run) {
    model?.stop();
    root.classList.add('closing');
    els.kwrap.classList.add('solo');
    els.knight.classList.add('show');
    await wait(1050);
    if (run !== running) return;
    state = 'sealed';
    els.letter.hidden = els.replay.hidden = false;
    window.StoryProps?.show('mail',els.envelope);
    confetti(48, root.clientWidth * .5, root.clientHeight * .1, Math.PI * 2, 380);
  }

  /* ---------- confetti (small canvas system) ---------- */
  const COLORS = ['#f3a7b5', '#ffd36e', '#a9c6e8', '#c9b3e6', '#fff1d6', '#e0665b', '#b5d69a'];
  let parts = [], rafC = 0;
  function confetti(n, x, y, spread = Math.PI * .9, power = 900) {
    if (reduced) return;
    const cv = els.canvas, dpr = Math.min(2, devicePixelRatio || 1);
    const W = root.clientWidth, H = root.clientHeight;
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * spread, v = power * (.45 + Math.random() * .6);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * 14,
        w: 6 + Math.random() * 6, h: 3 + Math.random() * 5, c: COLORS[i % COLORS.length], t: 0, life: 2.6 + Math.random() * 1.4,
        round: Math.random() < .3 });
    }
    if (!rafC) { let last = performance.now(); rafC = requestAnimationFrame(function step(now) {
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      parts = parts.filter(p => (p.t += dt) < p.life);
      for (const p of parts) {
        p.vy += 1100 * dt; p.vx *= .985; p.vy *= .985;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        ctx.save(); ctx.globalAlpha = Math.min(1, (p.life - p.t) * 1.5);
        ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h * .7, 0, 7); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.3)) + .8);
        ctx.restore();
      }
      rafC = parts.length ? requestAnimationFrame(step) : 0;
      if (!rafC) ctx.clearRect(0, 0, W, H);
    }); }
  }

  /* ---------- flow ---------- */
  async function open(o) {
    opts = { charDir: 'assets/characters/', ...(o || {}) };
    if (!root) build();
    const run = ++running;
    reset();
    els.bg.src = opts.bg || '';
    els.knight.src = opts.charDir + 'bow.webp';
    root.hidden = false;
    anim(root, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 });

    if (opts.letterOnly) {
      els.gift.style.visibility = 'hidden';
      return presentLetter(run);
    }

    // 1) she already tapped the gift on the last page: it comes forward and opens straight away
    state = 'gift';
    const gift3D = window.StoryProps?.show('gift',els.gift);
    await anim(els.gift, [{ transform: 'translateY(40%) scale(.3)', opacity: 0 },
                          { transform: 'translateY(-4%) scale(1.06)', opacity: 1, offset: .7 },
                          { transform: 'none', opacity: 1 }], { duration: 750, easing: 'cubic-bezier(.3,.8,.4,1)' });
    startCake();
    await wait(gift3D ? 700 : 250);
    if (run !== running) return;
    await anim(els.gift, [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg) scale(1.04)' }, { transform: 'rotate(6deg) scale(1.04)' }, { transform: 'rotate(0)' }],
      { duration: 360, easing: 'ease-in-out', fill: 'none' });

    if (gift3D) {
      window.StoryProps.open('gift');
      await wait(575);
      if (run !== running) return;
    }
    const gc = centerOf(els.gift);
    anim(els.lid, [{ transform: 'none', opacity: 1 }, { transform: 'translate(-30%, -160%) rotate(-38deg)', opacity: 0 }],
      { duration: 800, easing: 'cubic-bezier(.2,.7,.4,1)' });
    anim(els.rays, [{ transform: 'translate(-50%,-50%) scale(.2) rotate(0)', opacity: 0 },
                    { transform: 'translate(-50%,-50%) scale(1) rotate(25deg)', opacity: 1, offset: .4 },
                    { transform: 'translate(-50%,-50%) scale(1.25) rotate(45deg)', opacity: 0 }], { duration: 1800, easing: 'ease-out' });
    burstAt(gc.x, gc.y - gc.r.height * .1, 16);
    confetti(70, gc.x, gc.y, Math.PI * .7, 700);
    await wait(450);
    anim(gift3D ? els.gift : els.box, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(30%) scale(.9)', opacity: 0 }], { duration: 700, easing: 'ease-in' });
    await anim(els.cake, [{ transform: 'translateY(35%) scale(.55)', opacity: 0 },
                          { transform: 'translateY(-3%) scale(1.04)', opacity: 1, offset: .75 },
                          { transform: 'none', opacity: 1 }], { duration: 1000, easing: 'cubic-bezier(.3,.8,.4,1)' });
    if (run !== running) return;

    els.gift.style.visibility = 'hidden';
    window.StoryProps?.stop();
    // evening falls, candles light one by one
    root.classList.add('dark');
    model?.night(true);
    root.style.setProperty('--light', 0);
    await wait(500);
    for (const [i, f] of els.flames.entries()) {
      f.classList.remove('unlit'); f.classList.add('lit-in');
      setLight((i + 1) / els.flames.length);
      await wait(260);
    }
    if (run !== running) return;

    // 3) make a wish
    state = 'wish';
    say(els.title, TEXT.wishTitle);
    say(els.msg, TEXT.wishMsg);
    els.hold.hidden = false;
  }

  /* ---------- hold to wish ---------- */
  function setupHold() {
    const DUR = 2600, C = 283;
    let start = 0, raf = 0, done = false;
    const setP = v => {
      els.prog.style.strokeDashoffset = C * (1 - v);
      root.style.setProperty('--veil', v * .9);
    };
    const tick = now => {
      const v = Math.min(1, (now - start) / DUR);
      setP(v);
      if (v >= 1) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    const down = e => {
      if (state !== 'wish' || done) return;
      e.preventDefault();
      els.hold.classList.add('holding');
      root.classList.add('wishing');
      start = performance.now();
      raf = requestAnimationFrame(tick);
      if (els.hold.setPointerCapture && e.pointerId != null) try { els.hold.setPointerCapture(e.pointerId); } catch (_) {}
    };
    const up = () => {
      if (done || !start) return;
      cancelAnimationFrame(raf); start = 0;
      els.hold.classList.remove('holding');
      root.classList.remove('wishing');
      setP(0);
    };
    const finish = async () => {
      done = true;
      cancelAnimationFrame(raf);
      if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(30);
      els.hold.classList.remove('holding');
      els.hold.hidden = true;
      const c = centerOf(els.cake);
      burstAt(c.x, c.y - c.r.height * .3, 18, ['#ffd36e', '#fff1b8', '#c9b3e6']);
      root.style.setProperty('--veil', 0);
      say(els.title, '');
      say(els.msg, TEXT.wishDone);
      await wait(1400);
      root.classList.remove('wishing');
      startBlow();
    };
    els.hold.addEventListener('pointerdown', down);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => els.hold.addEventListener(t, up));
    els.hold.addEventListener('contextmenu', e => e.preventDefault());
    els.hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(e); });
    els.hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); });
    els.resetHold = () => { done = false; start = 0; cancelAnimationFrame(raf); setP(0); };
  }

  /* ---------- blow out the candles (tap) ---------- */
  function startBlow() {
    state = 'blow';
    say(els.title, TEXT.blowTitle);
    say(els.msg, TEXT.blowMsg);
    els.blowAll.hidden = false;
    els.flames.forEach(f => f.classList.add('tappable'));
  }
  async function blowAll() {
    if (state !== 'blow') return;
    els.blowAll.hidden = true;
    // a gust sweeps across: every flame leans, then they go out left to right
    model?.freeze();
    els.flames.forEach(f => f.classList.add('gust'));
    await wait(260);
    const order = els.flames.map((f, i) => i).sort((a, b) => parseFloat(els.flames[a].style.left) - parseFloat(els.flames[b].style.left));
    for (const i of order) {
      if (!els.flames[i].classList.contains('out')) { extinguish(i); await wait(110); }
    }
  }
  function extinguish(i) {
    const f = els.flames[i];
    if (!f || f.classList.contains('out')) return;
    model?.freeze();
    f.classList.remove('tappable');
    f.classList.add('out');
    const left = els.flames.filter(x => !x.classList.contains('out')).length;
    setLight(left / els.flames.length);
    for (let k = 0; k < 3; k++) {
      const s = document.createElement('div');
      s.className = 'smoke';
      s.style.left = f.style.left; s.style.top = `calc(${f.style.top} - 2%)`;
      s.style.setProperty('--dx', (Math.random() * 30 - 10) + 'px');
      s.style.animationDelay = (k * .15) + 's';
      els.cake.appendChild(s);
      s.addEventListener('animationend', () => s.remove());
    }
    if (left === 0) celebrate();
  }

  /* ---------- celebrate ---------- */
  async function celebrate() {
    if (state === 'end') return;
    state = 'end';
    const run = running;
    els.blowAll.hidden = true;
    say(els.title, '');
    say(els.msg, '');
    await wait(700);
    if (run !== running) return;
    root.classList.remove('dark');
    model?.night(false);
    root.classList.add('end');
    const W = root.clientWidth, H = root.clientHeight;
    confetti(120, W * .2, H * .62, Math.PI * .55, 1050);
    confetti(120, W * .8, H * .62, Math.PI * .55, 1050);
    anim(els.cake, [{ transform: 'none' }, { transform: 'translateY(-6%) scale(1.05)' }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
    say(els.title, TEXT.endTitle, .12);
    await wait(2600);
    if (run !== running) return;

    // closing scene: the cake and title fade away, the knight stands alone, bows, and speaks
    anim(els.title, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 });
    await anim(els.cake, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6%) scale(.92)' }], { duration: 700, easing: 'ease-in' });
    if (run !== running) return;
    say(els.title, '');   // free the space at the bottom for the knight's words
    await presentLetter(run);
  }

  /* ---------- reset / close ---------- */
  function reset() {
    model?.stop();
    state = 'idle';
    cancelAnimationFrame(voiceFrame);
    els.voice.pause();
    els.letter.hidden = els.player.hidden = true;
    els.envelope.hidden = false;
    els.gift.style.visibility = '';
    root.classList.remove('dark', 'wishing', 'end', 'closing');
    root.style.setProperty('--light', 0);
    root.style.setProperty('--veil', 0);
    [els.gift, els.lid, els.box, els.cake, els.rays, els.title].forEach(e => e.getAnimations().forEach(a => a.cancel()));
    els.kwrap.classList.remove('solo');
    els.speech.textContent = '';
    els.flames.forEach(f => { f.className = 'flame unlit'; });
    els.knight.classList.remove('show', 'jump');
    els.hold.hidden = els.blowAll.hidden = els.replay.hidden = true;
    [els.title, els.sub, els.msg].forEach(e => e.innerHTML = '');
    els.note.textContent = '';
    els.resetHold && els.resetHold();
    parts = [];
  }
  function close() {
    running++;
    if (!root) return;
    reset();
    root.hidden = true;
  }

  window.Finale = { open, close };
})();

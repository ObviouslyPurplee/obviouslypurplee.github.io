/* opening titles, the sealed envelope, and the hello inside it */
(() => {
  const { $, $$, wait, tween, ease, sound, still, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), mail = $('#mail'), line = $('#intro .line');
  const L = OP.letter = { state: 'open' };

  /* ---------- opening titles: the logo written in light, sparks thrown off the pen ---------- */
  L.titles = async () => {
    const box = $('#titles'), ink = $('#titles-ink'), sk = $('#titles-sparks'), x = sk.getContext('2d'), target = $('#logo img');
    box.hidden = false; root.classList.add('titling'); S.iris = 0;
    // most browsers keep a page silent until it is clicked. so a small light waits for a click, and if none comes the titles start anyway
    if (sound.on && !await sound.allowed()) {
      const spark = $('#spark'); spark.hidden = false;
      await Promise.race([wait(6000), new Promise(go => ['pointerup', 'keyup'].forEach(e => addEventListener(e, go, { once: true })))]);
      spark.classList.add('gone'); await wait(180); spark.hidden = true;
    }
    let over = false, sparks = [], last = performance.now();
    const skip = () => { over = true; }; const evs = ['pointerdown', 'keydown', 'wheel']; evs.forEach(e => addEventListener(e, skip, { once: true, passive: true }));
    const d = Math.min(devicePixelRatio || 1, 1.5); sk.width = innerWidth * d; sk.height = innerHeight * d; x.scale(d, d);
    let on = true; (function loop(now) {
      if (!on) return; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; x.clearRect(0, 0, innerWidth, innerHeight); x.globalCompositeOperation = 'lighter';
      sparks = sparks.filter(p => (p.life -= dt) > 0);
      for (const p of sparks) { p.vy += 160 * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = p.life / p.max; x.strokeStyle = `rgba(${p.c},${a})`; x.lineWidth = p.s * a + .2; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .022, p.y - p.vy * .022); x.stroke(); }
      requestAnimationFrame(loop);
    })(last);
    const spark = (px, w, h) => {
      const r = ink.getBoundingClientRect(), k = r.width / w;
      for (let n = 0; n < 5; n++) { const i = px[Math.random() * px.length | 0], a = Math.random() * 6.28, v = 20 + Math.random() * 130, max = .35 + Math.random() * .7; sparks.push({ x: r.left + (i % w) * k, y: r.top + (i / w | 0) * k, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: max, max, s: 1 + Math.random() * 1.5, c: Math.random() < .55 ? '200,170,255' : '255,248,235' }); }
    };
    const hush = sound.shine(2.3);
    const write = OP.ink(ink, 'logo', { ms: 2100, delay: 250, color: [250, 246, 240], spark });
    await Promise.race([write.then(() => wait(420)), (async () => { while (!over) await wait(40); })()]);
    evs.forEach(e => removeEventListener(e, skip)); if (over) hush();
    // the finished logo flies up to its place in the header while the iris opens
    if (ink.width === 300) ink.style.visibility = 'hidden';
    const a = ink.getBoundingClientRect(), b = target.getBoundingClientRect(), quick = over ? .55 : 1;
    ink.animate([{ transform: 'none' }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width})` }], { duration: 1050 * quick, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).finished.then(() => { root.classList.remove('titling'); on = false; box.hidden = true; });
    await wait(260 * quick); tween('iris', 1300 * quick, v => { S.iris = v; }, ease.inOut); tween('petals', 1800, v => { W.petals = v; });
    hero.classList.add('lit-up');
    await wait(350 * quick); L.deliver();
  };

  /* the envelope drops in and lands; the petals feel it */
  L.deliver = () => {
    const env = $('.envelope'); mail.style.visibility = 'visible';
    env.animate([{ transform: 'translateY(-90vh) rotate(-17deg) rotateX(50deg)', easing: 'cubic-bezier(.5,0,.85,.6)' }, { transform: 'translateY(0) rotate(1.6deg)', offset: .52, easing: 'cubic-bezier(.2,.8,.4,1)' }, { transform: 'translateY(-15px) rotate(-.7deg)', offset: .7, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: 'translateY(0) rotate(0)', offset: .86 }, { transform: 'none' }], { duration: 1150 });
    $('.hint').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 1000, fill: 'backwards' });
    setTimeout(() => { W.gust = 1.5; sound.paper(); }, 600);
  };

  /* ---------- sealing ---------- */
  L.seal = () => { L.state = 'sealed'; hero.classList.add('sealed', 'writing'); mail.hidden = false; mail.style.visibility = 'hidden'; };
  L.lay = () => { mail.hidden = true; hero.classList.remove('sealed', 'writing'); L.state = 'open'; OP.ink($('#hello'), 'hello', { ms: 0 }); };

  const crumbs = seal => {
    const r = seal.offsetWidth;
    for (let i = 0; i < 20; i++) {
      const c = document.createElement('i'), a = Math.random() * 6.28, d = r * (.15 + Math.random() * .3), s = 4 + Math.random() * 11, v = 60 + Math.random() * 190; c.className = 'crumb';
      c.style.cssText = `width:${s}px;height:${s * (.6 + Math.random() * .6)}px;left:calc(50% + ${Math.cos(a) * d}px);top:calc(60% + ${Math.sin(a) * d}px);clip-path:polygon(${[0, 1, 2, 3, 4].map(k => `${50 + 50 * Math.cos(k * 1.257 + Math.random() * .6)}% ${50 + 50 * Math.sin(k * 1.257 + Math.random() * .6)}%`).join()})`;
      seal.parentNode.append(c); const dx = Math.cos(a) * v, up = -40 - Math.random() * 120, T = 900 + Math.random() * 500;
      c.animate([{ transform: 'none' }, { transform: `translate(${dx * .45}px,${up}px) rotate(${Math.random() * 300}deg)`, offset: .3, easing: 'cubic-bezier(.4,0,1,.7)' }, { transform: `translate(${dx}px,${430 + Math.random() * 200}px) rotate(${Math.random() * 900}deg)`, opacity: 1, offset: .95 }, { transform: `translate(${dx}px,640px)`, opacity: 0 }], { duration: T, easing: 'cubic-bezier(0,.6,.5,1)', fill: 'forwards' }).finished.then(() => c.remove());
    }
  };

  L.open = async () => {
    if (L.state !== 'sealed') return; L.state = 'opening'; mail.classList.add('opening');
    const seal = $('#seal'), env = $('.envelope'), [a, b] = $$('.half', seal), flap = $('.flap'), go = (el, k, o) => el.animate(k, { fill: 'forwards', ...o }).finished;
    // a crack runs down the wax, it gives, and both halves drop away
    sound.crack(); seal.style.scale = 1; go($('path', seal), { strokeDashoffset: [1, 0] }, { duration: 170 });
    await go(seal, { transform: ['none', 'translate(-3px,1px) rotate(-2deg)', 'translate(3px,-2px) rotate(2deg)', 'translate(-2px,2px)', 'none'] }, { duration: 260 });
    $('svg', seal).style.display = 'none'; crumbs(seal); W.gust = .8;
    go(a, [{ transform: 'none' }, { transform: 'translate(-22%,-14%) rotate(-16deg)', offset: .25, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: 'translate(-70%,460%) rotate(-120deg)' }], { duration: 950, easing: 'cubic-bezier(.1,.8,.4,1)' });
    go(b, [{ transform: 'none' }, { transform: 'translate(24%,-8%) rotate(14deg)', offset: .25, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: 'translate(90%,480%) rotate(150deg)' }], { duration: 1050, easing: 'cubic-bezier(.1,.8,.4,1)' });
    await wait(330); sound.paper();
    // the flap swings up over the top edge, then lies back
    setTimeout(() => { flap.style.zIndex = 1; }, 420);
    await go(flap, [{ transform: 'perspective(1500px) rotateX(0deg)' }, { transform: 'perspective(1500px) rotateX(186deg)', offset: .82 }, { transform: 'perspective(1500px) rotateX(180deg)' }], { duration: 880, easing: 'cubic-bezier(.5,0,.25,1)' });
    // light and petals pour out, the envelope falls away, and the hello writes itself where it was
    const m = env.getBoundingClientRect(); go($('.glow'), { opacity: [0, 1, 0], transform: ['scale(.3)', 'scale(1)', 'scale(1.5)'] }, { duration: 1300, easing: 'ease-out' });
    W.burst && W.burst(m.left + m.width / 2, m.top + m.height * .12); sound.shine(.9); await wait(420);
    const top = mail.offsetTop, tall = mail.offsetHeight; Object.assign(mail.style, { position: 'absolute', left: 0, right: 0, top: top + 'px', height: tall + 'px' });
    env.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(70vh) rotate(9deg)', opacity: 1, offset: .9 }, { transform: 'translateY(80vh) rotate(10deg)', opacity: 0 }], { duration: 850, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' }).finished.then(() => { mail.hidden = true; });
    const text = line.textContent; line.textContent = ''; const seen = line.appendChild(document.createTextNode('')), rest = Object.assign(document.createElement('span'), { className: 'ghost', textContent: text }); line.append(rest);
    hero.classList.remove('sealed'); await wait(380); sound.pen(); await OP.ink($('#hello'), 'hello', { ms: 1150 });
    // every letter has its place from the start, so nothing shifts while it types
    for (let i = 0; i < text.length && !hurryUp;) { i = Math.min(text.length, i + 2); seen.nodeValue = text.slice(0, i); rest.textContent = text.slice(i); const c = text.slice(i - 2, i); /\S/.test(c) ? sound.key() : sound.space(); await wait(/[.,:]/.test(c) ? 90 : 20 + Math.random() * 16); }
    line.textContent = text; hero.classList.remove('writing'); L.state = 'open';
  };
  let hurryUp = false; addEventListener('keydown', e => { if (e.key === 'Escape') hurryUp = true; });
  $('#seal').onclick = L.open; L.finishNow = () => { hurryUp = true; };
})();

/* opening titles, and the letter that folds open and shut */
(() => {
  const { $, $$, wait, tween, ease, sound, still, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), letter = $('#letter'), page = $('#note'), folded = $('#folded'), foldBtn = $('#fold'), read = $('#read');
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

  /* words soak into the paper one after another */
  $$('.words', page).forEach(p => { p.innerHTML = p.textContent.split(' ').map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' '); });

  const show = open => {
    page.style.visibility = open ? '' : 'hidden'; page.inert = !open; folded.hidden = open;
    foldBtn.textContent = open ? 'close the letter' : 'open the letter'; foldBtn.setAttribute('aria-expanded', open); L.state = open ? 'open' : 'shut';
  };
  const bloom = open => { letter.classList.toggle('open', open); letter.classList.toggle('shut', !open); };

  /* a copy of the page is cut along its middle, and the lower half swings on the crease */
  const crease = async open => {
    const copy = () => { const c = page.cloneNode(true), from = $$('canvas', page); c.classList.add('dry'); c.style.cssText = `height:${page.offsetHeight}px;visibility:visible`; $$('canvas', c).forEach((v, i) => v.getContext('2d').drawImage(from[i], 0, 0)); [c, ...$$('[id]', c)].forEach(e => e.removeAttribute('id')); return c; };
    const make = (cls, ...kids) => { const e = document.createElement('div'); e.className = cls; e.append(...kids); return e; };
    const sides = [make('side', copy()), make('side', copy())], top = make('pane', sides[0]), low = make('pane low', sides[1], $('.half', folded).cloneNode(true)), all = make('folding', top, low);
    all.inert = true; all.setAttribute('aria-hidden', 'true'); page.after(all); page.style.visibility = 'hidden'; folded.hidden = true;
    const o = { duration: open ? 1150 : 900, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both', direction: open ? 'reverse' : 'normal' };
    sides[0].animate({ filter: ['brightness(1)', 'brightness(.55)', 'brightness(.4)'] }, o); sides[1].animate({ filter: ['brightness(1)', 'brightness(.6)', 'brightness(.6)'] }, o);
    all.animate({ transform: ['translateY(0)', 'translateY(25%)'] }, o);
    await low.animate({ transform: ['rotateX(0deg)', 'rotateX(179.6deg)'] }, o).finished;
    show(open); all.remove();
  };

  L.open = async () => {
    if (L.state !== 'shut') return; L.state = 'moving'; bloom(true); sound.paper();
    if (still) show(true); else { W.gust = .7; await crease(true); }
    page.classList.add('dry');
  };
  L.shut = async () => {
    if (L.state !== 'open') return; L.state = 'moving';
    if (page.classList.contains('reading')) { more(false); if (!still) await wait(620); }
    bloom(false); sound.paper(); if (still) show(false); else { W.gust = .5; await crease(false); }
  };

  /* the longer version: the sheet grows, and the rest of the letter soaks in */
  const more = async open => {
    page.classList.toggle('reading', open); page.classList.toggle('dry', !open); $('#more').inert = !open; read.textContent = open ? 'read less' : 'read more'; read.setAttribute('aria-expanded', open); sound.paper();
    if (!open) { const y = letter.getBoundingClientRect().top; if (y < 0) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); return; }
    await OP.ink($('#signed'), 'logo', { ms: 1500, delay: 900, color: [214, 196, 250] });
  };

  /* ---------- the first time: it drifts down like a petal, unfolds by itself, and hello is written on it ---------- */
  L.wait = () => { show(false); bloom(false); L.state = 'waiting'; hero.classList.add('waiting', 'writing'); };
  L.lay = () => { show(true); bloom(true); page.classList.add('dry'); hero.classList.remove('waiting', 'writing'); OP.ink($('#hello'), 'hello', { ms: 1 }); };
  L.deliver = async () => {
    hero.classList.remove('waiting'); page.classList.add('unwritten');
    await letter.animate([{ transform: 'translate(-9vw,-85vh) rotate(-16deg)' }, { transform: 'translate(7vw,-48vh) rotate(11deg)', offset: .38 }, { transform: 'translate(-3vw,-17vh) rotate(-6deg)', offset: .7 }, { transform: 'none' }], { duration: 1900, easing: 'ease-in-out' }).finished;
    await wait(160); const m = letter.getBoundingClientRect();
    L.state = 'moving'; bloom(true); sound.paper(); W.gust = 1.1; W.burst && W.burst(m.left + m.width / 2, m.top + m.height / 2); sound.shine(.9); await crease(true);
    sound.pen(); L.state = 'writing'; await OP.ink($('#hello'), 'hello', { ms: 1050 });
    page.classList.remove('unwritten'); await wait(850); hero.classList.remove('writing'); L.state = 'open'; await wait(900); page.classList.contains('reading') || page.classList.add('dry');
  };

  folded.onclick = async () => { await L.open(); foldBtn.focus({ preventScroll: true }); };
  foldBtn.onclick = () => L.state === 'open' ? L.shut() : L.open();
  read.onclick = () => more(!page.classList.contains('reading'));
})();

/* opening titles, and the letter that folds open and shut */
(() => {
  const { $, $$, wait, tween, ease, sound, still, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), letter = $('#letter'), one = $('#note1'), two = $('#note2'), folded = $('#folded'), foldBtn = $('#fold');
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

  /* the words on the first sheet are written one after another, each at the pace of its length */
  const INK = [25, 22, 27]; let at = 0;
  $$('p', one).forEach(p => {
    const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach(t => t.replaceWith(...(t.parentNode === p ? t.nodeValue.split(/(\s+)/) : [t.nodeValue]).filter(Boolean).map(s => {
      if (!s.trim()) return s; const w = document.createElement('span'), ms = 50 + s.length * 15; w.className = 'w'; w.textContent = s; w.style.cssText = `--d:${at}ms;--t:${ms}ms`; at += ms + 14; return w;
    }))); at += 160;
  });

  /* ---------- the two sheets ---------- */
  let top = one;
  const stack = () => { const under = top === one ? two : one; top.style.zIndex = 2; under.style.zIndex = 1; top.inert = false; under.inert = true; };
  const show = open => {
    one.style.visibility = two.style.visibility = open ? '' : 'hidden'; stack(); if (!open) one.inert = two.inert = true; folded.hidden = open;
    foldBtn.textContent = open ? 'close the letter' : 'open the letter'; foldBtn.setAttribute('aria-expanded', open); L.state = open ? 'open' : 'shut';
  };
  /* the top sheet slides out, and goes back in behind the other one */
  const turn = async to => {
    if (L.state !== 'open' || top === to) return; const from = top, side = to === two ? -1 : 1; L.state = 'moving'; sound.paper();
    if (!still) await from.animate({ transform: ['none', `translate(${side * 58}%,-3%) rotate(${side * 7}deg)`] }, { duration: 330, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }).finished;
    top = to; stack();
    if (!still) await from.animate({ transform: [`translate(${side * 58}%,-3%) rotate(${side * 7}deg)`, 'none'] }, { duration: 420, easing: 'cubic-bezier(.3,0,.2,1)' }).finished;
    from.getAnimations().forEach(a => a.cancel()); L.state = 'open'; $('.turn', to).focus({ preventScroll: true });
  };

  /* a copy of the sheet is cut along its middle, and the lower half swings on the crease */
  const crease = async open => {
    const copy = () => { const c = top.cloneNode(true), from = $$('canvas', top); c.classList.add('dry'); c.style.visibility = 'visible'; $$('canvas', c).forEach((v, i) => v.getContext('2d').drawImage(from[i], 0, 0)); [c, ...$$('[id]', c)].forEach(e => e.removeAttribute('id')); return c; };
    const make = (cls, ...kids) => { const e = document.createElement('div'); e.className = cls; e.append(...kids); return e; };
    const sides = [make('side', copy()), make('side', copy())], upper = make('pane', sides[0]), low = make('pane low', sides[1], $('.half', folded).cloneNode(true)), all = make('folding', upper, low);
    all.inert = true; all.setAttribute('aria-hidden', 'true'); all.style.zIndex = 3; two.after(all); one.style.visibility = two.style.visibility = 'hidden'; folded.hidden = true;
    const o = { duration: open ? 1150 : 900, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both', direction: open ? 'reverse' : 'normal' };
    sides[0].animate({ filter: ['brightness(1)', 'brightness(.6)', 'brightness(.4)'] }, o); sides[1].animate({ filter: ['brightness(1)', 'brightness(.7)', 'brightness(.7)'] }, o);
    all.animate({ transform: ['translateY(0) rotate(-1.1deg)', 'translateY(25%) rotate(-1.1deg)'] }, o);
    await low.animate({ transform: ['rotateX(0deg)', 'rotateX(179.6deg)'] }, o).finished;
    show(open); all.remove();
  };
  // the sheet underneath is tucked away before a fold and slips out again after one
  const tuck = out => still ? 0 : (top === one ? two : one).animate({ transform: ['none', 'rotate(-3.4deg) translate(-1.2%,-.6%)'], opacity: [1, 1, 0] }, { duration: 260, easing: 'ease-in-out', direction: out ? 'reverse' : 'normal' }).finished;

  L.open = async () => {
    if (L.state !== 'shut') return; L.state = 'moving'; top = one; stack(); sound.paper(); one.classList.add('dry');
    if (still) show(true); else { W.gust = .5; await crease(true); tuck(true); }
  };
  L.shut = async () => {
    if (L.state !== 'open') return; L.state = 'moving'; sound.paper();
    if (still) show(false); else { W.gust = .4; await tuck(false); await crease(false); }
  };

  /* ---------- the first time: it drifts down, unfolds by itself, and is written while you watch ---------- */
  const sign = () => OP.ink($('#signed'), 'logo', { ms: 1, color: INK });
  L.wait = () => { show(false); L.state = 'waiting'; hero.classList.add('waiting', 'writing'); };
  L.lay = () => { show(true); one.classList.add('dry'); hero.classList.remove('waiting', 'writing'); OP.ink($('#hello'), 'hello', { ms: 1, color: INK }); sign(); };
  L.deliver = async () => {
    hero.classList.remove('waiting'); one.classList.add('unwritten'); sign();
    await letter.animate([{ transform: 'translate(-9vw,-95vh) rotate(-16deg)' }, { transform: 'translate(7vw,-52vh) rotate(11deg)', offset: .38 }, { transform: 'translate(-3vw,-18vh) rotate(-6deg)', offset: .7 }, { transform: 'none' }], { duration: 1700, easing: 'ease-in-out' }).finished;
    await wait(120); L.state = 'moving'; sound.paper(); W.gust = 1; await crease(true); tuck(true);
    L.state = 'writing'; sound.pen(); await OP.ink($('#hello'), 'hello', { ms: 900, color: INK });
    one.classList.remove('unwritten'); for (let t = 0; t < at; t += 900) setTimeout(sound.pen, t);
    await wait(at); one.classList.add('dry'); hero.classList.remove('writing'); L.state = 'open';
  };

  folded.onclick = async () => { await L.open(); foldBtn.focus({ preventScroll: true }); };
  foldBtn.onclick = () => L.state === 'open' ? L.shut() : L.open();
  $$('.turn', letter).forEach(b => { b.onclick = () => turn(b.dataset.turn === '2' ? two : one); });
})();

/* opening titles, and the hello that the petals make */
(() => {
  const { $, $$, wait, tween, ease, sound, still, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), say = $('#say'), long = $('#long'), more = $('#more'), less = $('#less');
  const L = OP.intro = { word: 'loose', reading: false };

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
    await wait(250 * quick); L.arrive();
  };

  /* cut a paragraph into words, so that each one can rise into place on its own */
  let n = 0; const split = p => { n = 0; const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach(t => t.replaceWith(...t.nodeValue.split(/(\s+)/).filter(Boolean).map(s => { if (!s.trim()) return s; const a = document.createElement('span'), b = document.createElement('span'); a.className = 'w'; b.textContent = s; b.style.setProperty('--n', n++); a.append(b); return a; }))); };
  [say, ...$$('p', long)].forEach(split);

  /* the petals come in on the wind, and settle into the word */
  L.wait = () => { hero.classList.add('waiting'); };
  L.lay = () => { hero.classList.remove('waiting'); L.word = 'hello'; if (still || !W.ok) OP.ink($('#hello'), 'hello', { ms: still ? 1 : 1500 }); };
  L.arrive = async () => {
    L.lay(); if (W.ok) { sound.wind(2.6); for (let i = 0; i < 9; i++) { W.stir(-.95, Math.random() * 1.6 - .8, 1.4, (Math.random() - .5) * 1.4, .34, .035); await wait(90); } }
  };

  /* read more: the petals let go and fall to the floor, and the rest of it is behind them. close: they get up again */
  L.read = open => {
    if (open === L.reading) return; L.reading = open; hero.classList.toggle('reading', open); long.inert = !open; long.setAttribute('aria-hidden', !open); say.setAttribute('aria-hidden', open);
    more.inert = open; (open ? less : more).focus({ preventScroll: true }); more.setAttribute('aria-expanded', open); L.word = open ? 'floor' : 'hello';
    if (open) { sound.wind(1.1, .5); W.burst(innerWidth / 2, innerHeight * .4, .9); } else { sound.wind(2); for (let i = 0; i < 9; i++) W.stir(i / 4 - 1, -.95, (Math.random() - .5) * 1.2, 1.1, .3, .05); }
  };
  more.onclick = () => L.read(true); less.onclick = () => L.read(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && L.reading && !OP.theatre.open) L.read(false); });
  // a click on the word blows it apart. it finds its way back
  $('#word').addEventListener('pointerdown', e => { if (!W.ok || L.reading) return; sound.wind(.9, .6); W.burst(e.clientX, e.clientY, 2.6); });
})();

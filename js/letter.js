/* opening titles, the sealed envelope, and the letter that types itself */
(() => {
  const { $, $$, wait, tween, ease, sound, still, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), mail = $('#mail'), letter = $('#letter'), unfold = $('#unfold'), hurry = $('#hurry');
  const L = OP.letter = { state: 'open' };
  const INK = [58, 28, 104];

  /* ---------- opening titles: the logo written in light, sparks thrown off the pen ---------- */
  L.titles = async () => {
    const box = $('#titles'), ink = $('#titles-ink'), sk = $('#titles-sparks'), x = sk.getContext('2d'), target = $('#logo img');
    box.hidden = false; root.classList.add('titling'); S.iris = 0; let over = false, sparks = [], last = performance.now();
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
    const write = OP.ink(ink, 'logo', { ms: 2100, delay: 250, color: [250, 246, 240], spark });
    await Promise.race([write.then(() => wait(420)), (async () => { while (!over) await wait(40); })()]);
    evs.forEach(e => removeEventListener(e, skip));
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
  L.seal = () => { L.state = 'sealed'; hero.classList.add('sealed', 'unstamped'); mail.hidden = false; mail.style.visibility = 'hidden'; };
  L.lay = () => { mail.hidden = true; hero.classList.remove('sealed', 'unstamped'); L.state = 'open'; hurry.hidden = true; OP.ink($('#signature'), 'logo', { ms: 0, color: INK }); };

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
    const seal = $('#seal'), env = $('.envelope'), [a, b] = $$('.half', seal), flap = $('.flap'), slip = $('.slip'), go = (el, k, o) => el.animate(k, { fill: 'forwards', ...o }).finished;
    // a crack runs down the wax, it gives, and both halves drop away
    sound.crack(); seal.style.scale = 1; go($('path', seal), { strokeDashoffset: [1, 0] }, { duration: 170 });
    await go(seal, { transform: ['none', 'translate(-3px,1px) rotate(-2deg)', 'translate(3px,-2px) rotate(2deg)', 'translate(-2px,2px)', 'none'] }, { duration: 260 });
    $('svg', seal).style.display = 'none'; crumbs(seal); W.gust = .8;
    go(a, [{ transform: 'none' }, { transform: 'translate(-22%,-14%) rotate(-16deg)', offset: .25, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: 'translate(-70%,460%) rotate(-120deg)' }], { duration: 950, easing: 'cubic-bezier(.1,.8,.4,1)' });
    go(b, [{ transform: 'none' }, { transform: 'translate(24%,-8%) rotate(14deg)', offset: .25, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: 'translate(90%,480%) rotate(150deg)' }], { duration: 1050, easing: 'cubic-bezier(.1,.8,.4,1)' });
    await wait(330); sound.paper();
    // the flap swings up over the top edge, then falls behind the letter
    setTimeout(() => { flap.style.zIndex = 1; }, 420);
    await go(flap, [{ transform: 'perspective(1500px) rotateX(0deg)' }, { transform: 'perspective(1500px) rotateX(186deg)', offset: .82 }, { transform: 'perspective(1500px) rotateX(180deg)' }], { duration: 880, easing: 'cubic-bezier(.5,0,.25,1)' });
    // the folded sheet slides out
    slip.style.opacity = 1; slip.style.backgroundPosition = '50% 50%';
    await go(slip, { transform: ['none', 'translateY(-74%)'] }, { duration: 620, easing: 'cubic-bezier(.4,0,.3,1)' });
    // hand over to the real letter: measure where it will lie, and unfold a sheet from here to there
    const from = slip.getBoundingClientRect(); seal.style.display = 'none';
    env.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(70vh) rotate(9deg)', opacity: 1, offset: .9 }, { transform: 'translateY(80vh) rotate(10deg)', opacity: 0 }], { duration: 850, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' }).finished.then(() => { mail.hidden = true; });
    slip.style.visibility = 'hidden';
    const mb = mail.offsetHeight; mail.style.cssText += `;position:absolute;left:0;right:0;top:${mail.offsetTop}px;height:${mb}px;z-index:5`;
    hero.classList.remove('sealed'); letter.style.visibility = 'hidden';
    const pieces = prepare();
    const hr = hero.getBoundingClientRect(), r = letter.getBoundingClientRect(), leaves = $$('.leaf', unfold), H = r.height / 3; unfold.hidden = false;
    Object.assign(unfold.style, { left: r.left - hr.left + 'px', top: r.top - hr.top + H + 'px', width: r.width + 'px', height: H + 'px', transformOrigin: '0 0' });
    const [, top, bot] = leaves, m = { x: r.left, y: r.top + H, w: r.width, h: H };
    top.style.transform = 'rotateX(-178deg)'; bot.style.transform = 'rotateX(178deg)';
    const fly = go(unfold, [{ transform: `translate(${from.left - m.x}px,${from.top - m.y}px) scale(${from.width / m.w},${from.height / m.h})` }, { transform: 'none' }], { duration: 1000, easing: 'cubic-bezier(.5,0,.15,1)' });
    await wait(330); sound.paper();
    go(bot, { transform: ['rotateX(178deg)', 'rotateX(-9deg)', 'rotateX(0deg)'], filter: ['brightness(.55)', 'brightness(1.08)', 'brightness(1)'] }, { duration: 820, easing: 'cubic-bezier(.4,0,.3,1)' });
    await wait(170); await Promise.all([fly, go(top, { transform: ['rotateX(-178deg)', 'rotateX(9deg)', 'rotateX(0deg)'], filter: ['brightness(.55)', 'brightness(1.08)', 'brightness(1)'] }, { duration: 820, easing: 'cubic-bezier(.4,0,.3,1)' })]);
    letter.style.visibility = ''; unfold.hidden = true; W.gust = .5; letter.focus?.({ preventScroll: true });
    await type(pieces); await finish();
  };

  /* ---------- typing. every line is laid out from the start, so nothing shifts while it types ---------- */
  let hurryUp = false; hurry.onclick = () => { hurryUp = true; };
  addEventListener('keydown', e => { if (e.key === 'Escape') hurryUp = true; });
  const prepare = () => {
    const w = document.createTreeWalker($('.typed', letter), NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? 1 : 2 }), out = []; while (w.nextNode()) out.push(w.currentNode);
    return out.map(n => { const text = n.nodeValue, seen = document.createTextNode(''), rest = document.createElement('span'); rest.className = 'ghost'; rest.textContent = text; n.replaceWith(seen, rest); return { text, seen, rest, block: rest.closest('p,h2,li,div') }; });
  };
  const type = async pieces => {
    hurry.hidden = false; $('#onward').hidden = true; hurryUp = false; const caret = Object.assign(document.createElement('span'), { className: 'caret' }); let block, follow = true;
    const stop = () => { follow = false; }; addEventListener('wheel', stop, { once: true, passive: true }); addEventListener('touchmove', stop, { once: true, passive: true });
    for (const p of pieces) {
      p.rest.before(caret); if (block !== p.block) { if (block && !hurryUp) { sound.line(); await wait(110); } block = p.block; if (follow && !hurryUp) { const y = p.rest.getBoundingClientRect().top; if (y > innerHeight * .72) scrollBy({ top: y - innerHeight * .5, behavior: 'smooth' }); } }
      for (let i = 0; i < p.text.length && !hurryUp;) { i = Math.min(p.text.length, i + 3); p.seen.nodeValue = p.text.slice(0, i); p.rest.textContent = p.text.slice(i); const c = p.text.slice(i - 3, i); /\S/.test(c) ? sound.key() : sound.space(); await wait(/[.,:]/.test(c) ? 80 : 22 + Math.random() * 16); }
      p.rest.replaceWith(document.createTextNode(p.text.slice(p.seen.length))); p.block.normalize && 0;
    }
    caret.remove(); letter.normalize(); hurry.hidden = true; $('#onward').hidden = false; removeEventListener('wheel', stop); removeEventListener('touchmove', stop);
  };
  const finish = async () => {
    await wait(320); letter.classList.add('thump'); hero.classList.remove('unstamped'); $('.signed').style.opacity = 0;
    setTimeout(() => { sound.thud(); W.gust = 2.1; }, 320); await wait(820); $('.signed').style.opacity = 1; sound.pen(); L.state = 'open';
    await OP.ink($('#signature'), 'logo', { ms: 1500, color: INK });
  };
  $('#seal').onclick = L.open; L.finishNow = () => { hurryUp = true; };
})();

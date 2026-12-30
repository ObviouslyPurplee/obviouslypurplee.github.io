/* ties it together: header, routing, page changes, the projects section, and the one animation loop */
(() => {
  const { $, $$, wait, tween, ease, clamp, sound, still, stage: S, world: W, music: M, hop: B, theatre: T, intro: L, projects } = OP;
  const root = document.documentElement, page = $('#page'), home = $('#home'), news = $('#news'), plugins = $('#plugins');

  /* ---------- small furniture ---------- */
  $$('.socials').forEach(el => { el.innerHTML = OP.socials.map(([n, u, s]) => `<a href="${u}" target="_blank" rel="noopener noreferrer" aria-label="${n}" title="${n}">${s}</a>`).join(''); });
  const paintSound = () => $$('.sound').forEach(b => { b.setAttribute('aria-pressed', sound.on); b.title = 'sound ' + (sound.on ? 'on' : 'off'); });
  $$('.sound').forEach(b => { b.innerHTML = '<i></i><i></i><i></i><i></i>'; b.onclick = () => { sound.on = !sound.on; paintSound(); if (!sound.on && M.on) M.toggle(false); }; });
  const logo = $('#logo'); paintSound();
  logo.onclick = () => { const r = logo.getBoundingClientRect(); W.logo = [r.left + r.width / 2, r.top + r.height / 2]; if (!M.on && !sound.on) { sound.on = true; paintSound(); } M.toggle(!M.on).catch(() => {}); };
  $('#posts').innerHTML = OP.news.map((n, i) => `<article class="post" style="--n:${i}"><img src="${OP.thumb(n.pic)}" alt=""><div><h3>${n.who}</h3><time>${n.date}</time></div><p>${n.text}</p></article>`).join('');
  $$('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); });
  $('#open-log').onclick = () => $('#log').showModal();
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); $('.grain').style.backgroundImage = `url(${c.toDataURL()})`; }
  // script titles write themselves the first time they come into view
  const inkWatch = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; inkWatch.unobserve(e.target); OP.ink(e.target, e.target.dataset.ink, { ms: 1700, delay: 150 }); }), { threshold: .4 });
  $$('canvas.ink').forEach(c => inkWatch.observe(c));

  /* ---------- enlarge ---------- */
  const big = $('#big'); let bl = [], bi = 0, bn = ''; const bigShow = () => { const im = $('img', big); im.src = OP.full(bl[bi]); im.alt = `${bn}, picture ${bi + 1} of ${bl.length}`; $('span', big).textContent = `${bi + 1} of ${bl.length}`; };
  OP.enlarge = (list, i, name) => { bl = list; bi = i; bn = name; OP.enlarged = true; T.pauseFor(true); bigShow(); big.showModal(); };
  const bigStep = n => { bi = (bi + n + bl.length) % bl.length; bigShow(); };
  big.addEventListener('close', () => { $('img', big).removeAttribute('src'); T.goto(bi); T.pauseFor(false); setTimeout(() => { OP.enlarged = false; }); });
  big.addEventListener('keydown', e => { if (e.key === 'ArrowRight') bigStep(1); if (e.key === 'ArrowLeft') bigStep(-1); }); $$('[data-step]', big).forEach(b => { b.onclick = () => bigStep(+b.dataset.step); });

  /* ---------- the projects section ---------- */
  const reel = $('#projects'), gate = $('#gate'), about = $('#about'), aperture = $('#aperture'), sheet = $('#sheet'), LAST = projects.length - 1, LEAD = 1.2;
  sheet.innerHTML = projects.map((p, k) => `<a class="cell" href="#${p.id}" style="--n:${k}"><span class="pic"><img src="${OP.thumb(p.cover)}" alt="" loading="lazy" decoding="async"></span><b>${p.title}</b><small>${p.role}</small></a>`).join('');
  // resting on a project in the grid flicks through its pictures. two layers take turns, the newer one on top
  if (!still && matchMedia('(hover:hover)').matches) $$('.cell', sheet).forEach((c, k) => {
    const all = projects[k].tapes.flatMap(t => t.frames), n = Math.min(7, all.length), pick = Array.from({ length: n }, (_, i) => all[Math.floor((i + .5) * all.length / n)]), pic = $('.pic', c); let timer = 0, at = 0;
    const show = im => pic.replaceChildren(...[pic.children[0], im && pic.children[pic.children.length - 1] !== pic.children[0] ? pic.children[pic.children.length - 1] : null, im].filter(Boolean));
    const next = async () => { const im = new Image(); im.alt = ''; im.className = 'cut'; im.src = OP.thumb(pick[at++ % n]); await im.decode().catch(() => {}); if (!timer) return; show(im); timer = setTimeout(next, 620); };
    c.addEventListener('pointerenter', () => { at = 0; timer = setTimeout(next, 260); }); c.addEventListener('pointerleave', () => { clearTimeout(timer); timer = 0; show(null); });
  });
  let step = 1, cur = -1, view = W.ok ? 'film' : 'sheet', lastY = scrollY, vel = 0, metrics = {};
  const measure = () => {
    step = innerHeight * .52; if (W.ok) { const f = W.fit(); metrics = f; root.style.setProperty('--fw', f.fw + 'px'); root.style.setProperty('--gy', f.yy + 'px'); root.style.setProperty('--fh', f.fw * .75 + 'px'); root.style.setProperty('--reel', innerHeight + (LAST + LEAD + .5) * step + 'px'); }
  };
  addEventListener('resize', measure); measure();
  const yOf = k => reel.offsetTop + (k + LEAD) * step;
  // the scroll rests on every frame: most of the travel happens between two pictures
  const dwell = r => { const f = Math.floor(r), t = r - f; return f + (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2); };
  const label = k => {
    if (k === cur) return; const was = cur; cur = k; const p = projects[k]; aperture.href = '#' + p.id; $('.sr', aperture).textContent = `open ${p.title}`;
    about.innerHTML = `<h3 aria-label="${p.title}">${[...p.title].map((c, n) => `<span aria-hidden="true" style="--n:${n}">${c}</span>`).join('')}</h3><p>${p.role}</p>`;
    $('#place').textContent = `${k + 1} of ${projects.length}`; $('#back1').disabled = k === 0; $('#fwd1').disabled = k === LAST; if (was >= 0 && root.scrollTop > 200) sound.tick();
  };
  let aim = 0, aimed = 0;
  const goTo = k => { aim = clamp(k, 0, LAST); aimed = performance.now(); scrollTo({ top: yOf(aim), behavior: still ? 'auto' : 'smooth' }); };
  // count from where the scroll is heading, so quick presses add up
  const hop = n => goTo((performance.now() - aimed < 900 ? aim : clamp(Math.round((scrollY - reel.offsetTop) / step - LEAD), 0, LAST)) + n);
  $('#back1').onclick = () => hop(-1); $('#fwd1').onclick = () => hop(1);
  aperture.onmouseenter = () => { W.hover = 1; }; aperture.onmouseleave = () => { W.hover = 0; };
  gate.addEventListener('click', e => { if (view !== 'film' || e.target !== gate) return; const x = e.clientX / innerWidth, y = Math.abs(e.clientY - innerHeight / 2) / innerHeight; if (y < .32) { if (x < .24) hop(-1); if (x > .76) hop(1); } });
  let sx = 0, sy = 0; gate.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  gate.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6 && view === 'film') hop(-Math.sign(dx)); }, { passive: true });
  addEventListener('keydown', e => { if (T.open || view !== 'film' || home.hidden || $('dialog[open]')) return; const r = reel.getBoundingClientRect(); if (r.top > 60 || r.bottom < innerHeight * .8) return; if (e.key === 'ArrowRight') hop(1); if (e.key === 'ArrowLeft') hop(-1); });

  let cells = []; W.cell = k => cells[k]; let turning = false;
  const setView = async (v, instant) => {
    if (v === view || turning || !W.ok) return; turning = true; const k = Math.max(cur, 0);
    if (v === 'sheet') {
      root.classList.add('sheet-on', 'flying'); scrollTo(0, reel.offsetTop); cells = $$('.cell .pic').map(c => c.getBoundingClientRect()); $$('.cell img').forEach(i => { i.loading = 'eager'; });
      view = v; if (!instant) { sound.curtain(.9); await tween('sheet', 1750, x => { W.sheet = x; }, ease.linear); } W.sheet = 1; root.classList.remove('flying');
    } else {
      cells = $$('.cell .pic').map(c => c.getBoundingClientRect()); root.classList.add('flying'); root.classList.remove('sheet-on'); measure(); scrollTo(0, yOf(k)); W.pos = W.target = k; W.vel = 0; view = v; sound.curtain(.9);
      await tween('sheet', 1500, x => { W.sheet = 1 - x; }, ease.linear); W.sheet = 0; root.classList.remove('flying');
    }
    turning = false;
  };
  $('#to-sheet').onclick = () => setView('sheet'); $('#to-film').onclick = () => setView('film');

  /* ---------- the opening: a film of the projects. click for the next shot, or the name to go in ---------- */
  const open = $('.open'), nowAt = $('#now'), shots = W.shots; let lift = null;
  if (shots) {
    const name = s => { const p = OP.byId[s.id]; nowAt.href = '#' + p.id; nowAt.classList.add('swap'); setTimeout(() => { $('b', nowAt).textContent = p.title; nowAt.classList.remove('swap'); }, 320); };
    shots.changed = name; name(shots.list[0]);
    nowAt.addEventListener('click', () => { const s = (shots.next || shots.now || {}).s; if (s && scrollY < 40) lift = [W.shotBox(), s.src]; });
    open.addEventListener('click', e => { if (L.reading || e.target.closest('a,button,.long')) return; sound.wind(.9, .5); shots.cut(shots.k + 1, true); });
    // in the longer text, resting on the name of a project brings its shot into focus behind the words
    let back = 0; $$('.long a[href^="#"]').forEach(a => { const k = shots.list.findIndex(s => '#' + s.id === a.hash), on = () => { clearTimeout(back); if (!L.reading) return; shots.cut(k, true); W.held = true; hero.classList.add('held'); }, off = () => { clearTimeout(back); back = setTimeout(() => { W.held = false; hero.classList.remove('held'); }, 160); }; if (matchMedia('(hover:hover)').matches) { a.addEventListener('pointerenter', on); a.addEventListener('pointerleave', off); } a.addEventListener('focus', on); a.addEventListener('blur', off); a.addEventListener('click', () => { const s = shots.list[k]; if (shots.now && (shots.now.s === s || shots.next && shots.next.s === s)) lift = [W.shotBox(), s.src]; }); });
  }

  /* ---------- the loop ---------- */
  const bar = $('#bar'), hero = $('#top'), endInk = $('footer .ink'), quiet = { news: [$('#posts')], end: [$('#endtext .say')], long: [$('#longbox')], say: [$('#say'), $('#more')], gate: [about, $('.gate .controls')] }; const bar1 = $('i', nowAt); let flown = -1; let lt = performance.now(), hideAt = 0;
  const loop = now => {
    requestAnimationFrame(loop); const raw = (now - lt) / 1000; lt = now; const dt = Math.min(raw, 1 / 30);
    const y = scrollY, dy = y - lastY; lastY = y; vel += (dy / Math.max(dt, .008) - vel) * .2; if (Math.abs(vel) < 1) vel = 0;
    M.step(dt);
    if (!OP.pageHidden) {
      OP.garden.low = home.hidden ? 0 : OP.smooth((1 - gate.getBoundingClientRect().top / innerHeight) * 1.6); OP.garden.frame(now, dt);
      if (Math.abs(dy) > 2) { hideAt += dy; if (dy > 0 && hideAt < 0 || dy < 0 && hideAt > 0) hideAt = dy; } const away = y > 120 && hideAt > 30; bar.classList.toggle('away', away); gate.classList.toggle('under-bar', !away && view === 'film');
      if (W.ok && !(B.on && B.L)) {
        W.scrollV = clamp(vel, -4000, 4000); const g = gate.getBoundingClientRect(), H = innerHeight;
        // how close the camera is. all the way in, one frame of the film is the whole screen
        W.pull = home.hidden || turning ? 0 : view === 'film' ? 1 - OP.smooth((y - H * .05) / (reel.offsetTop + LEAD * step - H * .05)) : 1; W.reading = L.reading; if (view === 'sheet' && !turning) W.sheet = y < H * 1.2 ? 0 : 1;
        if (home.hidden) W.show = 0;
        else if (view === 'film') { const r = clamp((y - reel.offsetTop) / step - LEAD, 0, LAST + .9); W.target = dwell(r); W.show = OP.smooth((g.bottom / H) * 1.8 - .3); label(clamp(Math.round(W.pos), 0, LAST)); about.classList.toggle('moving', Math.abs(W.pos - Math.round(W.pos)) > .2 || W.pull > .02); }
        else W.show = turning ? 1 : OP.smooth(1.5 - y / H * 1.6);
        W.top = turning ? 0 : g.top; gate.classList.toggle('far', view === 'film' ? W.pull > .03 : g.top > H * .3);
        // what the petals are doing: loose on the wind up front, swept past as you scroll, and at the very end they come back to say goodbye
        const D = W.scene, f = home.hidden ? 1 : clamp(y / (H * .92)), bye = home.hidden && news.hidden ? null : endInk.getBoundingClientRect(), end = bye && bye.top < H * .96;
        if (end) { D.word = 'theend'; D.x = bye.left + bye.width / 2; D.y = bye.top + bye.height / 2; D.hh = bye.height / 2; D.fly = 0; D.some = 1; D.lamp = .85; }
        else if (f < 1) { D.word = L.word; D.x = innerWidth / 2; D.y = H * .4; D.hh = H * .3; D.fly = 0; D.some = L.reading ? .006 : .012; D.lamp = .12; }
        else { D.word = 'loose'; D.fly = 0; D.some = home.hidden ? .05 : view === 'film' ? .02 : .012; D.x = innerWidth / 2; D.y = H / 2; D.lamp = home.hidden ? .22 : .12; }
        D.hush = end ? quiet.end : f < .6 ? quiet[L.reading ? 'long' : 'say'] : !news.hidden ? quiet.news : view === 'film' && !home.hidden ? quiet.gate : null;
        if (f !== flown) { flown = f; hero.style.setProperty('--fly', f.toFixed(3)); hero.classList.toggle('gone', f > .5); if (f > .3 && L.reading) L.read(false); }
        if (shots && f < 1) bar1.style.scale = `${shots.u.toFixed(3)} 1`;
        W.frame(now, Math.max(dt, .001), raw);
      }
    }
    S.frame && S.frame(now, dt, raw);
  };
  if (!still) requestAnimationFrame(loop); if (view === 'film') label(0);

  /* ---------- pages ---------- */
  OP.hidePage = v => { OP.pageHidden = v; W.paused = v; page.style.visibility = v ? 'hidden' : ''; page.inert = v; root.classList.toggle('locked', v); if (W.ok) $('#world').style.visibility = v ? 'hidden' : ''; };
  const where = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {} return OP.byId[h] ? { page: 'project', id: h } : h === 'news' || h === 'plugins' ? { page: h } : { page: 'home', at: h }; };
  const mark = w => $$('#bar nav a').forEach(a => { const on = a.hash === (w.page !== 'home' ? '#' + w.page : w.at === 'projects' ? '#projects' : '#top'); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const show = w => { news.hidden = w.page !== 'news'; plugins.hidden = w.page !== 'plugins'; home.hidden = w.page !== 'home'; root.classList.toggle('on-plugins', !plugins.hidden); root.classList.toggle('on-news', !news.hidden); B.show(!plugins.hidden); if (shots && !home.hidden && w !== first) shots.first(); document.title = w.page !== 'home' ? `${w.page} · obviouslypurple` : 'obviouslypurple, portfolio'; mark(w); measure(); };
  const jump = (w, how) => { if (w.page !== 'home') return scrollTo(0, 0); if (w.at === 'projects') scrollTo({ top: view === 'film' ? yOf(0) : reel.offsetTop, behavior: how }); else if (w.at === 'top' || w.at === '') scrollTo({ top: 0, behavior: how }); };
  let now_ = { page: 'home' }, keepY = 0, busy = 0, first;
  const route = async () => {
    const w = where(), was = now_; if (w.page === was.page && w.id === was.id) { if (w.page === 'home') { mark(w); jump(w, still ? 'auto' : 'smooth'); } return; }
    now_ = w; const my = ++busy;
    if (w.page === 'project') {
      if (was.page !== 'project') { keepY = scrollY; T.back = was.page; } let from = null, pic, name;
      if (lift) { [from, name] = lift; lift = null; }
      else if (was.page === 'home') {
        if (view === 'sheet') { pic = $(`.cell[href="#${w.id}"] .pic`); if (pic) { const r = pic.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) from = [r.left, r.top, r.width, r.height]; } }
        else if (projects[cur]?.id === w.id && Math.abs(W.pos - cur) < .3) { const r = aperture.getBoundingClientRect(); from = [r.left, r.top, r.width, r.height]; name = W.showing(); }
      }
      document.title = `${OP.byId[w.id].title} · obviouslypurple`; await T.enter(w.id, from, was.page === 'project', name); return;
    }
    if (was.page === 'project') {
      await T.leave(); if (my !== busy) return; show(w); if (T.back === 'home' && w.page === 'home') scrollTo(0, keepY || (w.at === 'projects' ? yOf(0) : 0)); else jump(w, 'auto');
      if (W.ok && view === 'film' && w.page === 'home') { const k = projects.findIndex(p => p.id === was.id); if (k >= 0 && !keepY) scrollTo(0, yOf(k)); }
      lastY = scrollY; $('#aperture').focus({ preventScroll: true }); return T.reveal();
    }
    if (S.ok) { sound.wind(1.5); if (S.sweep >= 1) S.sweep = 0; const a = S.sweep; await tween('sweep', 620, v => { S.sweep = a + (1 - a) * v * .999; }, ease.linear); if (my !== busy) return; }
    show(w); jump(w, 'auto'); lastY = scrollY; if (S.ok) { await wait(90); if (my !== busy) return; await tween('sweep', 780, v => { S.sweep = 1 + v; }, ease.linear); if (my === busy) S.sweep = 0; }
  };
  addEventListener('hashchange', route);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { if (a.hash === location.hash) { e.preventDefault(); jump(where(), still ? 'auto' : 'smooth'); } }));

  /* ---------- first load: straight in, with the opening shot already moving, unless the link points somewhere ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  first = where(); if (/^#(top|projects)?$/.test(location.hash)) { history.replaceState(null, '', location.pathname + location.search); first.at = ''; }
  now_ = first; if (first.page !== 'project') show(first); W.petals = 1; hero.classList.add('lit-up'); scrollTo(0, 0);
  if (still) { if (first.page === 'project') T.enter(first.id, null, true); }
  else if (first.page === 'home') L.start();
  else if (first.page === 'project') { T.back = 'home'; OP.hidePage(true); T.enter(first.id, null, true); }
})();

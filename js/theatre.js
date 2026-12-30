/* the project page: seats you in the theatre, runs the leader, then plays the project's tapes */
(() => {
  const { $, $$, wait, tween, ease, mix, still, sound, stage: S } = OP;
  const th = $('#theatre'), screen = $('#screen'), cap = $('#caption'), shelf = $('#shelf'), strip = $('#strip'), lead = $('#leader');
  const T = OP.theatre = { open: null };
  const HOLD = 5600; let p = null, tape = 0, i = 0, run = 0, paused = false, timer = 0, cueT = 0, left = 0;

  const rectOf = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  const place = () => { document.documentElement.style.setProperty('--sw', screen.offsetWidth + 'px'); if (T.open && !S.hold) S.rect = rectOf(screen); };
  addEventListener('resize', place);
  const flat = $('#flat');                                     // plain <img> for browsers without webgl or with reduced motion

  const setPic = async how => {
    const list = p.tapes[tape].frames, name = list[i];
    $('#count').textContent = `${i + 1} of ${list.length}`; screen.setAttribute('aria-label', `${p.title}, ${p.tapes[tape].name}, picture ${i + 1} of ${list.length}`);
    $$('button', strip).forEach((b, k) => b.setAttribute('aria-current', k === i)); const b = strip.children[i];
    if (b) strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.offsetWidth / 2, behavior: still ? 'auto' : 'smooth' });
    if (S.ok) { S.preload(list[(i + 1) % list.length]); return S.show(name, how); }
    flat.src = OP.full(name); return true;
  };
  const say = k => {
    const f = p.facts[k % p.facts.length]; if (cap.dataset.now === f) return; cap.dataset.now = f; cap.classList.remove('in'); void cap.offsetWidth;
    cap.innerHTML = f.split(' ').map((w, n) => `<span style="--n:${n}">${w}</span>`).join(' '); cap.classList.add('in');
  };
  const arm = () => {
    clearTimeout(timer); clearTimeout(cueT); lead.classList.remove('run'); if (paused || still || p.tapes[tape].frames.length < 2) return;
    void lead.offsetWidth; lead.classList.add('run'); cueT = setTimeout(() => S.cue && S.cue(), HOLD - 900); timer = setTimeout(() => go(1), HOLD);
  };
  const go = async (step, to) => {
    if (!T.live) return; const n = p.tapes[tape].frames.length; i = to ?? (i + step + n) % n; const my = run; sound.click(); clearTimeout(timer); clearTimeout(cueT); lead.classList.remove('run');
    left++; if (left % 2 === 0) say(left / 2);
    if (await setPic('roll') && my === run) arm();
  };

  const threadStrip = () => {
    strip.innerHTML = p.tapes[tape].frames.map((f, k) => `<button aria-label="picture ${k + 1}" style="--n:${Math.min(k, 18)}"><img src="${OP.thumb(f)}" alt="" loading="lazy" decoding="async"></button>`).join('');
    strip.scrollLeft = 0; strip.classList.remove('thread'); void strip.offsetWidth; strip.classList.add('thread');
  };
  const drawShelf = () => {
    shelf.innerHTML = p.tapes.map((t, k) => `<button class="tape" style="--n:${k};--tilt:${[-1.2, .7, -.5, 1.1, -.8, .5, -1][k % 7]}deg" aria-pressed="${k === tape}"><span class="case"><img src="assets/tape.webp" alt=""><i></i><i></i><b>${t.name}</b><small>${t.lock ? 'locked' : t.frames.length + ' frames'}</small></span></button>`).join('');
  };
  const load = async k => {
    if (k === tape || !T.live) return; if (p.tapes[k].lock) return ask(k); const my = ++run; tape = k; i = 0; clearTimeout(timer); clearTimeout(cueT); lead.classList.remove('run');
    $$('.tape', shelf).forEach((b, n) => b.setAttribute('aria-pressed', n === k)); sound.swap(); threadStrip();
    if (await setPic('burn') && my === run) arm();
  };
  /* a locked tape stays on the shelf until someone types its password on the label */
  const lock = $('#lock'), word = $('#lock-word'), note = $('#lock-note'); let asked = 0;
  const ask = k => { asked = k; $('#lock-name').textContent = p.tapes[k].name; word.value = ''; note.textContent = 'password'; lock.classList.remove('no', 'yes'); T.pauseFor(true); OP.enlarged = true; sound.swap(); lock.showModal(); word.focus(); };
  $('#lock-form').onsubmit = async e => {
    e.preventDefault(); if (!word.value.trim() || lock.classList.contains('busy')) return; const t = p.tapes[asked], my = run; lock.classList.remove('no'); lock.classList.add('busy'); note.textContent = 'trying it';
    const got = await OP.unlock(t, word.value).catch(() => null); lock.classList.remove('busy'); if (!lock.open || my !== run) return;
    if (!got) { note.textContent = got === false ? 'not that one' : 'could not load the tape'; void lock.offsetWidth; lock.classList.add('no'); sound.clunk(); word.select(); return; }
    note.textContent = 'open'; lock.classList.add('yes'); sound.swap(); await wait(still ? 0 : 900); if (my !== run) return; lock.close(); $$('.tape small', shelf)[asked].textContent = `${t.frames.length} frames`; load(asked);
  };
  lock.addEventListener('close', () => { T.pauseFor(false); setTimeout(() => { OP.enlarged = false; }); });
  shelf.onclick = e => { const b = e.target.closest('.tape'); if (b) load($$('.tape', shelf).indexOf(b)); };
  strip.onclick = e => { const b = e.target.closest('button'); if (b) go(0, $$('button', strip).indexOf(b)); };
  $('#prev').onclick = () => go(-1); $('#next').onclick = () => go(1);
  const pause = $('#pause'); const setPause = v => { paused = v; pause.textContent = v ? 'play' : 'pause'; pause.setAttribute('aria-pressed', v); if (T.live) arm(); }; pause.onclick = () => setPause(!paused);

  /* from: the rectangle of the frame that was clicked, if there was one. instant: start behind closed curtains (someone followed a link) */
  T.enter = async (id, from, instant, name) => {
    const my = ++run; p = OP.byId[id]; tape = 0; i = 0; left = 0; T.live = false; T.leaving = false; T.open = id; setPause(false); cap.innerHTML = ''; delete cap.dataset.now;
    $('#showing').textContent = p.title; const play = $('#play'); play.hidden = !p.play; if (p.play) play.href = p.play;
    $('#notes-title').textContent = p.title; $('#notes-role').textContent = p.role; $('#notes-body').innerHTML = p.about; $('#card-title').textContent = p.title; $('#card-role').textContent = p.role;
    drawShelf(); threadStrip(); th.classList.remove('lit'); $('#card').classList.remove('in');
    th.hidden = false; th.classList.toggle('solo', p.tapes.length < 2); place();
    const live = () => my === run;
    if (!S.ok) { OP.hidePage(true); th.classList.add('lit'); T.live = true; setPic(); say(0); sound.startReel(); return; }

    S.preload(p.tapes[0].frames[0]);
    if (from) { // lift the frame off the film and hold it in front while the curtains close behind it
      S.rect = from; S.pic = 0; const got = await Promise.race([S.show(name || p.cover, 'cut'), wait(900)]); if (!live()) return;
      if (got) { S.hold = 1; S.pic = 1; }
      const w = Math.min(innerWidth * .46, innerHeight * .8), to = [innerWidth / 2 - w / 2, innerHeight / 2 - w * 9 / 32, w, w * 9 / 16];
      tween('rect', 1100, v => { S.rect = from.map((a, k) => mix(a, to[k], v)); });
    }
    sound.curtain(1.1); await Promise.all([tween('curtain', instant ? 0 : 1150, v => { S.curtain = Math.max(S.curtain, v); }, ease.inOut), Promise.race([S.roomReady(), wait(2500)])]); if (!live()) return;
    OP.hidePage(true); S.room = 1; S.house = 1; S.zoom = .62; if (!S.hold) S.pic = 0;
    if (!from) S.rect = rectOf(screen);
    await wait(from ? 120 : 350); if (!live()) return;
    sound.curtain(1.5); sound.startReel();
    tween('zoom', 3000, v => { S.zoom = mix(.62, 1, v); }, ease.out); tween('curtain', 1700, v => { S.curtain = 1 - v; }, ease.inOut);
    if (S.hold) { const a = [...S.rect]; await tween('rect', 1300, v => { const b = rectOf(screen); S.rect = a.map((x, k) => mix(x, b[k], v)); }); if (!live()) return; S.hold = 0; } else await wait(900);
    if (!live()) return; tween('house', 1500, v => { S.house = 1 - v; }, ease.inOut); await wait(from ? 500 : 300); if (!live()) return;
    await tween('pic', 260, v => { S.pic = Math.min(S.pic, 1 - v); }, ease.linear); if (!live()) return;
    S.clear(); S.pic = 1; S.plain = .06; sound.click();
    $('#card').classList.add('in'); await wait(1500); if (!live()) return; $('#card').classList.remove('in'); await wait(260); if (!live()) return;
    begin();
  };
  const begin = async () => {
    const my = run; $('#card').classList.remove('in'); S.plain = 0; T.live = true; th.classList.add('lit'); say(0); sound.click();
    if (await setPic('cut') && my === run) arm();
  };
  /* impatient? click the screen (or press space) to jump straight to the pictures */
  T.skip = () => { if (T.live || T.leaving || !T.open) return; run++; ['rect', 'curtain', 'house', 'zoom', 'pic'].forEach(k => tween(k, 0, () => {})); OP.hidePage(true); S.hold = 0; S.curtain = 0; S.house = 0; S.zoom = 1; S.pic = 1; S.room = 1; S.rect = rectOf(screen); S.clear(); S.roomReady(); sound.startReel(); begin(); };
  screen.onclick = () => T.live ? OP.enlarge(p.tapes[tape].frames, i, p.tapes[tape].name) : T.skip();

  T.leave = async () => {
    const my = ++run; T.live = false; T.leaving = true; clearTimeout(timer); clearTimeout(cueT); lead.classList.remove('run'); closeNotes(); sound.stopReel(true); th.classList.remove('lit'); $('#card').classList.remove('in');
    if (S.ok) {
      sound.curtain(1); tween('house', 700, v => { S.house = Math.max(S.house, v * .6); }); await tween('curtain', 1000, v => { S.curtain = Math.max(S.curtain, v); }); if (my !== run) return;
      S.room = 0; S.pic = 0; S.hold = 0; S.clear();
    }
    th.hidden = true; T.open = null; T.leaving = false; OP.hidePage(false);
  };
  T.reveal = async () => { if (!S.ok || !S.curtain) return; const my = run; await wait(120); if (my !== run) return; sound.curtain(1.2); await tween('curtain', 1250, v => { S.curtain = 1 - v; }); };

  /* programme notes: the full write-up */
  const notes = $('#notes'), nb = $('#notes-btn');
  const closeNotes = () => { if (notes.dataset.open !== 'true') return; notes.dataset.open = 'false'; notes.inert = true; nb.setAttribute('aria-expanded', 'false'); nb.focus({ preventScroll: true }); };
  T.closeNotes = closeNotes; notes.inert = true;
  nb.onclick = () => { if (notes.dataset.open === 'true') return closeNotes(); notes.dataset.open = 'true'; notes.inert = false; nb.setAttribute('aria-expanded', 'true'); sound.paper(); $('#notes-close').focus({ preventScroll: true }); };
  $('#notes-close').onclick = closeNotes; notes.onclick = e => { if (e.target === notes) closeNotes(); };

  addEventListener('keydown', e => {
    if (!T.open || OP.enlarged || e.target.closest('a')) return;
    if (e.key === 'Escape') { if (notes.dataset.open === 'true') closeNotes(); else location.hash = 'projects'; }
    if (notes.dataset.open === 'true') return;
    if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1);
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); T.live ? setPause(!paused) : T.skip(); }
  });
  document.addEventListener('visibilitychange', () => { if (!T.live) return; if (document.hidden) { clearTimeout(timer); clearTimeout(cueT); sound.stopReel(); } else { arm(); sound.startReel(); } });
  T.pauseFor = v => { if (v) { clearTimeout(timer); clearTimeout(cueT); lead.classList.remove('run'); } else if (T.live) arm(); };
  T.goto = n => { i = n; setPic('cut'); };
})();

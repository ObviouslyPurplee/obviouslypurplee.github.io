/* the opening: the page arrives with the film already running, and the few words that go with it */
(() => {
  const { $, $$, wait, tween, ease, sound, still, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), say = $('#say'), long = $('#long'), more = $('#more'), less = $('#less');
  const L = OP.intro = { word: 'loose', reading: false };

  /* cut a paragraph into words, so that each one can rise into place on its own */
  let n = 0; const split = p => { n = 0; const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach(t => t.replaceWith(...t.nodeValue.split(/(\s+)/).filter(Boolean).map(s => { if (!s.trim()) return s; const a = document.createElement('span'), b = document.createElement('span'); a.className = 'w'; b.textContent = s; b.style.setProperty('--n', n++); a.append(b); return a; }))); };
  [say, ...$$('p', long)].forEach(split);

  /* no click, no title card, no sound. the lens opens on a reel that has just been let go, and it winds down in front of you */
  L.start = async () => {
    root.classList.add('opening'); hero.classList.add('waiting'); if (S.ok) S.iris = 0; W.petals = 0; W.pos = -9;
    if (W.ok) { W.loop.open = 0; await Promise.race([Promise.all(OP.projects.slice(0, 9).map(p => { const im = new Image(); im.src = OP.thumb(p.cover); return im.decode().catch(() => {}); })), wait(900)]); W.vel = 17; tween('loop', 2700, v => { W.loop.open = v; }, t => 1 - (1 - t) ** 3); }
    tween('iris', 1500, v => { S.iris = v; }, ease.inOut); tween('petals', 2200, v => { W.petals = v; });
    await wait(620); hero.classList.remove('waiting'); await wait(900); root.classList.remove('opening');
  };
  // without webgl there is a still strip of film instead
  if (!W.ok) $('#strip0').innerHTML = OP.projects.slice(0, 7).map(p => `<a href="#${p.id}" aria-label="${p.title}"><img src="${OP.thumb(p.cover)}" alt=""></a>`).join('');

  /* read more: the petals let go and fall to the floor, and the film backs away to make room. close: everything gets up again */
  L.read = open => {
    if (open === L.reading) return; L.reading = open; hero.classList.toggle('reading', open); long.inert = !open; long.setAttribute('aria-hidden', !open); say.setAttribute('aria-hidden', open);
    more.inert = open; (open ? less : more).focus({ preventScroll: true }); more.setAttribute('aria-expanded', open); L.word = open ? 'floor' : 'loose';
    if (open) { sound.wind(1.1, .5); W.burst(innerWidth / 2, innerHeight * .4, .9); } else { sound.wind(2); for (let i = 0; i < 9; i++) W.stir(i / 4 - 1, -.95, (Math.random() - .5) * 1.2, 1.1, .3, .05); }
  };
  more.onclick = () => L.read(true); less.onclick = () => L.read(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && L.reading && !OP.theatre.open) L.read(false); });
})();

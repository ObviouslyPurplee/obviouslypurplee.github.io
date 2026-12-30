/* the opening: the page arrives with the first shot already moving, and the few words that go with it */
(() => {
  const { $, $$, wait, tween, ease, sound, still, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), say = $('#say'), long = $('#long'), more = $('#more'), less = $('#less');
  const L = OP.intro = { word: 'loose', reading: false };

  /* cut a paragraph into words, so that each one can rise into place on its own */
  let n = 0; const split = p => { n = 0; const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
    texts.forEach(t => t.replaceWith(...t.nodeValue.split(/(\s+)/).filter(Boolean).map(s => { if (!s.trim()) return s; const a = document.createElement('span'), b = document.createElement('span'); a.className = 'w'; b.textContent = s; b.style.setProperty('--n', n++); a.append(b); return a; }))); };
  [say, ...$$('p', long)].forEach(split);
  // a comma or full stop right after a link must not start a line
  $$('a', long).forEach(a => { const n = a.nextSibling; if (n && n.nodeType === 1 && /^[,.]$/.test(n.textContent)) { const k = document.createElement('span'); k.style.whiteSpace = 'nowrap'; a.before(k); k.append(a, n); } });

  /* no click, no title card, no sound. the lens opens on the first shot, still black and white and out of focus */
  L.start = async () => {
    root.classList.add('opening'); hero.classList.add('waiting'); if (S.ok) S.iris = 0; W.petals = 0;
    if (W.ok) await Promise.race([W.shots.first(), wait(3500)]);
    tween('iris', 1500, v => { S.iris = v; }, ease.inOut); tween('petals', 2600, v => { W.petals = v; });
    await wait(500); hero.classList.remove('waiting'); await wait(1000); root.classList.remove('opening');
  };
  /* read more: the lens lets go of the scene, its colour drains, and the words come up. close: everything comes back */
  L.read = open => {
    if (open === L.reading) return; L.reading = open; hero.classList.toggle('reading', open); long.inert = !open; long.setAttribute('aria-hidden', !open); say.setAttribute('aria-hidden', open);
    more.inert = open; (open ? less : more).focus({ preventScroll: true }); more.setAttribute('aria-expanded', open); sound.wind(open ? 1.1 : 1.6, .4);
  };
  more.onclick = () => L.read(true); less.onclick = () => L.read(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && L.reading && !OP.theatre.open) L.read(false); });
})();

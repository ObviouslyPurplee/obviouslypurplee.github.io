/* the opening: the page arrives with the first shot already moving. everything it says is a subtitle.
   "read more" tells the longer version the same way, and the film cuts to whatever each line is about */
(() => {
  const { $, $$, wait, tween, ease, clamp, sound, stage: S, world: W } = OP;
  const root = document.documentElement, hero = $('#top'), cap = $('#cap'), long = $('#long'), more = $('#more'), bulbs = $$('.bulbs i'), shots = W.shots;
  const L = OP.intro = { word: 'loose', reading: false, tap() {} };

  const HELLO = ['i’m purple.', 'i do art direction, ui and 3d for roblox games.'];
  const out = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  /* the shot to cut to, and the line */
  const STORY = [
    ['city', 'i worked on <a href="#rocitizens">rocitizens</a>,'],
    ['fall', '<a href="#cooked">cooked!</a> (2.1m+ visits)'],
    ['fountain', 'and <a href="#voyage">the voyage</a>, which was shown at rdc.'],
    ['moon', 'i’ve done brand activations for <a href="#wmg">warner music group</a> too.'],
    ['falls', 'mostly i look after how a game looks: environments, lighting, ui, 3d.'],
    ['castle', 'i also do game design, branding, marketing and live ops,'],
    ['tram', 'and i’ve led teams.'],
    ['lake', 'i’m open to new work, full-time or contract.'],
    ['pumpkin', `i’m @obviouslypurple on discord, or find me on ${out('https://x.com/obviouslypurple', 'x')}, ${out('https://www.roblox.com/users/341680229/profile', 'roblox')} or ${out('https://linktr.ee/obviouslypurple', 'linktree')}.`]
  ];
  const at = pic => shots.list.findIndex(s => s.pic === pic);

  /* put a line up. every new one cancels whatever was still on its way */
  let turn = 0, timer = 0, line = -1; const say = async html => { const my = ++turn; if (!cap.classList.contains('out')) { cap.classList.add('out'); await wait(320); if (my !== turn) return; } cap.innerHTML = html; cap.offsetWidth; cap.classList.remove('out'); };
  const light = (k, upTo) => bulbs.forEach((b, i) => { b.classList.toggle('now', i === k); b.classList.toggle('on', upTo ? i <= k : true); });
  const title = s => `<a class="name" href="#${s.id}">${OP.byId[s.id].title}</a>`;

  /* no click, no title card, no sound. the lens opens on the first shot, still black and white and out of focus */
  L.start = async () => {
    root.classList.add('opening'); hero.classList.add('waiting'); if (S.ok) S.iris = 0; W.petals = 0; if (shots) cap.textContent = HELLO[0];
    if (W.ok) await Promise.race([shots.first(), wait(3500)]);
    tween('iris', 1500, v => { S.iris = v; }, ease.inOut); tween('petals', 2600, v => { W.petals = v; });
    await wait(900); hero.classList.remove('waiting'); if (shots) timer = setTimeout(() => { if (!L.reading && shots.k === 0) say(HELLO[1]); }, 2900); await wait(700); root.classList.remove('opening');
  };
  if (shots) {
    hero.classList.add('film-on'); light(0);
    // the long text stays in the page for screen readers. its links are in the subtitles
    $$('a', long).forEach(a => a.replaceWith(a.textContent));
    shots.changed = (s, k) => { if (L.reading) return; clearTimeout(timer); light(k); say(title(s)); };
  } else long.inert = true;

  const tell = n => {
    line = clamp(n, 0, STORY.length - 1); clearTimeout(timer); const [pic, html] = STORY[line], next = STORY[line + 1]; shots.want = next ? shots.list[at(next[0])] : null;
    shots.cut(at(pic), true); say(html); light(line, true); if (next) shots.load(shots.want);
    // long enough to read it twice, and it waits if you are about to press a name. the last line, with the links, stays
    const go = () => { if (cap.matches(':hover') || cap.contains(document.activeElement)) timer = setTimeout(go, 700); else tell(line + 1); };
    if (next) timer = setTimeout(go, 2300 + html.replace(/<[^>]+>/g, '').length * 48);
  };
  L.read = open => {
    if (open === L.reading) return; L.reading = open; hero.classList.toggle('reading', open); more.textContent = open ? 'close' : 'read more'; more.setAttribute('aria-expanded', open); sound.wind(open ? 1.1 : 1.6, .4); clearTimeout(timer);
    if (!shots) { long.inert = !open; return; }
    shots.told = open; if (open) tell(0); else { shots.want = null; light(shots.k); say(title(shots.list[shots.k])); if (shots.now) shots.now.age = Math.min(shots.now.age, 3); }
  };
  /* a tap on the scene: the next line, or the next shot. on the left, the one before */
  L.tap = d => { sound.wind(.9, .5); if (!L.reading) return shots.cut(shots.k + d, true); if (d > 0 && line === STORY.length - 1) return; tell(line + d); };
  more.onclick = () => L.read(!L.reading);
  addEventListener('keydown', e => { if (!L.reading || OP.theatre.open) return; if (e.key === 'Escape') L.read(false); if (shots && e.key === 'ArrowRight') L.tap(1); if (shots && e.key === 'ArrowLeft') L.tap(-1); });
  addEventListener('hashchange', () => L.read(false));
  // nobody is watching: hold the line
  document.addEventListener('visibilitychange', () => { if (!L.reading || !shots) return; clearTimeout(timer); if (!document.hidden) tell(line); });
})();

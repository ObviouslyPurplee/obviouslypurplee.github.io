/* everything the site says about each project lives here.
   to add a project: add an entry to OP.projects, drop its pictures in img/f (large) and img/t (small). */
window.OP = {};
(() => {
  const run = (prefix, count) => Array.from({ length: count }, (_, i) => prefix + (i + 1));
  const tape = (name, prefix, count, lock) => ({ name, frames: run(prefix, count), lock });

  OP.full = n => `img/f/${n}.webp`;
  OP.thumb = n => `img/t/${n}.webp`;

  /* pictures on a locked tape come out of an encrypted file (js/bank.js) once someone knows the password */
  const opened = {}; for (const k of ['full', 'thumb']) { const plain = OP[k]; OP[k] = n => opened[n] || plain(n); }
  const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  OP.unlock = async (tape, word) => {
    if (!OP.vault) await new Promise((go, no) => document.head.append(Object.assign(document.createElement('script'), { src: `js/${tape.lock}.js`, onload: go, onerror: no })));
    const v = OP.vault, C = crypto.subtle, base = await C.importKey('raw', new TextEncoder().encode(word.toLowerCase().replace(/[^a-z0-9]/g, '')), 'PBKDF2', false, ['deriveKey']);
    const key = await C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(v.salt), iterations: v.turns }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); let all;
    try { all = new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: raw(v.iv) }, key, raw(v.data))); } catch (e) { return false; }
    const n = new DataView(all.buffer).getUint32(0); let at = 4 + n; for (const [name, size] of JSON.parse(new TextDecoder().decode(all.subarray(4, at)))) { opened[name] = URL.createObjectURL(new Blob([all.subarray(at, at + size)], { type: 'image/webp' })); at += size; } tape.lock = ''; return true;
  };

  OP.projects = [
    {
      id: 'rocitizens', title: 'rocitizens', role: 'creative lead · art direction · production', cover: 'RC_Banner',
      play: 'https://www.roblox.com/games/137877687/RoCitizens',
      facts: [
        'starring purple as creative lead, on art direction and production.',
        'purple has helped shape several of the game’s major updates.',
        'the job covers environments, assets, update concepts, branding, marketing and community.',
        'each tape below is a different update, from the 2026 spawn revamp to midcentury furniture.',
        'one tape holds a bank building that was never released.'
      ],
      about: `<p>Worked as an <strong>environment artist</strong> for <em>RoCitizens</em>, contributing to the game’s overall visual direction and player experience. My role includes 3D environment design, asset creation, update concepts, branding, marketing, and community engagement. I’ve helped shape several major game updates and continue to support the long-term development of the experience.</p>`,
      tapes: [
        tape('spawn revamp', 'RC_SpawnUpd', 17), tape('christmas', 'RC_ChristmasUpd', 16), tape('midcentury', 'RC_McmUpd', 26),
        tape('summer 2026', 'RC_SummerUpd', 10), tape('easter 2026', 'RC_EasterUpd', 7), tape('lighting 2026', 'RC_LightingUpd', 3), tape('unreleased bank', 'RC_BankUpd', 15, 'bank')
      ]
    },
    {
      id: 'cooked', title: 'cooked!', role: 'creative lead · ui & 3d · live ops', cover: 'Cooked',
      play: 'https://www.roblox.com/games/108476688850509/Cooked',
      facts: [
        'starring purple as creative lead artist at bloxbyte games.',
        'this chaos-cooking game has been played more than 2.1 million times.',
        'purple led the design of every core environment, lighting included.',
        'the ui was drawn to stay readable while the kitchen falls apart.',
        'purple also started and ran the game’s social media marketing.'
      ],
      about: `<p>As the <strong>Creative Lead Artist</strong> for <em>Cooked!</em> (BloxByte Games), I drive the <strong>aesthetic strategy and technical execution</strong> for this popular chaos-cooking game (<strong>2.1M+ visits</strong>), ensuring visual quality and performance for the player base.</p>
<ul><li><strong>Led the design of all core game environments</strong>, focusing on visual storytelling and atmospheric lighting to maximize player immersion.</li>
<li><strong>Drove the communication pipeline</strong> with design and engineering leads to ensure all art assets supported core gameplay loops.</li>
<li><strong>Specialized in creating unique, stylized UI elements</strong> that provided clear information while maintaining the chaotic theme of the game.</li>
<li><strong>Defined and implemented a streamlined PBR texturing workflow</strong> to maximize visual fidelity while adhering to strict performance budgets.</li>
<li><strong>Initiated and independently managed the social media marketing strategy</strong>, driving initial audience growth and ensuring all promotional visual assets aligned with the game’s aesthetic and core branding.</li></ul>`,
      tapes: [tape('main gallery', 'CO_Image', 40), tape('fall map', 'COFall_Image', 8), tape('ui design', 'COUI_Image', 11)]
    },
    {
      id: 'treasure', title: 'cart ride for treasure', role: 'co-founder · lead artist · ui & 3d', cover: 'CRFTBanner',
      play: 'https://www.roblox.com/games/18814515603/Treasure-Mine-Simulator',
      facts: [
        'starring purple as co-founder and lead artist.',
        'asimo3089 and badcc, the makers of jailbreak, tested it early and gave design feedback.',
        'purple built and lit every environment for the soft launch.',
        'purple ran the project from first concept to soft launch.'
      ],
      about: `<p>Served as <strong>Co-Founder &amp; Lead Artist</strong> for the independent project, <em>Cart Ride For Treasure</em>. This role involved <strong>full creative and technical ownership</strong> over the game’s visual identity, environment design, and core asset creation. The project demonstrated my commitment to competitive design and ability to adapt quickly to development challenges.</p>
<ul><li><strong>Secured high-profile testing and design feedback</strong> from industry leaders <strong>Asimo3089</strong> and <strong>Badcc</strong> (Jailbreak), validating design choices early in the cycle.</li>
<li><strong>Executed all environment creation and lighting design</strong>, ensuring atmospheric quality and performance efficiency for the initial soft launch.</li>
<li><strong>Managed the full development lifecycle</strong> from concept to soft launch, demonstrating expertise in project management and resilience in pivoting away from the project due to unforeseen challenges.</li></ul>`,
      tapes: [tape('main gallery', 'CR_Image', 38), tape('ui design', 'CRUI_Image', 14), tape('minecart demo', 'MV_Image', 4)]
    },
    {
      id: 'wmg', title: 'warner music group', role: 'environment artist · brand activations', cover: 'WMGBanner',
      facts: [
        'starring purple as environment artist, on brand activations.',
        'each event turned a recording artist’s identity into a place you could walk around.',
        'purple built optimized assets and environments for the live events.',
        'purple worked with engineering leads so the custom items held up inside a live game.'
      ],
      about: `<p>Served as a core <strong>Environment Artist</strong> for high-profile brand activations, focusing on translating external celebrity and WMG brand identities into high-fidelity, performant Roblox experiences.</p>
<ul><li><strong>Executed the visual integration</strong> for multiple WMG partnership events, ensuring each celebrity’s brand identity was accurately represented in the virtual environment.</li>
<li><strong>Developed optimized assets and environments</strong> for the events that generated massive player reach, demonstrating mastery of the live event asset pipeline.</li>
<li><strong>Worked closely with engineering leads</strong> to ensure all custom-modeled partnership items were fully functional and performant within the live game environment.</li></ul>`,
      tapes: [tape('main gallery', 'WMG_Image', 26)]
    },
    {
      id: 'voyage', title: 'the voyage', role: 'environment · studio build', cover: 'TVBanner',
      facts: [
        'starring purple as creator and art director, from 2020 to 2022.',
        'it was showcased at rdc, the roblox developer conference.',
        'purple handled all the 3d modeling, environment design and lighting.',
        'purple contributed to official roblox blogs along the way.',
        'the three tapes are three versions of the same world.'
      ],
      about: `<p><strong>The Voyage</strong> was my foundational, long-term independent development project that served as a catalyst for my professional career. The project was primarily focused on mastering high-fidelity asset creation and building community, culminating in unique validation from the Roblox ecosystem.</p>
<ul><li><strong>Publicly recognized and showcased at RDC (Roblox Developer Conference)</strong>, providing direct insight into the platform’s future and networking with top-tier developers.</li>
<li><strong>Established a significant name within the Roblox Twitter Community (DevRel)</strong> through consistent promotion and high-quality build showcases, building a reputation of trust and creative excellence.</li>
<li><strong>Contributed to official Roblox Blogs and community discussions</strong>, positioning the project as a key example of high-fidelity environmental storytelling.</li>
<li><strong>Served as a full-cycle creator and art director</strong> for the project, handling all 3D modeling, environment design, and in-engine lighting systems from 2020 to 2022.</li></ul>`,
      tapes: [tape('the voyage 2022', 'TV022_Image', 41), tape('version two', 'TV03_Image', 12), tape('version one', 'TV01_Image', 8)]
    },
    ...[
      ['modern-house', 'modern house', 'rough showcase', 'MH', 3, 'An architectural rough study focused on clean spatial composition, contemporary forms, and readable interior-exterior flow.'],
      ['robot', 'project robot', 'environment study', 'PR', 13, 'A longer-form environment and asset study developed around a distinctive robotic visual identity.'],
      ['spirit', 'spirit busters', 'environment showcase', 'SB', 6, 'A stylized supernatural environment study balancing atmosphere, readability, and characterful world design.'],
      ['favourite', 'save your favourite', 'visual concept', 'SYF', 4, 'A compact visual concept exploring presentation, color, and playful environmental storytelling.'],
      ['halloween', 'halloween 2021', 'environment showcase', 'HS', 4, 'A seasonal environment study built around theatrical lighting, stylized set dressing, and a playful haunted atmosphere.'],
      ['willow', 'willow showcase', 'environment study', 'WS', 4, 'An environment study centered on natural forms, soft atmosphere, and a calm sense of place.'],
      ['unknown', 'the unknown', 'atmosphere study', 'TU', 3, 'A short mood study using lighting, ambiguity, and environmental composition to create a sense of discovery.'],
      ['mars', 'mars cart', 'environment experiment', 'MC', 3, 'A compact cart-focused environment experiment exploring scale, silhouettes, and an otherworldly industrial mood.'],
      ['mountain', 'mountain atmosphere', 'lighting experiment', 'MS', 5, 'An atmospheric landscape experiment studying distance, lighting, terrain composition, and environmental mood.'],
      ['powerhouse', 'powerhouse', 'sketch recreation', 'PH', 4, 'A three-dimensional interpretation of an existing sketch, translating graphic shapes into a readable built environment.'],
      ['studio-builds', 'studio builds', 'selected hourly work', 'RSB', 10, 'A collection of rapid studio builds made to explore ideas quickly while maintaining a strong visual read.']
    ].map(([id, title, role, prefix, count, about]) => ({
      id: 'showcase-' + id, title, role: `${role} · ${count} images`, cover: prefix + '_Image1', showcase: true,
      facts: [about], about: `<p>${about}</p>`, tapes: [tape(title, prefix + '_Image', count)]
    }))
  ];
  OP.byId = Object.fromEntries(OP.projects.map(p => [p.id, p]));

  OP.news = [
    { who: 'team op', pic: 'TeamLogo', date: 'September 4, 2026', text: 'server has been updated :} click on the logo for a surprise !' },
    { who: 'purple', pic: '2026pfp', date: 'September 13, 2025', text: 'welcome to the new site! hey reader! i’m so excited to finally launch my new portfolio...' }
  ];

  const icon = {
    x: '<svg viewBox="0 0 24 24"><path d="M18.244 2H21l-6.56 7.49L22.5 22h-6.657l-5.2-6.79L3.5 22H1l7.11-8.12L1.5 2h6.74l4.7 6.2L18.244 2Zm-2.327 18h2.19L8.173 4h-2.3l10.044 16Z"/></svg>',
    roblox: '<svg viewBox="0 0 100 100"><path transform="rotate(20 50 50)" fill-rule="evenodd" d="M15 15h70v70H15z M41 41v18h18V41z"/></svg>',
    linktree: '<svg viewBox="0 0 24 24"><path d="M10.85 2h2.3v5.05l3.58-3.57 1.63 1.63-4.04 4.03h5.71v2.31h-5.72l4.05 4.04-1.63 1.63-3.58-3.57V22h-2.3v-8.45l-3.58 3.57-1.63-1.63 4.05-4.04H3.97V9.14h5.71L5.64 5.11l1.63-1.63 3.58 3.57V2Z"/></svg>',
    discord: '<svg viewBox="0 0 24 24"><path d="M19.54 5.34A16.4 16.4 0 0 0 15.44 4l-.5 1.02a15.2 15.2 0 0 0-5.86 0L8.56 4a16.7 16.7 0 0 0-4.1 1.35C1.87 9.2 1.17 12.96 1.52 16.67a16.5 16.5 0 0 0 5.03 2.55l1.23-1.68a10.6 10.6 0 0 1-1.94-.94l.48-.37c3.74 1.72 7.8 1.72 11.5 0l.49.37c-.63.37-1.28.68-1.95.94l1.23 1.68a16.4 16.4 0 0 0 5.02-2.55c.42-4.3-.72-8.02-3.07-11.33ZM8.52 14.4c-1.12 0-2.04-1.03-2.04-2.3s.9-2.3 2.04-2.3 2.06 1.04 2.04 2.3c0 1.27-.9 2.3-2.04 2.3Zm6.96 0c-1.12 0-2.04-1.03-2.04-2.3s.9-2.3 2.04-2.3 2.06 1.04 2.04 2.3c0 1.27-.9 2.3-2.04 2.3Z"/></svg>'
  };
  OP.socials = [
    ['x', 'https://x.com/obviouslypurple', icon.x], ['roblox', 'https://www.roblox.com/users/341680229/profile', icon.roblox],
    ['linktree', 'https://linktr.ee/obviouslypurple', icon.linktree], ['discord server', 'https://discord.gg/fuKRgD8T85', icon.discord]
  ];

  /* ---- tiny shared toolkit ---- */
  OP.$ = (s, el = document) => el.querySelector(s);
  OP.$$ = (s, el = document) => [...el.querySelectorAll(s)];
  OP.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  OP.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  OP.mix = (a, b, t) => a + (b - a) * t;
  OP.smooth = t => (t = OP.clamp(t)) * t * (3 - 2 * t);
  OP.ease = {
    out: t => 1 - (1 - t) ** 3, inOut: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
    expo: t => t >= 1 ? 1 : 1 - 2 ** (-10 * t), linear: t => t
  };
  OP.wait = ms => new Promise(r => setTimeout(r, ms));
  /* run fn(0..1) over ms; resolves when finished. a new tween with the same key replaces the old one */
  const live = {};
  OP.tween = (key, ms, fn, ease = OP.ease.inOut) => new Promise(done => {
    const id = live[key] = {}; const t0 = performance.now();
    if (ms <= 0) { fn(1); return done(); }
    const step = now => { if (live[key] !== id) return done(); const t = OP.clamp((now - t0) / ms); fn(ease(t)); t < 1 ? requestAnimationFrame(step) : done(); };
    requestAnimationFrame(step);
  });
})();

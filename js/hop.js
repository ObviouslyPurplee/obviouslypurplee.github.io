/* the plugins page: a demo of bunny hop you can play with. the panel, the handles and the seven tools work the way the
   plugin does in roblox studio, on a small lot of its own (lot.js). left alone, it shows you round by building a garden */
(() => {
  const { $, $$, clamp, mix, smooth, still, sound, music: M } = OP, page = $('#plugins'), cv = $('#lot');
  const H = OP.hop = { on: false, show() {}, step() {} }; let L = null; try { L = OP.Lot(cv); } catch (e) { console.error(e); }
  if (!L) { page.classList.add('no-lot'); return; }
  const { sub, add, dot, cross, unit, quat } = L.vec, panel = $('#hop'), dots = $('#dots'), chip = $('#chip'), hand = $('#hand'), hopper = OP.Bunny(), mini = OP.Bunny(), phone = () => innerWidth < 761, touch = matchMedia('(hover:none)').matches;

  /* ---------- the tools ---------- */
  const s = (key, label, min, max, step, def) => ({ key, label, min, max, step, def, slide: 1 }), t = (key, label, def) => ({ key, label, def, flip: 1 }), p = (key, label, options) => ({ key, label, options, def: options[0], pick: 1 });
  const STYLE = ['marble', 'slate', 'planks'], PAVE = ['pavers', 'marble', 'planks'];
  const TOOLS = {
    arch: { g: 'build', d: 'M4 18Q12 2 20 18M2.2 18a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M18.2 18a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0', min: 2, max: 2, a: 'click where the arch starts', b: 'now click where it ends', groups: {
      shape: [s('seg', 'segments', 2, 80, 1, 24), s('arc', 'arc height', -20, 40, .5, 8), s('bend', 'side bend', -20, 20, .5, 0), s('twist', 'twist °', -180, 180, 5, 0)], size: [s('w', 'width', .5, 20, .5, 4), s('th', 'thickness', .2, 6, .1, 1)],
      options: [t('fill', 'fill gaps at joints', true), t('sit', 'sit ends on parts', true), t('snap', 'snap to grid', false), p('style', 'style', STYLE), p('preset', 'preset', ['arch', 'low bridge', 'doorway', 'ribbon'])] } },
    lights: { g: 'decor', d: 'M3 6Q12 14 21 6M5.9 11.5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M10.4 12.6a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M14.9 11.5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0', min: 2, max: 12, a: 'click two points to hang a string', b: 'click again to carry on', seg: ['mode', ['multi', 'single']], groups: {
      bulbs: [{ key: 'colors', label: 'colors', chips: 1, def: [1, 0, 1, 0] }, s('bright', 'brightness', 0, 10, .5, 4), s('range', 'range', 2, 40, 1, 14), s('gap', 'spacing', .5, 8, .5, 2)], string: [s('sag', 'sag', 0, 6, .1, 1.5), p('pattern', 'pattern', ['repeat', 'shuffle'])] } },
    paths: { g: 'ground', d: 'M4 19L9 9l6 5 5-9M7.4 9a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M13.4 14a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0', min: 2, max: 16, a: 'click where the path starts', b: 'keep clicking. white dots add one between', seg: ['mode', ['draw', 'floor']], groups: {
      path: [s('w', 'width', 1, 20, .5, 5), s('raise', 'raise', 0, 2, .05, .1)], options: [t('snap', 'snap to grid', false), p('style', 'material', PAVE)] } },
    roads: { g: 'ground', d: 'M8 4L4 20M16 4l4 16M12 5v2.5M12 11v2.5M12 17v2.5', min: 2, max: 16, a: 'click where the road starts', b: 'keep clicking. it curves by itself', groups: {
      lanes: [s('lanes', 'lanes', 1, 6, 1, 2), s('lane', 'lane width', 2, 8, .5, 4.5)], options: [t('kerb', 'kerbs', true), t('snap', 'snap to grid', false)] } },
    fence: { g: 'build', d: 'M5 5v15M12 5v15M19 5v15M5 10h14M5 15h14', min: 2, max: 20, a: 'click along the fence line', b: 'posts go at each corner', groups: {
      parts: [p('style', 'panel', ['pickets', 'rails', 'planks']), t('gate', 'entrance', false)], size: [s('h', 'height', 1, 12, .5, 3.5), s('gap', 'post spacing', 2, 24, 1, 6)], options: [t('sit', 'sit on ground', true), t('snap', 'snap to grid', false)] } },
    stairs: { g: 'build', d: 'M3 20h4.5v-4.5H12V11h4.5V6.5H21', min: 2, max: 2, a: 'click where the stairs start', b: 'now click where they end', groups: {
      steps: [s('n', 'steps', 2, 40, 1, 12), s('w', 'width', 2, 20, .5, 6), s('h', 'height', 1, 30, .5, 7)], options: [t('fill', 'fill underneath', true), t('rail', 'handrails', true), t('snap', 'snap to grid', false), p('style', 'style', STYLE)] } },
    terrain: { g: 'ground', d: 'M2 19L8 10l4 5 4-7 6 11z', min: 3, max: 24, a: 'click around the land', b: 'three points or more close the shape', closed: 1, seg: ['mode', ['paint', 'remove']], groups: {
      material: [p('style', 'material', ['grass', 'rock']), t('daisies', 'daisies', true)], size: [s('h', 'height', 0, 20, .5, 3), s('inset', 'inset from edge', -10, 20, .5, 0)], shape: [{ key: 'from', label: 'from', act: 'use last fence' }] } }
  };
  const GRID = 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z', IDS = Object.keys(TOOLS), HELP = touch ? [['tap', 'place a point'], ['drag a sphere', 'move it'], ['small dots', 'add a point'], ['drag the lot', 'look around'], ['pinch', 'zoom']] : [['click', 'place a point'], ['drag a sphere', 'move it'], ['shift', 'lifts it'], ['ctrl', 'sticks it to surfaces'], ['small dots', 'add a point'], ['drag the lot', 'look around'], ['scroll', 'zoom'], ['ctrl z', 'undo'], ['\\', 'tuck away']];
  const fresh = id => { const v = {}; const T = TOOLS[id]; if (T.seg) v[T.seg[0]] = T.seg[1][0]; Object.values(T.groups).flat().forEach(r => { if ('def' in r) v[r.key] = Array.isArray(r.def) ? [...r.def] : r.def; }); return v; };
  const V = Object.fromEntries(IDS.map(id => [id, fresh(id)])), PRESET = { arch: { arc: 8, w: 4, th: 1, twist: 0, seg: 24 }, 'low bridge': { arc: 3.5, w: 9, th: .8, twist: 0, seg: 18 }, doorway: { arc: 14, w: 3, th: 1.4, twist: 0, seg: 32 }, ribbon: { arc: 10, w: 3.5, th: .4, twist: 180, seg: 60 } };
  const LIGHT = [[1, .95, .86], [.88, .94, 1], [.60, .36, 1], [1, 1, 1]], ST = { marble: 0, slate: 1, planks: 2 };

  /* ---------- what each tool makes out of its points ---------- */
  const at3 = (p, y) => [p[0], y, p[2]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], gh = p => L.height(p[0], p[2]);
  const bar = (a, b, w, th, m, more = {}, turn = 0, grow = 0) => { const z = unit(sub(b, a)); let x = unit(cross(Math.abs(z[1]) > .985 ? [0, 0, 1] : [0, 1, 0], z)), y = cross(z, x); if (turn) { const c = Math.cos(turn), d = Math.sin(turn), X = add(x.map(v => v * c), y, d), Y = add(y.map(v => v * c), x, -d); x = X; y = Y; } return { p: lerp(a, b, .5), s: [w, th, len(a, b) + grow], q: quat(x, y, z), m, ...more }; };
  const post = (p, y0, y1, w, m, more) => ({ p: [p[0], (y0 + y1) / 2, p[2]], s: [w, y1 - y0, w], m, ...more });
  const curve = (P, closed, n = 8) => { if (P.length < 3 && !closed) return P; const o = [], N = P.length, g = i => closed ? P[(i + N) % N] : P[clamp(i, 0, N - 1)]; for (let i = 0; i < (closed ? N : N - 1); i++) for (let k = 0; k < n; k++) { const u = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3))); } if (!closed) o.push(P[N - 1]); return o; };
  const ribbon = (P, hw, raise, kind, lanes) => { // a strip of ground with proper corners
    const rows = [], total = P.slice(1).reduce((n, q, i) => n + len(at3(P[i], 0), at3(q, 0)), 0) || 1, side = i => { const d = unit(sub(at3(P[i + 1], 0), at3(P[i], 0))); return [-d[2], 0, d[0]]; }; let run = 0;
    for (let i = 0; i < P.length - 1; i++) { const l = len(at3(P[i], 0), at3(P[i + 1], 0)), n = Math.max(1, Math.round(l / 1.1)), here = side(i); for (let k = i ? 1 : 0; k <= n; k++) { let e = here; const j = k === 0 ? i - 1 : k === n ? i + 1 : -1; if (j >= 0 && j < P.length - 1) { const o = side(j), m = unit(add(here, o)); e = m.map(v => v / Math.max(.45, dot(m, here))); } rows.push({ c: lerp(P[i], P[i + 1], k / n), e, v: run + l * k / n }); } run += l; }
    const v = [], X = 4, at = (r, u) => { const q = add(r.c, r.e, u * hw); q[1] = L.height(q[0], q[2]) + .10 + raise; return q; }, V3 = (p, n, u, r) => v.push([...p, ...n, u, r.v, r.v / total]);
    for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], b = rows[i]; for (let k = 0; k < X; k++) { const u0 = k / X * 2 - 1, u1 = (k + 1) / X * 2 - 1, q = [at(a, u0), at(a, u1), at(b, u1), at(b, u0)]; let n = unit(cross(sub(q[2], q[0]), sub(q[1], q[3]))); if (n[1] < 0) n = n.map(z => -z); for (const [m, u, r] of [[0, u0, a], [1, u1, a], [2, u1, b], [0, u0, a], [2, u1, b], [3, u0, b]]) V3(q[m], n, u * hw, r); }
      for (const k of [-1, 1]) { const p = at(a, k), q = at(b, k), p1 = add(p, [0, -1.2 - raise, 0]), q1 = add(q, [0, -1.2 - raise, 0]), n = a.e.map(z => z * k); for (const [z, r] of [[p, a], [p1, a], [q1, b], [p, a], [q1, b], [q, b]]) V3(z, n, k * hw, r); } }
    return { verts: v, hw, kind, lanes };
  };
  const slab = (P, raise, kind) => { // a flat floor in any shape, by clipping ears
    const y = Math.max(...P.map(gh)) + .12 + raise, v = [], area = P.reduce((n, a, i) => { const b = P[(i + 1) % P.length]; return n + a[0] * b[2] - b[0] * a[2]; }, 0), Q = area < 0 ? P.slice().reverse() : P.slice(), ring = Q.slice(), X = (a, b, c) => (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]), put = (p, n, d = 0) => v.push([p[0], y - d, p[2], ...n, p[0], p[2], .3]);
    for (let guard = 0; ring.length > 2 && guard < 200; guard++) for (let i = 0; i < ring.length; i++) { const a = ring[(i + ring.length - 1) % ring.length], b = ring[i], c = ring[(i + 1) % ring.length]; if (X(a, b, c) <= 0 || ring.some(q => q !== a && q !== b && q !== c && X(a, b, q) >= 0 && X(b, c, q) >= 0 && X(c, a, q) >= 0)) continue; [a, b, c].forEach(q => put(q, [0, 1, 0])); ring.splice(i, 1); break; }
    Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], d = unit(sub(at3(b, 0), at3(a, 0))), n = [d[2], 0, -d[0]]; for (const [q, k] of [[a, 0], [a, 3], [b, 3], [a, 0], [b, 3], [b, 0]]) put(q, n, k); }); return { verts: v, hw: 1e3, kind };
  };
  const MAKE = {
    arch(P, v) {
      const [a, b] = P, up = Math.max(.01, v.th / 2), side = unit(cross([0, 1, 0], sub(at3(b, 0), at3(a, 0)))), f = k => { const h = 4 * k * (1 - k), q = lerp(a, b, k); return add(add(q, [0, 1, 0], h * v.arc + up), side, h * v.bend); }, parts = [], n = v.seg, pts = Array.from({ length: n + 1 }, (_, i) => f(i / n)); let run = 0;
      for (let i = 0; i < n; i++) { const d = unit(sub(pts[i + 1], pts[i])), e = i ? unit(sub(pts[i], pts[i - 1])) : d, g = i < n - 1 ? unit(sub(pts[i + 2], pts[i + 1])) : d, bend = Math.acos(clamp(Math.min(dot(d, e), dot(d, g)), -1, 1)), l = len(pts[i], pts[i + 1]); run += l; parts.push(bar(pts[i], pts[i + 1], v.w, v.th, ST[v.style], { at: Math.abs((i + .5) / n - .5) * 2, lum: i % 2 ? .94 : 1 }, v.twist * Math.PI / 180 * (i + .5) / n, v.fill ? Math.tan(bend / 2) * v.th + .01 : -Math.min(l * .3, .12 + Math.tan(bend / 2) * v.th))); }
      return { parts, focus: add(f(.5), [0, 1, 0], up), top: f(.5), side, text: `${n} segments · ${Math.round(run)} studs` };
    },
    lights(P, v) {
      const parts = [], bulbs = [], on = LIGHT.map((_, i) => i).filter(i => v.colors[i]), hue = i => on.length ? on[v.pattern === 'shuffle' ? Math.floor(Math.abs(Math.sin(i * 91.7) * 43758) % 1 * on.length) : i % on.length] : 3; let total = 0;
      const bulb = (q, size, at, i) => { const c = hue(i); parts.push({ ball: 1, p: q, s: [size, size * 1.15, size], m: 5 + c, lum: .35 + v.bright * .42, at }); bulbs.push({ p: q, range: v.range, power: v.bright * (v.mode === 'single' ? .16 : .034) * Math.sqrt(v.gap), c: LIGHT[c], at }); };
      P.forEach((q, i) => { if (!q.pole) return; const y = gh(q), k = i / P.length; parts.push(post(q, y - .4, q[1], .42, 1, { at: k, lum: .8, solid: false }), { p: [q[0], y + .2, q[2]], s: [1.3, .5, 1.3], m: 1, at: k }, { ball: 1, p: q, s: [.6, .6, .6], m: 3, at: k }); });
      if (v.mode === 'single') { P.forEach((q, i) => bulb(add(q, [0, .9, 0]), 1.7, i / P.length, i)); return { parts, bulbs, focus: at3(P[P.length - 1], gh(P[P.length - 1])), text: `${P.length} ${P.length > 1 ? 'lanterns' : 'lantern'}` }; }
      const N = P.length - 1; for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], l = len(a, b), f = k => add(lerp(a, b, k), [0, -1, 0], v.sag * 4 * k * (1 - k)), n = Math.max(4, Math.ceil(l / 1.3)), m = Math.max(1, Math.round(l / v.gap)); for (let k = 0; k < n; k++) parts.push(bar(f(k / n), f((k + 1) / n), .11, .11, 3, { at: (i + k / n) / N, solid: false }, 0, .04)); for (let k = 0; k < m; k++) { const u = (k + .5) / m, q = f(u); parts.push({ p: add(q, [0, -.18, 0]), s: [.22, .3, .22], m: 3, at: (i + u) / N }); bulb(add(q, [0, -.62, 0]), .66, (i + u) / N, total++); } }
      const c = lerp(P[0], P[1], .5); return { parts, bulbs, focus: at3(c, gh(c)), text: `${total} bulbs · ${N > 1 ? N + ' strings' : '1 string'}` };
    },
    paths(P, v) {
      const kind = PAVE.indexOf(v.style); if (v.mode === 'floor' && P.length > 2) { const c = P.reduce((n, q) => add(n, q, 1 / P.length), [0, 0, 0]), f = slab(P, v.raise, kind); return { strips: [f], keep: [{ line: [...P, P[0]], r: .2 }, ...P.map((q, i) => ({ line: [c, lerp(q, P[(i + 1) % P.length], .5)], r: 2.5 }))], focus: at3(c, f.verts[0][1]), text: `floor · ${P.length} corners` }; }
      const c = P[P.length - 1], n = P.slice(1).reduce((n, q, i) => n + len(P[i], q), 0); return { strips: [ribbon(P, v.w / 2, v.raise, kind)], keep: [{ line: P, r: v.w / 2 }], focus: at3(c, gh(c) + .1 + v.raise), text: `${P.length} points · ${Math.round(n)} studs` };
    },
    roads(P, v) {
      const line = curve(P, false, 10), hw = v.lanes * v.lane / 2, n = line.slice(1).reduce((n, q, i) => n + len(line[i], q), 0), parts = []; if (v.kerb) for (const k of [-1, 1]) { const e = line.map((q, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = unit(sub(at3(b, 0), at3(a, 0))), r = add(q, [-d[2], 0, d[0]], k * (hw + .3)); r[1] = gh(r) + .22; return r; }); for (let i = 1; i < e.length; i++) parts.push(bar(e[i - 1], e[i], .6, .55, 0, { at: i / e.length, lum: .62, solid: false }, 0, .1)); }
      const c = lerp(line[line.length >> 1], line[line.length >> 1], 0); return { strips: [ribbon(line, hw, .02, 3, v.lanes)], parts, keep: [{ line, r: hw + .6 }], focus: at3(c, gh(c) + .15), text: `${v.lanes} ${v.lanes > 1 ? 'lanes' : 'lane'} · ${Math.round(n)} studs` };
    },
    fence(P, v) {
      const parts = [], W = { m: 4, lum: .92, solid: false }, legs = P.slice(1).map((q, i) => len(at3(P[i], 0), at3(q, 0))), total = legs.reduce((a, b) => a + b, 0) || 1, big = legs.indexOf(Math.max(...legs)), base = q => v.sit ? gh(q) : P[0][1]; let run = 0, count = 0, focus = null;
      const stand = (q, at, tall) => { const y = base(q), h = v.h + (tall ? 2.2 : .5); parts.push(post(q, y - .5, y + h, tall ? .9 : .62, 4, { at, lum: .95 }), { p: [q[0], y + h + .12, q[2]], s: [tall ? 1.3 : .92, .26, tall ? 1.3 : .92], m: 4, at }); if (tall) parts.push({ ball: 1, p: [q[0], y + h + .75, q[2]], s: [1, 1, 1], m: 4, at }); count++; };
      legs.forEach((l, i) => { const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(l / v.gap)), door = v.gate && i === big ? n >> 1 : -1;
        for (let k = 0; k < n; k++) { const q = lerp(a, b, k / n), r = lerp(a, b, (k + 1) / n), at = (run + l * k / n) / total, tall = v.gate && i === big && (k === door || k === door + 1); if (k || !i || tall) stand(q, at, tall); else if (i) stand(q, at); if (k === door) { focus = lerp(q, r, .5); if (k === n - 1) stand(r, at, true); continue; }
          const y0 = base(q), y1 = base(r), w = l / n, rail = (y, th) => parts.push(bar(at3(q, y0 + y), at3(r, y1 + y), .22, th, 4, { ...W, at }));
          if (v.style === 'planks') { const m = Math.max(2, Math.round(v.h / 1.05)); for (let j = 0; j < m; j++) rail((j + .5) * v.h / m + .15, v.h / m - .16); } else { for (const y of v.style === 'rails' ? [.25, .58, .9] : [.28, .74]) rail(y * v.h, .36); if (v.style === 'pickets') { const m = Math.max(2, Math.round(w / .98)); for (let j = 0; j < m; j++) { const u = (j + .5) / m, c = lerp(q, r, u), y = mix(y0, y1, u); parts.push({ p: [c[0], y + v.h * .5 + .12, c[2]], s: [.46, v.h - .1, .2], q: bar(q, at3(r, q[1]), 1, 1, 0).q && quat(unit(sub(at3(r, 0), at3(q, 0))), [0, 1, 0], cross(unit(sub(at3(r, 0), at3(q, 0))), [0, 1, 0])), ...W, at }); } } } }
        run += l; }); stand(P[P.length - 1], 1); focus ||= P[P.length >> 1]; return { parts, focus: at3(focus, base(focus)), line: P, text: `${count} posts · ${Math.round(total)} studs` };
    },
    stairs(P, v) {
      const [a, b] = P, y0 = gh(a) > a[1] - .6 ? gh(a) : a[1], rise = b[1] - y0 > 1 ? b[1] - y0 : v.h, d = unit(sub(at3(b, 0), at3(a, 0))), side = [-d[2], 0, d[0]], run = Math.max(1, len(at3(a, 0), at3(b, 0))), n = v.n, m = ST[v.style], parts = [], q = quat(side.map(z => -z), [0, 1, 0], d);
      for (let i = 0; i < n; i++) { const c = lerp(a, b, (i + .5) / n), y = y0 + rise * (i + 1) / n, h = v.fill ? y - y0 + .5 : .55; parts.push({ p: [c[0], y - h / 2, c[2]], s: [v.w, h, run / n + .02], q, m, at: i / n, lum: i % 2 ? .95 : 1 }); }
      if (v.rail) for (const k of [-1, 1]) { const e = i => { const c = add(lerp(a, b, (i + .5) / n), side, k * (v.w / 2 - .3)); return at3(c, y0 + rise * (i + 1) / n); }, every = Math.max(1, Math.round(2.6 / (run / n))); for (let i = 0; i < n; i += every) { const c = e(i); parts.push(post(c, c[1], c[1] + 2.7, .24, 3, { at: i / n, lum: 1.6, solid: false })); } const s0 = add(e(0), [0, 2.75, 0]), s1 = add(e(n - 1), [0, 2.75, 0]); parts.push(bar(s0, s1, .42, .3, 2, { at: .95, solid: false }, 0, .6)); }
      return { parts, keep: [{ line: [a, b], r: v.w / 2 }], focus: at3(lerp(a, b, 1 - .5 / n), y0 + rise), text: `${n} steps · ${rise.toFixed(1).replace('.0', '')} studs up` };
    },
    terrain(P, v) {
      const pts = curve(P, true, 7).map(q => [q[0], q[2]]), c = P.reduce((n, q) => add(n, q, 1 / P.length), [0, 0, 0]); return { land: [{ pts, h: v.h, soft: Math.max(2.5, v.h * 1.9), inset: v.inset, remove: v.mode === 'remove', grass: v.style === 'grass', daisies: v.daisies && v.style === 'grass' }], focus: c, text: v.mode === 'remove' ? 'clearing this land' : `${v.style} · ${P.length} points` };
    }
  };

  /* ---------- the one being drawn, and everything built so far ---------- */
  let tool = 'arch', pts = [], over = null, id = 1, busy = null, live = null, browse = false, settings = false, find = '', full = false, helpOn = false, favs = ['arch', 'lights', 'paths', 'roads', 'fence'], done = 0, shut = {};
  const O = { theme: 'dark', brandOff: false, hop: true, keep: true }; try { Object.assign(O, JSON.parse(localStorage.getItem('op-hop') || '{}').o); shut = O.keep ? JSON.parse(localStorage.getItem('op-hop') || '{}').shut || {} : {}; } catch (e) {} const save = () => { try { localStorage.setItem('op-hop', JSON.stringify({ o: O, shut })); } catch (e) {} };
  const v = () => V[tool], need = () => tool === 'lights' && v().mode === 'single' ? 1 : tool === 'paths' && v().mode === 'floor' ? 3 : TOOLS[tool].min, ready = () => pts.length >= need(), ground = q => { if (q.g) q[1] = gh(q) + (q.pole ? 9 : 0); return q; };
  const point = (x, y, z, more) => Object.assign([x, y, z], more), copy = q => Object.assign([...q], q);
  const same = v => JSON.parse(JSON.stringify(v));
  /* land may have moved under things that sit on it, so everything is made again from its points */
  const remake = () => { L.dirty(true); for (const it of L.items) if (it.tool && it.tool !== 'terrain') { it.pts.forEach(ground); Object.assign(it, MAKE[it.tool](it.pts, it.v)); } L.dirty(false, true); };
  const draft = () => { // the live preview
    const P = [...pts]; if (over && P.length && P.length < need()) P.push(over); const enough = P.length >= need(), land = tool === 'terrain'; P.forEach(ground); live = enough ? MAKE[tool](P, v()) : null; const had = L.ghost && L.ghost.land; L.ghost = live && { ...live, id: 0 }; L.dirty(land && live || had); L.lines = [];
    if (pts.length && (!live || TOOLS[tool].closed || tool === 'roads')) { const l = pts.map(q => add(q, [0, .25, 0])); if (over && pts.length < TOOLS[tool].max && !drag) l.push(add(over, [0, .25, 0])); if (TOOLS[tool].closed && l.length > 2) l.push(l[0]); const o = []; l.forEach((q, i) => { if (!i) return o.push(q); const a = l[i - 1], n = Math.max(1, Math.ceil(len(a, q) / 1.5)); for (let k = 1; k <= n; k++) { const c = lerp(a, q, k / n); c[1] = Math.max(c[1], gh(c) + .25); o.push(c); } }); L.lines = [o]; }
    chip.textContent = live ? live.text : ''; chip.classList.toggle('on', !!live); $('.go', panel)?.toggleAttribute('disabled', !ready() || !!busy); say(); place();
  };
  const say = () => { const e = $('.say2', panel); if (!e) return; e.textContent = done > L.t ? 'built. ctrl z undoes it' : busy ? 'hopping over' : !pts.length ? TOOLS[tool].a : !ready() ? TOOLS[tool].b : TOOLS[tool].max === 2 ? (touch ? 'drag the spheres to shape it' : 'drag the spheres. shift lifts, ctrl sticks to surfaces') : TOOLS[tool].b; if (touch) e.textContent = e.textContent.replace('click', 'tap').replace('ctrl z undoes it', 'undo takes it back'); };
  const put = (it, born) => { const o = { ...it, id: id++, born, die: 1e9 }; L.items.push(o); return o; };
  const build = now => {
    if (!ready() || (busy && !now)) return; const P = pts.map(copy), val = same(v()), name = tool, made = MAKE[name](P, val), f = made.focus, quick = now || still || !O.hop;
    const land = () => { busy = null; L.ghost = null; pts = []; over = null; put({ tool: name, pts: P, v: val, ...made }, quick && (still || now) ? -1 : L.t); name === 'terrain' ? remake() : L.dirty(false, true); done = L.t + 2.6; if (!now) { L.ring(at3(f, Math.max(f[1], gh(f))), 7); L.burst(add(f, [0, .6, 0]), 46, 10); pops(made.parts?.length || 9); } draft(); };
    if (quick) { if (!now || still) hopper.p = [...f]; return land(); }
    busy = 1; draft(); const a = hopper.p.slice(), n = clamp(Math.round(len(a, f) / 15), 2, 4), steps = []; for (let i = 1; i <= n; i++) { const q = lerp(a, f, i / n), last = i === n; if (!last) q[1] = gh(q); const x = L.screen(f)[0] - L.screen(a)[0]; steps.push({ p: q, high: last ? 5.5 + Math.max(0, f[1] - a[1]) * .35 : 4.4, secs: last ? .44 : .34, face: clamp(x / 200, -1, 1), spin: last ? (x < 0 ? -1 : 1) : 0, then: last ? land : null }); } hopper.go(steps);
  };
  const pops = n => { for (let i = 0; i < Math.min(9, n); i++) setTimeout(() => H.on && sound.tick(), i * 70 + 60); };
  const undo = () => { if (pts.length) { pts = []; over = null; return draft(); } const it = L.items.filter(i => i.tool && i.die > L.t).pop(); if (!it) return; it.die = still ? L.t - 1 : L.t; it.land ? remake() : L.dirty(false, true); sound.click(); done = 0; const f = hopper.p; if (hopper.mode === 'rest' && f[1] > gh(f) + .5) hopper.go([{ p: at3(f, gh(f)), high: 1, secs: .4 }]); draft(); };
  const clear = instant => { L.items.forEach(i => { if (i.tool) i.die = instant || still ? -1 : L.t; }); L.items = L.items.filter(i => i.die > 0); pts = []; over = null; busy = null; hopper.plan = []; remake(); draft(); };

  /* ---------- the panel ---------- */
  const DAISY = `<svg viewBox="-13 -13 26 26" aria-hidden="true">${[0, 30].map((o, k) => `<g class="r${k}">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cy="-7" rx="2" ry="5" transform="rotate(${a + o})"/>`).join('')}</g>`).join('')}<circle r="3.4"/></svg>`;
  const ico = (d, n = 20) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const pct = (r, x) => clamp((x - r.min) / (r.max - r.min)) * 100, show = (r, x) => String(+(+x).toFixed(r.step < .1 ? 2 : r.step < 1 ? 1 : 0));
  const rowOf = (r, x) => r.slide ? `<div class="r"><label for="n-${r.key}">${r.label}</label><input type="range" aria-label="${r.label}" data-k="${r.key}" min="${r.min}" max="${r.max}" step="${r.step}" value="${x}" style="--p:${pct(r, x)}%"><input class="num" id="n-${r.key}" data-n="${r.key}" inputmode="decimal" value="${show(r, x)}"></div>`
    : r.flip ? `<button class="r tg" role="switch" aria-checked="${!!x}" data-t="${r.key}"><span>${r.label}</span><i>${DAISY}</i></button>`
    : r.chips ? `<div class="r"><span>${r.label}</span><div class="ch">${LIGHT.map((c, i) => `<button aria-label="${['warm', 'cool', 'purple', 'white'][i]} bulbs" aria-pressed="${!!x[i]}" data-c="${i}" style="--c:rgb(${c.map(z => Math.round(z * 255))})"></button>`).join('')}</div></div>`
    : `<div class="r"><span>${r.label}</span><button class="pk" data-p="${r.key}">${r.act || x}</button></div>`;
  const segOf = (name, list, x) => `<div class="sg" role="group">${list.map(o => `<button data-s="${name}" data-v="${o}" aria-pressed="${o === x}">${o}</button>`).join('')}</div>`;
  const fav = () => favs.includes(tool), tabs = () => [...favs.map(f => [f, TOOLS[f].d, !browse && f === tool]), browse || fav() ? ['all', GRID, browse] : [tool, TOOLS[tool].d, true, 1]];
  const paint = () => {
    const T = TOOLS[tool], tb = tabs(), on = tb.findIndex(b => b[2]); panel.className = `${O.theme === 'light' ? 'light ' : ''}${O.brandOff ? 'plain ' : ''}${panel.classList.contains('away') ? 'away ' : ''}${panel.classList.contains('low') ? 'low' : ''}`; const was = $('.list', panel)?.scrollTop || 0;
    $('.tabs', panel).innerHTML = tb.map(([n, d, a, more]) => `<button data-tab="${more ? 'all' : n}" ${more || n === 'all' ? '' : 'data-fav'} aria-pressed="${a}">${ico(d)}<span>${n}</span></button>`).join(''); $('.perch', panel).style.left = `calc(${(on + .5) / tb.length * 100}% - 29px)`;
    const hits = IDS.filter(n => n.includes(find)); $('.body', panel).innerHTML = settings ? `<div class="top"><button class="pk" data-a="settings">‹ back</button><b>settings</b></div><div class="list"><div class="r"><span>theme</span>${segOf('theme', ['dark', 'light'], O.theme)}</div>${rowOf(t('brandOff', 'disable brand aesthetic'), O.brandOff)}${rowOf(t('hop', 'hop animation'), O.hop)}${rowOf(t('keep', 'remember closed groups'), O.keep)}</div>`
      : browse ? `<label class="find">${ico('M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5L20 20', 16)}<input aria-label="find a tool" placeholder="find a tool" value="${find}"></label><div class="list all">${['build', 'ground', 'decor'].map(g => { const l = hits.filter(n => TOOLS[n].g === g); return l.length ? `<small>${g}</small><div class="two">${l.map(n => `<div class="tl" data-on="${n === tool}"><button data-tab="${n}">${ico(TOOLS[n].d, 18)}${n}</button><button class="mk" data-m="${n}" aria-pressed="${favs.includes(n)}" aria-label="${favs.includes(n) ? `take ${n} off the top row` : `put ${n} on the top row`}">${DAISY}</button></div>`).join('')}</div>` : ''; }).join('') || '<p>no tool by that name.</p>'}</div><p class="note">${full ? 'the top row is full. press a daisy to free a spot.' : `${favs.length} of 5 spots on top used`}</p>`
      : `<div class="top"><i class="pulse"></i><span class="say2" role="status"></span><button class="q" data-a="help" aria-label="help" aria-expanded="${helpOn}">?</button></div>${helpOn ? `<dl>${HELP.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : ''}${T.seg ? segOf(T.seg[0], T.seg[1], v()[T.seg[0]]) : ''}<div class="list">${Object.entries(T.groups).map(([g, rows]) => `<section data-open="${!shut[tool + g]}"><button class="gp" data-g="${g}" aria-expanded="${!shut[tool + g]}">${g}${ico('M6 9l6 6 6-6', 14)}</button><div><div>${rows.map(r => rowOf(r, v()[r.key])).join('')}</div></div></section>`).join('')}</div><button class="go" data-a="build">build</button><button class="tuck" data-a="tuck">${ico('M12 7l-5 5 5 5M18 7l-5 5 5 5', 14)}tuck away<kbd>\\</kbd></button>`;
    const l = $('.list', panel); if (l) l.scrollTop = was; say(); $('.go', panel)?.toggleAttribute('disabled', !ready() || !!busy);
  };
  const setTool = n => { const hop = n !== tool || browse; if (n !== tool) { tool = n; pts = []; over = null; if (!phone()) shut[tool + 'options'] ??= innerHeight < 860; } browse = settings = false; find = ''; if (hop) leap(); paint(); draft(); };
  const leap = () => { if (O.hop && !still) mini.go([{ p: [0, 0, 0], high: 1, secs: .42, face: .6 }]); $('.perch', panel).classList.remove('up'); if (O.hop && !still) { void panel.offsetWidth; $('.perch', panel).classList.add('up'); } };
  const setV = (key, x, from) => { const T = TOOLS[tool], r = Object.values(T.groups).flat().find(r => r.key === key); v()[key] = x; if (r?.slide) { const a = $(`[data-k="${key}"]`, panel), n = $(`[data-n="${key}"]`, panel); if (a && from !== a) a.value = x; if (a) a.style.setProperty('--p', pct(r, x) + '%'); if (n && from !== n) n.value = show(r, x); } draft(); };
  let ticked = 0;
  panel.addEventListener('input', e => { const d = e.target.dataset; if (d.k) { setV(d.k, +e.target.value, e.target); if (L.t - ticked > .05) { ticked = L.t; sound.tick(); } } else if (d.n) { const x = parseFloat(e.target.value), r = Object.values(TOOLS[tool].groups).flat().find(r => r.key === d.n); if (isFinite(x)) setV(d.n, clamp(x, r.min, r.max), e.target); } else if (e.target.closest('.find')) { find = e.target.value.toLowerCase(); const at = e.target.selectionStart; paint(); const i = $('.find input', panel); i.focus(); i.setSelectionRange(at, at); } });
  panel.addEventListener('focusout', e => { const k = e.target.dataset?.n; if (k) setV(k, v()[k]); });
  panel.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.closest('.find')) { const n = IDS.find(n => n.includes(find)); if (n) setTool(n); } else if (e.target.dataset.n) e.target.blur(); });
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (moved) { moved = false; return; } if (!d.k) sound.click();
    if (d.tab) { if (d.tab === 'all') { browse = !browse; settings = false; full = false; leap(); paint(); } else setTool(d.tab); }
    else if (d.m) { if (favs.includes(d.m)) { favs = favs.filter(f => f !== d.m); full = false; } else if (favs.length >= 5) full = true; else favs.push(d.m), full = false; paint(); }
    else if (d.t) { const x = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', x); if (settings) { O[d.t] = x; save(); if (d.t === 'brandOff') panel.classList.toggle('plain', x); } else setV(d.t, x); }
    else if (d.s) { if (d.s === 'theme') { O.theme = d.v; save(); } else { v()[d.s] = d.v; pts = pts.slice(0, d.v === 'single' ? 1 : 99); } paint(); draft(); }
    else if (d.c) { v().colors[d.c] = +!v().colors[d.c]; b.setAttribute('aria-pressed', !!v().colors[d.c]); draft(); }
    else if (d.p === 'from') { const f = L.items.filter(i => i.tool === 'fence').pop(); if (f && f.pts.length > 2) { pts = f.pts.map(copy); draft(); } else $('.say2', panel).textContent = 'build a fence with a corner first'; }
    else if (d.p) { const r = Object.values(TOOLS[tool].groups).flat().find(r => r.key === d.p), x = r.options[(r.options.indexOf(v()[d.p]) + 1) % r.options.length]; v()[d.p] = x; if (d.p === 'preset') Object.assign(v(), PRESET[x]); paint(); draft(); }
    else if (d.g) { const k = tool + d.g; shut[k] = !shut[k]; if (O.keep) save(); b.setAttribute('aria-expanded', !shut[k]); b.parentElement.dataset.open = !shut[k]; }
    else if (d.a === 'build') { burst(b, e); build(); } else if (d.a === 'help') { helpOn = !helpOn; paint(); } else if (d.a === 'settings') { settings = !settings; browse = false; paint(); } else if (d.a === 'tuck') tuck(true);
  });
  const burst = (b, e) => { if (still) return; const r = b.getBoundingClientRect(), x = e && e.detail ? e.clientX - r.left : r.width / 2, y = e && e.detail ? e.clientY - r.top : r.height / 2, f = document.createElement('span'); f.className = 'fx'; f.style.cssText = `left:${x}px;top:${y}px`; f.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="--r:${Math.round(i * 25.7 + i % 2 * 9)}deg;--d:${34 + i * 37 % 22}px"></i>`).join(''); b.append(f); setTimeout(() => f.remove(), 900); };
  const tuck = x => { panel.classList.toggle('away', x); $('#peek').classList.toggle('on', x); frame(); sound.click(); }; $('#peek').onclick = () => tuck(false);
  // drag a favourite along the row to put it somewhere else
  let moved = false, grab = null; const row = $('.tabs', panel); row.addEventListener('pointerdown', e => { const b = e.target.closest('[data-fav]'); moved = false; grab = b && { n: b.dataset.tab, x: e.clientX }; });
  addEventListener('pointermove', e => { if (!grab || (!moved && Math.abs(e.clientX - grab.x) < 9)) return; moved = true; const r = row.getBoundingClientRect(), i = clamp(Math.floor((e.clientX - r.left) / r.width * (favs.length + 1)), 0, favs.length - 1); if (favs[i] !== grab.n) { favs = favs.filter(f => f !== grab.n); favs.splice(i, 0, grab.n); paint(); } }); addEventListener('pointerup', () => { if (grab && moved) setTimeout(() => { moved = false; }); grab = null; });

  /* ---------- the spheres ---------- */
  let drag = null; const pool = [];
  const place = () => {
    const T = TOOLS[tool], list = []; if (!busy) { pts.forEach((q, i) => list.push([i === 0 ? 'start' : i === pts.length - 1 && !T.closed ? 'end' : 'mid', q, i])); if (T.max > 2) for (let i = 1; i < pts.length + (T.closed && pts.length > 2 ? 1 : 0); i++) if (pts.length < T.max) { const c = lerp(pts[i - 1], pts[i % pts.length], .5); if (pts[i - 1].g) c[1] = Math.max(c[1], gh(c)); list.push(['add', c, i]); } if (tool === 'arch' && live && pts.length === 2) list.push(['bend', add(live.top, [0, 1, 0], 2.4), 0]); }
    while (pool.length < list.length) { const b = document.createElement('button'); b.innerHTML = '<i></i><span></span>'; dots.append(b); pool.push(b); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture(e.pointerId); grip(b, e); }); b.addEventListener('contextmenu', e => { e.preventDefault(); if (/start|mid|end/.test(b.kind) && pts.length > 1) { pts.splice(b.i, 1); draft(); } });
      b.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return; e.preventDefault(); if (b.kind === 'bend') { v().arc = clamp(v().arc + k[1], -20, 40); return setV('bend', clamp(v().bend + k[0], -20, 20)); } if (b.kind === 'add') { pts.splice(b.i, 0, copy(b.q)); pts[b.i].g = true; return draft(); } const q = pts[b.i]; e.shiftKey ? (q[1] += k[1], q.g = false) : (q[0] += k[0], q[2] -= k[1]); draft(); }); }
    pool.forEach((b, i) => { const l = list[i]; b.hidden = !l; if (!l) return; if (b.kind !== l[0]) { b.kind = l[0]; b.className = l[0]; $('span', b).textContent = l[0]; } b.setAttribute('aria-label', l[0] === 'add' ? 'add a point here' : l[0] + ' handle'); b.q = l[1]; b.i = l[2]; });
  };
  const track = () => pool.forEach(b => { if (b.hidden) return; const s = L.screen(b.q); b.style.transform = `translate(${s[0]}px,${s[1]}px)`; b.style.visibility = s[2] > 1 ? '' : 'hidden'; });
  const grip = (b, e) => { stopTour(); if (busy) return; if (b.kind === 'add') { const q = copy(b.q); q.g = pts[b.i - 1].g; q.pole = pts[b.i - 1].pole; pts.splice(b.i, 0, q); drag = { kind: 'mid', i: b.i, el: b }; draft(); } else drag = { kind: b.kind, i: b.i, el: b }; drag.y = e.clientY; drag.x = e.clientX; const s = L.screen(b.q); drag.dx = s[0] - e.clientX; drag.dy = s[1] - e.clientY; dots.classList.add('held'); };
  const snap = q => { if (v().snap) { q[0] = Math.round(q[0]); q[2] = Math.round(q[2]); } return q; };
  const land = (h, free) => { const q = point(...h.p, { g: !h.part }); snap(q); if (h.part && h.part.s[1] > .5 && !free) { const top = h.part.p[1] + h.part.s[1] / 2; if (!h.part.q) q[1] = top; } if (tool === 'lights') { if (q.g) q.pole = true; else q[1] += .2; } return ground(q); };
  const sticks = e => e.ctrlKey || e.metaKey || tool === 'lights' || tool === 'stairs' || (tool === 'arch' && v().sit);
  addEventListener('pointermove', e => {
    if (!drag || !H.on) return; const x = e.clientX + drag.dx, y = e.clientY + drag.dy, r = L.ray(x, y);
    if (drag.kind === 'bend') { const m = lerp(pts[0], pts[1], .5), n = [L.view.f[0], 0, L.view.f[2]], k = dot(sub(m, r.o), n) / dot(r.d, n), q = add(r.o, r.d, k), across = dot(sub(q, m), live.side), square = Math.abs(dot(live.side, L.view.r)); v().arc = clamp(Math.round((q[1] - m[1] - 2.4 - v().th / 2) * 2) / 2, -20, 40); if (square > .35) v().bend = clamp(Math.round(across * 2) / 2, -20, 20); setV('arc', v().arc); return setV('bend', v().bend); }
    const q = pts[drag.i]; if (!q) return; if (e.shiftKey) { q[1] -= (e.clientY - drag.y) * L.screen(q)[2] * L.view.ty * 2 / innerHeight; q[1] = Math.max(q[1], gh(q)); q.g = false; drag.y = e.clientY; const s = L.screen(q); drag.dx = s[0] - e.clientX; drag.dy = s[1] - e.clientY; return draft(); } drag.y = e.clientY;
    const h = L.hit(q.pole ? L.ray(e.clientX, e.clientY + (L.screen(at3(q, gh(q)))[1] - L.screen(q)[1]) + drag.dy) : r, !sticks(e)); if (h) { pts[drag.i] = land(h); draft(); }
  });
  addEventListener('pointerup', () => { if (drag) { drag = null; dots.classList.remove('held'); draft(); } }); addEventListener('pointercancel', () => { drag = null; dots.classList.remove('held'); });

  /* ---------- the lot: click to place, drag to look round, scroll or pinch to zoom ---------- */
  const fingers = new Map(); let spun = 0, pinch = 0; const C = L.cam;
  cv.addEventListener('pointerdown', e => { stopTour(); cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) spun = 0; pinch = 0; cv.focus({ preventScroll: true }); });
  cv.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) { if (e.pointerType === 'mouse' && !tour) { hover(e); } return; } const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; spun += Math.hypot(dx, dy);
    if (fingers.size > 1) { spun += 9; const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) C.dist = clamp(C.dist * pinch / d, 16, 110); pinch = d; pan(dx / 2, dy / 2); } else if (spun > 6) { if (e.buttons & 6 || e.shiftKey) pan(dx, dy); else { C.yaw -= dx * .0052; C.pitch = clamp(C.pitch + dy * .0042, .04, 1.45); } cv.classList.add('spin'); }
  });
  const pan = (dx, dy) => { const k = C.dist * L.view.ty * 2 / innerHeight, f = unit([L.view.f[0], 0, L.view.f[2]]); C.at = add(add(C.at, L.view.r, -dx * k), f, dy * k * 1.4).map((q, i) => i === 1 ? C.at[1] : clamp(q, -45, 45)); };
  const up = e => { if (!fingers.delete(e.pointerId)) return; cv.classList.remove('spin'); if (e.type === 'pointerup' && spun < 7 && !fingers.size && e.button === 0) tap(e.clientX, e.clientY, e); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); stopTour(); C.dist = clamp(C.dist * Math.exp(clamp(e.deltaY, -120, 120) * .0012), 16, 110); }, { passive: false }); cv.addEventListener('pointerleave', () => { L.cursor = null; if (over) { over = null; draft(); } });
  const hover = e => { const h = L.hit(L.ray(e.clientX, e.clientY), !sticks(e)); L.cursor = h ? h.p : null; const near = pts.length && pts.length < (TOOLS[tool].max === 2 ? 2 : TOOLS[tool].max); if (near || over) { over = h && near ? land(h) : null; draft(); } };
  const tap = (x, y, e = {}) => {
    if (busy) return; const b = L.screen(add(hopper.p, [0, 2.2, 0])); if (Math.hypot(b[0] - x, b[1] - y) < 2.4 / b[2] / L.view.ty * innerHeight / 2 && hopper.mode === 'rest') { hopper.awake = 1.6; sound.hop(true); return hopper.go([{ p: hopper.p.slice(), high: 6, secs: .7, spin: Math.random() < .5 ? 1 : -1 }]); }
    const h = L.hit(L.ray(x, y), !sticks(e)); if (!h) return; const q = land(h), T = TOOLS[tool]; if (pts.length >= T.max) pts = []; const l = pts[pts.length - 1]; if (l && Math.hypot(l[0] - q[0], l[2] - q[2]) < .7) return; pts.push(q); over = null; done = 0; L.ring(add(h.p, [0, .05, 0]), 2.2); sound.tick(); draft();
  };
  addEventListener('keydown', e => {
    if (!H.on || $('dialog[open]')) return; const typing = e.target.matches?.('input:not([type=range])'); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); stopTour(); undo(); } else if (typing) return; else if (e.key === '\\') { e.preventDefault(); tuck(!panel.classList.contains('away')); } else if (e.key === 'Escape') { if (tour) stopTour(); else if (pts.length) { pts = []; over = null; draft(); } } else if (e.key === 'Enter' && e.target === cv) { stopTour(); build(); }
    else if (e.target === cv && /^Arrow/.test(e.key)) { e.preventDefault(); C.yaw += e.key === 'ArrowLeft' ? .12 : e.key === 'ArrowRight' ? -.12 : 0; C.pitch = clamp(C.pitch + (e.key === 'ArrowUp' ? .07 : e.key === 'ArrowDown' ? -.07 : 0), .04, 1.45); }
  });
  $('#hop-undo').onclick = () => { stopTour(); undo(); }; $('#hop-clear').onclick = () => { stopTour(); clear(); sound.click(); }; $('#hop-watch').onclick = () => { if (tour) stopTour(); else start(); };

  /* ---------- left alone, it builds a garden to show what everything does ---------- */
  let tour = null, naps = []; const nap = secs => new Promise((go, no) => naps.push({ at: L.t + secs, go, no })), STOP = {};
  const during = async (secs, f) => { const t0 = L.t; for (;;) { const k = clamp((L.t - t0) / secs); f(smooth(k)); if (k >= 1) return; await nap(.001); } };
  let hx = 0, hy = 0; const handTo = async (x, y, secs = .55) => { const a = hx, b = hy; await during(secs, k => { hx = mix(a, x, k); hy = mix(b, y, k) - Math.sin(k * Math.PI) * 14; hand.style.transform = `translate(${hx}px,${hy}px)`; }); }, press = async () => { hand.classList.add('down'); await nap(.10); hand.classList.remove('down'); };
  const onto = async (el, secs) => { if (!el || panel.classList.contains('away') || !el.offsetParent) return false; const l = el.closest('.list'); if (l) { const a = el.getBoundingClientRect(), b = l.getBoundingClientRect(); if (a.bottom > b.bottom) l.scrollTop += a.bottom - b.bottom + 8; if (a.top < b.top) l.scrollTop -= b.top - a.top + 8; } const r = el.getBoundingClientRect(); await handTo(r.left + r.width / 2, r.top + r.height / 2, secs); await press(); return true; };
  const pickUp = async n => { if (n === tool && !browse) return; if (!favs.includes(n)) { await onto($('[data-tab=all]', panel)); browse = true; leap(); paint(); await nap(.45); await onto($(`.tl [data-tab=${n}]`, panel)); } else await onto($(`[data-tab=${n}]`, panel)); setTool(n); await nap(.25); };
  const tapAt = async (x, z, y) => { const s = L.screen([x, y ?? L.height(x, z), z]); await handTo(s[0], s[1], pts.length ? .34 : .6); await press(); const q = point(x, y ?? 0, z, y == null ? { g: true } : {}); if (tool === 'lights' && q.g) q.pole = true; ground(q); L.ring(add(q.pole ? at3(q, gh(q)) : q, [0, .05, 0]), 2.2); pts.push(q); sound.tick(); draft(); };
  const slideTo = async (key, x, secs = .7) => { const el = $(`[data-k="${key}"]`, panel), a = v()[key], r = Object.values(TOOLS[tool].groups).flat().find(r => r.key === key); if (await onto(el, .4)) { const b = el.getBoundingClientRect(); await during(secs, k => { const n = Math.round(mix(a, x, k) / r.step) * r.step; hx = b.left + 8 + (b.width - 16) * pct(r, n) / 100; hy = b.top + b.height / 2; hand.style.transform = `translate(${hx}px,${hy}px)`; if (n !== v()[key]) setV(key, n); }); } else setV(key, x); };
  const go = async () => { await onto($('.go', panel), .5); burst($('.go', panel)); build(); while (busy) await nap(.05); await nap(.75); };
  const turnTo = (yaw, pitch, dist, at) => { C.lazy = 1.5; Object.assign(C, { yaw, pitch, dist: dist * (phone() ? 1.22 : 1), at: phone() ? [at[0], at[1] - 4, at[2]] : at }); };
  /* the same garden, as data: tool, settings, points */
  const LAWN = [[-31, 13], [-14, 19], [6, 17], [27, 15], [34, -4], [27, -27], [4, -33], [-20, -31], [-35, -12]], HILL = [[12, -11], [25, -7], [30, -19], [19, -29], [5, -25]];
  const PLAN = [['arch', { seg: 28, arc: 9 }, [[-7, 0, 8], [7, 0, 8]]], ['terrain', { h: 1.4 }, LAWN], ['paths', { w: 6.5 }, [[1, 25], [0, 12], [0, -3], [-4, -14], [-15, -21]]], ['terrain', { h: 8 }, HILL], ['stairs', { n: 13, w: 5 }, [[4.5, -9], [15.5, -17.5]]], ['fence', { gate: true }, [[-29, -2], [-27, 13], [25, 13.5], [30, 0]]], ['roads', { lanes: 2 }, [[-62, 31], [-24, 25.5], [16, 27], [62, 20]]], ['lights', { bright: 5 }, [[-24, 6], [-7, 0, 8.2], [7, 0, 8.2], [21, 5]]]];
  const stock = () => { L.items = []; for (const x of [-7, 7]) put({ parts: [{ p: [x, 3.7, 0], s: [3.4, 8.6, 3.4], m: 1, lum: 1.25 }, { p: [x, .3, 0], s: [4.4, 1.2, 4.4], m: 1, lum: 1.5 }] }, -1); };
  const start = async () => {
    stopTour(true); const me = tour = {}; $('#hop-watch').textContent = 'stop the tour'; page.classList.add('touring'); IDS.forEach(n => { V[n] = fresh(n); }); favs = ['arch', 'lights', 'paths', 'roads', 'fence']; browse = settings = false; clear(true); stock(); hopper.p = [12, 0, 9]; hopper.mode = 'rest'; setTool('arch'); home(); C.lazy = 2; hx = innerWidth * .62; hy = innerHeight * .72; hand.classList.add('on');
    try {
      await nap(1.0); await tapAt(-7, 0, 8); await tapAt(7, 0, 8); await nap(.3); const b = pool.find(b => b.kind === 'bend' && !b.hidden); if (b) { const s = L.screen(b.q); await handTo(s[0], s[1], .5); hand.classList.add('down'); const a0 = v().arc; await during(.8, k => { setV('arc', Math.round(mix(a0, 13, Math.sin(k * 2.4)) * 2) / 2); const q = pool.find(b => b.kind === 'bend').q, s = L.screen(q); hx = s[0]; hy = s[1]; hand.style.transform = `translate(${hx}px,${hy}px)`; }); hand.classList.remove('down'); v().arc = Math.round(v().arc); } await slideTo('seg', 28); await go();
      await pickUp('terrain'); turnTo(.34, .42, 74, [0, 2, -4]); for (const [x, z] of LAWN) await tapAt(x, z); await slideTo('h', 1.5, .4); await go();
      await pickUp('paths'); for (const [x, z] of PLAN[2][2]) await tapAt(x, z); await slideTo('w', 6.5, .4); await go();
      await pickUp('terrain'); for (const [x, z] of HILL) await tapAt(x, z); await slideTo('h', 8); await go();
      turnTo(.10, .36, 60, [4, 3, -6]); await pickUp('stairs'); await tapAt(4.5, -9); await tapAt(15.5, -17.5, gh([15.5, 0, -17.5]) + .1); await slideTo('n', 14, .5); await go();
      turnTo(.36, .34, 68, [0, 3, 0]); await pickUp('fence'); for (const [x, z] of PLAN[5][2]) await tapAt(x, z); await onto($('[data-t=gate]', panel)); setV('gate', true); $('[data-t=gate]', panel)?.setAttribute('aria-checked', true); await go();
      turnTo(.30, .40, 84, [0, 2, 4]); await pickUp('roads'); for (const [x, z] of PLAN[6][2]) await tapAt(x, z); await go();
      turnTo(.44, .25, 66, [0, 7, 0]); await pickUp('lights'); for (const [x, z, y] of PLAN[7][2]) await tapAt(x, z, y); await slideTo('sag', 2.4, .5); await go();
      hand.classList.remove('on'); C.lazy = .7; turnTo(.60, .22, 66, [0, 7, 0]); C.lazy = .7; await nap(3); if (tour === me) end();
    } catch (e) { if (e !== STOP) throw e; }
  };
  const end = () => { tour = null; naps.splice(0).forEach(n => n.no(STOP)); hand.classList.remove('on', 'down'); page.classList.remove('touring'); $('#hop-watch').textContent = 'watch it build'; C.lazy = 9; };
  const stopTour = quiet => { if (!tour) return; end(); if (!quiet) { if (busy) { hopper.plan = []; busy = null; } pts = []; over = null; draft(); } };
  const all = () => { stock(); for (const [n, val, P] of PLAN) { tool = n; V[n] = Object.assign(fresh(n), val); pts = P.map(([x, z, y]) => { const q = point(x, y ?? 0, z, y == null ? { g: true } : {}); if (n === 'lights' && q.g) q.pole = true; return ground(q); }); if (n === 'stairs') { pts[1].g = false; pts[1][1] = gh(pts[1]) + .1; } build(true); } IDS.forEach(n => { V[n] = fresh(n); }); hopper.p = [0, 0, 13]; hopper.p[1] = gh(hopper.p) + .2; };

  /* ---------- on with the show ---------- */
  hopper.land = s => { sound.hop(s.high > 5); if (!still) { L.ring(add(s.p, [0, .05, 0]), 3); L.burst(add(s.p, [0, .3, 0]), 7, 4); } };
  const home = () => Object.assign(C, phone() ? { yaw: .36, pitch: .36, dist: 74, at: [0, 2.5, 0] } : { yaw: .40, pitch: .27, dist: 60, at: [0, 7.5, 0] });
  // the panel covers part of the lot, so the middle of the picture moves over
  const frame = () => { const r = panel.getBoundingClientRect(), hid = panel.classList.contains('away'); if (phone()) { C.ox = 0; C.oy = hid ? 0 : clamp((innerHeight - $('.hop-body', panel).getBoundingClientRect().top) / innerHeight, 0, .6) * .92; } else { C.ox = hid ? 0 : (r.width + 40) / innerWidth; C.oy = 0; } };
  let last = 0, visited = false, idle = 0;
  H.step = (dt, dry, raw = dt) => {
    for (let i = naps.length; i--;) if (naps[i].at <= L.t) naps.splice(i, 1)[0].go(); hopper.step(dt); mini.step(dt); hopper.draw(); mini.draw(); if (!dry) L.paintBunny(hopper.cv);
    Object.assign(L.bun, { p: add(hopper.p, [0, 1, 0], hopper.lift), on: 1, lift: hopper.lift }); L.song = M.k || 0; L.bass = M.bass || 0; const lit = L.items.some(i => i.bulbs && i.die > L.t) ? 1 : 0; L.night += (lit - L.night) * (still ? 1 : Math.min(1, dt * 1.1)); if (done && done < L.t) { done = 0; say(); }
    if (tour === null && !still && !drag && !fingers.size && idle++ > 0 && page.matches('.touring')) C.yaw += dt * .02; L.frame(dt, raw, dry); track();
  };
  const loop = now => { if (!H.on) return; requestAnimationFrame(loop); if (OP.pageHidden || document.hidden) return; const raw = Math.min(.25, (now - last) / 1000); last = now; H.step(Math.min(raw, 1 / 20), false, raw); };
  H.show = on => {
    if (on === H.on) return; H.on = on; if (!on) { stopTour(); return; } L.resize(); frame(); last = performance.now(); if (!visited) { visited = true; home(); C.now = null; if (still) { L.calm = true; all(); setTool('arch'); } else { stock(); hopper.p = [12, 0, 9]; L.dirty(true); paint(); draft(); setTimeout(() => { if (H.on && !tour && !pts.length && L.items.length < 3 && !H.touched) start(); }, 1500); } } paint(); draft(); requestAnimationFrame(loop);
  };
  page.addEventListener('pointerdown', e => { H.touched = true; if (tour && !e.target.closest('#hop-watch')) stopTour(); }, true);
  addEventListener('resize', () => { if (H.on) { L.resize(); frame(); } });
  $('.perch', panel).append(mini.cv); Object.assign(H, { L, hopper, start, build, setTool, setV, all }); Object.defineProperties(H, { pts: { get: () => pts, set(p) { pts = p; draft(); } }, busy: { get: () => busy }, tour: { get: () => tour } });
  $('.bar2', panel).addEventListener('click', e => { if (phone() && !e.target.closest('button')) { panel.classList.toggle('low'); setTimeout(frame, 320); frame(); } });
})();

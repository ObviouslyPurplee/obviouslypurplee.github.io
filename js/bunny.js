/* the plugins page: the bunny from the bunny hop icon, let loose on a stage.
   its head, ears and face are the icon's own shapes, on the icon's 64 unit grid. it hops to wherever you click */
(() => {
  const { clamp, mix, smooth, sound, music: M } = OP, cv = OP.$('#burrow'), x = cv.getContext('2d'), R = Math.random;
  // the outline of the left ear and its pink inside. the right one is the mirror image
  const EAR = [23.9,42.4,23.2,41.4,22.6,40.3,22,39.2,21.5,38.1,21,37,20.6,35.9,20.2,34.8,19.8,33.6,19.5,32.5,19.2,31.3,18.9,30.1,18.6,28.9,18.4,27.7,18.2,26.6,18.1,25.4,18,24.2,17.9,23,17.8,21.8,17.8,20.6,17.8,19.4,17.8,18.3,17.9,17.1,18,15.9,18.1,14.8,18.3,13.7,18.5,12.6,18.8,11.5,19.1,10.4,19.5,9.3,19.9,8.3,20.3,7.3,20.8,6.4,21.4,5.5,22.1,4.6,23,3.8,24.9,3.4,25.9,4.1,26.5,5.1,26.9,6.1,27.2,7,27.5,7.9,27.7,8.8,27.9,9.7,28.1,10.7,28.2,11.6,28.4,12.6,28.6,13.5,28.7,14.5,28.8,15.5,28.9,16.5,29,17.5,29.1,18.5,29.2,19.6,29.3,20.6,29.4,21.7,29.5,22.8,29.5,23.8,29.6,24.9,29.6,26,29.7,27.1,29.7,28.3,29.7,29.4,29.7,30.5,29.7,31.7,29.6,32.8,29.6,34,29.5,35.1,29.4,36.3,29.3,37.5,29.1,38.6,28.9,39.8,28.6,41],
    INNER = [22.7,33.3,22.4,32.5,22.1,31.8,21.9,31,21.6,30.2,21.4,29.4,21.2,28.6,21.1,27.9,20.9,27.1,20.7,26.3,20.6,25.5,20.5,24.7,20.4,23.9,20.3,23.1,20.2,22.3,20.2,21.5,20.1,20.7,20.1,20,20.1,19.2,20.1,18.4,20.1,17.6,20.2,16.9,20.2,16.1,20.3,15.3,20.4,14.6,20.5,13.8,20.6,13.1,20.8,12.4,21,11.7,21.2,10.9,21.4,10.2,21.6,9.6,21.9,8.9,22.3,8.2,22.6,7.6,23.1,7,24.2,6.5,24.8,7,25.2,7.7,25.4,8.3,25.6,9,25.7,9.7,25.9,10.3,26,11,26.1,11.7,26.2,12.3,26.3,13,26.4,13.7,26.5,14.4,26.5,15.1,26.6,15.8,26.7,16.4,26.7,17.2,26.8,17.9,26.8,18.6,26.9,19.3,26.9,20.1,27,20.8,27,21.5,27,22.3,27.1,23,27.1,23.8,27.1,24.5,27.1,25.3,27.1,26.1,27.1,26.8,27.1,27.6,27.1,28.4,27.1,29.2,27,29.9,27,30.7,26.9,31.5,26.9,32.3];
  const HEAD = new Path2D('M32 59.5 C41.5 59.5 49 54 49 46 C49 37 41.5 31 32 31 C22.5 31 15 37 15 46 C15 54 22.5 59.5 32 59.5Z'), NOSE = new Path2D('M30.7 49.8 Q32 49.2 33.3 49.8 Q32.6 51.2 32 51.4 Q31.4 51.2 30.7 49.8Z');
  const FEET = 75, GRAV = 5.2;

  let w = 0, h = 0, unit = 3, fur, shade, body;
  const resize = () => {
    const d = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; if (!w) return; cv.width = w * d; cv.height = h * d; x.setTransform(d, 0, 0, d, 0, 0);
    unit = Math.min(w * .42, h * .27) / 64;
    fur = x.createLinearGradient(0, 0, 0, 60); fur.addColorStop(0, '#fff'); fur.addColorStop(1, '#c9c9cf');
    shade = x.createRadialGradient(32, 32, 0, 32, 32, 32); shade.addColorStop(.55, '#0000'); shade.addColorStop(1, '#000000a6');
    body = x.createLinearGradient(0, 52, 0, 76); body.addColorStop(0, '#77727f'); body.addColorStop(.45, '#c4c1ca'); body.addColorStop(1, '#6d6777');
  };
  // the floor runs from z = 0 at the back to z = 1 at the front
  const ground = z => h * mix(.70, .90, z), size = z => unit * mix(.78, 1.12, z), reach = () => Math.max(.1, .5 - 37 * unit / w), sx = p => w * (.5 + p.x);

  const b = { x: 0, z: .5, y: 0, vy: 0, sq: 0, vsq: 0, turn: 0, face: 0, mode: 'rest', t: 0, wait: .9, sweep: 0, vsweep: 0, droop: 0, vdroop: 0, awake: 0, spin: 0, blink: 0, light: 0 };
  let goal = null, prints = [], fluff = [], from = null, to = null, air = 1, high = 0, twitch = 2;

  const leap = (tx, tz, up, spin) => {
    from = { x: b.x, z: b.z }; to = { x: clamp(tx, -reach(), reach()), z: clamp(tz) }; high = up; air = .30 + Math.sqrt(up) * .062; b.spin = 0; b.twirl = spin; b.mode = 'crouch'; b.t = 0;
    if (Math.abs(to.x - b.x) > .01) b.face = Math.sign(to.x - b.x) * Math.min(1, .45 + Math.abs(to.x - b.x) * 5);
  };
  const next = () => {
    if (!goal) goal = { x: (R() * 2 - 1) * reach(), z: R() };
    const dx = goal.x - b.x, dz = goal.z - b.z, far = Math.hypot(dx * w / unit / 64, dz * .7), n = Math.max(1, Math.ceil(far / 1.05));
    leap(b.x + dx / n, b.z + dz / n, 15 + 9 * Math.min(1, far)); if (n === 1) goal = null;
  };
  const land = () => {
    b.vsq = -7.5 - high * .05; b.vsweep -= b.turn * 5; b.vdroop += 9; sound.hop(high > 32);
    const s = size(b.z); for (const k of [-1, 1]) prints.push({ x: b.x + k * 7 * s / w, z: b.z, life: 1 });
    for (let i = 0; i < 9; i++) fluff.push({ x: sx(b) + (R() - .5) * 26 * s, y: ground(b.z), vx: (R() - .5) * 190, vy: -20 - R() * 70, r: 1 + R() * 2.4, life: 1, hue: R() });
    if (prints.length > 40) prints.splice(0, 2);
  };

  const spring = (key, to, k, c, dt) => { b['v' + key] += ((to - b[key]) * k - b['v' + key] * c) * dt; b[key] += b['v' + key] * dt; };
  const step = dt => {
    b.t += dt; let want = 0; const beat = M.on && M.k > .3;
    if (b.mode === 'rest') {
      if ((b.wait -= dt) < 0 && (!beat || M.beat > .45 || b.wait < -1.2)) next();
    } else if (b.mode === 'crouch') { want = -.24; if (b.t > .15) { b.mode = 'air'; b.t = 0; b.vsq = 5; b.vdroop += 6; b.vsweep -= b.face * 7; } }
    else {
      const t = Math.min(1, b.t / air); b.x = mix(from.x, to.x, t); b.z = mix(from.z, to.z, t); b.y = high * 4 * t * (1 - t); want = .13 * (1 - Math.abs(t * 2 - 1)) + .03; if (b.twirl) b.spin = smooth(t) * Math.PI * 2 * b.twirl;
      if (t >= 1) { b.y = 0; b.spin = 0; land(); b.mode = 'rest'; b.t = 0; b.wait = goal ? (beat ? 0 : .10) : beat ? .15 : .8 + R() * 1.7; }
    }
    for (let left = dt; left > 0; left -= .008) {
      const q = Math.min(left, .008), rise = b.mode === 'air' ? (1 - 2 * b.t / air) : 0;
      spring('sq', want, 420, 22, q); spring('sweep', b.mode === 'air' ? -b.face * .34 * (.4 + rise) : -b.turn * .05, 120, 11, q); spring('droop', b.mode === 'air' ? rise * .30 - (rise < 0 ? .10 : 0) : .02 + (beat ? M.bass * .22 : 0), 130, 10, q);
    }
    if ((twitch -= dt) < 0) { twitch = 1.5 + R() * 3.5; b.vsweep += (R() < .5 ? -1 : 1) * 2.4; b.vdroop += R() * 3; }
    if (b.mode === 'rest' && b.t > .5) b.face *= Math.exp(-dt * 2.5);
    b.turn += (b.face - b.turn) * Math.min(1, dt * 11); b.awake = Math.max(0, b.awake - dt); b.light += (b.x - b.light) * Math.min(1, dt * 3.2);
    prints = prints.filter(p => (p.life -= dt / 5) > 0); fluff = fluff.filter(p => { p.vy += 190 * dt; p.vx *= 1 - 2.5 * dt; p.x += p.vx * dt; p.y = Math.min(p.y + p.vy * dt, h); return (p.life -= dt * 1.5) > 0; });
  };

  /* bend an ear: the higher up a point is, the further it swings */
  const ear = (pts, side, off) => {
    const by = 42, bx = 27; x.beginPath();
    for (let i = 0; i < pts.length; i += 2) {
      const up = Math.max(0, by - pts[i + 1]) / 39, a = clamp(b.sweep * side - Math.max(-.12, b.droop) * .9, -.42, .34) * up * (1 + up * .7), dx = pts[i] - bx, dy = pts[i + 1] - by, X = bx + dx * Math.cos(a) - dy * Math.sin(a), Y = by + dx * Math.sin(a) + dy * Math.cos(a);
      const px = 32 + side * (X - 32) * 1 + off; i ? x.lineTo(px, Y) : x.moveTo(px, Y);
    }
    x.closePath();
  };
  const blob = (cx, cy, rx, ry, a = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, 7); };
  const fill = c => { x.fillStyle = c; x.fill(); };

  const tint = (hue, a) => M.k > .4 ? `rgba(${hue < .5 ? '255,205,120' : '255,130,205'},${a})` : `rgba(183,149,242,${a})`;
  const draw = now => {
    x.clearRect(0, 0, w, h); if (!w) return;
    const s = size(b.z), gx = sx(b), gy = ground(b.z), lx = w * (.5 + b.light), pulse = 1 + M.bass * M.k * .35;
    // a follow spot: a cone of light, and the pool it makes on the boards
    const cone = x.createLinearGradient(0, 0, 0, gy), c = M.k > .4 ? '255,214,170' : '214,200,240'; cone.addColorStop(0, `rgba(${c},0)`); cone.addColorStop(.35, `rgba(${c},.012)`); cone.addColorStop(1, `rgba(${c},.034)`);
    const rw = 58 * s * pulse, top = w * .5 + (lx - w * .5) * .15; for (const k of [1, .93, .84, .73]) { x.beginPath(); x.moveTo(top - 12 * k, 0); x.lineTo(top + 12 * k, 0); x.lineTo(lx + rw * k, gy); x.ellipse(lx, gy, rw * k, rw * k * .24, 0, 0, Math.PI); x.closePath(); fill(cone); }
    x.save(); x.translate(lx, gy); x.scale(1, .24); const pool = x.createRadialGradient(0, 0, 0, 0, 0, rw * 1.12); pool.addColorStop(0, `rgba(${c},.36)`); pool.addColorStop(.78, `rgba(${c},.20)`); pool.addColorStop(.9, `rgba(${c},.05)`); pool.addColorStop(1, `rgba(${c},0)`); blob(0, 0, rw * 1.12, rw * 1.12); fill(pool); x.restore();
    // glowing prints where it has been
    for (const p of prints) { const q = size(p.z); blob(w * (.5 + p.x), ground(p.z), 4.4 * q, 1.5 * q); fill(tint(p.x + .5, p.life * p.life * .5)); }
    // shadow, tighter as it leaves the ground
    const lift = clamp(b.y / 60); x.save(); x.translate(gx, gy); x.scale(1, .22); const sr = 21 * s * (1 - lift * .4), sh = x.createRadialGradient(0, 0, 0, 0, 0, sr); sh.addColorStop(0, `rgba(4,2,8,${.8 - lift * .5})`); sh.addColorStop(.55, `rgba(4,2,8,${.55 - lift * .4})`); sh.addColorStop(1, 'rgba(4,2,8,0)'); blob(0, 0, sr, sr); fill(sh); x.restore();
    // the icon's violet glow
    const cy = gy - (35 + b.y) * s, gl = x.createRadialGradient(gx, cy, 0, gx, cy, 46 * s * pulse); gl.addColorStop(0, M.k > .4 ? 'rgba(255,120,200,.50)' : 'rgba(150,100,255,.46)'); gl.addColorStop(.5, M.k > .4 ? 'rgba(255,120,200,.16)' : 'rgba(150,100,255,.15)'); gl.addColorStop(1, 'rgba(150,100,255,0)'); blob(gx, cy, 46 * s * pulse, 46 * s * pulse); fill(gl);

    x.save(); x.translate(gx, gy - b.y * s); const breathe = b.mode === 'rest' ? Math.sin(now / 520) * .012 : 0, sy = 1 + b.sq + breathe; x.scale(s * (1 - b.sq * .62 - breathe) * (b.spin ? Math.cos(b.spin) || .01 : 1), s * sy); x.translate(-32, -FEET);
    const T = b.turn, flying = b.mode === 'air' ? 1 : 0, back = b.spin && Math.cos(b.spin) < 0;
    // tail, body, feet
    blob(32 - T * 14.5, 67, 4.6, 4.6); fill('#dcd8e4'); blob(32 - T * 14.5, 67, 4.6, 4.6); fill(shade);
    const foot = k => { const kick = flying * (k * T > 0 ? 1 : -.4) * T; blob(32 + k * 7 - T * 2 - kick * 5, 73.2 + flying * 1.6, 5.8, 2.7, flying * T * .5); fill('#a9a5b2'); };
    foot(-1); foot(1);
    blob(32 - T * 3.4, 65, 13 + Math.abs(T) * 1.6, 10.2); fill(body);
    if (back) { blob(32, 67, 4.8, 4.8); fill('#e6e2ec'); } else for (const k of [-1, 1]) { blob(32 + k * 5.2 + T * 2.6, 70.8 - flying * 3, 2.9, 3.4, k * .2); fill('#d9d6df'); }
    // the head, exactly as it is on the icon, turned a little towards where it is going
    x.save(); x.translate(32 + T * 2.4, 46 - flying * 1.2); x.rotate(T * (flying ? (b.t / air - .5) * .16 : .02)); x.translate(-32, -46);
    for (const k of [1, -1]) { ear(EAR, k, -T * 2.6); fill(fur); fill(shade); if (!back) { ear(INNER, k, -T * 2.6 + T * .8); fill('rgba(181,163,199,.59)'); } }
    x.fillStyle = fur; x.fill(HEAD); x.fillStyle = shade; x.fill(HEAD);
    if (!back) {
      x.save(); x.beginPath(); x.clip(HEAD); x.translate(T * 6.5, 0); x.strokeStyle = x.fillStyle = '#111114'; x.lineWidth = 1.3; x.lineCap = 'round';
      for (const k of [-1, 1]) { const ex = 32 + k * 6.4, near = 1 - .22 * Math.max(0, k * T);
        if (b.awake > 0) { blob(ex, 44.2, 2.1 * near, 2.5); x.fill(); blob(ex + .7, 43.2, .7, .8); fill('#fff'); x.fillStyle = '#111114'; }
        else { x.beginPath(); x.moveTo(ex - 3 * near, 44); x.quadraticCurveTo(ex, 46.4, ex + 3 * near, 44); x.stroke(); } }
      const sniff = b.mode === 'rest' ? Math.max(0, Math.sin(now / 90)) * Math.max(0, Math.sin(now / 900)) * .5 : 0; x.translate(0, -sniff); x.fillStyle = '#a77bff'; x.fill(NOSE); x.restore();
    }
    x.restore(); x.restore();
    for (const p of fluff) { blob(p.x, p.y, p.r, p.r); fill(tint(p.hue, p.life * .8)); }
  };

  const place = () => { b.x = 0; b.z = .5; b.light = 0; b.y = 0; b.mode = 'rest'; b.t = 0; b.wait = 1.1; goal = null; prints = []; fluff = []; };
  /* a click sends it there. a click on the bunny itself wakes it up, and it leaps */
  OP.$('#bunny').onclick = e => {
    const s = size(b.z), hit = !e.detail || (Math.abs(e.clientX - sx(b)) < 20 * s && e.clientY > ground(b.z) - (b.y + 76) * s && e.clientY < ground(b.z) + 8);
    if (OP.still) { b.awake = b.awake ? 0 : 1; return draw(0); }
    if (hit) { if (b.mode === 'air') return; b.awake = 1.5; goal = null; b.face = 0; leap(b.x, b.z, 38, R() < .5 ? 1 : -1); return; }
    goal = { x: clamp(e.clientX / w - .5, -reach(), reach()), z: clamp((e.clientY / h - .70) / .20) }; if (b.mode === 'rest') b.wait = 0;
  };
  OP.bunny = {
    on: false,
    show(v) { if (v === this.on) return; this.on = v; if (v) { resize(); place(); draw(0); } },
    frame(now, dt) { if (this.on) { step(dt); draw(now); } }
  };
  addEventListener('resize', () => { if (OP.bunny.on) { resize(); draw(0); } });
})();

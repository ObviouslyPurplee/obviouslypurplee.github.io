/* the bunny from the bunny hop icon: the icon's own face and ears, on the icon's 64 unit grid, brought to life with springs.
   it is drawn into a small canvas of its own. lot.js stands that up in the 3d world, hop.js tells it where to go */
OP.Bunny = () => {
  const { clamp, mix, smooth, still, music: M } = OP, R = Math.random;
  // the outline of the left ear and its pink inside. the right one is the mirror image
  const EAR = [23.9,42.4,23.2,41.4,22.6,40.3,22,39.2,21.5,38.1,21,37,20.6,35.9,20.2,34.8,19.8,33.6,19.5,32.5,19.2,31.3,18.9,30.1,18.6,28.9,18.4,27.7,18.2,26.6,18.1,25.4,18,24.2,17.9,23,17.8,21.8,17.8,20.6,17.8,19.4,17.8,18.3,17.9,17.1,18,15.9,18.1,14.8,18.3,13.7,18.5,12.6,18.8,11.5,19.1,10.4,19.5,9.3,19.9,8.3,20.3,7.3,20.8,6.4,21.4,5.5,22.1,4.6,23,3.8,24.9,3.4,25.9,4.1,26.5,5.1,26.9,6.1,27.2,7,27.5,7.9,27.7,8.8,27.9,9.7,28.1,10.7,28.2,11.6,28.4,12.6,28.6,13.5,28.7,14.5,28.8,15.5,28.9,16.5,29,17.5,29.1,18.5,29.2,19.6,29.3,20.6,29.4,21.7,29.5,22.8,29.5,23.8,29.6,24.9,29.6,26,29.7,27.1,29.7,28.3,29.7,29.4,29.7,30.5,29.7,31.7,29.6,32.8,29.6,34,29.5,35.1,29.4,36.3,29.3,37.5,29.1,38.6,28.9,39.8,28.6,41],
    INNER = [22.7,33.3,22.4,32.5,22.1,31.8,21.9,31,21.6,30.2,21.4,29.4,21.2,28.6,21.1,27.9,20.9,27.1,20.7,26.3,20.6,25.5,20.5,24.7,20.4,23.9,20.3,23.1,20.2,22.3,20.2,21.5,20.1,20.7,20.1,20,20.1,19.2,20.1,18.4,20.1,17.6,20.2,16.9,20.2,16.1,20.3,15.3,20.4,14.6,20.5,13.8,20.6,13.1,20.8,12.4,21,11.7,21.2,10.9,21.4,10.2,21.6,9.6,21.9,8.9,22.3,8.2,22.6,7.6,23.1,7,24.2,6.5,24.8,7,25.2,7.7,25.4,8.3,25.6,9,25.7,9.7,25.9,10.3,26,11,26.1,11.7,26.2,12.3,26.3,13,26.4,13.7,26.5,14.4,26.5,15.1,26.6,15.8,26.7,16.4,26.7,17.2,26.8,17.9,26.8,18.6,26.9,19.3,26.9,20.1,27,20.8,27,21.5,27,22.3,27.1,23,27.1,23.8,27.1,24.5,27.1,25.3,27.1,26.1,27.1,26.8,27.1,27.6,27.1,28.4,27.1,29.2,27,29.9,27,30.7,26.9,31.5,26.9,32.3];
  const HEAD = new Path2D('M32 59.5 C41.5 59.5 49 54 49 46 C49 37 41.5 31 32 31 C22.5 31 15 37 15 46 C15 54 22.5 59.5 32 59.5Z'), NOSE = new Path2D('M30.7 49.8 Q32 49.2 33.3 49.8 Q32.6 51.2 32 51.4 Q31.4 51.2 30.7 49.8Z');
  const cv = Object.assign(document.createElement('canvas'), { width: 432, height: 512 }), x = cv.getContext('2d'), S = 6, FEET = 59.5;
  const fur = x.createLinearGradient(0, 0, 0, 60); fur.addColorStop(0, '#fff'); fur.addColorStop(1, '#c9c9cf');
  const shade = x.createRadialGradient(32, 32, 0, 32, 32, 32); shade.addColorStop(.55, '#0000'); shade.addColorStop(1, '#00000090');

  const b = { cv, p: [0, 0, 0], lift: 0, mode: 'rest', t: 0, face: 0, turn: 0, awake: 0, spin: 0, sq: 0, vsq: 0, beat: 0, sweep: 0, vsweep: 0, droop: 0, vdroop: 0, plan: [], land() {} };
  let from = null, to = null, air = 1, twitch = 2, now = 0;
  /* go somewhere in a few hops. each step: { p, high, secs, spin, then } */
  b.go = steps => { b.plan = steps.slice(); if (b.mode === 'rest') take(); };
  const take = () => { const s = b.plan.shift(); if (!s) return; from = b.p.slice(); to = s; air = s.secs; b.mode = 'crouch'; b.t = 0; b.twirl = s.spin || 0; b.face = clamp(s.face ?? 0, -1, 1); };
  const spring = (key, goal, k, c, dt) => { b['v' + key] += ((goal - b[key]) * k - b['v' + key] * c) * dt; b[key] += b['v' + key] * dt; };
  b.step = dt => {
    now += dt; b.t += dt; let want = 0; const beat = M.on && M.k > .3 ? M.bass : b.beat || 0;
    if (b.mode === 'crouch') { want = -.30; if (b.t > Math.min(.12, air * .3)) { b.mode = 'air'; b.t = 0; b.vsq = 5; b.vdroop += 6; b.vsweep -= b.face * 7; } }
    else if (b.mode === 'rest' && beat) want = (beat - .4) * .16;
    else if (b.mode === 'air') {
      const t = Math.min(1, b.t / air); for (let i = 0; i < 3; i++) b.p[i] = mix(from[i], to.p[i], t); b.lift = to.high * 4 * t * (1 - t); want = .16 * (1 - Math.abs(t * 2 - 1)) + .03; if (b.twirl) b.spin = smooth(t) * Math.PI * 2 * b.twirl;
      if (t >= 1) { b.lift = 0; b.spin = 0; b.mode = 'rest'; b.t = 0; b.vsq = -8 - to.high * .5; b.vsweep -= b.turn * 5; b.vdroop += 9; const s = to; b.land(s); s.then && s.then(); take(); }
    }
    for (let left = Math.min(dt, .1); left > 0; left -= .008) { const q = Math.min(left, .008), rise = b.mode === 'air' ? 1 - 2 * b.t / air : 0; spring('sq', want, 420, 22, q); spring('sweep', b.mode === 'air' ? -b.face * .34 * (.4 + rise) : -b.turn * .05, 120, 11, q); spring('droop', b.mode === 'air' ? rise * .30 - (rise < 0 ? .10 : 0) : .02 + beat * .22, 130, 10, q); }
    if (!still && (twitch -= dt) < 0) { twitch = 1.5 + R() * 3.5; b.vsweep += (R() < .5 ? -1 : 1) * 2.4; b.vdroop += R() * 3; }
    if (b.mode === 'rest' && b.t > .5) b.face *= Math.exp(-dt * 2.5); b.turn += (b.face - b.turn) * Math.min(1, dt * 11); b.awake = Math.max(0, b.awake - dt);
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

  b.draw = () => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); const breathe = b.mode === 'rest' && !still ? Math.sin(now * 1.9) * .012 : 0, T = b.turn, ms = now * 1000;
    x.translate(cv.width / 2, cv.height * .945); x.scale(S * (1 - b.sq * .7 - breathe), S * (1 + b.sq + breathe)); x.translate(-32, -FEET); if (b.spin) { x.translate(32, 36); x.rotate(b.spin); x.translate(-32, -36); }
    x.save(); x.translate(32, 46); x.rotate(T * (b.mode === 'air' ? (b.t / air - .5) * .42 : .03)); x.translate(-32, -46);
    for (const k of [1, -1]) { ear(EAR, k, -T * 2.6); fill(fur); fill(shade); ear(INNER, k, -T * 2.6 + T * .8); fill('rgba(181,163,199,.59)'); }
    x.fillStyle = fur; x.fill(HEAD); x.fillStyle = shade; x.fill(HEAD);
    {
      x.save(); x.clip(HEAD); x.translate(T * 6.5, 0); x.strokeStyle = x.fillStyle = '#111114'; x.lineWidth = 1.3; x.lineCap = 'round';
      for (const k of [-1, 1]) { const ex = 32 + k * 6.4, near = 1 - .22 * Math.max(0, k * T);
        if (b.awake > 0) { blob(ex, 44.2, 2.1 * near, 2.5); x.fill(); blob(ex + .7, 43.2, .7, .8); fill('#fff'); x.fillStyle = '#111114'; }
        else { x.beginPath(); x.moveTo(ex - 3 * near, 44); x.quadraticCurveTo(ex, 46.4, ex + 3 * near, 44); x.stroke(); } }
      const sniff = b.mode === 'rest' ? Math.max(0, Math.sin(ms / 90)) * Math.max(0, Math.sin(ms / 900)) * .5 : 0; x.translate(0, -sniff); x.fillStyle = '#a77bff'; x.fill(NOSE); x.restore();
    }
    x.restore();
  };
  return b;
};

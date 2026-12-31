/* the garden that grows while the song plays. assets/bloom.webp holds four flowers, one per row, each filmed
   opening from bud to full bloom in twelve steps. stems, leaves and grass are drawn here, and sway with the bass */
(() => {
  const { clamp, mix, smooth, music: M, still } = OP, cv = OP.$('#garden'), x = cv.getContext('2d'), R = Math.random, STEPS = 12;
  const A = OP.garden = { low: 0, frame() {}, plant() {} };
  let w = 0, h = 0, cell = 0, sharp = null, soft = null, plants = [], grass = [], shown = false, asked = null;

  const resize = () => { const d = Math.min(devicePixelRatio || 1, 1.5); w = innerWidth; h = cv.clientHeight || innerHeight; cv.width = w * d; cv.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); };
  const load = () => asked ||= (async () => {
    const im = new Image(); im.src = 'assets/bloom.webp'; await im.decode(); cell = im.naturalWidth / STEPS; sharp = im;
    // a small, darkened copy. drawn large it turns soft, for flowers that are out of focus
    soft = Object.assign(document.createElement('canvas'), { width: im.naturalWidth / 7, height: im.naturalHeight / 7 }); const c = soft.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, soft.width, soft.height); c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#1b1b1b66'; c.fillRect(0, 0, soft.width, soft.height);
  })().catch(() => { asked = null; });

  const sow = () => {
    resize(); const small = w < 700, n = small ? 30 : 84; plants = []; grass = [];
    for (let i = 0; i < n; i++) {
      const at = (i * 7 % n + .5 + (R() - .5) * 1.6) / n, edge = Math.abs(at - .5) * 2, d = R(), far = d < .26, tall = mix(small ? .07 : .09, small ? .24 : .60, Math.pow(edge, 1.7)) * (.12 + 1.0 * Math.sqrt(R())) * mix(1.12, .82, d) + .02;
      plants.push({ x: at, d, far, tall, kind: R() * 4 | 0, size: mix(50, 138, d * d) * (small ? .72 : 1) * (.8 + R() * .4) * mix(.72, 1.1, edge), lean: (R() - .5) * .20 + (at < .5 ? .05 : -.05), ph: R() * 6.28, late: Math.abs(at - .5) * .9 + R() * 1.1, g: 0, tilt: (R() - .5) * .5, flip: R() < .5 ? -1 : 1, leaves: Array.from({ length: 2 + (R() * 3 | 0) }, (_, k) => ({ t: .16 + k * .17 + R() * .08, side: (k % 2 ? 1 : -1), len: 34 + R() * 46, a: .5 + R() * .5 })) });
    }
    plants.sort((a, b) => a.d - b.d);
    // a few big ones right up against the lens, in the bottom corners
    for (const at of small ? [.03, .98] : [.015, .10, .93, 1]) plants.push({ x: at, d: 1.4, near: true, tall: .10 + R() * .07, kind: R() * 4 | 0, size: (small ? 150 : 330) * (.85 + R() * .3), lean: 0, ph: R() * 6, late: .3 + R() * .6, g: 0, tilt: (R() - .5) * .6, flip: 1, leaves: [] });
    for (let i = 0; i < (small ? 60 : 170); i++) { const at = R(), e = Math.abs(at - .5) * 2; grass.push({ x: at, l: mix(.05, .20, e * e) * (.5 + R() * .8), lean: (R() - .5) * .5, ph: R() * 6, w: 1.6 + R() * 2.6, s: 34 + R() * 60 | 0 }); }
  };
  A.plant = async () => { await load(); if (sharp && !shown) sow(); };

  const blade = (x0, y0, x1, y1, bend, wide) => { const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2; x.beginPath(); x.moveTo(x0 - wide, y0); x.quadraticCurveTo(mx - wide * .7, my, x1, y1); x.quadraticCurveTo(mx + wide * .7, my, x0 + wide, y0); x.closePath(); };
  const leaf = (px, py, a, len, s) => {
    const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len + len * .16, nx = -Math.sin(a) * len * .20, ny = Math.cos(a) * len * .20, cx = (px + ex) / 2, cy = (py + ey) / 2 - len * .10;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(cx + nx, cy + ny, ex, ey); x.quadraticCurveTo(cx - nx, cy - ny, px, py); x.fillStyle = `rgb(${s},${s},${s})`; x.fill();
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(cx, cy, ex, ey); x.strokeStyle = `rgba(255,255,255,.16)`; x.lineWidth = 1; x.stroke();
  };

  A.frame = (now, dt) => {
    if (!sharp || !plants.length) return; let alive = false; const t = now / 1000;
    for (const p of plants) { const go = M.on && M.k * 1.9 > p.late * .7; p.g = clamp(p.g + (go ? dt / 2.7 : M.on ? 0 : -dt / .95)); if (p.g > 0) alive = true; }
    if (alive !== shown) { shown = alive; cv.style.visibility = alive ? 'visible' : 'hidden'; } if (!alive) return;
    x.clearRect(0, 0, w, h); const up = 1 - A.low * .74, wind = Math.sin(t * .5) * .035, on = smooth(M.k * 1.4);
    for (const b of grass) { const L = b.l * h * on * mix(1, .5, A.low), sw = (b.lean + wind + Math.sin(t * 1.1 + b.ph) * .06 + M.bass * .10 * Math.sin(t * 2.6 + b.ph)) * L; blade(b.x * w, h + 2, b.x * w + sw, h - L, sw * -.2, b.w); x.fillStyle = `rgb(${b.s},${b.s},${b.s})`; x.fill(); }
    for (const p of plants) {
      if (p.g <= 0) continue; const grow = smooth(p.g / .72), H = p.tall * h * up * grow, s = Math.round(mix(58, 138, Math.min(1, p.d))), x0 = p.x * w;
      const sway = p.lean + wind * (1 + p.d) + Math.sin(t * .8 + p.ph) * .045 + M.bass * .085 * Math.sin(t * 2.3 + p.ph), tx = x0 + sway * H * 1.25, ty = h - H, bend = -sway * H * .35, thick = mix(1.5, 3.1, p.d);
      if (!p.near) {
        blade(x0, h + 2, tx, ty, bend, thick); x.fillStyle = `rgb(${s},${s},${s})`; x.fill(); x.beginPath(); x.moveTo(x0, h); x.quadraticCurveTo((x0 + tx) / 2 + bend, (h + ty) / 2, tx, ty); x.strokeStyle = `rgb(${s},${s},${s})`; x.lineWidth = thick * .8; x.stroke();
        for (const l of p.leaves) { const v = l.t, q = 1 - v, cx = (x0 + tx) / 2 + bend, cy = (h + ty) / 2, px = q * q * x0 + 2 * q * v * cx + v * v * tx, py = q * q * h + 2 * q * v * cy + v * v * ty, open = smooth((grow - v) * 3); if (open > 0) leaf(px, py, l.side > 0 ? -l.a + sway : Math.PI + l.a + sway, l.len * open * mix(.7, 1.15, p.d) * mix(1, .6, A.low), s * .86 | 0); }
      }
      const bloom = clamp((p.g - .38) / .62); if (bloom <= 0 && p.g < .2) continue;
      const f = Math.round(bloom * (STEPS - 1)), big = p.size * mix(.55, 1, smooth(p.g * 1.4)) * mix(1, .74, A.low) * (1 + M.bass * .06), blur = p.far || p.near, src = blur ? soft : sharp, k = blur ? cell / 7 : cell;
      // on the projects page the middle stays clear for the words
      const clear = 1 - A.low * smooth((.31 - Math.abs(p.x - .5)) * 9); if (clear < .02) continue;
      x.save(); x.globalAlpha = clear * (p.near ? .92 : 1); x.translate(tx, ty); x.rotate(sway * 1.3 + p.tilt * .6); x.scale(p.flip, 1); x.drawImage(src, f * k, p.kind * k, k, k, -big / 2, -big * .565, big, big); x.restore();
    }
    // the ground falls into shadow
    const g = x.createLinearGradient(0, h * .84, 0, h); g.addColorStop(0, '#0a0a0a00'); g.addColorStop(1, `rgba(8,8,8,${.78 * on})`); x.fillStyle = g; x.fillRect(0, h * .84, w, h * .16);
  };
  addEventListener('resize', () => { if (!plants.length) return; const g = Math.max(...plants.map(p => p.g)); sow(); plants.forEach(p => { p.g = g; }); if (still) A.frame(0, 0); });
})();

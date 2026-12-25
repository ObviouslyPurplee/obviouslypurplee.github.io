/* every sound is synthesised here, so there are no audio files apart from stay.mp3 */
(() => {
  let ctx, out, reel, on = true;
  try { on = localStorage.getItem('op-sound') !== 'off'; } catch (e) {}
  const ready = () => {
    if (!on) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  };
  // browsers only allow sound after a click or a key press, so stay silent (and build nothing) until then
  let touched = false;
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { touched = true; }, { capture: true }));
  const ok = () => touched && ready();

  const noise = (dur, freq, q, gain, { type = 'bandpass', at = 0, to = 0, fade = 3, attack = 0 } = {}) => {
    const t = ctx.currentTime + at, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, fade) * (attack ? Math.min(1, i / n / attack) : 1);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.linearRampToValueAtTime(to, t + dur);
    f.Q.value = q; g.gain.value = gain; s.connect(f).connect(g).connect(out); s.start(t);
  };
  const tone = (freq, dur, gain, { type = 'sine', at = 0, to = 0 } = {}) => {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
  };

  const S = OP.sound = {
    get on() { return on; },
    set on(v) {
      on = v; try { localStorage.setItem('op-sound', v ? 'on' : 'off'); } catch (e) {}
      if (!v) S.stopReel(); else if (S.wantReel) S.startReel();
    },
    /* true if this browser lets a page make sound before anyone has clicked */
    async allowed() { if (!ready()) return false; await Promise.race([ctx.resume(), OP.wait(150)]).catch(() => {}); return touched = touched || ctx.state === 'running'; },
    /* the logo lighting up: glassy glints climb with the pen, over a soft chord that blooms as the last stroke lands.
       returns a function that fades it out early */
    shine(secs) {
      if (!ok()) return () => {};
      const t0 = ctx.currentTime + .03, sr = ctx.sampleRate, bus = ctx.createGain(), hall = ctx.createConvolver(), wet = ctx.createGain(), n = Math.floor(sr * 2.6), ir = ctx.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
      hall.buffer = ir; wet.gain.value = .85; bus.gain.value = 1.6; bus.connect(out); bus.connect(hall).connect(wet).connect(out);
      const note = (f, at, dur, gain, attack = .004) => { for (const [k, g] of [[1, 1], [2.004, .22], [3.01, .07]]) { const o = ctx.createOscillator(), v = ctx.createGain(), t = t0 + at; o.frequency.value = f * k; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(gain * g, t + attack); v.gain.exponentialRampToValueAtTime(.0001, t + dur / Math.sqrt(k)); o.connect(v).connect(bus); o.start(t); o.stop(t + dur + .05); } };
      const scale = [554, 659, 740, 831, 988, 1109, 1319, 1480, 1661, 1976, 2217, 2637];
      for (let i = 0; i < 26; i++) { const p = i / 25, k = Math.min(11, Math.max(0, Math.round(p * 9 + (Math.random() - .4) * 3))); note(scale[k], p * secs * .94 + Math.random() * .04, .55 + Math.random() * .5, .010 + .016 * p * Math.random() + .004); }
      [138.6, 207.7, 277.2, 415.3, 554.4].forEach((f, i) => note(f, 0, secs + 2.2, .030 - i * .004, secs * .95));
      [1109, 1319, 1661, 2217].forEach((f, i) => note(f, secs + i * .045, 2.4, .034 - i * .005));
      const air = ctx.createBufferSource(), ab = ctx.createBuffer(1, Math.floor(sr * (secs + 1)), sr), ad = ab.getChannelData(0); for (let i = 0; i < ad.length; i++) { const p = i / sr / secs; ad[i] = (Math.random() * 2 - 1) * (p < 1 ? p * p : Math.max(0, 1 - (p - 1) * secs)); }
      const bp = ctx.createBiquadFilter(), ag = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(2200, t0); bp.frequency.exponentialRampToValueAtTime(8500, t0 + secs); ag.gain.value = .030; air.buffer = ab; air.connect(bp).connect(ag).connect(bus); air.start(t0);
      return () => { const t = ctx.currentTime; for (const g of [bus.gain, wet.gain]) { g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .45); } };
    },
    key() { if (!ok()) return; noise(.03, 1500 + Math.random() * 1200, 1.4, .085); tone(150 + Math.random() * 40, .03, .015, { type: 'triangle' }); },
    space() { if (ok()) noise(.04, 700, 1, .055); },
    line() { if (!ok()) return; noise(.26, 700, 2, .045, { to: 2200 }); noise(.04, 1200, 1, .07, { at: .25 }); },
    crack() { if (!ok()) return; noise(.12, 1400, .8, .45); noise(.05, 4000, 1, .25, { at: .04 }); noise(.06, 2500, 1, .2, { at: .11 }); noise(.05, 3200, 1, .1, { at: .2 }); },
    paper() { if (!ok()) return; for (let i = 0; i < 6; i++) noise(.14, 2500 + Math.random() * 2500, .6, .07, { at: i * .08 }); },
    thud() { if (!ok()) return; tone(110, .35, .28, { to: 40 }); noise(.06, 400, 1, .2); },
    pen() { if (!ok()) return; for (let i = 0; i < 12; i++) noise(.07, 3500 + Math.random() * 1500, 3, .022, { at: i * .1 }); },
    curtain(dur = 1) { if (!ok()) return; noise(dur, 420, .5, .16, { to: 900, fade: 1.2, attack: .25 }); for (let i = 0; i < 9; i++) noise(.025, 3800 + Math.random() * 1500, 5, .035, { at: i * dur / 9 + Math.random() * .03 }); },
    click() { if (!ok()) return; noise(.05, 1800, 1.2, .11, { fade: 4 }); },
    hop(big) { if (!ok()) return; tone(big ? 150 : 190, .12, big ? .13 : .07, { to: 70 }); noise(.05, 500, 1, big ? .09 : .045); },
    swap() { if (!ok()) return; noise(.05, 900, 1, .22); noise(.035, 2600, 1.5, .12, { at: .05 }); tone(170, .1, .08, { type: 'triangle', at: .22 }); noise(.05, 1100, 1.2, .24, { at: .22 }); },
    tick() { if (ok()) noise(.018, 2400, 2.5, .035, { fade: 4 }); },
    startReel() {
      S.wantReel = true; if (reel || !ok()) return;
      const sr = ctx.sampleRate, len = 2, b = ctx.createBuffer(1, sr * len, sr), d = b.getChannelData(0), per = sr / 18;
      for (let f = 0; f * per < d.length; f++) {
        const hit = (st, w, tau, amp) => { for (let k = 0; k < sr * w && st + k < d.length; k++) if (st + k >= 0) d[st + k] += (Math.random() * 2 - 1) * Math.exp(-k / (sr * tau)) * amp; };
        const st = Math.floor(f * per + (Math.random() - .5) * sr * .002), amp = .7 + Math.random() * .3;
        hit(st, .012, .0018, amp); hit(st + Math.floor(per * .48), .008, .0012, amp * .35);
      }
      const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
      const hum = ctx.createOscillator(), hg = ctx.createGain(); hum.frequency.value = 100; hg.gain.value = .02;
      const cg = ctx.createGain(); cg.gain.value = .13; const m = ctx.createGain(); m.gain.value = 0;
      src.connect(lp).connect(cg).connect(m); hum.connect(hg).connect(m); m.connect(out); src.start(); hum.start();
      m.gain.linearRampToValueAtTime(.6, ctx.currentTime + 1.2); reel = { src, hum, m };
    },
    stopReel(forget) {
      if (forget) S.wantReel = false; if (!reel) return;
      const r = reel, t = ctx.currentTime; reel = null; r.m.gain.cancelScheduledValues(t); r.m.gain.setValueAtTime(r.m.gain.value, t); r.m.gain.linearRampToValueAtTime(0, t + .6);
      setTimeout(() => { r.src.stop(); r.hum.stop(); }, 750);
    }
  };
})();

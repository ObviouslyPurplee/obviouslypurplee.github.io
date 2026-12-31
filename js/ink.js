/* self-writing titles. assets/ink-*.webp hold two things per pixel: red is how much ink there is,
   green is when the pen reaches it. painting the pixels in that order writes the word out. */
(() => {
  const cache = {};
  const load = name => cache[name] ||= (async () => {
    const im = new Image(); im.src = `assets/ink-${name}.webp`; await im.decode();
    const w = im.naturalWidth, h = im.naturalHeight, c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, w, h).data, bucket = Array.from({ length: 256 }, () => []);
    for (let i = 0; i < w * h; i++) if (d[i * 4] > 8) bucket[d[i * 4 + 1]].push(i);
    return { w, h, bucket, alpha: d };
  })();

  /* OP.ink(canvas, name, {ms, color, spark}) writes the word into the canvas */
  OP.ink = async (cv, name, { ms = 1800, color = [241, 237, 230], spark = null, delay = 0 } = {}) => {
    const { w, h, bucket, alpha } = await load(name).catch(() => ({})); if (!w) return;
    cv.width = w; cv.height = h; const x = cv.getContext('2d'), out = x.createImageData(w, h); let done = 0;
    const paint = t => {
      const to = Math.round(t * 256); let last = null;
      for (; done < to; done++) for (const i of bucket[done]) { const o = i * 4; out.data[o] = color[0]; out.data[o + 1] = color[1]; out.data[o + 2] = color[2]; out.data[o + 3] = alpha[o]; last = bucket[done]; }
      x.putImageData(out, 0, 0);
      if (spark && last) spark(last, w, h, t);
    };
    if (OP.still) return paint(1);
    if (delay) await OP.wait(delay);
    await OP.tween('ink' + name + (cv.id || ''), ms, paint, t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    paint(1);
  };
})();

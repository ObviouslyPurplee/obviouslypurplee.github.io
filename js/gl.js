/* the few webgl2 helpers both canvases share */
OP.GL = (canvas, opts = {}) => {
  let gl = null; try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: true, powerPreference: 'high-performance', ...opts }); } catch (e) {}
  if (!gl) return null;
  // phones sometimes take the graphics away while a page is in the background. come back fresh rather than blank
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => location.reload());
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const G = { gl,
    program(vs, fs, varyings) {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s);
      }
      if (varyings) gl.transformFeedbackVaryings(p, varyings, gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    },
    /* a texture that starts as one grey pixel and fills in when its picture arrives */
    texture(fill = [18, 17, 19, 255]) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(fill)); return { t, w: 16, h: 9, ready: false };
    },
    fill(tex, src, repeat) {
      gl.bindTexture(gl.TEXTURE_2D, tex.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      tex.w = src.naturalWidth || src.width; tex.h = src.naturalHeight || src.height; tex.ready = true; return tex;
    },
    async image(tex, url, repeat) { const im = new Image(); im.src = url; await im.decode(); G.fill(tex, im, repeat); return im; },
    /* something to draw into. half: store half floats rather than bytes */
    target(w, h, half) {
      const t = gl.createTexture(), f = gl.createFramebuffer(); w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); gl.bindTexture(gl.TEXTURE_2D, t);
      half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { t, f, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); } };
    },
    /* two of them, for passes that read the last result while writing the next */
    pair(w, h, half) { let a = G.target(w, h, half), b = G.target(w, h, half); return { get now() { return a; }, get next() { return b; }, swap() { [a, b] = [b, a]; }, w: a.w, h: a.h }; },
    into(target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); target ? gl.viewport(0, 0, target.w, target.h) : gl.viewport(0, 0, canvas.width, canvas.height); },
    /* run a full screen program. set: uniforms by name, a texture binds itself to the next free unit */
    pass(prog, target, set) {
      G.into(target); gl.useProgram(prog.p); let unit = 0;
      for (const k in set) { const v = set[k], l = prog.u[k]; if (!l) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.t) { G.bind(unit, v); gl.uniform1i(l, unit++); } else gl['uniform' + v.length + 'f'](l, ...v); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    half: !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')),
    bind(unit, tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex.t); },
    /* soft random clouds used for smoke, dust and scratches */
    noise() {
      const n = 256, d = new Uint8Array(n * n * 4); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 256;
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return { t };
    }
  };
  return G;
};
OP.FSQ = 'const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){gl_Position=vec4(P[gl_VertexID],0.,1.);}';

/* slow machine: quietly draw fewer pixels rather than drop frames. if that changes nothing the screen itself is slow
   (a phone saving its battery, say), so go back to full quality and leave it alone */
OP.pace = (apply, floor = .4) => {
  let q = 1, was = 1, n = 0, sum = 0, before = 0, rest = 30, done = false;
  return raw => {
    if (done || OP.steady || raw > .25) return; if (rest > 0) { rest--; return; } sum += raw; if (++n < 40) return; const avg = sum / n; n = sum = 0;
    if (before) { if (avg > before * .9 && avg < .036) { q = was; done = true; apply(q); return; } before = 0; }
    if (avg > .024 && q > floor + .1) { was = q; before = avg; q = Math.round((q - .2) * 10) / 10; rest = 12; apply(q); }
  };
};

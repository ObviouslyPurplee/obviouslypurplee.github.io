/* the canvas behind the home page: a lamp shining through moving smoke, thousands of petals, and the ribbon of film */
try { (() => {
  const { clamp, mix, smooth, still, music: M } = OP;
  const canvas = OP.$('#world');
  const G = still ? null : OP.GL(canvas);
  const W = OP.world = { ok: !!G, pos: -3, target: -3, vel: 0, show: 0, sheet: 0, gust: 0, paused: false, burst() {}, stir() {} };
  if (!G) { document.documentElement.classList.add('no-world'); canvas.remove(); return; }
  const { gl } = G, R = Math.random;

  /* ---------- shaders ---------- */
  const CAM = `uniform vec4 uCam;/* x,y offset, focal, aspect */
    vec4 project(vec3 p){p.xy-=uCam.xy;float d=5.2-p.z;p.xy+=uCam.xy*d/5.2;return vec4(p.x*uCam.z/uCam.w,p.y*uCam.z,1.074*d-1.037,d);}`;
  const smoke = G.program(OP.FSQ, `uniform vec2 uRes;uniform float uT,uShow,uFlick,uMus,uHouse;uniform vec3 uTone;uniform vec4 uAud,uLamp;uniform vec2 uLogo;uniform sampler2D uNoise,uSmoke;out vec4 o;
    float fbm(vec2 p){float a=0.,s=.5;for(int i=0;i<4;i++){a+=texture(uNoise,p).r*s;p=p*2.03+.17;s*=.5;}return a;}
    void main(){
      vec2 uv=gl_FragCoord.xy/uRes;float as=uRes.x/uRes.y;vec2 p=vec2((uv.x-.5)*as,uv.y);
      float d=texture(uSmoke,uv).x;d=d*(.78+.5*texture(uNoise,p*.034+vec2(uT*.0008,-uT*.0011)).g);
      // a projector somewhere above throws a cone of light down through the smoke
      vec2 q=p-vec2(0.,1.34);float a=atan(q.x,-q.y),r=length(q);
      float cone=smoothstep(.50,.06,abs(a))*smoothstep(1.9,.2,r),rays=.62+.38*texture(uNoise,vec2(a*.55+uT*.0012,uT*.0021)).g;
      vec3 c=vec3(.026,.025,.028)+vec3(.34,.33,.345)*cone*rays*(.10+.85*d)*uHouse*uFlick;
      // the lamp. smoke between it and you casts a shadow
      vec2 g=(uv-uLamp.xy)*vec2(as,1.);float l=length(g)/min(1.,.42+as*.5),oc=0.;for(int i=1;i<7;i++)oc+=texture(uSmoke,mix(uv,uLamp.xy,float(i)/7.5)).x;
      float lamp=uLamp.z*(.17*exp(-l*l*uLamp.w)+.20*exp(-l*2.4))*uFlick;
      c+=uTone*lamp*(.16+1.05*d)*exp(-oc*.26*min(1.,l*2.4));
      if(uMus>0.){ // the song: an old silver print spreads out from the logo. mist off a meadow, sun through it
        vec2 lq=(uv-uLogo)*vec2(as,1.);float rd=length(lq),R=uMus*(as*.5+1.35);
        float mist=fbm(p*vec2(.0055,.012)+vec2(uT*.0016,0.)),low=fbm(p*vec2(.009,.03)+vec2(-uT*.0024,.3));
        float e=.05+.15*smoothstep(.30,.68,mist)*(.5+.5*uAud.y)+.30*smoothstep(.62,-.05,uv.y)*(.45+.9*smoothstep(.3,.65,low))+.16*d*d*(.4+uAud.x);
        vec2 b=p-vec2(-as*.42,1.25);float an=atan(b.x,-b.y);float ray=texture(uNoise,vec2(an*.050+uT*.00030,uT*.0006)).g*.62+texture(uNoise,vec2(an*.13-uT*.0005,.4)).r*.38;
        e+=smoothstep(.36,.78,ray)*smoothstep(2.1,.1,length(b))*(.24+.24*uAud.x);
        e*=.965+.05*sin(uT*23.)*sin(uT*7.3);e*=1.-.45*uShow;
        c=mix(c,vec3(e)+vec3(dot(c,vec3(.33)))*.55,smoothstep(R,R-.12,rd));c+=vec3(.6)*exp(-pow((rd-R)*34.,2.))*(1.-uMus);}
      o=vec4(c,clamp(d,0.,1.));}`);
  const film = G.program(`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aUV;${CAM}
    out vec2 vUV;out vec3 vN,vP;void main(){vUV=aUV;vN=aN;vP=aP;gl_Position=project(aP);}`,
    `in vec2 vUV;in vec3 vN,vP;uniform sampler2D uPic,uEdge,uNext;uniform float uSlip,uNextAR,uPicAR,uBare,uFade,uFlick,uLeader,uHover,uLoop;out vec4 o;
    float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    float cov(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
    void main(){
      const vec2 S=vec2(1.66,1.20);                       // one frame of film, in world units
      vec2 uv=vUV;bool back=gl_FrontFacing;
      vec2 p=(uv-.5)*S;
      vec2 half_=mix(vec2(.80,.45),S*.5,uBare);
      float pic=cov(box(p,half_,mix(.035,.0,uBare)));
      // sprocket holes, cut clean through
      float per=S.x/10.;vec2 h=vec2(mod(p.x,per)-per*.5,abs(p.y)-.528);
      float hole=cov(box(h,vec2(.040,.030),.013))*(1.-uBare);
      float a=(1.-hole);
      // picture, cropped to fill the frame
      vec2 t0=p/(half_*2.)+.5;float ar=half_.x/half_.y;float depth=clamp((-vP.z-.15)/mix(2.6,12.,uLoop),0.,1.);
      vec2 ka=uPicAR>ar?vec2(ar/uPicAR,1.):vec2(1.,uPicAR/ar),kb=uNextAR>ar?vec2(ar/uNextAR,1.):vec2(1.,uNextAR/ar);vec3 img;
      if(uSlip<=0.)img=texture(uPic,(t0-.5)*ka+.5,depth*2.6).rgb;
      else{ // the film pulls down one frame, with a smear of speed
        float e=uSlip*uSlip*(3.-2.*uSlip),wide=sin(uSlip*3.14159);img=vec3(0.);
        for(int i=0;i<6;i++){float y=t0.y-e*1.05+(float(i)-2.5)*.02*wide;img+=y>0.?texture(uPic,(vec2(t0.x,y)-.5)*ka+.5).rgb:y<-.05?texture(uNext,(vec2(t0.x,y+1.05)-.5)*kb+.5).rgb:vec3(.004);}img/=6.;}
      vec3 stock=vec3(.050,.046,.052);
      vec2 e=vec2(uv.x,(abs(p.y)-.478)/.030);           // lettering between the holes and the picture
      vec3 n=normalize(vN);vec3 v=normalize(vec3(0.,0.,5.2)-vP);if(dot(n,v)<0.)n=-n;
      float facing=abs(dot(n,v));
      vec3 l=normalize(vec3(-.35,.9,.55));vec3 hv=normalize(l+v);
      float sheen=pow(max(dot(n,hv),0.),26.)*.55+pow(1.-facing,3.)*.38;
      float flat_=smoothstep(.93,.995,facing);
      vec3 c=stock*(.55+.8*max(dot(n,l),0.));
      float txt=texture(uEdge,vec2(uv.x,p.y>0.?(p.y-.452)/.046*.5+.5:(p.y+.498)/.046*.5)).r;
      float band=step(.452,abs(p.y))*step(abs(p.y),.498);
      c=mix(c,vec3(.68,.52,.93),txt*band*.85*(1.-uBare));
      vec3 lit=img*mix(.80,1.,flat_)*uFlick*(1.+uHover*.05);
      if(back)lit=mix(vec3(dot(lit,vec3(.33))),lit,mix(.55,.9,uLoop))*mix(.34,.95,uLoop);
      c=mix(c,lit,pic);
      c+=vec3(.93,.90,1.)*sheen*(1.-flat_)*(1.-uBare)*mix(1.,.45,pic);
      c*=mix(1.,.30,smoothstep(.12,1.,depth));
      o=vec4(c,a*uFade);if(o.a<.01)discard;}`);
  /* the lamp and everything bright, seen through whatever stands in front of it, then smeared away from the lamp: shafts of light */
  const seed = G.program(OP.FSQ, `uniform vec2 uRes;uniform vec4 uLamp;uniform vec3 uTone;uniform float uGain;uniform sampler2D uScene;out vec4 o;
    void main(){vec2 uv=gl_FragCoord.xy/uRes,e=.75/uRes;vec4 s=(texture(uScene,uv+e*vec2(1.,1.))+texture(uScene,uv+e*vec2(-1.,1.))+texture(uScene,uv+e*vec2(1.,-1.))+texture(uScene,uv-e))*.25;
      vec2 g=(uv-uLamp.xy)*vec2(uRes.x/uRes.y,1.);g/=min(1.,.42+uRes.x/uRes.y*.5);float r=dot(g,g);o=vec4(uTone*uLamp.z*(.80*exp(-r*uLamp.w*2.6)+.10*exp(-r*uLamp.w*.6))*s.a*s.a+max(s.rgb-.10,0.)*uGain,1.);}`);
  const shaft = G.program(OP.FSQ, `uniform vec2 uRes,uAt;uniform float uStep;uniform sampler2D uV;out vec4 o;
    void main(){vec2 uv=gl_FragCoord.xy/uRes,d=(uAt-uv)*uStep;vec3 c=vec3(0.);float w=1.,s=0.;for(int i=0;i<8;i++){c+=texture(uV,uv).rgb*w;s+=w;w*=.90;uv+=d;}o=vec4(c/s,1.);}`);
  const blur = G.program(OP.FSQ, `uniform vec2 uRes,uDir;uniform sampler2D uV;out vec4 o;
    void main(){vec2 uv=gl_FragCoord.xy/uRes,d=uDir/uRes;o=vec4(texture(uV,uv).rgb*.227+(texture(uV,uv+d*1.38).rgb+texture(uV,uv-d*1.38).rgb)*.316+(texture(uV,uv+d*3.23).rgb+texture(uV,uv-d*3.23).rgb)*.0703,1.);}`);
  const develop = G.program(OP.FSQ, `uniform vec2 uRes;uniform float uShafts,uBloom,uOver;uniform sampler2D uBack,uScene,uRays,uGlow,uNoise;out vec4 o;
    void main(){vec2 uv=gl_FragCoord.xy/uRes;vec4 b=texture(uBack,uv),s=texture(uScene,uv);vec3 r=texture(uRays,uv).rgb*uShafts*(.30+.95*b.a);
      vec3 c=(b.rgb+r)*s.a+s.rgb+r*uOver*(1.-s.a)+texture(uGlow,uv).rgb*uBloom*mix(uOver,1.,s.a);
      vec3 k=max(c-.72,0.);c=min(c,.72)+k/(1.+k*1.6)*mix(1.,1.,s.a);
      c*=1.-.55*pow(length((uv-.5)*vec2(1.05,.9)),2.2)*s.a;c+=(texelFetch(uNoise,ivec2(gl_FragCoord.xy)&255,0).a-.5)/130.;o=vec4(c,1.);}`);

  /* ---------- geometry ---------- */
  const SEG = 22, STRIDE = 8, vbuf = new Float32Array((SEG + 1) * 2 * STRIDE);
  const filmVAO = gl.createVertexArray(), filmVBO = gl.createBuffer();
  gl.bindVertexArray(filmVAO); gl.bindBuffer(gl.ARRAY_BUFFER, filmVBO); gl.bufferData(gl.ARRAY_BUFFER, vbuf.byteLength, gl.DYNAMIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o); });

  gl.bindVertexArray(null); const noiseTex = G.noise(), air = OP.Air(G, noiseTex), petals = OP.Petals(G);

  /* ---------- textures: each project's cover, and the lettering on the film's edge ---------- */
  const list = OP.projects, EXTRA = 3;
  const avg = document.createElement('canvas'); avg.width = avg.height = 4; const ax = avg.getContext('2d', { willReadFrequently: true });
  const edge = (label, num) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '23px gabriele, monospace'; x.textBaseline = 'middle';
    x.fillText(num, 40, 16); x.fillText(label, 150, 16); x.fillText('▸', 830, 16); x.fillText(num + 'a', 880, 16);
    x.fillText('team op', 40, 48); x.fillText('safety film', 420, 48); x.fillText(num, 940, 48); return c;
  };
  /* the blank frames at the head and tail of the film: a flower, opening frame by frame, and closing again at the other end */
  const bud = im => (step, kind) => {
    const c = document.createElement('canvas'), k = im.naturalWidth / 12; c.width = 1024; c.height = 576; const x = c.getContext('2d'), g = x.createRadialGradient(512, 250, 0, 512, 288, 560); g.addColorStop(0, '#5a585c'); g.addColorStop(.5, '#2a292c'); g.addColorStop(1, '#0c0b0d'); x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
    x.imageSmoothingQuality = 'high'; x.drawImage(im, step * k, kind * k, k, k, 512 - 330, 288 - 350, 660, 660); return c;
  };
  const frames = [];
  const ready = document.fonts ? Promise.all([document.fonts.load('23px gabriele'), document.fonts.load('700 100px stix')]).catch(() => {}) : Promise.resolve();
  for (let k = -EXTRA; k < list.length + EXTRA; k++) {
    const p = list[k], f = { k, p, pic: G.texture(k < 0 ? [9, 8, 10, 255] : undefined), edge: G.texture([0, 0, 0, 255]), glow: [.26, .25, .28] }; frames.push(f);
    ready.then(() => { G.fill(f.edge, edge(p ? p.title : 'obviouslypurple', p ? String(k + 1).padStart(2, '0') : '00')); });
  }
  { const im = new Image(); im.src = 'assets/bloom.webp'; im.decode().then(() => { const card = bud(im); frames.forEach(f => { if (!f.p) G.fill(f.pic, card(f.k < 0 ? [2, 6, 11][f.k + 3] : [10, 5, 1][f.k - list.length], 1)); }); }).catch(() => {}); }
  /* a project that is left in the gate starts to play: a handful of its pictures, one after another */
  const reel = f => f.reel ||= (() => { const all = f.p.tapes.flatMap(t => t.frames).filter(n => n !== f.p.cover), n = Math.min(6, all.length); return Array.from({ length: n }, (_, i) => all[Math.floor((i + .5) * all.length / n)]); })();
  const play = { f: null, i: -1, since: 0, slip: 0, a: null, b: null, name: '' };
  const wind = (f, moving, now, dt) => {
    if (f !== play.f || moving) { if (play.a) { G.gl.deleteTexture(play.a.t); play.a = null; } if (play.b) { G.gl.deleteTexture(play.b.t); play.b = null; } Object.assign(play, { f, i: -1, since: now, slip: 0, name: f.p ? f.p.cover : '' }); return; }
    if (!f.p || !reel(f).length || document.hidden) return;
    if (!play.b && now - play.since > (play.i < 0 ? 1500 : 1100)) { play.i = (play.i + 1) % (f.reel.length + 1); play.next = f.reel[play.i] || f.p.cover; const t = play.b = G.texture(), im = new Image(); im.src = OP.thumb(play.next); im.decode().then(() => { if (play.b === t) G.fill(t, im); }).catch(() => {}); }
    if (play.b && play.b.ready && now - play.since > (play.a ? 2100 : 2600)) { play.slip += dt / .42; if (play.slip >= 1) { if (play.a) G.gl.deleteTexture(play.a.t); play.a = play.b; play.b = null; play.slip = 0; play.since = now; play.name = play.next; } }
  };
  W.showing = () => play.name;
  const sharpen = f => { if (f.p && !f.big) { f.big = 1; G.image(f.pic, OP.full(f.p.cover)).catch(() => { f.big = 0; }); } };
  const loadCover = f => { if (!f.p || f.asked) return; f.asked = 1; G.image(f.pic, OP.thumb(f.p.cover)).then(im => { ax.drawImage(im, 0, 0, 4, 4); const d = ax.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } f.glow = [r / 4080, g / 4080, b / 4080]; }).catch(() => {}); };

  /* ---------- the path the film takes through space ----------
     flat and square-on at the gate, then curling away behind itself on both sides */
  const STEP = 1 / SEG, SPAN = 5, NS = SPAN * SEG, FL = 1.66;
  const path = [new Float32Array((NS + 1) * 9), new Float32Array((NS + 1) * 9)];
  const walk = (dir, t) => {
    const out = path[dir > 0 ? 0 : 1]; let x = 0, y = 0, z = 0, live = clamp(Math.abs(W.vel) * .05 + M.bass * .10, 0, .22);
    for (let i = 0; i <= NS; i++) {
      const s = i * STEP, o = i * 9, d = s - .56;
      const turn = (dir > 0 ? 1.72 : 1.55) * smooth(d / 1.35) + (dir > 0 ? 1.55 : 1.75) * smooth((s - 1.9) / 1.9) + (d > 0 ? Math.sin(s * 2.1 - t * .7 * dir) * .07 * smooth(d) : 0);
      const climb = (dir > 0 ? .30 : .36) * smooth((s - .9) / 1.6) + Math.sin(s * 1.5 + t * .5) * .05 * smooth(d);
      const roll = dir * (.34 * smooth(d / 1.8) - .5 * smooth((s - 2.2) / 2)) + (Math.sin(s * 2.4 - t * 1.1) * (.045 + live)) * smooth(d / .8);
      const cc = Math.cos(climb), tx = Math.cos(turn) * cc * dir, ty = Math.sin(climb), tz = -Math.sin(turn) * cc;
      // across-film vector: straight up, made square to the direction of travel, then rolled
      let ux = -ty * tx, uy = 1 - ty * ty, uz = -ty * tz; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      let nx = (ty * uz - tz * uy), ny = (tz * ux - tx * uz), nz = (tx * uy - ty * ux); if (dir < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const cr = Math.cos(roll), sr = Math.sin(roll);
      out[o] = x; out[o + 1] = y; out[o + 2] = z;
      out[o + 3] = ux * cr + nx * sr; out[o + 4] = uy * cr + ny * sr; out[o + 5] = uz * cr + nz * sr;
      out[o + 6] = nx * cr - ux * sr; out[o + 7] = ny * cr - uy * sr; out[o + 8] = nz * cr - uz * sr;
      x += tx * STEP * FL; y += ty * STEP * FL; z += tz * STEP * FL;
    }
  };
  /* the opening: before it is threaded through the gate the film runs round and round in one big loop, like a reel let go.
     the camera sits just outside it. `open` pulls the loop in from far away when the page arrives */
  const loop = { on: 0, open: 1, v: 0, dim: 0, tx: 0, ty: 0 };
  const LR = 2.35, round = (c, out) => {
    const r = LR * mix(1.9, 1, loop.open), a = c * FL / LR, sa = Math.sin(a), ca = Math.cos(a), P = .285, q = 1 / Math.hypot(1, P), wob = Math.sin(a * 1.5 + loop.t * .6) * .10;
    const N = [sa, 0, ca], T = [ca * q, P * q, -sa * q], U = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]], C = [r * sa, a * LR * P + wob, r * ca - r];
    const lean = -.13 - loop.tx * .10, dip = .21 + loop.ty * .16, yaw = loop.tx * .34 + (1 - loop.open) * 2.2; let n = 0;
    for (const v of [C, U, N]) { // turn it about its own middle, then tip it towards the lens
      let x = v[0], y = v[1], z = v[2] + (v === C ? r : 0); const x1 = x * Math.cos(yaw) + z * Math.sin(yaw), z1 = z * Math.cos(yaw) - x * Math.sin(yaw), y2 = y * Math.cos(dip) - z1 * Math.sin(dip), z2 = z1 * Math.cos(dip) + y * Math.sin(dip);
      out[n++] = x1 * Math.cos(lean) - y2 * Math.sin(lean); out[n++] = x1 * Math.sin(lean) + y2 * Math.cos(lean); out[n++] = z2;
    }
    out[2] += -LR - (w < 700 ? 1.5 : 1.6) - (1 - loop.open) * 4 - loop.dim * 3.4; out[1] += .60 * (w < 700 ? .55 : 1) + loop.dim * .5; return out;
  };
  const at = (s, out) => { const a = path[s >= 0 ? 0 : 1], f = Math.min(Math.abs(s) * SEG, NS - .001), i = f | 0, t = f - i, o = i * 9; for (let k = 0; k < 9; k++) out[k] = a[o + k] + (a[o + 9 + k] - a[o + k]) * t; return out; };

  /* ---------- camera ---------- */
  let w = 0, h = 0, dpr = 1, focal = 2, mx = 0, my = 0, cx = 0, cy = 0, scene = null, plate = null, back = null, qa = null, qb = null, qc = null; W.quality = 1;
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.75) * W.quality; w = innerWidth; h = canvas.clientHeight || innerHeight; const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (scene && canvas.width === cw && canvas.height === ch) return; canvas.width = cw; canvas.height = ch;
    if (scene) { gl.deleteRenderbuffer(scene.c); gl.deleteRenderbuffer(scene.z); gl.deleteFramebuffer(scene.f); [plate, back, qa, qb, qc].forEach(t => t.free()); }
    scene = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), z: gl.createRenderbuffer(), w: cw, h: ch }; gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, scene.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, cw, ch); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, scene.c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, scene.z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, cw, ch); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, scene.z); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const q = Math.min(1, 1100 / Math.max(w, h)); plate = G.target(cw, ch); back = G.target(w * q * .6, h * q * .6, G.half); [qa, qb, qc] = [0, 0, 0].map(() => G.target(w * q * .42, h * q * .42, G.half));
  };
  addEventListener('resize', resize); resize(); const pace = OP.pace(q => { W.quality = q; resize(); });
  /* the cursor (or a finger) drags the air along behind it */
  let px = null, py = 0; const move = e => { const x = e.clientX / w, y = e.clientY / h; mx = x - .5; my = y - .5; if (px !== null) { const vx = (x - px) * 2 * w / h, vy = -(y - py) * 2, v = Math.hypot(vx, vy); if (v > .002) air.splat(x * 2 - 1, 1 - y * 2, clamp(vx * 15, -4, 4), clamp(vy * 15, -4, 4), .13 + Math.min(.12, v * .4), Math.min(.16, v * .7)); } px = x; py = y; };
  addEventListener('pointermove', move, { passive: true }); addEventListener('touchmove', e => move(e.touches[0]), { passive: true }); addEventListener('touchstart', () => { px = null; }, { passive: true });
  // size of the strip on screen: the frame in the gate is `fw` pixels wide, centred `yy` pixels down
  const fit = () => { const fw = Math.min(w * (w < 700 ? .84 : .47), (h - 375) * 4 / 3, 1040); return { fw: Math.max(fw, 230), yy: h < 520 ? 62 + Math.max(fw, 230) * .375 : h * .5 - (w < 700 ? 34 : 18) }; };
  W.fit = fit;

  /* what the petals are up to. main.js fills this in: a word and where it sits, how far you have flown through it, how many are about */
  W.scene = { word: 'loose', x: innerWidth / 2, y: innerHeight / 2, hh: innerHeight * .3, fly: 0, some: 0, lamp: 0, hush: null };

  /* ---------- draw ---------- */
  let flick = 1, tone = [.9, .87, .93], lamp = [.5, .5, 0, 7], hover = 0, lastY = 0, word = '', lx = 0, ly = 0, some = 0, warm = 0, soft = [0, 0, 0, 0, 0]; const A = new Float32Array(9), B9 = new Float32Array(9);
  /* which picture is under this point of the screen, while the film is running loose */
  const toScreen = (x, y, z) => { const d = 5.2 - z; return [((x - cx) / d + cx / 5.2) * focal * h / 2 + w / 2, h / 2 - ((y - cy) / d + cy / 5.2) * focal * h / 2, z]; };
  W.under = (X, Y) => {
    let best = null; if (loop.on < .9 || loop.dim > .1) return null; const N = list.length;
    for (let j = Math.ceil(W.pos - 5); j < W.pos + 5; j++) {
      const f = frames[(j % N + N) % N + EXTRA], q = [[-.48, -.45], [.48, -.45], [.48, .45], [-.48, .45]].map(([a, b]) => { round(j - W.pos + a, A); return toScreen(A[0] + A[3] * b, A[1] + A[4] * b, A[2] + A[5] * b); });
      const zz = (q[0][2] + q[1][2]) / 2; let side = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; side += Math.sign((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])); }
      if (Math.abs(side) === 4 && zz > -3.4 && (!best || zz > best.z)) { const xs = q.map(p => p[0]), ys = q.map(p => p[1]); best = { z: zz, j, p: f.p, rect: [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] }; }
    }
    return best;
  };
  W.loop = loop;
  const rectWorld = r => { const k = 5.2 / focal * 2 / h; return [(r.left + r.width / 2 - w / 2) * k, -(r.top + r.height / 2 - h / 2) * k, r.width * k, r.height * k]; };
  W.frame = (now, dt, raw) => {
    if (W.paused) return;
    const t = now / 1000, F = fit(), as = w / h, D = W.scene; focal = 5.2 * F.fw * 2 / h / 1.6;
    // on the way in the film comes up out of the dark. after that it moves with the page
    const top = W.top || 0, far = 0, y0 = -(F.yy + (top > 0 ? top * .10 : top) - h / 2) * 2 / h * 5.2 / focal;
    // the film is a spring that chases the scroll position
    // before the scroll takes hold of it, it runs by itself
    const hold = W.hold; loop.t = t; loop.tx += (lx - loop.tx) * Math.min(1, dt * 3); loop.ty += (ly - loop.ty) * Math.min(1, dt * 3); loop.dim += ((W.dim || 0) - loop.dim) * Math.min(1, dt * 3.2); loop.on = W.wild;
    for (let left = Math.min(raw || dt, .2), k; left > 0; left -= k) { k = Math.min(left, 1 / 60); W.vel += (((W.target - W.pos) * 62 - W.vel * 15) * hold + ((loop.slow ? .06 : .34) - W.vel) * (1 - hold) * 1.7) * k; W.pos += W.vel * k; }
    if (hold <= 0) { const N = list.length; if (W.pos > 8) W.pos -= N; if (W.pos < 8 - N) W.pos += N; }
    cx += (mx * .55 - cx) * Math.min(1, dt * 3); cy += (-my * .35 - cy) * Math.min(1, dt * 3); lx += (mx - lx) * Math.min(1, dt * 2.2); ly += (my - ly) * Math.min(1, dt * 2.2);
    flick += (.965 + R() * .05 - flick) * .35; hover += ((W.hover ? 1 : 0) - hover) * .15; some += (D.some - some) * Math.min(1, dt * (D.some > some ? 6 : 1.6));

    /* the air, then everything it carries */
    const spot = [(D.x / w * 2 - 1) * as, 1 - D.y / h * 2, D.hh / h * 2], shift = D.word === word ? spot[1] - lastY : 0, moved = -W.scrollV / h * 2; lastY = spot[1]; word = D.word; petals.set(D.word);
    if (Math.abs(W.scrollV) > 60 && W.show > 0) air.splat((R() * 2 - 1) * .8, (R() * 2 - 1) * .7, clamp(-W.vel * .22, -1.4, 1.4), clamp(W.scrollV * .0004, -.8, .8), .3, .02);
    const hit = M.on && M.beat > .55; if (!hit) warm = 0; else if (!warm) { warm = 1; for (const s of [-1, 1]) air.splat(s * .86, -.75, -s * .15 * M.k, .8 * M.beat * M.k * clamp(as, .5, 1), .26 * Math.min(1, as), .07); if (petals.mode === 1) petals.boom = [spot[0], spot[1], .15 * M.beat * M.k]; }
    if (W.gust > .02) { const g = W.gust; air.splat((R() * 2 - 1) * .9, R() * .9 - .9, (R() - .3) * g * .2, g * .28, .3, .02); } W.gust *= Math.exp(-dt * 2.2);
    air.step(dt, t % 4000, as, clamp(-moved * .25, -2, 2), .75 + 1.1 * M.k + (petals.mode === 1 && petals.age > 1 && petals.age < 4 ? 2.4 : 0)); petals.step(dt, t, as, air.vel, spot, clamp(shift, -1, 1), M.beat * M.k, (1 - .86 * M.k) * mix(.16, 1, smooth((petals.age - 3) / 1.5)) * clamp(spot[2] / .6, .35, 1)); if (W.dry) return;

    /* the lamp: behind the word, or inside the picture that is in the gate */
    const wild = W.wild, cur = frames[clamp(Math.round(W.pos) + EXTRA, 0, frames.length - 1)], show = W.show * (1 - W.sheet) * (1 - wild), e = Math.min(1, dt * 4), shut = show > .5;
    const lit = shut ? cur.glow.map(v => .10 + v * 1.25) : [.93, .90, .97]; for (let i = 0; i < 3; i++) tone[i] += (lit[i] - tone[i]) * e;
    const go = shut ? [.5, 1 - (F.yy + top) / h, 1.2 * show, 2.6] : [clamp(D.x / w, .1, .9) + lx * .30, 1 - D.y / h - ly * .34 - .03, D.lamp * (petals.mode === 1 ? mix(.5, 1, smooth(petals.age / 2.6)) : 1) * (1 + D.fly * .5 + M.beat * M.k * .4) * (1 - .68 * M.k), mix(6.5, 3.2, D.fly)];
    for (let i = 0; i < 4; i++) lamp[i] += (go[i] - lamp[i]) * (i < 2 && !shut && Math.abs(go[1] - lamp[1]) < .5 ? Math.min(1, dt * 9) : e);
    G.pass(smoke, back, { uNoise: noiseTex, uSmoke: air.smoke, uRes: [back.w, back.h], uT: t % 4000, uShow: show, uFlick: flick, uHouse: 1 - .7 * show, uTone: tone, uLamp: lamp, uMus: M.k, uAud: [M.bass, M.mid, M.high, M.beat], uLogo: [W.logo[0] / w, 1 - W.logo[1] / h] });

    /* film and petals. alpha holds how much of the background still shows through */
    G.into(scene); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    // petals keep away from anything you are meant to read
    let H = null; if (D.hush) for (const el of D.hush) { const r = el.getBoundingClientRect(); if (r.height) H = H ? { left: Math.min(H.left, r.left), right: Math.max(H.right, r.right), top: Math.min(H.top, r.top), bottom: Math.max(H.bottom, r.bottom) } : r; } const to = H ? [((H.left + H.right) / w - 1) * as, 1 - (H.top + H.bottom) / h, (H.right - H.left) / h, (H.bottom - H.top) / h, 1] : [...soft.slice(0, 4), 0]; if (soft[4] < .03) soft = [...to.slice(0, 4), soft[4]]; for (let i = 0; i < 5; i++) soft[i] += (to[i] - soft[i]) * Math.min(1, dt * (i < 4 ? 20 : 4));
    const cam = [cx * W.show, cy * W.show, focal, as];
    if (W.show > .002) {
      walk(1, t); walk(-1, t); wind(cur, Math.abs(W.pos - cur.k) > .06 || W.sheet > 0 || W.show < .98 || wild > .001, now, dt);
      gl.useProgram(film.p); gl.uniform4fv(film.u.uCam, cam); gl.uniform1i(film.u.uPic, 0); gl.uniform1i(film.u.uEdge, 1); gl.uniform1i(film.u.uNext, 2); gl.uniform1f(film.u.uFlick, .985 + (flick - .98) * .5);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.blendFuncSeparate(gl.ONE, gl.ZERO, gl.ZERO, gl.ZERO); gl.bindVertexArray(filmVAO); gl.bindBuffer(gl.ARRAY_BUFFER, filmVBO);
      const slots = [], reach = 9.6; if (wild > 0) { const N = list.length; for (let j = Math.ceil(W.pos - reach); j < W.pos + reach; j++) slots.push([frames[(j % N + N) % N + EXTRA], j]); } else for (const f of frames) slots.push([f, f.k]);
      gl.uniform1f(film.u.uLoop, wild);
      for (const [f, j] of slots) {
        const c = j - W.pos, m0 = W.sheet; if ((Math.abs(c) > SPAN - .6 && !(m0 > 0 && f.p) && wild <= 0) || (m0 >= 1)) continue;
        loadCover(f); if (Math.abs(c) < 1.3 && (wild <= 0 || Math.abs(W.vel) < 1)) sharpen(f);
        // when the contact sheet opens, every frame leaves the ribbon and flies to its own cell
        let m = 0, tw = null, spin = 0;
        if (m0 > 0) { if (!f.p) m = m0; else { const r = W.cell(f.k); m = OP.ease.inOut(clamp(m0 * 1.7 - (f.k % 6) * .11)); if (r) { tw = rectWorld(r); spin = Math.sin(m * Math.PI) * (f.k % 2 ? 1 : -1) * .7; } } }
        for (let i = 0; i <= SEG; i++) {
          at(clamp(c - .5 + i / SEG, -SPAN + .01, SPAN - .01), A); let y1 = y0;
          if (wild > 0) { round(c - .5 + i / SEG, B9); for (let n = 0; n < 9; n++) A[n] = mix(A[n], B9[n], wild); y1 *= 1 - wild; }
          for (let e = 0; e < 2; e++) {
            const o = (i * 2 + e) * STRIDE, q = (e - .5) * 1.2; let X = A[0] + A[3] * q, Y = A[1] + A[4] * q + y1, Z = A[2] + A[5] * q - far * 7, nx = A[6], ny = A[7], nz = A[8];
            if (tw) { const gx = (i / SEG - .5) * tw[2], co = Math.cos(spin), si = Math.sin(spin); X = mix(X, tw[0] + gx * co, m); Y = mix(Y, tw[1] + q / 1.2 * tw[3], m); Z = mix(Z, gx * si, m) + Math.sin(m * Math.PI) * .7; nx = mix(nx, 0, m); ny = mix(ny, 0, m); nz = mix(nz, 1, m); }
            vbuf[o] = X; vbuf[o + 1] = Y; vbuf[o + 2] = Z; vbuf[o + 3] = nx; vbuf[o + 4] = ny; vbuf[o + 5] = nz; vbuf[o + 6] = i / SEG; vbuf[o + 7] = e;
          }
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, vbuf); const on = f === play.f && f === cur && wild <= 0, lead = wild > 0 && j !== f.k && frames[j + EXTRA], pic = on && play.a || f.pic, next = on && play.slip > 0 && play.b || lead && lead.pic || pic; G.bind(0, pic); G.bind(1, f.edge); G.bind(2, next); gl.uniform1f(film.u.uSlip, next === pic ? 0 : lead ? smooth((.5 - wild) / .4) : play.slip); gl.uniform1f(film.u.uNextAR, next.w / next.h);
        gl.uniform1f(film.u.uPicAR, pic.w / pic.h); gl.uniform1f(film.u.uBare, tw ? m : 0); gl.uniform1f(film.u.uHover, wild > .5 ? (j === loop.over ? 4 : 0) : Math.abs(c) < .5 ? hover : 0);
        gl.uniform1f(film.u.uFade, W.show * (f.p ? (Math.abs(c) > SPAN - .7 && wild <= 0 ? m : 1) : 1 - m0) * mix(j === f.k || lead ? smooth((SPAN - .6 - Math.abs(c)) * 2 + (tw ? 9 : 0)) : 0, smooth((reach - Math.abs(c)) * 1.2), wild > 0 ? smooth(wild * 1.6) : 0) * (1 - loop.dim * .7));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2);
      }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }

    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    petals.draw({ cam: [cx * .4, cy * .4, 0, W.show], tilt: [-lx * .55, -ly * .40], as, t, fly: D.fly, some: some * W.petals * clamp(.4 + W.quality * .7, .7, 1), big: W.petals > .02 ? W.petals * (1 - W.sheet * .5) : 0, mono: M.k, light: [(lamp[0] * 2 - 1) * as, lamp[1] * 2 - 1, lamp[2]], where: spot, hush: soft, beat: M.beat * M.k });
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);

    /* develop the picture */
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plate.f); gl.blitFramebuffer(0, 0, scene.w, scene.h, 0, 0, plate.w, plate.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const q = [qa.w, qa.h], from = [lamp[0], lamp[1]];
    G.pass(seed, qa, { uScene: plate, uRes: q, uLamp: lamp, uTone: tone, uGain: mix(.8, .55, W.show) });
    G.pass(blur, qb, { uV: qa, uRes: q, uDir: [1.6, 0] }); G.pass(blur, qc, { uV: qb, uRes: q, uDir: [0, 1.6] });
    G.pass(shaft, qb, { uV: qa, uRes: q, uAt: from, uStep: .11 }); G.pass(shaft, qa, { uV: qb, uRes: q, uAt: from, uStep: .11 / 7 });
    G.pass(develop, null, { uBack: back, uScene: plate, uRays: qa, uGlow: qc, uNoise: noiseTex, uRes: [canvas.width, canvas.height], uShafts: mix(1.15, 2.1, show) * flick, uBloom: mix(.34, .26, show), uOver: mix(.55, .12, show) });

    pace(raw);
  };
  /* a puff of air out of one point on the screen */
  W.burst = (x, y, k = 1.6) => { petals.boom = [(x / w * 2 - 1) * w / h, 1 - y / h * 2, k]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; air.splat(x / w * 2 - 1 + Math.cos(a) * .06, 1 - y / h * 2 + Math.sin(a) * .06, Math.cos(a) * k, Math.sin(a) * k, .12, .2); } };
  W.stir = (x, y, vx, vy, r = .3, puff = .1) => air.splat(x, y, vx, vy, r, puff);
  W.petalsNow = petals;
  W.petals = 0; W.scrollV = 0; W.wild = 0; W.hold = 1; W.dim = 0; W.logo = [innerWidth / 2, 60]; W.cell = () => null;
  W.list = frames;
})(); } catch (e) { // a graphics card that can't manage it gets the plain version
  console.error(e); OP.world.ok = false; document.documentElement.classList.add('no-world'); OP.$('#world')?.remove();
}

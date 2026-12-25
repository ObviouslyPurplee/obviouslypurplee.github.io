/* the canvas behind the home page: projector smoke, petals, and the ribbon of film */
(() => {
  const { clamp, mix, smooth, still, music: M } = OP;
  const canvas = OP.$('#world');
  const G = still ? null : OP.GL(canvas, { antialias: true });
  const W = OP.world = { ok: !!G, pos: -3, target: -3, vel: 0, show: 0, sheet: 0, gust: 0, focusRect: null, paused: false };
  if (!G) { document.documentElement.classList.add('no-world'); canvas.remove(); return; }
  const { gl } = G;

  /* ---------- shaders ---------- */
  const CAM = `uniform vec4 uCam;/* x,y offset, focal, aspect */
    vec4 project(vec3 p){p.xy-=uCam.xy;float d=5.2-p.z;p.xy+=uCam.xy*d/5.2;return vec4(p.x*uCam.z/uCam.w,p.y*uCam.z,1.074*d-1.037,d);}`;
  const smoke = G.program(OP.FSQ, `uniform vec2 uRes;uniform float uT,uShow,uFlick,uMus;uniform vec3 uGlow;uniform vec4 uAud;uniform vec2 uAt,uLogo;uniform sampler2D uNoise;out vec4 o;
    float fbm(vec2 p){float a=0.,s=.5;for(int i=0;i<4;i++){a+=texture(uNoise,p).r*s;p=p*2.03+.17;s*=.5;}return a;}
    void main(){
      vec2 uv=gl_FragCoord.xy/uRes;float as=uRes.x/uRes.y;vec2 p=vec2((uv.x-.5)*as,uv.y);
      // a projector somewhere above throws a cone of light down through the smoke
      vec2 q=p-vec2(0.,1.34);float a=atan(q.x,-q.y),r=length(q);
      float cone=smoothstep(.50,.06,abs(a))*smoothstep(1.9,.2,r);
      float rays=.62+.38*texture(uNoise,vec2(a*.55+uT*.0012,uT*.0021)).g;
      float s=fbm(p*.0105*vec2(1.,1.25)+vec2(uT*.00055,-uT*.0008));
      float s2=fbm(p*.021+vec2(-uT*.0009,uT*.0004)+s*.02);
      float m=smoothstep(.28,.70,s*.6+s2*.42);
      vec3 c=vec3(.030,.029,.031)+vec3(.36,.35,.355)*cone*rays*(.16+.95*m)*(1.-.62*uShow)*uFlick;
      // the frame in the gate lights the smoke behind it with its own colours
      vec2 g=(uv-uAt)*vec2(as,1.);c+=uGlow*(exp(-dot(g,g)*2.6)*.55*(.35+.9*m))*uShow;
      if(uMus>0.){ // the song: colour spreads out from the logo, and the lights move with it
        vec2 lq=(uv-uLogo)*vec2(as,1.);float rd=length(lq)+.10*(s-.45),R=uMus*(as*.5+1.35);
        float n1=smoothstep(.34,.62,fbm(p*.0075+vec2(uT*.0021,-uT*.0013))),n2=smoothstep(.46,.68,fbm(p*.0115+vec2(-uT*.0017,uT*.0023)+.4));
        vec3 pal=mix(mix(vec3(.24,.07,.72),vec3(.80,.10,.46),n1),vec3(1.,.55,.16),n2*.62);
        vec3 e=vec3(.045,.018,.085)+pal*(.13+.52*m)*(.50+.75*uAud.x)*(.55+.55*uv.y);
        for(int i=0;i<5;i++){ // five stage lights, swinging
          float k=float(i)-2.;vec2 b=p-vec2(k*.36,1.12);float an=atan(b.x,-b.y)+k*.10-.42*sin(uT*.55+k*1.9)*(.6+.4*sin(uT*.21+k));
          float lv=i==0||i==3?uAud.x:(i==2?uAud.y:uAud.z);vec3 col=i==0||i==4?vec3(1.,.30,.66):(i==2?vec3(1.,.74,.34):vec3(.52,.30,1.));
          e+=col*exp(-an*an*210.)*smoothstep(1.75,.05,length(b))*(.20+.80*m)*(.16+.95*lv);}
        float line=0.;for(int i=0;i<3;i++){float k=float(i),y=.15+.035*k+(.016+.075*(i==0?uAud.x:i==1?uAud.y:uAud.z))*sin(p.x*(4.2+k*1.7)+uT*(1.5+k*.6))*sin(p.x*1.3-uT*.5+k);line+=.0021/(abs(uv.y-y)+.0022)*(.35+.65*uAud.y);}
        e+=mix(vec3(1.,.42,.75),vec3(1.,.80,.42),uv.x)*min(line,1.6)*.42;
        e*=1.-.50*uShow;float inside=smoothstep(R,R-.30,rd);c=mix(c,e,inside);
        c+=vec3(1.,.55,.80)*exp(-pow((rd-R)*30.,2.))*(1.-uMus)*.55;}
      c*=1.-.55*pow(length((uv-.5)*vec2(1.05,.9)),2.2);
      c+=(texture(uNoise,gl_FragCoord.xy/256.).a-.5)/170.;
      o=vec4(c,1.);}`);
  const film = G.program(`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aUV;${CAM}
    out vec2 vUV;out vec3 vN,vP;void main(){vUV=aUV;vN=aN;vP=aP;gl_Position=project(aP);}`,
    `in vec2 vUV;in vec3 vN,vP;uniform sampler2D uPic,uEdge;uniform float uPicAR,uBare,uFade,uFlick,uLeader,uHover;out vec4 o;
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
      vec2 t=p/(half_*2.)+.5;float ar=half_.x/half_.y;t=(t-.5)*(uPicAR>ar?vec2(ar/uPicAR,1.):vec2(1.,uPicAR/ar))+.5;
      float depth=clamp((-vP.z-.15)/2.6,0.,1.);
      vec3 img=texture(uPic,t,depth*2.6).rgb;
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
      if(back)lit=mix(vec3(dot(lit,vec3(.33))),lit,.55)*.34;
      c=mix(c,lit,pic);
      c+=vec3(.93,.90,1.)*sheen*(1.-flat_)*(1.-uBare)*mix(1.,.45,pic);
      c*=mix(1.,.24,smoothstep(.12,1.,depth));
      o=vec4(c,a*uFade);if(o.a<.01)discard;}`);
  const petal = G.program(`layout(location=0) in vec2 aG;layout(location=1) in vec4 aI;layout(location=2) in vec4 aR;${CAM}
    out vec2 vG;out vec3 vN;out float vS,vH;
    vec3 rot(vec3 p,vec3 r){float c=cos(r.x),s=sin(r.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(r.y);s=sin(r.y);p.xz=mat2(c,-s,s,c)*p.xz;c=cos(r.z);s=sin(r.z);p.xy=mat2(c,s,-s,c)*p.xy;return p;}
    vec3 sh(vec2 g){return vec3(g.x*.78,g.y,.34*g.x*g.x+.26*g.y*g.y-.12*g.y+.05*sin(g.y*4.+aR.w)*g.x);}
    void main(){vec3 q=sh(aG),dx=sh(aG+vec2(.02,0.))-q,dy=sh(aG+vec2(0.,.02))-q;
      vN=rot(normalize(cross(dx,dy)),aR.xyz);vG=aG;vS=aI.w;vH=fract(aR.w*1.7);gl_Position=project(aI.xyz+rot(q,aR.xyz)*aI.w);
      vS=clamp(abs(aI.z+.4)*.22+(aI.z>1.4?.5:0.),0.,1.);}`,
    `in vec2 vG;in vec3 vN;in float vS,vH;uniform float uAlpha,uMus;out vec4 o;
    void main(){
      // heart-notched outline: wide shoulders, a small notch at the tip, narrow at the stem
      float y=vG.y*.5+.5,w=.86*pow(sin(3.14159*pow(clamp(y*.93+.02,0.,1.),.72)),.62);
      float notch=smoothstep(.16,0.,abs(vG.x))*.13;float top=.95-notch-.10*vG.x*vG.x;
      float d=max(abs(vG.x)-w,(vG.y-top));float soft=.02+vS*.42;
      float a=smoothstep(soft*.5,-soft*.5-.01,d+vS*.16);if(a<.01)discard;
      vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
      vec3 l=normalize(vec3(-.2,.95,.35));float dif=max(dot(n,l),0.),thru=max(dot(-n,l),0.);
      float vein=.5+.5*sin(vG.x*26./(1.1+y)+sin(vG.y*3.)*1.2);
      vec3 base=mix(vec3(.36,.17,.62),vec3(.86,.78,.95),smoothstep(.02,.78,y+.18*abs(vG.x)));
      vec3 warm=vH<.34?vec3(1.,.70,.26):(vH<.68?vec3(1.,.34,.62):vec3(.62,.38,1.));base=mix(base,warm*(.55+.6*base.g),uMus);
      vec3 c=base*(.16+.22*uMus+.80*dif+.50*thru)*(1.-.07*vein*(1.-vS));
      c+=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),22.)*.10;
      o=vec4(c,a*uAlpha);}`);

  /* ---------- geometry ---------- */
  const SEG = 22, STRIDE = 8, vbuf = new Float32Array((SEG + 1) * 2 * STRIDE);
  const filmVAO = gl.createVertexArray(), filmVBO = gl.createBuffer();
  gl.bindVertexArray(filmVAO); gl.bindBuffer(gl.ARRAY_BUFFER, filmVBO); gl.bufferData(gl.ARRAY_BUFFER, vbuf.byteLength, gl.DYNAMIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o); });

  const N = innerWidth < 700 ? 16 : 34, PG = 9, pv = [], pi = [];
  for (let y = 0; y <= PG; y++) for (let x = 0; x <= PG; x++) pv.push(x / PG * 2 - 1, y / PG * 2 - 1);
  for (let y = 0; y < PG; y++) for (let x = 0; x < PG; x++) { const a = y * (PG + 1) + x; pi.push(a, a + 1, a + PG + 1, a + 1, a + PG + 2, a + PG + 1); }
  const petalVAO = gl.createVertexArray(), inst = new Float32Array(N * 8), instVBO = gl.createBuffer();
  gl.bindVertexArray(petalVAO); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pv), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(pi), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, instVBO); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  [1, 2].forEach((i, k) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(i, 1); });
  gl.bindVertexArray(null);
  const R = Math.random, noiseTex = G.noise();
  const petals = Array.from({ length: N }, (_, i) => ({ z: i / N < .82 ? -3.6 + i / N * 3.6 : 1.5 + R() * .9, x: 0, y: 0, s: .075 + R() * .075, r: [R() * 6, R() * 6, R() * 6], w: [(R() - .5) * 1.5, (R() - .5) * 1.9, (R() - .5) * 1.1], ph: R() * 6.28, v: .15 + R() * .16, kx: 0, ky: 0, u: R() * 2 - 1, q: R() }));

  /* ---------- textures: each project's cover, and the lettering on the film's edge ---------- */
  const list = OP.projects, EXTRA = 3;
  const avg = document.createElement('canvas'); avg.width = avg.height = 4; const ax = avg.getContext('2d', { willReadFrequently: true });
  const edge = (label, num) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '23px gabriele, monospace'; x.textBaseline = 'middle';
    x.fillText(num, 40, 16); x.fillText(label, 150, 16); x.fillText('▸', 830, 16); x.fillText(num + 'a', 880, 16);
    x.fillText('team op', 40, 48); x.fillText('safety film', 420, 48); x.fillText(num, 940, 48); return c;
  };
  const endCard = (txt, i) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const x = c.getContext('2d'); x.fillStyle = '#c9c5bd'; x.fillRect(0, 0, 1024, 576);
    x.fillStyle = '#1d1b1e'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `700 ${104}px "stix", serif`; const m = x.measureText(txt);
    x.fillText(txt, 512, 288 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); return c;
  };
  const frames = [];
  const ready = document.fonts ? Promise.all([document.fonts.load('23px gabriele'), document.fonts.load('700 100px stix')]).catch(() => {}) : Promise.resolve();
  for (let k = -EXTRA; k < list.length + EXTRA; k++) {
    const p = list[k], f = { k, p, pic: G.texture(k < 0 ? [9, 8, 10, 255] : undefined), edge: G.texture([0, 0, 0, 255]), glow: k < 0 ? [.05, .04, .06] : [.3, .28, .32] }; frames.push(f);
    ready.then(() => { G.fill(f.edge, edge(p ? p.title : 'obviouslypurple', p ? String(k + 1).padStart(2, '0') : '00')); if (k >= list.length) G.fill(f.pic, endCard('fin')); });
  }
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
  const at = (s, out) => { const a = path[s >= 0 ? 0 : 1], f = Math.min(Math.abs(s) * SEG, NS - .001), i = f | 0, t = f - i, o = i * 9; for (let k = 0; k < 9; k++) out[k] = a[o + k] + (a[o + 9 + k] - a[o + k]) * t; return out; };

  /* ---------- camera ---------- */
  let w = 0, h = 0, dpr = 1, focal = 2, mx = 0, my = 0, cx = 0, cy = 0, fy = 0;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.75) * W.quality; w = innerWidth; h = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  };
  W.quality = 1; addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => { mx = e.clientX / w - .5; my = e.clientY / h - .5; }, { passive: true });
  // size of the strip on screen: the frame in the gate is `fw` pixels wide, centred `yy` pixels down
  const fit = () => { const fw = Math.min(w * (w < 700 ? .84 : .47), (h - 375) * 4 / 3, 1040); return { fw: Math.max(fw, 230), yy: h * .5 - (w < 700 ? 34 : 18) }; };
  W.fit = fit;

  /* ---------- draw ---------- */
  let last = 0, flick = 1, glow = [.2, .2, .2], hover = 0, slow = 0; const A = new Float32Array(9);
  const rectWorld = r => { const k = 5.2 / focal * 2 / h; return [(r.left + r.width / 2 - w / 2) * k, -(r.top + r.height / 2 - h / 2) * k, r.width * k, r.height * k]; };
  W.frame = (now, dt, raw) => {
    if (W.paused) return;
    const t = now / 1000, F = fit(); focal = 5.2 * F.fw * 2 / h / 1.6;
    const y0 = -(F.yy + (W.top || 0) - h / 2) * 2 / h * 5.2 / focal;
    // the film is a spring that chases the scroll position
    for (let left = Math.min(raw || dt, .2), k; left > 0; left -= k) { k = Math.min(left, 1 / 60); W.vel += ((W.target - W.pos) * 62 - W.vel * 15) * k; W.pos += W.vel * k; }
    cx += (mx * .55 - cx) * Math.min(1, dt * 3); cy += (-my * .35 - cy) * Math.min(1, dt * 3);
    flick += (.965 + R() * .05 - flick) * .35; hover += ((W.hover ? 1 : 0) - hover) * .15;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearDepth(1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    const cur = frames[clamp(Math.round(W.pos) + EXTRA, 0, frames.length - 1)]; for (let i = 0; i < 3; i++) glow[i] += (cur.glow[i] - glow[i]) * Math.min(1, dt * 4);

    gl.useProgram(smoke.p); G.bind(0, noiseTex); gl.uniform1i(smoke.u.uNoise, 0); gl.uniform2f(smoke.u.uRes, canvas.width, canvas.height); gl.uniform1f(smoke.u.uT, t);
    gl.uniform1f(smoke.u.uShow, W.show * (1 - W.sheet)); gl.uniform1f(smoke.u.uFlick, flick); gl.uniform3fv(smoke.u.uGlow, glow); gl.uniform1f(smoke.u.uMus, M.k); gl.uniform4f(smoke.u.uAud, M.bass, M.mid, M.high, M.beat); gl.uniform2f(smoke.u.uLogo, W.logo[0] / w, 1 - W.logo[1] / h); gl.uniform2f(smoke.u.uAt, .5, 1 - (F.yy + (W.top || 0)) / h); gl.drawArrays(gl.TRIANGLES, 0, 3);

    const cam = [cx * W.show, cy * W.show, focal, w / h];
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);

    if (W.show > .002) {
      walk(1, t); walk(-1, t);
      gl.useProgram(film.p); gl.uniform4fv(film.u.uCam, cam); gl.uniform1i(film.u.uPic, 0); gl.uniform1i(film.u.uEdge, 1); gl.uniform1f(film.u.uFlick, .985 + (flick - .98) * .5);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.BLEND); gl.bindVertexArray(filmVAO); gl.bindBuffer(gl.ARRAY_BUFFER, filmVBO);
      for (const f of frames) {
        const c = f.k - W.pos, m0 = W.sheet; if ((Math.abs(c) > SPAN - .6 && !(m0 > 0 && f.p)) || (m0 >= 1)) continue;
        loadCover(f); if (Math.abs(c) < 1.3) sharpen(f);
        // when the contact sheet opens, every frame leaves the ribbon and flies to its own cell
        let m = 0, tw = null, spin = 0;
        if (m0 > 0) { if (!f.p) m = m0; else { const r = W.cell(f.k); m = OP.ease.inOut(clamp(m0 * 1.7 - (f.k % 6) * .11)); if (r) { tw = rectWorld(r); spin = Math.sin(m * Math.PI) * (f.k % 2 ? 1 : -1) * .7; } } }
        for (let i = 0; i <= SEG; i++) {
          at(clamp(c - .5 + i / SEG, -SPAN + .01, SPAN - .01), A);
          for (let e = 0; e < 2; e++) {
            const o = (i * 2 + e) * STRIDE, q = (e - .5) * 1.2; let X = A[0] + A[3] * q, Y = A[1] + A[4] * q + y0, Z = A[2] + A[5] * q, nx = A[6], ny = A[7], nz = A[8];
            if (tw) { const gx = (i / SEG - .5) * tw[2], co = Math.cos(spin), si = Math.sin(spin); X = mix(X, tw[0] + gx * co, m); Y = mix(Y, tw[1] + q / 1.2 * tw[3], m); Z = mix(Z, gx * si, m) + Math.sin(m * Math.PI) * .7; nx = mix(nx, 0, m); ny = mix(ny, 0, m); nz = mix(nz, 1, m); }
            vbuf[o] = X; vbuf[o + 1] = Y; vbuf[o + 2] = Z; vbuf[o + 3] = nx; vbuf[o + 4] = ny; vbuf[o + 5] = nz; vbuf[o + 6] = i / SEG; vbuf[o + 7] = e;
          }
        }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, vbuf); G.bind(0, f.pic); G.bind(1, f.edge);
        gl.uniform1f(film.u.uPicAR, f.pic.w / f.pic.h); gl.uniform1f(film.u.uBare, tw ? m : 0); gl.uniform1f(film.u.uHover, Math.abs(c) < .5 ? hover : 0);
        gl.uniform1f(film.u.uFade, W.show * (f.p ? (Math.abs(c) > SPAN - .7 ? m : 1) : 1 - m0) * smooth((SPAN - .6 - Math.abs(c)) * 2 + (tw ? 9 : 0)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2);
      }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND);
    }

    // petals tumble on their own, and scatter when something lands or the page moves fast
    const vx = w / h * 5.2 / focal, vy = 5.2 / focal; W.gust *= Math.exp(-dt * 2.2); if (M.on) W.gust = Math.max(W.gust, M.beat * .55 * M.k);
    petals.forEach((p, i) => {
      const k = (5.2 - p.z) / 5.2, bx = vx * k * 1.08, by = vy * k * 1.1;
      if (p.y === 0 && p.x === 0) { p.x = p.u * bx; p.y = (p.q * 2 - 1) * by; }
      const sway = Math.sin(t * .8 + p.ph) * .16 + .05; const away = p.x >= 0 ? 1 : -1;
      p.x += (sway + away * W.gust * 1.6 / k) * dt; p.y += (-p.v + Math.sin(t * 1.3 + p.ph * 2) * .06 + W.gust * .55 + W.scrollV * .0011 * k) * dt;
      for (let a = 0; a < 3; a++) p.r[a] += p.w[a] * dt * (1 + W.gust * 3 + Math.abs(W.scrollV) * .0008);
      if (p.y < -by) { p.y = by; p.x = (R() * 2 - 1) * bx; } if (p.y > by * 1.02) p.y = -by; if (p.x > bx) p.x = -bx; if (p.x < -bx) p.x = bx;
      inst.set([p.x, p.y, p.z, p.s * (p.z > 1 ? 1.15 * (1 - smooth(W.show * 1.6)) : 1.25) * vy / 1.6, p.r[0], p.r[1], p.r[2], p.ph], i * 8);
    });
    gl.useProgram(petal.p); gl.uniform4fv(petal.u.uCam, cam); gl.uniform1f(petal.u.uMus, M.k); gl.uniform1f(petal.u.uAlpha, .95 * W.petals * (1 - W.sheet * .5)); gl.depthMask(false);
    gl.bindVertexArray(petalVAO); gl.bindBuffer(gl.ARRAY_BUFFER, instVBO); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst);
    gl.drawElementsInstanced(gl.TRIANGLES, pi.length, gl.UNSIGNED_SHORT, 0, N); gl.depthMask(true); gl.bindVertexArray(null);

    // slow machine: quietly render fewer pixels rather than drop frames
    if (raw > .03 && !OP.steady) { if (++slow > 50 && W.quality > .5) { W.quality -= .2; slow = 0; resize(); } } else if (slow) slow -= .5;
  };
  W.petals = 0; W.scrollV = 0; W.logo = [innerWidth / 2, 60]; W.cell = () => null;
  W.list = frames;
})();

/* the opening film. each shot is one of the project pictures plus a map of how far away everything in it is,
   so a camera can really move through it, mist can sit behind the trees and petals can pass in front of them.
   a shot starts as a black and white print, and its colour comes in from whatever is lighting the scene. */
(() => {
  /* pic: files in img/shots, made from the picture named in src. id: the project it belongs to. at: what to keep in view on a tall screen.
     light: where the light comes from, and its colour. from, to: the camera, as [sideways, up, forwards] */
  const LIST = OP.shots = [
    { pic: 'pumpkin', src: 'HS_Image2', id: 'showcase-halloween', at: .66, light: [.67, .60], tint: [1, .46, .16], from: [-.050, .004, -.02], to: [.040, -.004, .30], mist: .5, ex: 1.15 },
    { pic: 'tram', src: 'PR_Image7', id: 'showcase-robot', at: .58, light: [.54, .60], tint: [.45, .86, 1], from: [.060, 0, .02], to: [-.050, .004, .20], mist: .55, ex: 1.35 },
    { pic: 'moon', src: 'WMG_Image25', id: 'wmg', at: .62, light: [.735, .81], tint: [1, .72, .82], from: [.020, -.010, 0], to: [-.014, .008, .15], mist: .4, ex: 1.12 },
    { pic: 'falls', src: 'CR_Image28', id: 'treasure', at: .40, light: [.42, .72], tint: [.36, .85, 1], from: [-.045, 0, .26], to: [.040, .006, .02], mist: .35, ex: 1.05 },
    { pic: 'city', src: 'RC_LightingUpd3', id: 'rocitizens', at: .24, light: [.17, .55], tint: [.62, .55, 1], from: [0, .026, -.02], to: [.012, -.022, .30], mist: .3, ex: 1.08 },
    { pic: 'lake', src: 'WS_Image1', id: 'showcase-willow', at: .52, light: [.60, .36], tint: [.70, .95, 1], from: [-.060, 0, .05], to: [.045, .006, .22], mist: .8, ex: 1.12 },
    { pic: 'fountain', src: 'TV022_Image14', id: 'voyage', at: .56, light: [.555, .36], tint: [1, .80, .58], from: [.050, .010, 0], to: [-.045, -.006, .26], mist: .15, ex: .94 },
    { pic: 'castle', src: 'RSB_Image8', id: 'showcase-studio-builds', at: .43, light: [.44, .62], tint: [1, .86, .70], from: [0, -.012, .28], to: [-.020, .010, 0], mist: .7, ex: .92 },
    { pic: 'fall', src: 'COFall_Image5', id: 'cooked', at: .55, light: [.62, .42], tint: [1, .55, .25], from: [.045, 0, .02], to: [-.040, .006, .22], mist: .2, ex: 1 }
  ];
  const LEN = 8.5, CUT = 1.7;

  OP.Shots = (G, noise) => {
    const { gl } = G, { clamp, mix, smooth } = OP, small = innerWidth < 700;
    const prog = G.program(`uniform vec4 uCam,uRect;uniform float uZ;out vec2 vT;const vec2 Q[4]=vec2[4](vec2(0,0),vec2(1,0),vec2(0,1),vec2(1,1));
      void main(){vT=Q[gl_VertexID];vec3 p=vec3(uRect.xy+(vT-.5)*uRect.zw,uZ);p.xy-=uCam.xy;float d=5.2-p.z;p.xy+=uCam.xy*d/5.2;gl_Position=vec4(p.x*uCam.z/uCam.w,p.y*uCam.z,1.074*d-1.037,d);}`,
    `in vec2 vT;uniform sampler2D uPic,uFar,uNoise;uniform vec2 uRes,uSize,uFit,uLight,uHub;uniform vec3 uMove,uTint;uniform float uT,uDev,uIn,uBlur,uLens,uFocus,uMist,uEx,uShade,uFull,uAlpha,uPull;out vec4 o;
      const int N=${small ? 18 : 28};const float PIV=.22;
      float deep(vec2 p){return textureLod(uFar,p,0.).r;}
      vec2 look(vec2 s,float D){return (s-uHub-uMove.xy*(D-PIV))/(1.+uMove.z*(D-PIV))+uHub;}
      float cloud(vec2 p){return texture(uNoise,p).r*.5+texture(uNoise,p*2.1+.3).g*.3+texture(uNoise,p*4.3+.7).b*.2;}
      void main(){
        vec2 s=.5+(vT-.5)*uFit;float asp=uSize.x/uSize.y;
        // walk away from the lens until something is in the way
        float D=1.,st=1./float(N),pd=D;vec2 p=look(s,1.);
        for(int i=0;i<=N;i++){p=look(s,D);if(D<=deep(p)){float a=D,b=pd;for(int j=0;j<6;j++){D=(a+b)*.5;p=look(s,D);if(D<=deep(p))a=D;else b=D;}break;}pd=D;D=max(D-st,0.);}
        D=clamp(deep(p),0.,1.);
        // the lens: what is not at the focus distance goes soft
        float px=uSize.x*uFit.x/uFull,R=uBlur+uLens*abs(D-uFocus),base=max(0.,log2(px));vec3 c;
        if(R<.7)c=textureLod(uPic,p,base).rgb;
        else{vec3 a=vec3(0.);float w=0.,l=max(base,log2(R*px*.30));float turn=texelFetch(uNoise,ivec2(gl_FragCoord.xy)&255,0).r*6.28;
          for(int i=0;i<26;i++){float r=sqrt((float(i)+.5)/26.),t=float(i)*2.39996+turn;vec3 q=textureLod(uPic,p+vec2(cos(t),sin(t))*r*R*px/uSize,l).rgb;float b=1.+7.*pow(max(q.r,max(q.g,q.b)),4.);a+=q*b;w+=b;}c=a/w;}
        c*=uEx;float lum=dot(c,vec3(.30,.55,.15));
        // lights flicker, and mist drifts about behind whatever is close
        vec2 m=vec2(vT.x*asp,vT.y);float n=cloud(m*.012+vec2(uT*.0011,uT*.0002)-uMove.xy*.02),n2=cloud(m*.021-vec2(uT*.0008,0.));
        c*=1.+.34*smoothstep(.45,.95,lum)*(texture(uNoise,p*.05+vec2(uT*.021,uT*.013)).r-.5);
        vec2 lv=(p-uLight)*vec2(asp,1.);float ld=length(lv);
        float mist=uMist*smoothstep(.75,.0,D)*smoothstep(.34,.72,n*.6+n2*.4+.10*(1.-vT.y));
        c+=(uTint*.55+.25)*mist*(.10+.34*exp(-ld*2.6));
        // black and white first. then the colour spreads out from the light
        lum=dot(c,vec3(.30,.55,.15));vec3 silver=vec3(1.,.985,1.01)*(lum*1.05+.35*lum*lum);
        float front=uDev*2.5-ld*1.05-(n2-.5)*.7-D*.25,dev=smoothstep(0.,.45,front);
        c=mix(silver,c,dev)+uTint*dev*(1.-dev)*(.10+lum)*.7;
        // room for the words
        vec2 q=gl_FragCoord.xy/uRes;float wide=smoothstep(.7,1.4,uRes.x/uRes.y);
        float low=smoothstep(mix(.36,.32,wide),.0,q.y),top=smoothstep(.70,.98,q.y);
        c*=1.-uShade*(1.-(1.-low*.74)*(1.-top*.74));
        c*=1.-.42*uShade*pow(length((q-.5)*vec2(1.05,.9))*1.25,2.6);
        // the cut: the next shot comes out of the mist, far things first
        float k=uIn*1.5-.25-(.62*D+.55*(n-.2)),a=uIn>=1.?1.:smoothstep(-.14,.14,k);c+=uTint*.35*a*(1.-a)*step(uIn,.999);
        vec2 b=abs(vT-.5)*vec2(1.6,.9)-vec2(.80,.45)+.035;float e=length(max(b,0.))+min(max(b.x,b.y),0.)-.035;
        a*=mix(clamp(.5-e/max(fwidth(e),1e-5),0.,1.),1.,step(.999,uPull))*uAlpha;
        o=vec4(c,a);if(a<.004)discard;
        float d=5.2-mix(.02,mix(-4.2,1.3,D),uPull);gl_FragDepth=.5+.5*(1.074*d-1.037)/d;}`);

    const vao = gl.createVertexArray(), S = { k: 0, list: LIST, ready: false, t: 0, now: null, next: null, u: 0, want: null };
    /* pictures come in one shot ahead, and the ones that are done with are let go */
    const load = s => s.got ||= (async () => {
      const pic = G.texture(), far = G.texture([0, 0, 0, 255]); s.tex = { pic, far };
      const [a, b] = await Promise.all([0, 1].map(i => { const im = new Image(); im.src = `img/shots/${s.pic}${i ? '-far' : ''}.webp`; return im.decode().then(() => im); }));
      await G.fill(pic, a); await G.fill(far, b); s.ok = true; return true;
    })().catch(() => { s.bad = true; });
    const drop = () => { for (const s of LIST) if (s.ok && s !== S.now?.s && s !== S.next?.s && s !== S.want && s !== LIST[(S.k + 1) % LIST.length]) { gl.deleteTexture(s.tex.pic.t); gl.deleteTexture(s.tex.far.t); s.got = s.tex = null; s.ok = false; } };
    /* one shot kept apart from the film: purple. it is the last thing on the page, and behind the news */
    const ME = { pic: 'me', id: '', at: .5, light: [.375, .30], tint: [.62, .34, 1], from: [-.013, .004, .02], to: [.012, -.003, .13], mist: .22, ex: .74 }; S.me = null;
    S.portrait = async () => { await load(ME); S.me ||= roll(ME); return ME.ok; }; S.again = () => { if (S.me) { S.me.age = 0; S.me.dev = 0; S.me.soft = 14; } };
    const roll = (s, first) => ({ s, age: 0, first, dev: 0, soft: first ? 26 : 9 });
    S.load = load;
    S.first = async () => { await load(LIST[0]); S.now ||= roll(LIST[0], true); S.ready = true; load(LIST[1]); };
    /* cut to shot k. quick: do not wait for the slow dissolve */
    S.cut = async (k, quick) => {
      k = (k + LIST.length) % LIST.length; if (S.next && S.next.s === LIST[k] || !S.next && S.now && S.now.s === LIST[k]) return; const my = S.ask = {}; await load(LIST[k]); if (S.ask !== my || !LIST[k].ok) return;
      if (S.next) { S.now = S.next; S.now.in = 1; } S.next = roll(LIST[k]); S.next.in = 0; S.next.quick = quick; S.k = k; load(LIST[(k + 1) % LIST.length]); S.changed && S.changed(LIST[k], k);
    };
    S.step = (dt, playing) => {
      if (S.me && S.meOn) { const r = S.me; r.age += dt * .8; if (r.age > .9) r.dev = clamp(r.dev + dt / 2.6, 0, 1.6); r.soft *= Math.exp(-dt * 2.2); }
      if (!S.now) return; S.t += dt;
      for (const r of [S.now, S.next]) if (r) { r.age += playing || r.age < 3 || r === S.next ? dt : dt * .35; if (r.age > (r.first ? 1.5 : r.quick ? .25 : .7)) r.dev += dt / (r.dev > .6 ? 1.5 : r.quick ? 1.9 : 3.1); r.dev = clamp(r.dev, 0, 1.6); r.soft *= Math.exp(-dt * (r.first ? 1.9 : 2.6)); }
      if (S.next) { S.next.in += dt / (S.next.quick ? .9 : CUT); if (S.next.in >= 1) { S.next.in = 1; S.now = S.next; S.next = null; drop(); } }
      else if (playing && !S.told && S.now.age > (S.now.first ? LEN + 2 : LEN)) S.cut(S.k + 1);
      S.u = clamp((S.next || S.now).age / LEN);
    };
    /* where the light of the shot on show is, for the shafts. in the frame's own 0..1 */
    const fitOf = s => { const t = s.tex.pic, ar = t.w / t.h, z = .90; return ar > 16 / 9 ? [16 / 9 / ar * z, z] : [z, ar / (16 / 9) * z]; };
    S.light = me => { const s = (me || (S.next && S.next.in > .5 ? S.next : S.now)).s; if (!s.ok) return null; const f = fitOf(s); return { x: (s.light[0] - .5) / f[0] + .5, y: (s.light[1] - .5) / f[1] + .5, tint: s.tint }; };
    S.at = () => { const x = r => r && r.s.ok ? .5 + (r.s.at - .5) / fitOf(r.s)[0] : .5, a = x(S.now), b = S.next ? x(S.next) : a; return [a, b, S.next ? smooth(S.next.in) : 0]; };
    /* rect: middle and size in the world. pull: 1 when it fills the screen */
    S.draw = ({ cam, rect, res, t, full, pull, alpha, tilt, shade, ox, me }) => {
      gl.useProgram(prog.p); gl.bindVertexArray(vao); const u = prog.u; gl.uniform1i(u.uPic, 0); gl.uniform1i(u.uFar, 1); gl.uniform1i(u.uNoise, 2); G.bind(2, noise); gl.uniform4f(u.uCam, ...cam); gl.uniform1f(u.uZ, .004); gl.uniform2f(u.uRes, ...res); gl.uniform1f(u.uT, t % 4000); gl.uniform1f(u.uFull, full); gl.uniform1f(u.uPull, pull); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uShade, shade);
      (me ? [me] : [S.now, S.next]).forEach((r, i) => {
        if (!r || !r.s.ok) return; const s = r.s, f = fitOf(s), g = r.age / LEN, k = me ? .5 - .5 * Math.cos(r.age * .17) : g < 1 ? g : 1 + (1 - Math.exp(-(g - 1) * .8)) * .5, m = s.from.map((a, i) => mix(a, s.to[i], k));
        G.bind(0, s.tex.pic); G.bind(1, s.tex.far); gl.uniform4f(u.uRect, rect[0] + (ox ? ox[i] : 0), rect[1], rect[2], rect[3]); gl.uniform2f(u.uSize, s.tex.pic.w, s.tex.pic.h); gl.uniform2f(u.uFit, ...f); gl.uniform2f(u.uLight, ...s.light); gl.uniform2f(u.uHub, s.at, .5); gl.uniform3f(u.uTint, ...s.tint); gl.uniform3f(u.uMove, m[0] - tilt[0] * .045, m[1] + tilt[1] * .03, m[2]);
        gl.uniform1f(u.uDev, r.dev); gl.uniform1f(u.uIn, i ? clamp(r.in, 0, .998) : 1); gl.uniform1f(u.uBlur, r.soft * full / 2400); gl.uniform1f(u.uLens, 5 * full / 2400); gl.uniform1f(u.uFocus, .30); gl.uniform1f(u.uMist, s.mist); gl.uniform1f(u.uEx, s.ex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.bindVertexArray(null);
    };
    return S;
  };
})();

/* the canvas in front of the page: velvet curtains, the iris, and the theatre itself.
   assets/room.webp is a 3d render of an empty theatre lit only by its screen: the red, green and blue channels
   hold the light thrown by the left, middle and right thirds of the screen. multiplying them by the colours of
   the picture that is showing lights the whole room correctly, live. */
try { (() => {
  const { clamp, mix, still } = OP;
  const canvas = OP.$('#stage'), G = still ? null : OP.GL(canvas, { alpha: true });
  const S = OP.stage = {
    ok: !!G, sweep: 0, curtain: 0, iris: 1, room: 0, house: 0, zoom: 1, pic: 0, hold: 0, rect: [0, 0, 16, 9], on: false,
    show() {}, clear() {}, wake() {}, preload() {}
  };
  if (!G) { document.documentElement.classList.add('no-stage'); canvas.remove(); return; }
  const { gl } = G;
  const prog = G.program(OP.FSQ, `uniform vec2 uRes;uniform vec4 uRect;uniform sampler2D uA,uB,uNoise,uRoom,uHouse,uVelvet;
    uniform float uArA,uArB,uMix,uT,uCurtain,uIris,uRoomOn,uHouseOn,uZoom,uPicOn,uHold,uFlick,uPx,uCap,uCue,uKind,uMono,uSweep;uniform vec3 uL,uM,uR;out vec4 o;
    vec3 pic(sampler2D s,vec2 t,float ar){ // shown whole on the screen, never cropped (only while it is being carried there)
      float a=uRect.z/uRect.w;vec2 q=(t-.5)*mix(ar>a?vec2(1.,ar/a):vec2(a/ar,1.),ar>a?vec2(a/ar,1.):vec2(1.,ar/a),uHold)+.5;
      vec2 e=smoothstep(vec2(0.),vec2(.0016),q)*smoothstep(vec2(0.),vec2(.0016),1.-q);return texture(s,q).rgb*e.x*e.y;}
    vec3 screen(vec2 t){
      float m=uMix;vec3 c;
      if(m>=1.||m<=0.)c=m<=0.?pic(uA,t,uArA):pic(uB,t,uArB);
      else if(uKind<.5){ // the film slips one frame: the picture rolls up past a dark frame line
        float e=m*m*(3.-2.*m),y=t.y-e*1.06;float w=sin(m*3.14159);vec3 s=vec3(0.);
        for(int i=0;i<7;i++){float yy=y+(float(i)-3.)*.016*w;s+=yy>0.?pic(uA,vec2(t.x+.004*w*sin(yy*40.),yy),uArA):(yy<-.06?pic(uB,vec2(t.x,yy+1.06),uArB):vec3(.004));}
        c=s/7.*(1.+.35*w);
      }else{ // new tape: a burn eats through the old picture
        float n=texture(uNoise,t*vec2(.022,.0125)).r*.6+texture(uNoise,t*vec2(.07,.04)+.3).g*.3+texture(uNoise,t*vec2(.21,.12)).b*.1;
        n=n*.8+.32*length((t-vec2(.62,.45))*vec2(1.5,1.));float d=n-m*1.25+.12;
        vec3 a=pic(uA,t,uArA),b=pic(uB,t,uArB);c=mix(b,a,smoothstep(-.012,.0,d));
        float edge=smoothstep(.10,.0,d)*step(0.,d);c=mix(c,c*vec3(.16,.08,.14),edge);c+=vec3(.95,.78,1.)*smoothstep(.022,0.,abs(d))*1.1;}
      // light wear, kept faint so the work shows its true colours
      float k=floor(uT*12.);vec2 r=texture(uNoise,vec2(k*.137,k*.071)).rg;
      c+=vec3(.05)*smoothstep(.0009,.0,abs(t.x-r.x-.001*sin(t.y*30.)))*step(.72,r.y);
      vec2 sp=vec2(fract(r.x*7.3),fract(r.y*5.9));c+=vec3(.10)*smoothstep(.0035,.0015,length((t-sp)*vec2(2.1,1.)))*step(.6,r.x);
      vec2 cq=(t-vec2(.945,.90))*vec2(2.1,1.);c=mix(c,vec3(.98,.95,1.),smoothstep(.020,.017,length(cq))*uCue);
      return c*uFlick;}
    void main(){
      vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);vec2 c0=uRect.xy+uRect.zw*.5;
      vec4 col=vec4(0.);
      vec2 t=(px-uRect.xy)/uRect.zw;t.y=1.-t.y;
      vec2 q=(px-c0)/(uRect.z*uZoom);
      float n=texture(uNoise,gl_FragCoord.xy/256.+fract(floor(uT*14.)*vec2(.37,.61))).a-.5;
      if(uRoomOn>0.){
        q.y*=.5625*uRect.z/uRect.w;vec2 ruv=vec2(q.x/2.6+.5,(-q.y+.26)/2.275+.5);
        vec2 cl=clamp(ruv,.002,.998);float fall=exp(-14.*length(ruv-cl));
        vec3 L=texture(uRoom,cl).rgb;L*=L;vec3 H=texture(uHouse,cl).rgb;float velvet=H.g;
        float lw=uPicOn;vec3 lit=(uL*L.r+uM*L.g+uR*L.b)*lw*8.+vec3(H.r*H.r)*uHouseOn*3.6;
        vec3 tint=mix(vec3(1.),vec3(.98,.55,1.55),velvet*.8);vec3 room=lit*tint;
        room=room/(1.+room*.55);                                  // roll off the brightest spill
        // the beam comes from over your shoulder and widens to the edges of the screen
        float top=uRect.y+uRect.w,yy=px.y/max(uRect.y,1.);float half_=uRect.z*.5*mix(.10,1.,clamp(yy,0.,1.));
        float dx=abs(px.x-c0.x)/half_;float beam=smoothstep(1.03,.80,dx)*step(px.y,uRect.y)*(1.-.55*yy);
        float dust=texture(uNoise,vec2(px.x/uPx*.00042,px.y/uPx*.00042)+vec2(uT*.0007,-uT*.0011)).r;
        room+=((uL+uM+uR)/3.*.8+.05)*beam*(.05+.16*smoothstep(.35,.8,dust))*lw;
        // keep the reading area dark and quiet
        room*=mix(1.,.20,smoothstep(uRect.y+uRect.w+2.,uRect.y+uRect.w+uCap,px.y)*(1.-uHouseOn*.8));
        room*=fall;room=mix(room,vec3(dot(room,vec3(.35,.5,.15))),uMono);room+=n*.016;
        vec2 d=abs(px-c0)-uRect.zw*.5;float outside=max(d.x,d.y);
        vec3 scr=vec3(.016,.015,.017)+uHouseOn*.05;scr=mix(scr,screen(t),uPicOn);
        if(uHold<.5){float in_=clamp(.5-outside,0.,1.);room=mix(room*smoothstep(-1.,7.*uPx,outside),scr,in_);}
        col=vec4(room,1.)*uRoomOn;
      }
      if(uCurtain>0.){
        // two velvet drapes. the cloth keeps its width, so closing them stretches the folds out
        float hw=uRes.x*.5,side=px.x<hw?-1.:1.;float cover=mix(-.04,1.012,uCurtain);
        float y=px.y/uRes.y;float d=abs(px.x-hw)/hw;                // 0 centre, 1 edge
        float lead=1.-cover;float lag=(uCurtain*(1.-uCurtain))*.34*(y*y);lead+=lag+.006*sin(y*9.+uT*2.)*(1.-abs(2.*uCurtain-1.));
        float u=(d-lead)/max(1.-lead,.02);
        if(u>0.){
          float x=side<0.?1.-u*.94-.03:u*.94+.03;x+=.004*sin(uT*1.4+y*6.+x*9.)+.012*sin(y*7.-uT*5.)*uCurtain*(1.-uCurtain);
          float as=uRes.y/hw*.62;float v=mix(.03,.97,1.-y);
          float l=texture(uVelvet,vec2(x,v)).r;l=l*l*1.7;float sq=clamp(1.-uCurtain*.75,0.,1.);
          l=mix(l,smoothstep(.02,.62,l)*.9,sq*.6);
          vec3 vel=mix(vec3(.030,.010,.058),vec3(.27,.13,.45),smoothstep(.0,.62,l))*(.30+.95*l);vel+=vec3(.55,.42,.72)*pow(l,3.)*.20;
          vel*=.62+.5*smoothstep(1.05,.15,length(vec2(d*.8,y-.62)));vel*=.35+.65*smoothstep(0.,.05,u*(1.-lead)+.012);
          vel=mix(vel,vec3(dot(vel,vec3(.5,.3,.6))),uMono);vel+=n*.022;
          float edge=clamp(u*(1.-lead)*hw/uPx,0.,1.);col=mix(col,vec4(vel,1.),edge);
        }else{float sh=exp(-(lead-d)*hw/(46.*uPx));col.rgb*=1.-.6*sh;col.a=max(col.a,.55*sh*uCurtain);}
      }
      if(uHold>.5){vec2 d=abs(px-c0)-uRect.zw*.5;float dd=max(d.x,d.y);float sh=smoothstep(60.*uPx,0.,length(max(d-vec2(0.,8.*uPx),0.)));col=mix(col,vec4(0.,0.,0.,1.),sh*.55*col.a);col=mix(col,vec4(screen(t),1.),clamp(.5-dd,0.,1.)*uPicOn);}
      if(uIris<1.){float R=length(uRes)*.52*uIris;float r=length(px-uRes*.5)+n*5.*uPx;float a=smoothstep(R-1.,R+22.*uPx*(.2+uIris),r);col=mix(col,vec4(.012,.011,.013,1.),a);}
      if(uSweep>0.){ // the dark that follows the petals across
        float y=px.y/uRes.y,x=px.x/uRes.x+.10*y+.05*(texture(uNoise,vec2(y*.018,.3)).r-.5),in_=mix(-.45,1.5,min(uSweep,1.)),out_=mix(-.45,1.5,max(uSweep-1.,0.));
        float a=smoothstep(in_+.02,in_-.10,x)*smoothstep(out_-.10,out_+.02,x);col=mix(col,vec4(.030,.028,.034,1.),a);}
      o=col;}`);
  /* a wall of petals that blows across the screen when you change page */
  const COUNT = innerWidth < 700 ? 420 : 900, gust = G.program(`uniform vec2 uRes;uniform float uFront,uT,uPx;out vec2 g;out float vL,vH;out vec3 vN;
    float h(float n){return fract(sin(n*127.1)*43758.5453);}
    vec3 rot(vec3 p,vec3 r){float c=cos(r.x),s=sin(r.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(r.y);s=sin(r.y);p.xz=mat2(c,-s,s,c)*p.xz;c=cos(r.z);s=sin(r.z);p.xy=mat2(c,s,-s,c)*p.xy;return p;}
    vec3 sh(vec2 q){return vec3(q.x*.78,q.y,.36*q.x*q.x+.28*q.y*q.y-.12*q.y);}
    void main(){float i=float(gl_InstanceID),k=h(i+1.),near=h(i+9.);int v=gl_VertexID%6,c=gl_VertexID/6;vec2 e=vec2(v==1||v==2||v==4?1.:0.,v>=2&&v!=3?1.:0.);if(v==5)e=vec2(0.,1.);if(v==3)e=vec2(0.,0.);if(v==4)e=vec2(1.,1.);
      g=(vec2(float(c%5),float(c/5))+e)/5.*2.-1.;
      float lead=.16-.42*pow(h(i+3.),.8),y=h(i+5.)*1.3-.15;float speed=.75+.5*near;vec2 p=vec2(uFront+lead*speed-.10*y+.03*sin(uT*3.+i),y+.05*sin(uT*2.4+i*1.7)-.05*lead);
      vec3 r=vec3(uT*(2.+5.*k)+i,uT*(1.5+4.*h(i+2.))+i*2.,uT*(k-.5)*5.+i*3.);float s=mix(16.,74.,pow(near,2.2))*uPx;vec3 q=rot(sh(g),r)*s;vN=rot(normalize(vec3(-.6*g.x,-.5*g.y,1.)),r);vL=near;vH=k;
      vec2 s2=(p*uRes+vec2(q.x,q.y))/uRes*2.-1.;gl_Position=vec4(s2,0.,1.);}`,
    `in vec2 g;in float vL,vH;in vec3 vN;uniform float uMono;out vec4 o;void main(){float y=g.y*.5+.5,w=.86*pow(sin(3.14159*pow(clamp(y*.93+.02,0.,1.),.72)),.62);float d=max(abs(g.x)-w,g.y-(.95-smoothstep(.16,0.,abs(g.x))*.13-.1*g.x*g.x)),f=fwidth(d)+.02+.25*vL*vL;float a=smoothstep(f*.5,-f*.5,d+f*.2);if(a<.01)discard;
      vec3 n=normalize(vN);if(n.z<0.)n=-n;float l=max(dot(n,normalize(vec3(.6,.5,.7))),0.);vec3 b=mix(vec3(.34,.16,.60),vec3(.90,.83,.98),smoothstep(0.,.85,y+.2*abs(g.x)+.2*vH-.1));b=mix(b,vec3(dot(b,vec3(.4,.4,.2))),uMono);
      o=vec4(b*(.17+.92*l*l)*(1.-.05*(.5+.5*sin(g.x*24.)))+pow(l,18.)*.22,a);}`);

  /* ---------- textures ---------- */
  const noise = G.noise(), black = G.texture([3, 3, 4, 255]), room = G.texture([0, 0, 0, 255]), house = G.texture([0, 0, 0, 255]), velvet = G.texture([110, 110, 110, 255]);
  G.image(velvet, 'assets/curtain.webp').catch(() => {});
  let roomAsked; const needRoom = () => roomAsked ||= Promise.all([G.image(room, 'assets/room.webp'), G.image(house, 'assets/house.webp')]).catch(() => {});
  const cache = new Map(), tiny = document.createElement('canvas'); tiny.width = 6; tiny.height = 3; const tx = tiny.getContext('2d', { willReadFrequently: true });
  const lin = v => (v / 255) ** 2.2;
  const get = name => {
    if (cache.has(name)) { const c = cache.get(name); cache.delete(name); cache.set(name, c); return c; }
    const tex = G.texture([4, 4, 5, 255]), c = { tex, lights: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] };
    c.ready = G.image(tex, OP.full(name)).then(im => {
      tx.drawImage(im, 0, 0, 6, 3); const d = tx.getImageData(0, 0, 6, 3).data;
      c.lights = [0, 1, 2].map(z => { const s = [0, 0, 0]; for (let y = 0; y < 3; y++) for (let x = z * 2; x < z * 2 + 2; x++) for (let k = 0; k < 3; k++) s[k] += lin(d[(y * 6 + x) * 4 + k]) / 6; return s; });
    }).catch(() => {});
    cache.set(name, c);
    while (cache.size > 10) { const [k, v] = cache.entries().next().value; if (v === A || v === B) break; gl.deleteTexture(v.tex.t); cache.delete(k); }
    return c;
  };
  S.preload = name => { get(name); needRoom(); };
  S.roomReady = () => needRoom();

  let A = null, B = null, mixv = 1, kind = 0, cue = 0, cueAt = 0; const lights = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  /* put a picture on the screen. how: 'cut' | 'roll' | 'burn' */
  S.show = async (name, how = 'roll') => {
    const next = get(name); const my = S.want = {}; await next.ready; if (S.want !== my) return false;
    A = mixv >= .5 || !A ? (B || next) : A; B = next; S.wake();
    if (how === 'cut') { OP.tween('mix', 0, () => {}); mixv = 1; A = next; return true; }
    kind = how === 'burn' ? 1 : 0; mixv = 0; await OP.tween('mix', kind ? 1250 : 420, v => { mixv = v; }, OP.ease.linear); return true;
  };
  S.cue = () => { cueAt = performance.now(); };
  S.clear = () => { S.want = {}; A = B = null; mixv = 1; };

  let w = 0, h = 0, d = 1, q = 1; const resize = () => { d = Math.min(devicePixelRatio || 1, 1.5) * q; w = innerWidth; h = canvas.clientHeight || innerHeight; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); };
  addEventListener('resize', resize); resize(); const pace = OP.pace(v => { q = v; resize(); });
  let flick = 1, lit = false;
  S.wake = () => { S.on = true; };
  S.frame = (now, dt, raw) => {
    const sw = S.sweep > 0 && S.sweep < 2, need = sw || S.curtain > 0 || S.iris < 1 || S.room > 0 || (S.hold && S.pic > 0);
    if (!need) { if (lit) { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); canvas.style.visibility = 'hidden'; lit = false; } return; }
    if (!lit) { canvas.style.visibility = 'visible'; lit = true; }
    const T = now / 1000, blank = black; flick += (.975 + Math.random() * .035 - flick) * .4;
    const src = mixv < .5 ? A : B; for (let z = 0; z < 3; z++) for (let k = 0; k < 3; k++) { const to = src ? src.lights[z][k] : S.plain || 0; lights[z][k] += (to - lights[z][k]) * Math.min(1, dt * 7); }
    const ca = now - cueAt; cue = (ca < 110 || (ca > 260 && ca < 370)) ? 1 : 0;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(prog.p); const u = prog.u, r = S.rect;
    [[u.uA, A ? A.tex : blank], [u.uB, B ? B.tex : blank], [u.uNoise, noise], [u.uRoom, room], [u.uHouse, house], [u.uVelvet, velvet]].forEach(([loc, tex], i) => { G.bind(i, tex); gl.uniform1i(loc, i); });
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform4f(u.uRect, r[0] * d, r[1] * d, r[2] * d, r[3] * d);
    const f = (k, v) => gl.uniform1f(u[k], v);
    f('uArA', A ? A.tex.w / A.tex.h : 1.78); f('uArB', B ? B.tex.w / B.tex.h : 1.78); f('uMix', mixv); f('uT', T % 600); f('uCurtain', S.curtain); f('uIris', S.iris); f('uRoomOn', S.room); f('uHouseOn', S.house);
    f('uZoom', S.zoom); f('uPicOn', S.pic); f('uHold', S.hold); f('uFlick', S.hold ? 1 : flick + .01); f('uPx', d); f('uCap', 46 * d); f('uCue', cue); f('uKind', kind); f('uMono', OP.music.k); f('uSweep', sw ? S.sweep : 0);
    const M = OP.music, up = 1 + M.bass * M.k * .7; [u.uL, u.uM, u.uR].forEach((loc, z) => gl.uniform3f(loc, lights[z][0] * up, lights[z][1] * up, lights[z][2] * up));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (sw) {
      gl.useProgram(gust.p); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform2f(gust.u.uRes, canvas.width, canvas.height); gl.uniform1f(gust.u.uT, T % 600); gl.uniform1f(gust.u.uPx, d * Math.min(1.25, Math.max(.6, w / 1300))); gl.uniform1f(gust.u.uMono, OP.music.k);
      gl.uniform1f(gust.u.uFront, mix(-.45, 1.5, S.sweep < 1 ? S.sweep : S.sweep - 1)); gl.drawArraysInstanced(gl.TRIANGLES, 0, 150, COUNT); gl.disable(gl.BLEND);
    }
    pace(raw);
  };
})(); } catch (e) { // a graphics card that can't manage it gets the plain version
  console.error(e); OP.stage.ok = false; document.documentElement.classList.add('no-stage'); OP.$('#stage')?.remove();
}

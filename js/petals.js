/* the petals. a few big ones tumble about on their own, and thousands of small ones fly in the moving air and
   can settle into a word. they are simulated on the graphics card, and every one of them is a curved, lit petal.
   space: at depth 0 the screen is 2 units tall, with its middle at 0,0. the camera sits 5.2 in front of that */
OP.Petals = G => {
  const { gl } = G, R = Math.random, small = innerWidth < 700;
  const BIG = small ? 16 : 34, N = BIG + (small ? 5000 : 13000);
  const P = { n: N, mode: 0, age: 0, boom: [0, 0, 0], shape: null, step() {}, draw() {} };

  const sim = G.program(`layout(location=0) in vec4 aP;layout(location=1) in vec4 aV;layout(location=2) in vec4 aH;layout(location=3) in vec4 aS;
    uniform sampler2D uVel;uniform float uDt,uT,uAs,uAge,uShift,uGrip;uniform vec3 uShape,uBoom;uniform vec4 uMode;/* loose, word, floor, beat */out vec4 vP,vV;
    void main(){
      vec3 p=aP.xyz,v=aV.xyz;float w=aP.w,rate=aV.w;bool big=gl_VertexID<${BIG};float d=(5.2-p.z)/5.2;vec2 b=vec2(uAs,1.)*d;
      vec2 air=texture(uVel,clamp(p.xy/b*.5+.5,0.,1.)).xy*d;
      vec3 a,wind=vec3(sin(uT*.8+aS.x*6.28)*.13+.04,-(.10+.13*aS.y)+sin(uT*1.3+aS.z*6.28)*.05,0.);
      wind.xy+=air*1.5;if(!big){wind.xy+=.20*vec2(sin(p.y*3.1+uT*.5+aS.z*2.),cos(p.x*2.7-uT*.4+aS.x*2.));wind.z=.25*sin(uT*.7+aS.y*12.);}
      a=(wind-v)*2.4;float shift=.45/d,still=0.;
      if(!big&&uMode.y>.5){ // on its way to its place in the word, on a curve
        float c=smoothstep(aH.z,aH.z+.7,uAge);if(aS.w>.90){float k=fract(uT*.045+aS.x*7.);c*=1.-smoothstep(.0,.02,k)*smoothstep(.34,.30,k);a.xy+=(1.-c)*vec2(.9,.35)*smoothstep(.3,0.,k);}vec3 h=vec3(uShape.xy+aH.xy*uShape.z,(aS.z-.5)*.06);h.xy+=.004*vec2(sin(uT*1.4+aS.x*6.),cos(uT*1.1+aS.y*6.));
        vec3 q=h-p;float l=length(q.xy);vec3 f=q*(20.+30.*c*smoothstep(.12,0.,l));f.xy+=vec2(-q.y,q.x)*12.*smoothstep(.06,.7,l);
        f+=-v*(6.4+4.*smoothstep(.1,0.,l));f.xy+=air*smoothstep(.10,.45,length(air))*(10.+8.*aS.x)*uGrip;f.z+=length(air)*7.*(aS.y-.3)*uGrip;
        vec3 go=vec3(cos(aS.x*6.28+uT),sin(aS.y*6.28+uT*1.3),0.)*.5;a=mix(a+go*(1.-c)*step(uAge,3.),f,c);shift=mix(shift,1.,c);still=c*smoothstep(.3,.02,l);
      }else if(!big&&uMode.z>.5){ // let go: it falls, and lies on the floor
        float t=max(0.,uAge-aS.x*.5-(1.-p.y)*.12),z=-3.3+3.7*aS.z,x=(aS.x*2.-1.)*uAs*1.12*(5.2-z)/5.2,y=-1.03+.05*aS.y*aS.w+.10*pow(abs(aS.x*2.-1.),3.);
        if(p.y>y+.004){a=vec3((x-p.x)*1.6*min(t,1.)-v.x*2.2+sin(uT*3.+aS.y*6.28)*.7,-min(t,1.)*2.3-v.y*2.4,(z-p.z)*2.2*min(t,1.)-v.z*2.2);a.xy+=air*3.;}
        else{p.y=y;float k=length(air);v=k>.55?vec3(air.x*.7,k*.6,0.):vec3(0.);a=vec3(0.);still=1.;}
        shift=1.;
      }
      if(uBoom.z!=0.){vec2 q=p.xy/d-uBoom.xy;float l=length(q);v.xy+=q/(l+.05)*uBoom.z*exp(-l*l*1.6)*(.4+aS.y);v.z+=uBoom.z*(aS.x-.25)*exp(-l*l*2.)*.8;}
      v+=a*uDt;float sp=length(v);if(sp>7.)v*=7./sp;p+=v*uDt;p.y+=uShift*shift;
      if(big||uMode.x>.5){vec2 e=b*1.12;if(p.y<-e.y)p.y+=2.*e.y;if(p.y>e.y)p.y-=2.*e.y;if(p.x>e.x)p.x-=2.*e.x;if(p.x<-e.x)p.x+=2.*e.x;if(!big)p.z=clamp(p.z,-3.4,.9);}
      rate+=((aS.w-.5)*(big?1.7:2.6)*(1.-still)+(aS.x-.5)*sp*(big?2.:7.)*(1.-still*.8)-rate)*min(1.,uDt*3.);
      vP=vec4(p,w+rate*uDt);vV=vec4(v,rate);gl_Position=vec4(0.);
    }`, 'out vec4 o;void main(){o=vec4(0.);}', ['vP', 'vV']);

  const show = G.program(`layout(location=0) in vec2 aG;layout(location=1) in vec4 aP;layout(location=2) in vec4 aV;layout(location=3) in vec4 aH;layout(location=4) in vec4 aS;
    uniform vec4 uCam,uMode;uniform vec3 uShape,uLight;uniform vec2 uTilt;uniform float uAs,uT,uAge,uFly,uSome,uBigs,uHushed,uWhich;uniform vec4 uHush;out vec2 vG;out vec3 vN,vW;out float vS,vH,vA;flat out float vB;
    vec3 rot(vec3 p,vec3 r){float c=cos(r.x),s=sin(r.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(r.y);s=sin(r.y);p.xz=mat2(c,-s,s,c)*p.xz;c=cos(r.z);s=sin(r.z);p.xy=mat2(c,s,-s,c)*p.xy;return p;}
    float wide=.78;vec3 sh(vec2 g){return vec3(g.x*wide,g.y,.34*g.x*g.x+.26*g.y*g.y-.12*g.y+.05*sin(g.y*4.+aS.w*9.)*g.x);}
    void main(){
      bool big=uWhich>.5;wide=big?.78:.56;vB=big?1.:0.;vec3 p=aP.xyz;float w=aP.w;vec3 r=vec3(w+aS.x*6.28,w*.7+aS.y*6.28,aS.z*6.28+w*.35);float s,A=1.;
      if(big){s=(.055+.055*aS.y)*uBigs;A=step(.001,uBigs);if(p.z>1.)A*=(1.-smoothstep(0.,.5,uCam.w))*(1.-uMode.y);}
      else{
        s=fract(aH.w)*(uMode.y>.5?clamp(uShape.z/.60,.42,1.15):1.5*clamp(uAs*.8,.62,1.));A=smoothstep(uSome+.01,uSome-.03,fract(aS.w*7.31+aS.x*3.7))*mix(1.,smoothstep(.1,-.5,p.z),uCam.w*uMode.x);
        if(uMode.y>.5){float l=length(p.xy-uShape.xy-aH.xy*uShape.z),c=smoothstep(aH.z,aH.z+.7,uAge)*smoothstep(.5,.05,l);
          // settled petals face you, and a slow wave turns them over like sequins
          float wv=sin(p.x*3.6-p.y*1.4-uT*1.7);float dir=floor(aH.w)/64.*6.2832-1.5708;vec3 f=vec3(-.35+(aS.x-.5)*1.1+.45*wv,(aS.y-.5)*1.6+.35*cos(p.x*2.2+uT*1.1),dir+(aS.z-.5)*(aS.w<.28?3.4:.8));r=mix(mod(r+3.14159,6.28318)-3.14159,f,c);
          vec3 q=p-vec3(uShape.xy,0.);float cy=cos(uTilt.x),sy=sin(uTilt.x),cx=cos(uTilt.y),sx=sin(uTilt.y);q.xz=vec2(q.x*cy+q.z*sy,-q.x*sy+q.z*cy);q.yz=vec2(q.y*cx-q.z*sx,q.y*sx+q.z*cx);p=q+vec3(uShape.xy,0.);}
        if(uMode.z>.5&&p.y<-.9){r.x=mix(r.x,1.35+.3*(aS.x-.5),step(p.y,-.98));}
        p.z+=uFly*5.9+uFly*uFly*5.*(aS.x-.35);p.xy+=(aS.yz-.5)*uFly*uFly*2.6;
      }
      vec3 q=sh(aG),dx=sh(aG+vec2(.02,0.))-q,dy=sh(aG+vec2(0.,.02))-q;vN=rot(normalize(cross(dx,dy)),r);vG=aG;vH=aS.w;
      p.xy+=-uCam.xy+uCam.xy*(5.2-p.z)/5.2;vec3 P=p+rot(q,r)*s;float d=5.2-P.z,dc=5.2-p.z;vW=P;vA=A*smoothstep(.12,.8,dc);
      vec2 hq=abs(p.xy*5.2/dc-uHush.xy)-uHush.zw;vA*=mix(1.,mix(.10,1.,smoothstep(-.02,.13,length(max(hq,0.))+min(max(hq.x,hq.y),0.))),uHushed*(1.-uFly));
      vS=big?clamp(abs(aP.z+.4)*.22+(aP.z>1.4?.5:0.),0.,1.):clamp(abs(5.2-dc)*.20*step(.02,abs(5.2-dc)-.3)+uFly*.2,0.,.9);
      gl_Position=vA<.004||dc<.12?vec4(3.,3.,3.,1.):vec4(P.x*5.2/uAs,P.y*5.2,1.074*d-1.037,d);
    }`,
    `in vec2 vG;in vec3 vN,vW;in float vS,vH,vA;flat in float vB;uniform float uMus;uniform vec3 uLight;uniform vec4 uMode;out vec4 o;
    void main(){
      // heart-notched outline: wide shoulders, a small notch at the tip, narrow at the stem
      float y=vG.y*.5+.5,w=.86*pow(sin(3.14159*pow(clamp(y*.93+.02,0.,1.),.72)),.62);
      float notch=smoothstep(.16,0.,abs(vG.x))*.13,top=.95-notch-.10*vG.x*vG.x;
      float d=max(abs(vG.x)-w,(vG.y-top)),soft=.02+vS*.42+fwidth(d);
      float a=smoothstep(soft*.5,-soft*.5-.01,d+vS*.16)*vA;if(a<.01)discard;
      vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
      vec3 l=normalize(vec3(-.2,.95,.35));float dif=max(dot(n,l),0.),thru=max(dot(-n,l),0.);
      float vein=.5+.5*sin(vG.x*26./(1.1+y)+sin(vG.y*3.)*1.2);
      vec3 base=mix(vec3(.36,.17,.62),vec3(.86,.78,.95),smoothstep(.02,.78,y+.18*abs(vG.x)));
      if(vB<.5)base=mix(base,mix(vec3(.36,.20,.62),vec3(.98,.95,1.),smoothstep(.05,.85,y+vH*.5-.25)),.75);
      base=mix(base,vec3(dot(base,vec3(.4,.4,.2))*(1.05+.35*vH)),uMus);
      vec3 c=base*(.16+.22*uMus+.80*dif+.50*thru)*(1.-.07*vein*(1.-vS));
      // the lamp behind the word shines through the petals nearest to it
      vec3 L=vec3(uLight.xy,-.7)-vW;float r2=dot(L,L);L=normalize(L);float back=abs(dot(n,L));
      if(vB<.5){float face=max(dot(n,normalize(vec3(-.35,.55,.8))),0.);c=base*(.05+.80*pow(face,1.7)+.12*uMus);c+=vec3(1.,.97,1.)*pow(face,26.)*.45;}
      c+=base*back*uLight.z*1.15/(1.+r2*1.7);
      c+=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),22.)*.10;
      o=vec4(c,a);}`);

  /* ---------- buffers ---------- */
  const buf = (data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  const state = new Float32Array(N * 8), seeds = new Float32Array(N * 4), home = new Float32Array(N * 4), as0 = innerWidth / innerHeight;
  for (let i = 0; i < N; i++) {
    const z = i < BIG ? (i / BIG < .82 ? -3.6 + i / BIG * 3.6 : 1.5 + R() * .9) : -3 + R() * 3.8, d = (5.2 - z) / 5.2;
    state.set([(R() * 2 - 1) * as0 * d * 1.1, (R() * 2 - 1) * d * 1.1, z, R() * 6, 0, 0, 0, 0], i * 8); seeds.set([R(), R(), R(), R()], i * 4); home.set([0, 0, 9, .012 + R() * .012], i * 4);
  }
  const S = [buf(state, gl.DYNAMIC_COPY), buf(state, gl.DYNAMIC_COPY)], seedB = buf(seeds, gl.STATIC_DRAW), homeB = buf(home, gl.DYNAMIC_DRAW);
  const grid = n => { const v = [], q = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) v.push(x / n * 2 - 1, y / n * 2 - 1); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * (n + 1) + x; q.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } return { v: buf(new Float32Array(v), gl.STATIC_DRAW), q: new Uint16Array(q) }; };
  const fine = grid(9), rough = grid(3);
  const attr = (b, i, n, stride, off, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); if (div) gl.vertexAttribDivisor(i, 1); };
  const simV = S.map(s => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(s, 0, 4, 32, 0); attr(s, 1, 4, 32, 16); attr(homeB, 2, 4, 0, 0); attr(seedB, 3, 4, 0, 0); return v; });
  const drawV = S.map(s => [[fine, 0], [rough, BIG]].map(([g, from]) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(g.v, 0, 2, 0, 0); attr(s, 1, 4, 32, from * 32, 1); attr(s, 2, 4, 32, from * 32 + 16, 1); attr(homeB, 3, 4, 16, from * 16, 1); attr(seedB, 4, 4, 16, from * 16, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.q, gl.STATIC_DRAW); return v; }));
  gl.bindVertexArray(null); const tf = gl.createTransformFeedback(); let at = 0;

  /* ---------- words ---------- */
  const words = {};
  /* read a word out of one of the ink pictures: where the ink is, when the pen got there and how thick the stroke is */
  const learn = name => words[name] ||= (async () => {
    const im = new Image(); im.src = `assets/ink-${name}.webp`; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, w, h).data, on = []; for (let i = 0; i < w * h; i++) if (D[i * 4] > 120) on.push(i);
    const k = Math.max(3, Math.round(h * .012)), rows = [], full = (N - BIG) / on.length;
    for (let i = 0; i < N; i++) {
      const o = on[R() * on.length | 0], px = o % w, py = o / w | 0; let near = 0; for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, -k], [k, -k], [-k, k]]) { const X = px + a, Y = py + b; if (X >= 0 && Y >= 0 && X < w && Y < h && D[(Y * w + X) * 4] > 120) near++; }
      // which way the pen was moving here, so the petals can lie along the stroke. it travels with the size: whole part angle, fraction size
      let gx = 0, gy = 0; for (let a = 0; a < 16; a++) { const X = px + Math.round(Math.cos(a * .3927) * k * 1.6), Y = py + Math.round(Math.sin(a * .3927) * k * 1.6); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = (Y * w + X) * 4; if (D[q] < 120) continue; const dt = D[q + 1] - D[o * 4 + 1]; if (Math.abs(dt) > 24) continue; gx += Math.cos(a * .3927) * Math.sign(dt); gy -= Math.sin(a * .3927) * Math.sign(dt); }
      const turn = Math.floor(((Math.atan2(gy, gx) / 6.2832 + 1) % 1) * 63.99);
      rows.push([(px + R() - w / 2) / (h / 2), -(py + R() - h / 2) / (h / 2), D[o * 4 + 1] / 255 * 1.5 + R() * .55, (.0100 + .0125 * near / 8) * (.8 + R() * R() * 1.7) + turn]);
    }
    // later strokes lie over earlier ones, like feathers
    const out = new Float32Array(N * 4); rows.sort((a, b) => a[2] - b[2]).forEach((r, i) => out.set(r, i * 4));
    return { data: out, ar: w / h, full };
  })();
  P.learn = learn;
  /* what they should do: 'loose', 'floor', or the name of a word */
  P.set = async what => {
    if (P.want === what) return; P.want = what;
    if (what === 'loose' || what === 'floor') { P.mode = what === 'floor' ? 2 : 0; P.age = 0; return; }
    const w = await learn(what).catch(() => null); if (!w || P.want !== what) return;
    if (P.shape !== what) { gl.bindBuffer(gl.ARRAY_BUFFER, homeB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.data); P.shape = what; P.ar = w.ar; } P.mode = 1; P.age = 0;
  };

  const modes = beat => [P.mode === 0 ? 1 : 0, P.mode === 1 ? 1 : 0, P.mode === 2 ? 1 : 0, beat];
  /* where: [x, y, half height] of the word. shift: how far the page moved */
  P.step = (dt, t, as, vel, where, shift, beat, grip) => {
    P.age += dt; gl.useProgram(sim.p); const u = sim.u; G.bind(0, vel); gl.uniform1i(u.uVel, 0); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uT, t % 1000); gl.uniform1f(u.uAs, as); gl.uniform1f(u.uAge, P.age); gl.uniform1f(u.uShift, shift); gl.uniform1f(u.uGrip, grip); gl.uniform3f(u.uShape, ...where); gl.uniform3f(u.uBoom, ...P.boom); gl.uniform4f(u.uMode, ...modes(beat)); P.boom = [0, 0, 0];
    gl.bindVertexArray(simV[at]); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, S[1 - at]); gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, N); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.bindVertexArray(null); at = 1 - at;
  };
  P.draw = ({ cam, tilt, as, t, fly, some, big, mono, light, where, beat, hush }) => {
    gl.useProgram(show.p); const u = show.u; gl.uniform4f(u.uCam, ...cam); gl.uniform2f(u.uTilt, ...tilt); gl.uniform1f(u.uAs, as); gl.uniform1f(u.uT, t % 1000); gl.uniform1f(u.uAge, P.age); gl.uniform1f(u.uFly, fly); gl.uniform1f(u.uSome, some); gl.uniform1f(u.uBigs, big); gl.uniform1f(u.uMus, mono); gl.uniform3f(u.uLight, ...light); gl.uniform3f(u.uShape, ...where); gl.uniform4f(u.uMode, ...modes(beat)); gl.uniform4f(u.uHush, ...hush.slice(0, 4)); gl.uniform1f(u.uHushed, hush[4]);
    const v = drawV[at]; if (some > 0) { gl.uniform1f(u.uWhich, 0); gl.bindVertexArray(v[1]); gl.drawElementsInstanced(gl.TRIANGLES, rough.q.length, gl.UNSIGNED_SHORT, 0, N - BIG); }
    if (big > 0) { gl.uniform1f(u.uWhich, 1); gl.bindVertexArray(v[0]); gl.drawElementsInstanced(gl.TRIANGLES, fine.q.length, gl.UNSIGNED_SHORT, 0, BIG); } gl.bindVertexArray(null);
  };
  return P;
};

/* the air in the room. a small fluid simulation: the cursor, the scroll and the music push it, and everything
   that floats (smoke, petals) is carried by it. velocities are in half screen heights per second */
OP.Air = (G, noise) => {
  const { gl } = G, Q = [], N = innerWidth < 700 ? 88 : 132;
  const A = { vel: null, smoke: null, splat(x, y, vx, vy, r = .16, puff = 0) { if (Q.length < 12) Q.push([x, y, vx, vy, r, puff]); }, step() {} };
  if (!G.half) { const z = G.target(1, 1), s = G.target(1, 1); G.into(s); gl.clearColor(.5, .5, .5, 1); gl.clear(gl.COLOR_BUFFER_BIT); G.into(null); A.vel = z; A.smoke = s; return A; }
  const H = 'in vec2 q;uniform vec2 uPx;out vec4 o;';
  const VS = 'out vec2 q;const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));void main(){q=P[gl_VertexID]*.5+.5;gl_Position=vec4(P[gl_VertexID],0.,1.);}';
  const mk = fs => G.program(VS, H + fs), S = 'uniform sampler2D uV;', NB = 'vec2 L=texture(uV,q-vec2(uPx.x,0.)).xy,R=texture(uV,q+vec2(uPx.x,0.)).xy,B=texture(uV,q-vec2(0.,uPx.y)).xy,T=texture(uV,q+vec2(0.,uPx.y)).xy;';
  const drift = mk(S + `uniform sampler2D uX;uniform float uDt,uFade,uAs,uScroll;void main(){vec2 v=texture(uV,q).xy;v.y+=uScroll;o=texture(uX,q-uDt*v*vec2(.5/uAs,.5))*uFade;}`);
  const push = mk(S + `uniform vec4 uAt;uniform float uAs,uR;void main(){vec2 d=(q*2.-1.-uAt.xy)*vec2(uAs,1.);o=texture(uV,q)+vec4(uAt.zw*exp(-dot(d,d)/(uR*uR)),0.,0.);}`);
  const curl = mk(S + 'void main(){' + NB + 'o=vec4(R.y-L.y-T.x+B.x,0.,0.,1.);}');
  const whirl = mk(S + `uniform sampler2D uC;uniform float uDt,uK;void main(){float l=texture(uC,q-vec2(uPx.x,0.)).x,r=texture(uC,q+vec2(uPx.x,0.)).x,b=texture(uC,q-vec2(0.,uPx.y)).x,t=texture(uC,q+vec2(0.,uPx.y)).x,c=texture(uC,q).x;
    vec2 f=vec2(abs(t)-abs(b),abs(l)-abs(r));f=f/(length(f)+1e-4)*uK*c;o=vec4(clamp(texture(uV,q).xy+f*uDt,-4.,4.),0.,1.);}`);
  const div = mk(S + 'void main(){' + NB + 'o=vec4(.5*(R.x-L.x+T.y-B.y),0.,0.,1.);}');
  const relax = mk('uniform sampler2D uP,uD;void main(){float l=texture(uP,q-vec2(uPx.x,0.)).x,r=texture(uP,q+vec2(uPx.x,0.)).x,b=texture(uP,q-vec2(0.,uPx.y)).x,t=texture(uP,q+vec2(0.,uPx.y)).x;o=vec4((l+r+b+t-texture(uD,q).x)*.25,0.,0.,1.);}');
  const clean = mk(S + 'uniform sampler2D uP;void main(){float l=texture(uP,q-vec2(uPx.x,0.)).x,r=texture(uP,q+vec2(uPx.x,0.)).x,b=texture(uP,q-vec2(0.,uPx.y)).x,t=texture(uP,q+vec2(0.,uPx.y)).x;o=vec4(texture(uV,q).xy-.5*vec2(r-l,t-b),0.,1.);}');
  // smoke is carried along, and slowly settles back into soft banks of its own
  const fog = mk(S + `uniform sampler2D uX,uNoise;uniform float uDt,uAs,uT,uScroll;uniform vec4 uAt;uniform float uR,uPuff;
    float n(vec2 p){float a=0.,s=.5;for(int i=0;i<4;i++){a+=texture(uNoise,p).r*s;p=p*2.03+.17;s*=.5;}return a;}
    void main(){vec2 v=texture(uV,q).xy;v.y+=uScroll;float d=texture(uX,q-uDt*v*vec2(.5/uAs,.5)).x;vec2 p=vec2(q.x*uAs,q.y);
      float b=smoothstep(.30,.68,n(p*vec2(.0085,.0125)+vec2(uT*.0007,-uT*.0009))*.62+n(p*.021+vec2(-uT*.0011,uT*.0006))*.42);
      d+=(b-d)*min(1.,uDt*.42);vec2 e=(q*2.-1.-uAt.xy)*vec2(uAs,1.);d+=uPuff*exp(-dot(e,e)/(uR*uR));o=vec4(clamp(d,0.,1.12),0.,0.,1.);}`);
  let as = 0, vel, prs, dye, dv, cu;
  const size = a => { if (Math.abs(a - as) < .02) return; as = a; for (const p of [vel, prs, dye]) p && (p.now.free(), p.next.free()); dv && (dv.free(), cu.free()); const w = N * Math.max(a, .5), h = N * Math.max(1, .5 / a); vel = G.pair(w, h, 1); prs = G.pair(w, h, 1); dye = G.pair(w * 2, h * 2, 1); dv = G.target(w, h, 1); cu = G.target(w, h, 1); };
  const run = (prog, to, set) => { G.pass(prog, to.next, set); to.swap(); };
  A.step = (dt, t, aspect, scroll, calm = .75) => {
    size(aspect); const px = [1 / vel.w, 1 / vel.h]; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    let puff = [0, 0, 0, 0], pr = .2, pd = 0;
    for (const s of Q.splice(0)) { run(push, vel, { uV: vel.now, uPx: px, uAs: as, uAt: s.slice(0, 4), uR: s[4] }); if (s[5] > pd) { pd = s[5]; pr = s[4]; puff = s; } }
    G.pass(curl, cu, { uV: vel.now, uPx: px }); run(whirl, vel, { uV: vel.now, uC: cu, uPx: px, uDt: dt, uK: 13 });
    G.pass(div, dv, { uV: vel.now, uPx: px });
    for (let i = 0; i < 12; i++) run(relax, prs, { uP: prs.now, uD: dv, uPx: px });
    run(clean, vel, { uV: vel.now, uP: prs.now, uPx: px });
    run(drift, vel, { uV: vel.now, uX: vel.now, uDt: dt, uAs: as, uFade: Math.exp(-dt * calm), uScroll: 0, uPx: px });
    run(fog, dye, { uV: vel.now, uX: dye.now, uNoise: noise, uDt: dt, uAs: as, uT: t, uScroll: scroll, uAt: puff.slice(0, 4), uR: pr, uPuff: pd, uPx: px });
    A.vel = vel.now; A.smoke = dye.now;
  };
  size(innerWidth / innerHeight); A.vel = vel.now; A.smoke = dye.now;
  return A;
};

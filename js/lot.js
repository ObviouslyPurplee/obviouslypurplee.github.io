/* the lot: the little 3d world that the bunny hop demo builds in. moonlight from the back, mist on the ground,
   soft shadows, and everything made from a few instanced meshes. hop.js decides what goes in it */
OP.Lot = canvas => {
  const G = OP.GL(canvas); if (!G) return null; const { gl } = G, { clamp, mix, smooth } = OP, small = innerWidth < 700;
  const L = { t: 0, items: [], ghost: null, roads: [], preview: [.06, 0], plainLand: false, quality: 1, beat: 0, bass: 0, song: 0, night: 0 };
  const HALF = 80, CELLS = 160, SUN = (v => v.map(a => a / Math.hypot(...v)))([-.52, .50, -.70]), SH = small ? 1024 : 2048;

  /* ---------- small vector things ---------- */
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const quat = (x, y, z) => { // from three axes
    const t = x[0] + y[1] + z[2]; let s;
    if (t > 0) { s = .5 / Math.sqrt(t + 1); return [(y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, .25 / s]; }
    if (x[0] > y[1] && x[0] > z[2]) { s = 2 * Math.sqrt(1 + x[0] - y[1] - z[2]); return [.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    if (y[1] > z[2]) { s = 2 * Math.sqrt(1 + y[1] - x[0] - z[2]); return [(y[0] + x[1]) / s, .25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    s = 2 * Math.sqrt(1 + z[2] - x[0] - y[1]); return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, .25 * s, (x[1] - y[0]) / s];
  };
  const spin = (v, q) => { const u = [q[0], q[1], q[2]], c = cross(u, v), d = cross(u, add(c, v, q[3])); return add(v, d, 2); };
  L.vec = { sub, add, dot, cross, unit, quat, spin };

  /* ---------- shaders ---------- */
  const ROT = 'vec3 turn(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}';
  const GROW = 'float pop(float x){x=clamp(x,0.,1.);float y=x-1.;return 1.+2.2*y*y*y+1.2*y*y;}';
  const LAND = `uniform highp sampler2D uLand;vec4 at(ivec2 i){return texelFetch(uLand,clamp(i,ivec2(0),ivec2(${CELLS})),0);}
    vec4 land(vec2 p){vec2 g=(p+${HALF}.)*${(CELLS / HALF / 2).toFixed(1)},f=fract(g);ivec2 i=ivec2(floor(g));return mix(mix(at(i),at(i+ivec2(1,0)),f.x),mix(at(i+ivec2(0,1)),at(i+ivec2(1,1)),f.x),f.y);}`;
  const LIT = `uniform mat4 uSM;uniform highp sampler2DShadow uSh;uniform sampler2D uNz,uGlow;uniform vec3 uEye,uSun;uniform float uT,uNight;
    vec3 sky(vec3 d){float m=max(dot(d,uSun),0.);vec3 c=mix(vec3(.060,.057,.066),vec3(.012,.011,.014),smoothstep(-.02,.42,d.y));
      return (c+vec3(.80,.78,.90)*(pow(m,5.)*.085+pow(m,40.)*.12))*(1.-.45*uNight);}
    float shade(vec3 p,vec3 n){vec4 s=uSM*vec4(p+n*.10,1.);vec3 q=s.xyz*.5+.5;if(max(abs(s.x),abs(s.y))>.99)return 1.;float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*6.283,r=0.;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
      for(int i=0;i<8;i++){float k=(float(i)+.5)/8.;float b=float(i)*2.4;r+=texture(uSh,vec3(q.xy+m*vec2(cos(b),sin(b))*sqrt(k)*${small ? '.0022' : '.0017'},q.z-.0009));}return r/8.;}
    vec3 fog(vec3 c,vec3 p){vec3 d=p-uEye;float l=length(d);d/=l;float m=texture(uNz,p.xz*.0032+vec2(uT*.0011,uT*.0007)).r*texture(uNz,p.xz*.0071-vec2(uT*.0014,-uT*.0005)).g*2.2;
      float low=exp(-max(p.y,0.)*.24)*m*smoothstep(8.,60.,l)*.55;float f=1.-exp(-max(l-26.,0.)*.0115);vec3 fc=sky(normalize(vec3(d.x,max(d.y,-.02),d.z)));return mix(mix(c,fc,f),fc*1.7+.012,clamp(low,0.,.7));}
    vec3 light(vec3 p,vec3 n,vec3 alb,float gloss,float sh){vec3 v=normalize(uEye-p),h=normalize(v+uSun);float k=max(dot(n,uSun),0.)*sh;float mo=1.-.62*uNight;
      vec3 c=alb*(vec3(1.9,1.86,2.0)*k*mo+vec3(.105,.10,.118)*(1.15+.85*n.y)*(1.+.35*uNight));c+=gloss*pow(max(dot(n,h),0.),mix(14.,90.,gloss))*k*1.6*mo;
      c+=(alb*.6+.10)*pow(1.-max(dot(n,v),0.),3.5)*(.10+.30*max(dot(n,normalize(vec3(uSun.x,.35,uSun.z))),0.))*mo;
      vec3 g=texture(uGlow,p.xz/${HALF * 2}.+.5).rgb;g*=g;c+=alb*g*(.62+.38*n.y)*(1.9+1.1*uNight)*exp(-max(p.y-8.,0.)*.20);return c;}`;
  const VP = 'uniform mat4 uVP;', SEE = 'uniform vec2 uGhost;void see(){if(uGhost.y>0.&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))<uGhost.y)discard;}';
  /* sixteen bulb colours: warm and cool whites, then deeper and deeper into purple */
  const PAL = L.palette = [[1, .95, .86], [.88, .94, 1], [.60, .36, 1], [1, 1, 1], [.80, .68, 1], [1, .88, .68], [.45, .22, 1], [.72, .78, 1], [.90, .80, 1], [.36, .14, .86], [1, .92, .78], [.68, .50, 1], [.55, .60, 1], [.96, .90, 1], [.52, .30, .92], [.80, .86, 1]];
  /* a shade of grey, a purple when it is below zero, or a colour packed into one number (see pack) */
  const TINT = 'vec3 tint(float k){if(k>100.){float q=floor(k-127.5);return pow(vec3(floor(q/16384.),mod(floor(q/128.),128.),mod(q,128.))/127.,vec3(1.55));}return k<0.?vec3(.66,.44,1.18)*-k:vec3(k);}';
  L.pack = hex => { const n = parseInt(hex.slice(1), 16); return 128 + ((n >> 17 & 127) << 14 | (n >> 9 & 127) << 7 | n >> 1 & 127); };
  L.unpack = k => { const q = Math.floor(k - 127.5); return [q >> 14, q >> 7 & 127, q & 127].map(v => v / 127); };
  L.hue = hex => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 1.3)), d = q => q.reduce((a, v, i) => a + Math.abs(v - c[i]), 0); let i = PAL.findIndex(q => d(q) < .012); if (i < 0) { if (PAL.length < 48) i = PAL.push(c) - 1; else i = PAL.reduce((b, q, k) => d(q) < d(PAL[b]) ? k : b, 0); } return i; };

  const box = G.program(`layout(location=0) in vec3 aP;layout(location=1) in vec3 aC;layout(location=2) in vec3 aS;layout(location=3) in vec4 aQ;layout(location=4) in vec4 aM;layout(location=5) in vec2 aE;
    ${VP}${ROT}${GROW}uniform float uT;out vec3 vL,vW;flat out vec3 vS;flat out vec4 vQ,vM;flat out float vG;
    void main(){float k=aM.z<0.?1.:pop((uT-aM.z)/.5);k*=1.-smoothstep(0.,.28,uT-aE.x);vL=aP*aS;vS=aS;vQ=aQ;vM=aM;vG=aE.y;vec3 p=aC+turn(vL*k,aQ);p.y+=(1.-k)*(aM.z<0.?0.:1.6)*step(uT,aE.x);vW=p;gl_Position=uVP*vec4(p,1.);if(k<=.001)gl_Position=vec4(3.,3.,3.,1.);}`,
    `in vec3 vL,vW;flat in vec3 vS;flat in vec4 vQ,vM;flat in float vG;uniform float uBall;${ROT}${LIT}${SEE}${TINT}uniform vec3 uPal[48];out vec4 o;
    void main(){if(vG>1.5){if(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))<vG-2.)discard;}else if(vG>.5)see();vec3 h=vS*.5,n;float r=min(.13,.3*min(h.x,min(h.y,h.z)));if(uBall>.5)n=normalize(vL/(h*h));else{vec3 q=max(abs(vL)-(h-r),0.);n=normalize(q*sign(vL)+1e-5);}
      vec3 m=abs(n);vec2 uv=m.y>.6?vL.xz:m.x>.6?vL.zy:vL.xy;n=turn(n,vQ);float a=vM.x,alb,gl=.25;vec3 em=vec3(0.);uv+=vM.w*37.;
      float n1=texture(uNz,uv*.021).r,n2=texture(uNz,uv*.13).g,n3=texture(uNz,uv*.55).b;
      if(a<.5){float vein=abs(texture(uNz,uv*.018+n2*.05).b-.5);alb=.70+.10*n2-.34*smoothstep(.055,.0,vein)*n1;gl=.42;}
      else if(a<1.5){alb=.155+.07*n2+.05*n3;gl=.16;}
      else if(a<2.5){vec2 g=vS.x>vS.z&&vS.x>vS.y?uv:uv.yx;float w=texture(uNz,vec2(g.x*.012,g.y*.35)).r;alb=.30+.20*w+.05*n3;gl=.14;}
      else if(a<3.5){alb=.06;gl=.5;}
      else if(a<4.5){alb=.80+.05*n2;gl=.20;}
      else{alb=.9;em=uPal[int(a-4.5)]*vM.y;}
      if(vM.y>100.&&a<4.5)alb/=a<.5?.70:a<1.5?.21:a<2.5?.42:a<3.5?.06:.82;vec3 al=vec3(alb)*(a<4.5?tint(vM.y):vec3(1.));vec3 c=light(vW,n,al,gl,shade(vW,n));
      if(vG>.5&&vG<1.5){vec3 v=normalize(uEye-vW);float f=pow(1.-max(dot(n,v),0.),2.);vec3 g=vG>1.2?vec3(.93,.92,.96):vec3(.655,.482,1.);float on=vG>1.2?1.:step(.001,uGhost.x);c=mix(c,g,((vG>1.2?.45:uGhost.x)+.34*f)*on)+g*(.035+.02*sin(uT*3.)+uGhost.x*.12)*on;}
      o=vec4(fog(c,vW)+em,1.);}`);
  const boxSh = G.program(`layout(location=0) in vec3 aP;layout(location=1) in vec3 aC;layout(location=2) in vec3 aS;layout(location=3) in vec4 aQ;layout(location=4) in vec4 aM;layout(location=5) in vec2 aE;${VP}${ROT}${GROW}uniform float uT;
    void main(){float k=aM.z<0.?1.:pop((uT-aM.z)/.5);k*=1.-smoothstep(0.,.28,uT-aE.x);vec3 p=aC+turn(aP*aS*k,aQ);p.y+=(1.-k)*(aM.z<0.?0.:1.6)*step(uT,aE.x);gl_Position=k<=.001||(aM.x>4.6)?vec4(3.,3.,3.,1.):uVP*vec4(p,1.);}`, 'out vec4 o;void main(){o=vec4(0.);}');
  /* paths, roads and floors: strips of ground that unroll */
  const strip = G.program(`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aU;layout(location=3) in vec4 aE;${VP}${GROW}uniform float uT;out vec3 vW,vN;out vec4 vU;flat out vec3 vE;
    void main(){float k=aE.x<0.?1.:pop((uT-aE.x)/.55);k*=1.-smoothstep(0.,.3,uT-aE.y);vec3 p=aP;p.y-=(1.-k)*.9;vW=p;vN=aN;vU=aU;vE=vec3(k,aE.z,aE.w);gl_Position=uVP*vec4(p,1.);if(k<=.01)gl_Position=vec4(3.,3.,3.,1.);}`,
    `in vec3 vW,vN;in vec4 vU;flat in vec3 vE;${LIT}${SEE}${TINT}uniform vec4 uRoad[48];out vec4 o;/* u: across, along, half width, kind */
    void main(){if(vU.w>.5)see();vec2 u=vU.xy;float hw=vU.z,kind=vE.y,alb,gl=.12;vec3 tn=kind>2.5&&kind<3.5?vec3(1.):tint(vE.z);vec3 n=normalize(vN);bool top=n.y>.5;float n2=texture(uNz,u*.11).g,n3=texture(uNz,u*.6).b;
      if(kind<.5){float ro=floor(u.y/1.25);vec2 b=vec2(u.x/1.9+mod(ro,2.)*.5,u.y/1.25),f=fract(b),i=floor(b);vec2 e=min(f,1.-f)*vec2(1.9,1.25);float ed=min(e.x,e.y);float g=smoothstep(.03,.10,ed);float id=fract(sin(dot(i,vec2(12.98,78.2)))*43758.5);
        alb=mix(.05,.30+.24*id+.12*n2,g);if(top&&g>.2){vec2 s=(f-.5)*2.;n=normalize(n+vec3(pow(abs(s.x),7.)*sign(s.x),0.,pow(abs(s.y),7.)*sign(s.y))*.55+vec3(id-.5,0.,fract(id*7.)-.5)*.10);}gl=.22;}
      else if(kind<1.5){float vein=abs(texture(uNz,u*.016+n2*.04).b-.5);vec2 f=abs(fract(u/4.)-.5)*4.;alb=(.62+.1*n2-.3*smoothstep(.05,0.,vein))*mix(.35,1.,smoothstep(1.98,1.93,max(f.x,f.y)));gl=.55;}
      else if(kind<2.5){float b=floor(u.y/1.1),f=fract(u.y/1.1);float w=texture(uNz,vec2(u.x*.014+b*.31,b*.37+f*.06)).r;alb=(.20+.26*w+.10*fract(sin(b*91.7)*437.5))*mix(.18,1.,smoothstep(0.,.07,min(f,1.-f)));gl=.16;}
      else if(kind>5.5){alb=.82+.05*n2;gl=.18;}
      else if(kind>4.5){vec2 f=vec2(u.x+hw,u.y),e=min(fract(f/2.4),1.-fract(f/2.4))*2.4;alb=(.40+.08*n2+.05*n3+.05*fract(sin(dot(floor(f/2.4),vec2(12.98,78.2)))*437.5))*mix(.45,1.,smoothstep(.02,.07,min(e.x,e.y)));gl=.14;}
      else if(kind>3.5){alb=.075+.035*n3+.02*n2;gl=.20;}
      else{int k=int(vE.z+.5)*3;vec4 A=uRoad[k],B=uRoad[k+1],C=uRoad[k+2];/* lanes, middle line, edge lines, lane lines · line, dash, gap, shade · ends */
        alb=.86+.38*n3+.2*n2;gl=.20;float lw=hw*2./A.x,q=u.x+hw,h=B.x*.5,mk=0.,near=abs(mod(q+lw*.5,lw)-lw*.5),mid=abs(u.x),isMid=1.-step(lw*.4,mid)*1.,line=0.;if(mod(A.x,2.)>.5)isMid=0.;
        float dash=step(fract(u.y/(B.y+B.z)),B.y/(B.y+B.z)),inn=step(lw*.5,q)*step(q,hw*2.-lw*.5);line=max(line,A.w*dash*inn*(1.-isMid)*smoothstep(h+.04,h-.02,near));
        if(isMid>.5){if(A.y>2.5)mk=smoothstep(h+.04,h-.02,abs(mid-B.x*1.1));else if(A.y>1.5)mk=smoothstep(h+.04,h-.02,mid);else if(A.y>.5)mk=dash*smoothstep(h+.04,h-.02,mid);}
        line=max(line,A.z*smoothstep(h+.04,h-.02,abs(mid-hw+.55)));vec3 ln=vec3(1.-.3*n3);tn=mix(mix(tint(C.x)*alb,tint(C.z)*ln,line),tint(C.y)*ln,mk);alb=1.;}
      if(vE.z>100.&&(kind<2.5||kind>3.5))alb/=kind<.5?.38:kind<1.5?.58:kind<2.5?.36:kind<4.5?.10:kind<5.5?.44:.84;
      if(!top)alb*=.8;vec3 c=light(vW,n,alb*tn,gl,shade(vW,n));if(vU.w>.5&&uGhost.x>0.)c=mix(c,vec3(.655,.482,1.),.10+uGhost.x+.08*sin(uT*3.+u.y*.6))+vec3(.655,.482,1.)*.8*smoothstep(.22,.0,hw-abs(u.x));o=vec4(fog(c,vW),1.);}`);
  /* the ground itself. where grass has been painted on it, it is soil and moss */
  const ground = G.program(`layout(location=0) in vec2 aP;${VP}${LAND}out vec3 vW,vN,vK;
    void main(){vec4 a=at(ivec2(aP));vec2 xz=aP/${(CELLS / HALF / 2).toFixed(1)}-${HALF}.;float e=${(HALF * 2 / CELLS).toFixed(2)};vN=normalize(vec3(at(ivec2(aP)-ivec2(1,0)).x-at(ivec2(aP)+ivec2(1,0)).x,2.*e,at(ivec2(aP)-ivec2(0,1)).x-at(ivec2(aP)+ivec2(0,1)).x));vK=a.yzw;vW=vec3(xz.x,a.x,xz.y);gl_Position=uVP*vec4(vW,1.);}`,
    `in vec3 vW,vN,vK;/* y: grass or rock, z: being drawn, w: snow or sand */${LIT}uniform vec4 uCur;uniform float uPlain;out vec4 o;
    void main(){if(vK.y<-.45)discard;vec3 n=normalize(vN);float n1=texture(uNz,vW.xz*.013).r,n2=texture(uNz,vW.xz*.09).g,n3=texture(uNz,vW.xz*.6).b;
      vec2 g=abs(fract(vW.xz/4.+.5)-.5)*4.,w=fwidth(vW.xz);vec2 l=1.-smoothstep(w*.6,w*1.6,g);float grid=max(l.x,l.y)*exp(-length(vW.xz)*.018);vec2 s=(fract(vW.xz)-.5);float stud=length(s),pix=max(w.x,w.y);
      float alb=.105+.055*n1+.03*n2,ring=smoothstep(.33,.29,stud)*exp(-pix*9.);alb*=1.+ring*.35;alb+=grid*.10;vec2 sd=ring>.0&&stud>.22?normalize(s)*.5*exp(-pix*9.):vec2(0.);vec3 nn=normalize(n+vec3(sd.x,0.,sd.y)*step(max(abs(vK.x),abs(vK.z)),.02));
      float gr=smoothstep(.02,.5,vK.x),rk=smoothstep(.02,.5,-vK.x),sa=smoothstep(.02,.6,-vK.z),sn=smoothstep(.02,.6,vK.z),mud=smoothstep(1.7,2.3,vK.x),brick=smoothstep(1.7,2.3,-vK.x),ice=smoothstep(1.7,2.3,vK.z),wet=smoothstep(1.7,2.3,-vK.z);alb=mix(alb,.045+.07*n2+.05*n3,gr);
      float cr=smoothstep(.0,.06,abs(texture(uNz,vW.xz*.034).g-.5)),rip=vW.x*2.4+vW.z*.9+n1*16.+n2*3.;alb=mix(alb,(.12+.18*n2+.03*n3)*mix(.45,1.,cr),rk);alb=mix(alb,.36+.07*n3+.05*n1+.035*sin(rip),sa);alb=mix(alb,.80+.06*n1,sn);alb=mix(alb,.10+.05*n2+.02*n3,mud);{vec2 q=vec2(vW.x/2.+step(.5,fract(vW.z*.5))*.5,vW.z),e=min(fract(q),1.-fract(q))*vec2(2.,1.);alb=mix(alb,(.22+.10*fract(sin(dot(floor(q),vec2(12.98,78.2)))*437.5)+.05*n3)*mix(.35,1.,smoothstep(.03,.09,min(e.x,e.y))),brick);}alb=mix(alb,.50+.22*smoothstep(.04,.0,abs(n1-.5)),ice);alb=mix(alb,.022,wet);
      vec2 rough=texture(uNz,vW.xz*.055).rg-.5,fine=texture(uNz,vW.xz*.021).rg-.5;nn=normalize(nn+vec3(rough.x*.6+fine.x,0.,rough.y*.6+fine.y)*1.3*rk+vec3(.93,0.,.35)*cos(rip)*.10*sa+vec3(rough.x,0.,rough.y)*.35*sn*(1.-ice));if(wet>.0){float a=vW.x*1.1+uT*1.2,b=vW.z*1.4-uT*.9+vW.x*.4;nn=normalize(mix(nn,vec3(cos(a)*.05+cos(b*1.7)*.04+rough.x*.16,1.,cos(b)*.05+rough.y*.16),wet));}
      vec3 c=light(vW,nn,vec3(alb),mix(mix(.30,.04,max(max(gr,rk),max(sa,sn*.4))),.9,max(ice*.6,wet)),shade(vW,n));if(wet>.0){vec3 e=normalize(vW-uEye);c+=wet*sky(reflect(e,nn))*(.35+2.2*pow(1.-max(dot(-e,nn),0.),3.));}c+=sn*(1.-ice)*vec3(.9)*step(.93,texture(uNz,vW.xz*1.7).b)*.25;
      c+=vec3(.655,.482,1.)*max(vK.y,0.)*(1.-uPlain*.8)*(.12+.30*step(fract((vW.x+vW.z)*.5-uT*.4),.12));
      if(uCur.w>0.){float d=length(vW.xz-uCur.xz);c+=vec3(.655,.482,1.)*uCur.w*(smoothstep(.12,.0,abs(d-1.1))*.8+exp(-d*d*.35)*.22);}
      o=vec4(fog(c,vW),1.);}`);
  const groundSh = G.program(`layout(location=0) in vec2 aP;${VP}${LAND}void main(){vec2 xz=aP/${(CELLS / HALF / 2).toFixed(1)}-${HALF}.;gl_Position=uVP*vec4(xz.x,at(ivec2(aP)).x-.12,xz.y,1.);}`, 'out vec4 o;void main(){o=vec4(0.);}');
  const grass = G.program(`layout(location=0) in vec2 aP;layout(location=1) in vec4 aI;layout(location=2) in float aB;${VP}${LAND}uniform float uT,uBass;uniform vec4 uBun;uniform sampler2D uNz;out vec3 vW,vN;out float vH,vR;
    void main(){float r=fract(aI.z*7.13),h=aI.w*smoothstep(0.,1.,(uT-aB)/.9);vec4 g=land(aI.xy);h*=smoothstep(.05,.5,g.y)*smoothstep(2.,1.4,g.y)*step(-.3,g.z);float a=aI.z*6.283,k=aP.y;vec2 d=vec2(cos(a),sin(a));float wn=textureLod(uNz,aI.xy*.010+vec2(uT*.018,uT*.006),0.).r-.45;
      vec2 lean=d*(.22+.30*r)*k*k+vec2(1.,.4)*(wn*(1.1+uBass*1.6)+sin(uT*2.3+aI.x*.7+aI.y)*.05)*k*k;vec2 b=aI.xy-uBun.xy;float q=exp(-dot(b,b)*.28)*uBun.w;lean+=normalize(b+.001)*q*1.3*k;
      vec3 p=vec3(aI.x,g.x,aI.y)+vec3(lean.x*h,k*h*(1.-.25*dot(lean,lean))*(1.-q*.5),lean.y*h)+vec3(-d.y,0.,d.x)*aP.x*(.075+.03*r)*(1.-k*k*.92);vW=p;vN=normalize(vec3(d.x*.6,.9,d.y*.6)+vec3(-d.y,0.,d.x)*aP.x*.8);vH=k;vR=r;gl_Position=h<.02?vec4(3.,3.,3.,1.):uVP*vec4(p,1.);}`,
    `in vec3 vW,vN;in float vH,vR;${LIT}out vec4 o;void main(){vec3 n=normalize(vN);float sh=shade(vW,vec3(0.,1.,0.));vec3 v=normalize(vW-uEye);float th=pow(max(dot(v,uSun),0.),2.)*.7+.25;vec3 c=light(vW,n,vec3((.06+.34*vH*vH)*(.7+.6*vR)),.05,sh)*(.35+.65*vH);c+=vec3(.42,.41,.45)*th*sh*vH*vH*.55*(1.-.6*uNight);o=vec4(fog(c,vW),1.);}`);
  const FLOWER = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aK;layout(location=3) in vec4 aI;layout(location=4) in vec2 aB;${VP}${LAND}${GROW}uniform float uT,uBass;
    vec3 place(vec3 q,out vec3 n){float s=aI.z*pop((uT-aB.x)/.9)*(1.+uBass*.22*step(.5,fract(aB.y*5.)));vec4 g=land(aI.xy);s*=smoothstep(.05,.4,g.y);float a=aB.y*6.283,sw=(sin(uT*1.3+aI.x*.5+aB.y*9.)*.09+uBass*.10*sin(aB.y*40.));float t=.45+.35*fract(aB.y*13.);
      vec3 p=q;n=aN;if(aK<1.5){float c=cos(t),d=sin(t);p.yz=mat2(c,d,-d,c)*p.yz;n.yz=mat2(c,d,-d,c)*n.yz;p.y+=1.;}float hh=aI.w/aI.z;p.y*=aK<1.5?1.:hh;if(aK<1.5)p.y+=hh-1.;float c=cos(a*.25-.4),d=sin(a*.25-.4);p.xz=mat2(c,-d,d,c)*p.xz;n.xz=mat2(c,-d,d,c)*n.xz;p.x+=sw*p.y;p*=s;return p+vec3(aI.x,g.x,aI.y);}`;
  const flower = G.program(`${FLOWER}out vec3 vW,vN;out float vK;void main(){vW=place(aP,vN);vK=aK;gl_Position=uVP*vec4(vW,1.);}`,
    `in vec3 vW,vN;in float vK;${LIT}out vec4 o;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float sh=shade(vW,n);vec3 v=normalize(vW-uEye);vec3 al=vK<.5?vec3(.86):vK<1.5?vec3(.40,.27,.66):vec3(.09);vec3 c=light(vW,n,al,.06,sh);if(vK<.5)c+=vec3(.62,.60,.66)*sh*(.18+.55*pow(max(dot(v,uSun),0.),2.))*(1.-.6*uNight);o=vec4(fog(c,vW),1.);}`);
  const flowerSh = G.program(`${FLOWER}void main(){vec3 n;gl_Position=uVP*vec4(place(aP,n),1.);}`, 'out vec4 o;void main(){o=vec4(0.);}');
  /* loose petals, the bunny, rings of light and drawn lines */
  const petal = G.program(`layout(location=0) in vec2 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aR;${VP}out vec3 vW,vN;out vec2 vG;out float vA,vK;
    vec3 rot(vec3 p,vec3 r){float c=cos(r.x),s=sin(r.x);p.yz=mat2(c,s,-s,c)*p.yz;c=cos(r.y);s=sin(r.y);p.xz=mat2(c,-s,s,c)*p.xz;return p;}
    void main(){vec3 q=vec3(aP.x*.62,.30*aP.x*aP.x+.22*aP.y*aP.y,aP.y);vN=rot(normalize(vec3(-.9*aP.x,1.,-.44*aP.y)),aR.xyz);vW=aC.xyz+rot(q,aR.xyz)*abs(aC.w);vG=aP;vA=aR.w;vK=step(0.,aC.w);gl_Position=uVP*vec4(vW,1.);}`,
    `in vec3 vW,vN;in vec2 vG;in float vA,vK;${LIT}out vec4 o;void main(){float y=vG.y*.5+.5,w=.9*pow(sin(3.1416*pow(clamp(y*.93+.02,0.,1.),.72)),.62);if(abs(vG.x)>w)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=light(vW,n,mix(vec3(.50,.34,.82),vec3(.88),vK),.1,1.)+.10;o=vec4(fog(c,vW),vA);}`);
  const card = G.program(`layout(location=0) in vec2 aP;${VP}uniform vec3 uAt,uRight,uUp;uniform vec2 uSize;out vec2 vUV;out vec3 vW;void main(){vUV=aP*.5+.5;vW=uAt+uRight*aP.x*uSize.x*.5+uUp*(aP.y*.5+.5-.055)*uSize.y;gl_Position=uVP*vec4(vW,1.);}`,
    `in vec2 vUV;in vec3 vW;uniform sampler2D uTex;uniform float uDark;${LIT}out vec4 o;void main(){vec4 t=texture(uTex,vUV);if(t.a<.05)discard;if(uDark>.5){if(t.a<.6)discard;o=vec4(0.);return;}vec3 b=t.rgb/t.a;vec3 g=texture(uGlow,vW.xz/${HALF * 2}.+.5).rgb;float s=shade(vW+vec3(0.,.4,0.)+uSun*1.6,vec3(0.));o=vec4(fog(b*(.50+.45*s*(1.-.45*uNight)+g*.6),vW),t.a);}`);
  const mark = G.program(`layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;${VP}out vec4 vC;out float vL;void main(){vC=aC;vL=aP.w;gl_Position=uVP*vec4(aP.xyz,1.);}`,
    `in vec4 vC;in float vL;uniform float uT;out vec4 o;void main(){float a=vC.a;if(vL>=0.)a*=vL>9e3?1.:step(fract(vL*.5-uT*.5),.6);else{vec2 q=vC.xy*2.-1.;float r=length(q);a*=smoothstep(1.,.93,r)*smoothstep(.70,.95,r)+.10*smoothstep(1.,.2,r);o=vec4(vec3(.78,.66,1.)*a,0.);return;}o=vec4(vC.rgb*a,0.);}`);
  const heaven = G.program('uniform vec3 uF,uR,uU;uniform vec4 uL;out vec3 vD;' + OP.FSQ.replace('gl_Position=', 'vec2 q=P[gl_VertexID];vD=uF+uR*(q.x-uL.z)*uL.x+uU*(q.y-uL.w)*uL.y;gl_Position=').replace('0.,1.)', '1.,1.)'),
    `in vec3 vD;${LIT}out vec4 o;void main(){vec3 d=normalize(vD);vec3 c=sky(d);float m=dot(d,uSun);c+=vec3(1.5,1.48,1.6)*smoothstep(.99885,.9990,m)*(.8+.25*texture(uNz,d.xy*.32).r)*(1.-.3*uNight);
      float n=texture(uNz,vec2(atan(d.x,d.z)*.16+uT*.0007,d.y*.42)).r*.6+texture(uNz,vec2(atan(d.x,d.z)*.37-uT*.0010,d.y*1.1)).g*.4;c*=.72+.62*n;o=vec4(c,1.);}`);
  const occl = G.program(OP.FSQ, `uniform highp sampler2D uDepth;uniform vec2 uRes;uniform vec4 uL;out vec4 o;
    float z(vec2 u){float d=texture(uDepth,u).r*2.-1.;return 2.*.5*400./(400.5-d*399.5);}vec3 P(vec2 u){float k=z(u);return vec3((u*2.-1.-uL.zw)*uL.xy*k,k);}
    void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 p=P(u);if(p.z>150.){o=vec4(1.);return;}vec2 e=1.2/uRes;vec3 a=P(u+vec2(e.x,0.))-p,a2=p-P(u-vec2(e.x,0.)),b=P(u+vec2(0.,e.y))-p,b2=p-P(u-vec2(0.,e.y));vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));if(n.z>0.)n=-n;
      float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,oc=0.;for(int i=0;i<10;i++){float k=(float(i)+.6)/10.,g=float(i)*2.4+j;vec3 q=P(u+vec2(cos(g),sin(g))*k*vec2(1.7/uL.x,1.7/uL.y)*.5/p.z*1.6)-p;float l=length(q)+1e-4;oc+=max(dot(n,q)/l-.10,0.)*smoothstep(3.2,.6,l);}
      o=vec4(clamp(1.-oc/10.*2.3,0.,1.));}`);
  const soft = G.program(OP.FSQ, `uniform vec2 uRes,uDir;uniform sampler2D uV;out vec4 o;void main(){vec2 uv=gl_FragCoord.xy/uRes,d=uDir/uRes;o=texture(uV,uv)*.227+(texture(uV,uv+d*1.38)+texture(uV,uv-d*1.38))*.316+(texture(uV,uv+d*3.23)+texture(uV,uv-d*3.23))*.0703;}`);
  const bright = G.program(OP.FSQ, `uniform vec2 uRes;uniform sampler2D uV;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uRes,e=1./uRes;vec3 c=(texture(uV,u+e*.5).rgb+texture(uV,u-e*.5).rgb+texture(uV,u+e*vec2(.5,-.5)).rgb+texture(uV,u-e*vec2(.5,-.5)).rgb)*.25;o=vec4(min(max(c-.62,0.),6.)+c*.05,1.);}`);
  const develop = G.program(OP.FSQ, `uniform vec2 uRes;uniform float uT,uIn;uniform sampler2D uV,uAO,uB1,uB2,uNz;out vec4 o;
    void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uV,u).rgb;float ao=texture(uAO,u).r;c*=mix(ao,1.,clamp(dot(c,vec3(.33))-.8,0.,1.));c+=texture(uB1,u).rgb*.55+texture(uB2,u).rgb*.75;
      c*=1.28;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=mix(c,c*c*(3.-2.*c),.35);c+=vec3(.012,.008,.020)*(1.-c);c*=1.-.62*pow(length((u-.5)*vec2(1.1,.95)),2.4);
      c*=uIn;c+=(texelFetch(uNz,ivec2(gl_FragCoord.xy)&255,0).a-.5)/120.;o=vec4(pow(max(c,0.),vec3(.88)),1.);}`);

  /* ---------- meshes ---------- */
  const buf = (data, how = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, how); return b; };
  const vao = list => { const a = gl.createVertexArray(); gl.bindVertexArray(a); for (const [b, stride, ...at] of list) { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [i, n, o, div] of at) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); if (div) gl.vertexAttribDivisor(i, 1); } } gl.bindVertexArray(null); return a; };
  const cube = []; for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-.5, .5]) for (const [u, v] of s > 0 ? [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]] : [[-.5, -.5], [.5, .5], [.5, -.5], [-.5, -.5], [-.5, .5], [.5, .5]]) { const p = [0, 0, 0]; p[a] = u; p[b] = v; p[c] = s; cube.push(...p); }
  const ball = []; { const U = 20, V = 14, P = (i, j) => { const a = i / U * 6.2832, b = j / V * 3.14159; return [Math.sin(b) * Math.cos(a) * .5, Math.cos(b) * .5, Math.sin(b) * Math.sin(a) * .5]; }; for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); ball.push(...a, ...b, ...c, ...a, ...c, ...d); } }
  const MAXP = 16000, inst = buf(MAXP * 64, gl.DYNAMIC_DRAW), binst = buf(1200 * 64, gl.DYNAMIC_DRAW), I = [16, [1, 3, 0, 1], [2, 3, 3, 1], [3, 4, 6, 1], [4, 4, 10, 1], [5, 2, 14, 1]];
  const boxes = { a: vao([[buf(new Float32Array(cube)), 3, [0, 3, 0]], [inst, ...I]]), n: 0, v: 36 }, balls = { a: vao([[buf(new Float32Array(ball)), 3, [0, 3, 0]], [binst, ...I]]), n: 0, v: ball.length / 3 };
  const stripBuf = gl.createBuffer(), strips = { a: vao([[stripBuf, 14, [0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 4, 10]]]), n: 0 };
  const markBuf = gl.createBuffer(), marks = { a: vao([[markBuf, 8, [0, 4, 0], [1, 4, 4]]]), n: 0 };
  const gridP = [], gridI = []; for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) { gridP.push(i, j); if (i < CELLS && j < CELLS) { const k = j * (CELLS + 1) + i; gridI.push(k, k + CELLS + 1, k + 1, k + 1, k + CELLS + 1, k + CELLS + 2); } }
  const grid = { a: vao([[buf(new Float32Array(gridP)), 2, [0, 2, 0]]]), n: gridI.length }; { gl.bindVertexArray(grid.a); const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(gridI), gl.STATIC_DRAW); gl.bindVertexArray(null); }
  const BLADES = small ? 9000 : 26000, bladeBuf = buf(BLADES * 20, gl.DYNAMIC_DRAW), blades = { a: vao([[buf(new Float32Array([-1, 0, 1, 0, -1, .33, 1, .33, -1, .68, 1, .68, 0, 1])), 2, [0, 2, 0]], [bladeBuf, 5, [1, 4, 0, 1], [2, 1, 4, 1]]]), n: 0 };
  const daisy = []; { // two rings of petals, a domed middle, and a stem
    const tri = (a, b, c, k) => { for (const v of [a, b, c]) daisy.push(...v[0], ...v[1], k); };
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const A = (i + r * .5) / 9 * 6.2832, P = (u, v) => { const l = .16 + v * (r ? .74 : .86), wd = .185 * Math.pow(Math.sin(Math.min(1, v * .86 + .1) * 3.0), .6) * u, y = (r ? .10 : .02) + .16 * Math.sin(v * 2.4) - .13 * v * v + .5 * wd * wd; const f = (l_, w_) => [Math.cos(A) * l_ - Math.sin(A) * w_, y, Math.sin(A) * l_ + Math.cos(A) * w_]; return f(l, wd); };
      const at = (u, v) => { const p = P(u, v), dx = sub(P(u + .05, v), p), dy = sub(P(u, v + .02), p); let n = unit(cross(dy, dx)); if (n[1] < 0) n = n.map(q => -q); return [p, n]; }; for (let j = 0; j < 5; j++) for (let s = -1; s < 1; s++) { const a = at(s, j / 5), b = at(s + 1, j / 5), c = at(s + 1, (j + 1) / 5), d = at(s, (j + 1) / 5); tri(a, b, c, 0); tri(a, c, d, 0); } }
    const D = (i, j) => { const a = i / 14 * 6.2832, b = j / 4 * 1.5708, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return [[n[0] * .23, .09 + n[1] * .17, n[2] * .23], n]; }; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { tri(D(i, j), D(i + 1, j), D(i + 1, j + 1), 1); tri(D(i, j), D(i + 1, j + 1), D(i, j + 1), 1); }
    for (let i = 0; i < 5; i++) { const q = (k, y) => { const a = k / 5 * 6.2832; return [[Math.cos(a) * .035, y, Math.sin(a) * .035], [Math.cos(a), 0, Math.sin(a)]]; }; tri(q(i, 0), q(i + 1, 0), q(i + 1, 1), 2); tri(q(i, 0), q(i + 1, 1), q(i, 1), 2); }
  }
  const flowBuf = buf(900 * 24, gl.DYNAMIC_DRAW), flowers = { a: vao([[buf(new Float32Array(daisy)), 7, [0, 3, 0], [1, 3, 3], [2, 1, 6]], [flowBuf, 6, [3, 4, 0, 1], [4, 2, 4, 1]]]), n: 0, v: daisy.length / 7 };
  const pet = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const a = [i - 1, j / 2 - 1], b = [i, j / 2 - 1], c = [i, j / 2 - .5], d = [i - 1, j / 2 - .5]; pet.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const PETALS = small ? 160 : 320, petBuf = buf(PETALS * 32, gl.DYNAMIC_DRAW), pets = { a: vao([[buf(new Float32Array(pet)), 2, [0, 2, 0]], [petBuf, 8, [1, 4, 0, 1], [2, 4, 4, 1]]]), v: pet.length / 2 };
  const quad = vao([[buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), 2, [0, 2, 0]]]), nz = G.noise();

  /* ---------- the ground: a sheet of heights. land that has been painted lifts it, land that is removed lets it drop ---------- */
  const NV = CELLS + 1, now = new Float32Array(NV * NV * 4), want = new Float32Array(NV * NV * 4); let moving = false;
  const landTex = { t: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, landTex.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NV, NV, 0, gl.RGBA, gl.FLOAT, now); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const inside = (pts, x, z) => { let c = false, d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; const ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)); d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t)); } return c ? d : -d; };
  L.inside = inside;
  /* noise that hills are made of. every shape gives back a height from 0 to 1 */
  const R2 = (x, z, s) => { const v = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }, vn = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j); return mix(mix(R2(i, j, s), R2(i + 1, j, s), u), mix(R2(i, j + 1, s), R2(i + 1, j + 1, s), u), v); };
  const cell = (x, z, s) => { let d = 9, id = 0; const i = Math.floor(x), j = Math.floor(z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const px = i + a + .2 + .6 * R2(i + a, j + b, s), pz = j + b + .2 + .6 * R2(i + a, j + b, s + 5), e = Math.hypot(x - px, z - pz); if (e < d) { d = e; id = R2(i + a, j + b, s + 9); } } return [d, id]; };
  const FORM = {
    mountains: (x, z, n) => (1 - Math.abs(2 * n(1) - 1)) ** 1.5, hills: (x, z, n) => smooth(n(1)), mesa: (x, z, n) => smooth((n(1) - .40) / .14) * (.86 + .14 * n(3)), terraces: (x, z, n) => { const v = n(1) * 5.5, i = Math.floor(v); return clamp((i + smooth((v - i - .72) / .28)) / 5); },
    dunes: (x, z, n) => { const v = x * .8 + z * .35 + n(.6) * 1.3, f = v - Math.floor(v); return smooth(f < .7 ? f / .7 : (1 - f) / .3) * (.55 + .45 * n(.5)); }, craters: (x, z, n, s) => { const [d, id] = cell(x, z, s), r = d / (.30 + .16 * id); return .34 + .18 * n(1) + (r < 1 ? -.34 * (1 - r * r) + .30 * r ** 6 : .30 * Math.exp(-(r - 1) * 5)); },
    spikes: (x, z, n, s) => { const [d, id] = cell(x, z, s); return Math.max(0, 1 - d * 2.1) ** 1.5 * (.45 + .55 * id) + .05 * n(2); }, pillars: (x, z, n, s) => { const [d, id] = cell(x, z, s); return smooth((.40 - d) / .09) * (.35 + .65 * id) + .04 * n(2); }
  };
  const lift = (op, x, z, d) => { // how high one kind of land is at a spot
    if (!op.shape) return op.h * (1 + .10 * Math.sin(x * .33 + z * .21) + .07 * Math.sin(z * .47 - x * .13));
    const p = op.peak, s = op.seed || 0, n = k => { let v = 0, a = 1, t = 0, f = k; for (let o = 0; o < 4; o++) { v += a * vn(x / p * f + o * 17.3, z / p * f - o * 9.1, s + o); t += a; a *= op.rough * .62; f *= 2.05; if (a < .02) break; } return v / t; };
    let v = clamp(FORM[op.shape](x / p, z / p, n, s)); v *= mix(1, .35 + .9 * vn(x / p * .6 + 31, z / p * .6, s + 3), op.rnd); if (d === null) return v; const [a, b] = op.span ||= span(op); v = clamp((v - a) / (b - a)); let y = op.lo + (op.h - op.lo) * v; for (const q of op.spots || []) y = mix(y, q.h, Math.exp(-((x - q.x) ** 2 + (z - q.z) ** 2) / (q.w * q.w) * 1.6)); return y;
  };
  // the lowest and highest the noise gets inside the shape, so that the land really reaches the heights that were asked for
  const span = op => { const X = op.pts.map(p => p[0]), Z = op.pts.map(p => p[1]), x0 = Math.min(...X), z0 = Math.min(...Z), w = Math.max(...X) - x0, h = Math.max(...Z) - z0, S = []; for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) { const x = x0 + w * (i + .5) / 26, z = z0 + h * (j + .5) / 26, d = inside(op.pts, x, z) - op.inset; if (d > 0) S.push([d, lift(op, x, z, null)]); } if (!S.length) return [0, 1]; const far = Math.min(op.soft * .8, Math.max(...S.map(s => s[0])) * .5), v = S.filter(s => s[0] >= far).map(s => s[1]), a = Math.min(...v), b = Math.max(...v); return b - a < .02 ? [0, Math.max(b, .02)] : [a * .8, b]; };
  const fits = (w, x, z, y, slope, op) => w.where === 'flat' ? slope < .45 : w.where === 'steep' ? slope > .7 : w.where === 'high' ? y > op.top * (w.from != null ? w.from / 100 : .55) : w.where === 'low' ? y < op.top * .4 : w.where === 'patches' ? vn(x / w.size + 7, z / w.size, 41 + (w.seed || 0)) < w.much : true;
  const dress = (o, k, a) => { want[o + 1] = mix(want[o + 1], k[0], a); want[o + 3] = mix(want[o + 3], k[1], a); };
  /* the height one piece of land would have at a spot, for anything that has to know before it is there */
  L.form = (shape, x, z, peak) => { const op = { shape, peak, rough: .4, rnd: .3, seed: 3, h: 1, lo: 0, span: [.08, .92] }; return lift(op, x, z, 1); };
  L.peek = (op, x, z) => { const d = inside(op.pts, x, z) - op.inset; return d <= 0 ? 0 : lift(op, x, z, d) * smooth(d / op.soft); };
  const paint = (op, ghost) => {
    if (op.tubes || op.stay || op.lanes || op.shape && op.road) { op.before = level(want.slice()); (op.tubes || []).forEach(l => { l.at = op.before; }); }
    if (op.road) return bank(op);    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of op.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const S = CELLS / HALF / 2, pad = Math.max(0, -op.inset) + 1, g = (v, f) => clamp(Math[f]((v + HALF) * S), 0, CELLS);
    for (let j = g(z0 - pad, 'floor'); j <= g(z1 + pad, 'ceil'); j++) for (let i = g(x0 - pad, 'floor'); i <= g(x1 + pad, 'ceil'); i++) {
      const x = i / S - HALF, z = j / S - HALF, d = inside(op.pts, x, z) - op.inset; if (d <= 0) continue; const o = (j * NV + i) * 4, k = smooth(d / op.soft), edge = smooth(d / 1.2);
      if (op.remove) { if (op.cut != null) { const y = mix(want[o], op.cut, smooth(d / 1.6)); want[o] = op.fill ? y : Math.min(want[o], y); } else if (!op.surface) want[o] -= op.depth * k * (1 + .06 * Math.sin(x * .41 + z * .27)); if (!op.fill) { want[o + 1] *= 1 - edge; want[o + 3] *= 1 - edge; } }
      else if (!op.surface) { let y = lift(op, x, z, d) * k; if (op.lanes) for (const l of op.lanes) { const e = near(l.line, x, z) - l.r; if (e < 9) y = mix(0, y, smooth(e / 9)); } want[o] = y >= 0 ? Math.max(want[o], y) : want[o] + y; }
      if (ghost) want[o + 2] = edge; if (!op.remove && !op.layers) dress(o, op.kind, edge);
    }
    if (op.layers) for (let j = g(z0 - pad, 'floor'); j <= g(z1 + pad, 'ceil'); j++) for (let i = g(x0 - pad, 'floor'); i <= g(x1 + pad, 'ceil'); i++) { // what grows or lies on it depends on how steep and how high it came out
      const x = i / S - HALF, z = j / S - HALF, d = inside(op.pts, x, z) - op.inset; if (d <= 0) continue; const o = (j * NV + i) * 4, edge = smooth(d / (op.edge || 1.2)), a = want[Math.max(0, o - 4)], b = want[Math.min(want.length - 4, o + 4)], c = want[Math.max(0, o - NV * 4)], e = want[Math.min(want.length - 4, o + NV * 4)], slope = Math.hypot(b - a, e - c) * S / 2, y = want[o];
      for (const w of op.layers) if (fits(w, x, z, y + (vn(x * .3, z * .3, 5) - .5) * op.top * .12, slope, op) && (w.where === 'patches' || w.much >= 1 || vn(x * .35, z * .35, 77) < w.much)) dress(o, w.kind, edge);
      if (op.tubes) for (const l of op.tubes) if (near(l.line, x, z) < l.r + .2 && want[o] > l.at(x, z) + .15 && want[o] < l.at(x, z) + l.h + .9) want[o + 2] = -3;
    }
  };
  /* land shaped to a road: level with it underneath, easing back to what was there */
  const bank = op => { const S = CELLS / HALF / 2, R = op.r + op.soft; for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) { const x = i / S - HALF, z = j / S - HALF; let d = 1e9, y = 0; for (let n = 1; n < op.road.length; n++) { const a = op.road[n - 1], b = op.road[n], ex = b[0] - a[0], ez = b[2] - a[2], t = clamp(((x - a[0]) * ex + (z - a[2]) * ez) / (ex * ex + ez * ez || 1)), e = Math.hypot(x - a[0] - ex * t, z - a[2] - ez * t); if (e < d) { d = e; y = mix(a[1], b[1], t); } } if (d > R) continue; const o = (j * NV + i) * 4, k = 1 - smooth((d - op.r) / op.soft); if (op.shape) want[o] = mix(want[o], y, k); if (op.kind && !(op.only && (want[o + 1] < .3 || want[o + 1] > 1.6))) dress(o, op.kind, smooth((R - d) / 1.4)); } };
  const level = A => (x, z) => { const S = CELLS / HALF / 2, gx = clamp((x + HALF) * S, 0, CELLS - .001), gz = clamp((z + HALF) * S, 0, CELLS - .001), i = gx | 0, j = gz | 0, u = gx - i, v = gz - j, h = (a, b) => A[(b * NV + a) * 4]; return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
  L.height = level(want); L.shown = level(now); // where the land is going, and where it is right now
  const settle = dt => { if (!moving) return; let most = 0; const k = dt > 1 ? 1 : 1 - Math.exp(-dt * 7); for (let i = 0; i < NV * NV * 4; i++) { const d = want[i] - now[i]; if (d) { now[i] += d * k; most = Math.max(most, Math.abs(d)); } } if (most < .002) moving = false; gl.bindTexture(gl.TEXTURE_2D, landTex.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NV, NV, gl.RGBA, gl.FLOAT, now); };

  /* ---------- light from the bulbs, spread over the ground from above ---------- */
  const GS = small ? 256 : 512, glowTex = G.target(GS, GS), gc = Object.assign(document.createElement('canvas'), { width: GS, height: GS }), gx = gc.getContext('2d'); let bulbs = [], flicker = -1;
  /* a bulb that casts shadows gets its own patch of light, with the shape of everything near it cut out */
  const hull = P => { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = L => { const o = []; for (const p of L) { while (o.length > 1) { const a = o[o.length - 2], b = o[o.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; o.pop(); } o.push(p); } o.pop(); return o; }; return [...half(P), ...half([...P].reverse())]; };
  const cast = b => {
    const S = GS / HALF / 2, r = b.range, n = Math.max(8, Math.ceil(r * S * 2)), c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d'), k = n / r / 2, G0 = L.height(b.p[0], b.p[2]), H = b.p[1] - G0, q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (let i = 0; i <= 6; i++) { const u = i / 6, f = (1 - u) ** 2 / (1 + u * u * 5) * b.power; q.addColorStop(u, `rgb(${b.c.map(v => Math.round(Math.sqrt(clamp(v * f)) * 118)).join()})`); } g.fillStyle = q; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.42)';
    const close = L.solids.map(s => [Math.hypot(s.p[0] - b.p[0], s.p[2] - b.p[2]) - Math.max(s.s[0], s.s[2]) / 2, s]).filter(s => s[0] < r).sort((a, b) => a[0] - b[0]).slice(0, 26);
    for (const [, s] of close) for (const grow of [1, 1.12]) { const P = []; for (let i = 0; i < 8; i++) { const v = [i & 1 ? .5 : -.5, i & 2 ? .5 : -.5, i & 4 ? .5 : -.5].map((e, j) => e * s.s[j] * grow), w = add(s.p, s.q ? spin(v, s.q) : v), y = Math.max(0, w[1] - G0), z = y > H - .25 ? 9 : Math.min(9, H / (H - y)); if (s.p[1] - s.s[1] / 2 - G0 > H) break; P.push([n / 2 + (w[0] - b.p[0]) * z * k, n / 2 + (w[2] - b.p[2]) * z * k]); } if (P.length < 8) break; const o = hull(P); g.beginPath(); o.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill(); }
    return c;
  };
  const shine = () => { gx.globalCompositeOperation = 'source-over'; gx.fillStyle = '#000'; gx.fillRect(0, 0, GS, GS); gx.globalCompositeOperation = 'lighter'; const S = GS / HALF / 2;
    for (const b of bulbs) { const k = smooth((L.t - b.born) / .4) * (1 - smooth((L.t - b.die) / .3)); if (k <= 0) continue; const r = b.range * S, x = (b.p[0] + HALF) * S, y = (b.p[2] + HALF) * S; if (b.tile) { gx.globalAlpha = Math.sqrt(k); gx.drawImage(b.tile, x - r, y - r, r * 2, r * 2); gx.globalAlpha = 1; continue; } const g = gx.createRadialGradient(x, y, 0, x, y, r), a = b.power * k; for (let i = 0; i <= 6; i++) { const u = i / 6, f = (1 - u) ** 2 / (1 + u * u * 5) * a; g.addColorStop(u, `rgb(${b.c.map(v => Math.round(Math.sqrt(clamp(v * f)) * 118)).join()})`); } gx.fillStyle = g; gx.fillRect(x - r, y - r, r * 2, r * 2); }
    gl.bindTexture(gl.TEXTURE_2D, glowTex.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gc); };

  /* ---------- everything that has been built, plus the one being drawn, packed for the graphics card ---------- */
  L.solids = []; let field = [];
  const R1 = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const near = (line, x, z) => { let d = 1e9; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], ex = b[0] - a[0], ez = b[2] - a[2], t = clamp(((x - a[0]) * ex + (z - a[2]) * ez) / (ex * ex + ez * ez || 1)); d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[2] - ez * t)); } return d; };
  L.dirty = (land, plants) => {
    const all = L.ghost ? [...L.items, { ...L.ghost, ghost: true, born: -1, die: 1e9 }] : L.items;
    if (land) { want.fill(0); for (const it of all) if (!it.hid) for (const op of it.land || []) if (it.die > L.t) paint(op, it.ghost); moving = true; for (const it of all) if (it.after && !it.hid) it.parts = it.after(); }
    if (land === 'only') return;
    const mine = new Set(L.ghost?.eats || []), A = [], B = [], S = [], eaten = new Set(all.filter(i => i.die > L.t && !i.hid).flatMap(i => i.eats || [])); L.solids = []; bulbs = []; L.roads = [];
    for (const it of all) { if (it.hid) continue; if (eaten.has(it.id + ':')) { if (mine.has(it.id + ':')) (it.parts || []).forEach((p, i) => { p.it = it.id; p.n = i; if (p.solid !== false) L.solids.push(p); }); continue; }
      const n = it.parts?.length || 0, span = Math.min(1.3, .10 + n * .022);
      (it.parts || []).forEach((p, i) => { p.it = it.id; p.n = i; if (eaten.has(it.id + ':' + i)) { if (mine.has(it.id + ':' + i)) L.solids.push(p); return; } const born = it.born < 0 ? -1 : it.born + span * (p.at ?? i / Math.max(1, n)); (p.ball ? B : A).push(...p.p, ...p.s, ...(p.q || [0, 0, 0, 1]), p.m || 0, p.lum ?? 1, born, R1(i + 3), it.die, it.ghost ? p.pale ? 1.25 : 1 : p.see ? 2 + p.see : 0); if (!it.ghost && p.solid !== false && it.die > L.t && Math.max(p.s[0], p.s[2]) > .7) L.solids.push(p); });
      for (const b of it.bulbs || []) bulbs.push({ ...b, born: it.born < 0 ? -9 : it.born + span * b.at + .15, die: it.die });
      for (const s of it.strips || []) { let last = s.tint ?? 1; if (s.road) { last = Math.min(15, L.roads.length); L.roads.push(s.road); } for (const v of s.verts) S.push(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], s.hw, it.ghost ? 1 : 0, it.born < 0 ? -1 : it.born + v[8] * span * 1.4, it.die, s.kind, last); }
    }
    const put = (b, d, how = gl.DYNAMIC_DRAW) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), how); }; put(inst, A.slice(0, MAXP * 16)); boxes.n = Math.min(MAXP, A.length / 16); put(binst, B); balls.n = B.length / 16; put(stripBuf, S); strips.n = S.length / 14; { let n = 0; for (const b of bulbs) if (b.shadow && n++ < 48) b.tile = cast(b); } flicker = L.t + 2.2; shine();
    if (plants) sow();
  };
  /* grass and daisies grow on painted land, and stay off the paths */
  const sow = () => {
    const g = [], f = [], lines = L.items.filter(i => i.die > L.t && i.keep).flatMap(i => i.keep), lands = L.items.filter(i => i.die > L.t && !i.hid && i.land && i.land.some(o => !o.remove && !o.road && o.grass)), green = (x, z) => { const S = CELLS / HALF / 2, o = (Math.round((z + HALF) * S) * NV + Math.round((x + HALF) * S)) * 4; return want[o + 1] > .5 && want[o + 1] < 1.7 && want[o + 3] < .4 && want[o + 3] > -.4; };
    const clear = (x, z, m) => !lines.some(l => near(l.line, x, z) < l.r + m) && !L.solids.some(p => Math.abs(x - p.p[0]) < p.s[0] / 2 + m && Math.abs(z - p.p[2]) < p.s[2] / 2 + m && p.p[1] - p.s[1] / 2 < L.height(x, z) + 1.5);
    lands.forEach((it, n) => { for (const op of it.land) { if (op.remove || op.road) continue; const xs = op.pts.map(p => p[0]), zs = op.pts.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, d = Math.max(...zs) - z0, tries = Math.min(BLADES / lands.length * 1.5, w * d * (small ? 9 : 22)), cx = x0 + w / 2, cz = z0 + d / 2;
      for (let i = 0; i < tries; i++) { const s = i + n * 7919 + it.id * 31, x = x0 + R1(s) * w, z = z0 + R1(s + .37) * d, e = inside(op.pts, x, z) - op.inset; if (e < .15 || !green(x, z) || !clear(x, z, .12)) continue; g.push(x, z, R1(s + .71), (.55 + .95 * R1(s + .13)) * (.55 + .45 * smooth(e / 2)), it.born + .35 + Math.hypot(x - cx, z - cz) * .035); }
      if (op.daisies) for (let i = 0; i < Math.min(500, w * d * .22); i++) { const s = i * 3.7 + n * 991 + it.id * 17, x = x0 + R1(s + .2) * w, z = z0 + R1(s + .9) * d, e = inside(op.pts, x, z) - op.inset; if (e < 1 || Math.sin(x * .42 + it.id) + Math.sin(z * .37 + x * .1) < R1(s + .5) * 1.7 - .55 || !green(x, z) || !clear(x, z, .7)) continue; f.push(x, z, .36 + .36 * R1(s + .33), 1.0 + 1.1 * R1(s + .61), it.born + .7 + Math.hypot(x - cx, z - cz) * .05, R1(s + .77)); } } });
    gl.bindBuffer(gl.ARRAY_BUFFER, bladeBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.slice(0, BLADES * 5)), gl.DYNAMIC_DRAW); blades.n = Math.min(BLADES, g.length / 5); gl.bindBuffer(gl.ARRAY_BUFFER, flowBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f.slice(0, 900 * 6)), gl.DYNAMIC_DRAW); flowers.n = Math.min(900, f.length / 6); L.flowers = f;
  };

  /* ---------- petals in the air ---------- */
  const P = Array.from({ length: PETALS }, (_, i) => ({ p: [0, -99, 0], v: [0, 0, 0], r: [Math.random() * 6, Math.random() * 6, Math.random() * 6], w: [Math.random() * 3 - 1.5, Math.random() * 3 - 1.5, 0], s: 0, life: 0, free: i < PETALS * .3 })); let nextP = 0;
  const float_ = p => { p.p = [(Math.random() - .5) * 90, 4 + Math.random() * 22, (Math.random() - .5) * 80]; p.v = [0, 0, 0]; p.s = .20 + Math.random() * .16; p.life = 1e9; p.k = Math.random() < .55 ? 1 : -1; }; P.forEach(p => p.free && float_(p));
  L.burst = (at, n = 34, force = 9) => { for (let i = 0; i < n; i++) { const p = P[Math.floor(PETALS * .3) + nextP++ % Math.floor(PETALS * .7)], a = Math.random() * 6.28, u = Math.random(); p.p = [...at]; p.v = [Math.cos(a) * force * (.3 + u), force * (.5 + Math.random() * .9), Math.sin(a) * force * (.3 + u)]; p.s = .16 + Math.random() * .20; p.life = 2.2 + Math.random() * 2.4; p.k = Math.random() < .65 ? 1 : -1; } };
  const rings = []; L.ring = (at, r = 6) => rings.push({ at, r, t: L.t });
  const drift = dt => { const d = []; for (const p of P) { if (p.life <= 0) { d.push(0, -99, 0, .001, 0, 0, 0, 0); continue; } p.life -= dt; const wx = .9 + Math.sin(L.t * .5 + p.r[2]) * .8, k = Math.min(1, dt * 1.9); p.v[0] += (wx - p.v[0]) * k; p.v[2] += (Math.cos(L.t * .4 + p.r[2] * 2) * .7 - p.v[2]) * k; p.v[1] += ((p.free ? -.75 : -2.1) - p.v[1]) * k; for (let i = 0; i < 3; i++) { p.p[i] += p.v[i] * dt; p.r[i] += (p.w[i] || 0) * dt * (1 + Math.hypot(...p.v) * .12); }
      const g = L.height(p.p[0], p.p[2]) + .06; if (p.p[1] < g) { if (p.free) float_(p), p.p[1] = 24; else { p.p[1] = g; p.v = [0, 0, 0]; p.w = [0, 0, 0]; } } if (p.p[0] > 48) p.p[0] -= 96; d.push(...p.p, p.s * p.k, ...p.r, clamp(p.life * 1.4) * (p.free ? .95 : 1)); } gl.bindBuffer(gl.ARRAY_BUFFER, petBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(d)); };

  /* ---------- camera ---------- */
  const C = L.cam = { yaw: .42, pitch: .30, dist: 50, at: [0, 5, 0], ox: 0, oy: 0, now: null }; const NEAR = .5, FAR = 400; let w = 1, h = 1, view = null;
  const look = dt => {
    const n = C.now ||= { yaw: C.yaw + .5, pitch: C.pitch + .22, dist: C.dist * 1.5, at: [...C.at], ox: C.ox, oy: C.oy }, k = 1 - Math.exp(-dt * (C.lazy || 9)); for (const f of ['yaw', 'pitch', 'dist', 'ox', 'oy']) n[f] += (C[f] - n[f]) * k; for (let i = 0; i < 3; i++) n.at[i] += (C.at[i] - n.at[i]) * k;
    const cp = Math.cos(n.pitch), f = [-Math.sin(n.yaw) * cp, -Math.sin(n.pitch), -Math.cos(n.yaw) * cp], r = unit(cross(f, [0, 1, 0])), u = cross(r, f), eye = add(n.at, f, -n.dist); eye[1] = Math.max(eye[1], L.height(eye[0], eye[2]) + 1.2); const ty = Math.tan(w < h ? .42 : .31), tx = ty * w / h;
    const a = (FAR + NEAR) / (FAR - NEAR), b = -2 * FAR * NEAR / (FAR - NEAR), d = [-dot(r, eye), -dot(u, eye), -dot(f, eye)], m = new Float32Array(16); for (let i = 0; i < 3; i++) { m[i * 4] = r[i] / tx + f[i] * n.ox; m[i * 4 + 1] = u[i] / ty + f[i] * n.oy; m[i * 4 + 2] = f[i] * a; m[i * 4 + 3] = f[i]; } m[12] = d[0] / tx + d[2] * n.ox; m[13] = d[1] / ty + d[2] * n.oy; m[14] = d[2] * a + b; m[15] = d[2];
    view = { eye, f, r, u, tx, ty, m, ox: n.ox, oy: n.oy }; L.view = view;
  };
  L.screen = p => { const v = view, q = sub(p, v.eye), z = dot(q, v.f); return [((dot(q, v.r) / v.tx / z + v.ox) * .5 + .5) * w, (.5 - (dot(q, v.u) / v.ty / z + v.oy) * .5) * h, z]; };
  L.ray = (x, y) => { const v = view, a = (x / w * 2 - 1 - v.ox) * v.tx, b = (1 - y / h * 2 - v.oy) * v.ty; return { o: v.eye, d: unit([0, 1, 2].map(i => v.f[i] + v.r[i] * a + v.u[i] * b)) }; };
  /* where a ray first meets the ground, or the top or side of something that has been built */
  L.hit = (ray, groundOnly, skip) => {
    let best = null; for (let t = 1, was = 1; t < 260; t += .8) { const p = add(ray.o, ray.d, t); if (p[1] < L.height(p[0], p[2])) { let a = was, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2, q = add(ray.o, ray.d, m); q[1] < L.height(q[0], q[2]) ? b = m : a = m; } best = { t: b, p: add(ray.o, ray.d, b) }; best.p[1] = L.height(best.p[0], best.p[2]); break; } was = t; }
    if (!groundOnly) for (const s of L.solids) { if (skip && skip(s)) continue; const q = s.q || [0, 0, 0, 1], iq = [-q[0], -q[1], -q[2], q[3]], o = spin(sub(ray.o, s.p), iq), d = spin(ray.d, iq); let a = -1e9, b = 1e9; for (let i = 0; i < 3; i++) { const k = 1 / (d[i] || 1e-9), x = (-s.s[i] / 2 - o[i]) * k, y = (s.s[i] / 2 - o[i]) * k; a = Math.max(a, Math.min(x, y)); b = Math.min(b, Math.max(x, y)); } if (a < b && b > 0 && a > 0 && (!best || a < best.t)) best = { t: a, p: add(ray.o, ray.d, a), part: s }; }
    if (best && (Math.abs(best.p[0]) > HALF - 12 || Math.abs(best.p[2]) > HALF - 12)) return null; return best;
  };

  /* ---------- drawing ---------- */
  let sh, scene, plate, dtex, dfbo, ao, ao2, b1, b1x, b2, b2x;
  { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); sh = { t, f, w: SH, h: SH }; }
  const sr = unit(cross([0, 1, 0], SUN)), su = cross(SUN, sr), E = 58, SM = new Float32Array(16); for (let i = 0; i < 3; i++) { SM[i * 4] = sr[i] / E; SM[i * 4 + 1] = su[i] / E; SM[i * 4 + 2] = -SUN[i] / 95; } SM[15] = 1;
  L.resize = () => {
    const d = Math.min(devicePixelRatio || 1, small ? 2 : 1.6) * L.quality; w = canvas.clientWidth; h = canvas.clientHeight; if (!w) return; const cw = Math.round(w * d), ch = Math.round(h * d); if (scene && scene.w === cw && scene.h === ch) return; canvas.width = cw; canvas.height = ch;
    if (scene) { gl.deleteRenderbuffer(scene.c); gl.deleteRenderbuffer(scene.z); gl.deleteFramebuffer(scene.f); gl.deleteTexture(dtex.t); gl.deleteFramebuffer(dfbo); [plate, ao, ao2, b1, b1x, b2, b2x].forEach(t => t.free()); }
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), fmt = G.half && gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : gl.RGBA8; plate = G.target(cw, ch, fmt === gl.RGBA16F);
    scene = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), z: gl.createRenderbuffer(), w: cw, h: ch }; gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, scene.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, cw, ch); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, scene.c); gl.bindRenderbuffer(gl.RENDERBUFFER, scene.z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, cw, ch); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, scene.z);
    dtex = { t: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, dtex.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, cw, ch, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    dfbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, dfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dtex.t, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    ao = G.target(cw / 2, ch / 2); ao2 = G.target(cw / 2, ch / 2); b1 = G.target(cw / 4, ch / 4, G.half); b1x = G.target(cw / 4, ch / 4, G.half); b2 = G.target(cw / 12, ch / 12, G.half); b2x = G.target(cw / 12, ch / 12, G.half);
  };
  const pace = OP.pace(q => { L.quality = q; L.resize(); }, .5); L.pic = { t: gl.createTexture() }; L.bun = { p: [0, 0, 0], size: [5.4, 6.4], on: 0, lift: 0 }; L.cursor = null; L.lines = [];
  L.paintBunny = cv => { gl.bindTexture(gl.TEXTURE_2D, L.pic.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  const use = (p, m) => { gl.useProgram(p.p); const u = p.u; let n = 0; const tex = (k, t) => { if (!u[k]) return; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u[k], n++); };
    gl.uniformMatrix4fv(u.uVP, false, m); u.uSM && gl.uniformMatrix4fv(u.uSM, false, SM); u.uT && gl.uniform1f(u.uT, L.t); u.uEye && gl.uniform3f(u.uEye, ...view.eye); u.uSun && gl.uniform3f(u.uSun, ...SUN); u.uNight && gl.uniform1f(u.uNight, L.night); u.uBass && gl.uniform1f(u.uBass, L.bass * L.song); tex('uSh', sh); tex('uNz', nz); tex('uGlow', glowTex); tex('uLand', landTex); tex('uTex', L.pic); return u; };
  const many = (o, mode = gl.TRIANGLES) => { gl.bindVertexArray(o.a); gl.drawArraysInstanced(mode, 0, o.v, o.n); };
  const bunny = (m, dark) => { if (!L.bun.on) return; const u = use(card, m), f = dark ? SUN : [-view.f[0], 0, -view.f[2]], r = unit(cross([0, 1, 0], f)); gl.uniform3f(u.uAt, ...add(L.bun.p, [0, 1, 0], dark ? 0 : .02)); gl.uniform3f(u.uRight, ...r); gl.uniform3f(u.uUp, ...(dark ? [0, 1, 0] : unit(add([0, 1, 0], view.f, -.18)))); gl.uniform2f(u.uSize, ...L.bun.size); gl.uniform1f(u.uDark, dark ? 1 : 0); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  L.frame = (dt, raw, dry) => {
    if (L.calm) { settle(9); look(9); if (!L.stood) { L.stood = 1; L.t = 9; drift(0); shine(); } } else { L.t += dt; settle(dt); if (L.t < flicker) shine(); drift(dt); look(dt); } const gone = L.items.length; L.items = L.items.filter(i => i.die + .35 > L.t); if (L.items.length !== gone) L.dirty(false, true); if (dry || !scene) return;
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1);
    // what the moon sees
    gl.bindFramebuffer(gl.FRAMEBUFFER, sh.f); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    use(groundSh, SM); gl.bindVertexArray(grid.a); gl.drawElements(gl.TRIANGLES, grid.n, gl.UNSIGNED_SHORT, 0); use(boxSh, SM); many(boxes); many(balls); if (flowers.n) { use(flowerSh, SM); many(flowers); } gl.disable(gl.POLYGON_OFFSET_FILL);
    { const real = sh; sh = blank; bunny(SM, true); sh = real; } // a texture cannot be read while it is being drawn to
    // what you see
    G.into(scene); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); const m = view.m;
    { const u = use(heaven, m); gl.uniform3f(u.uF, ...view.f); gl.uniform3f(u.uR, ...view.r); gl.uniform3f(u.uU, ...view.u); gl.uniform4f(u.uL, view.tx, view.ty, view.ox, view.oy); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); }
    { const u = use(ground, m), c = L.cursor; gl.uniform1f(u.uPlain, L.plainLand ? 1 : 0); gl.uniform4f(u.uCur, ...(c ? [...c, 1] : [0, 0, 0, 0])); gl.bindVertexArray(grid.a); gl.drawElements(gl.TRIANGLES, grid.n, gl.UNSIGNED_SHORT, 0); }
    if (strips.n) { const u = use(strip, m); gl.uniform2f(u.uGhost, ...L.preview); if (L.roads.length) gl.uniform4fv(u['uRoad[0]'] ?? u.uRoad, new Float32Array(L.roads.slice(0, 16).flat(2))); gl.bindVertexArray(strips.a); gl.drawArrays(gl.TRIANGLES, 0, strips.n); }
    { const u = use(box, m); gl.uniform3fv(u['uPal[0]'] ?? u.uPal, new Float32Array(PAL.flat())); gl.uniform2f(u.uGhost, ...L.preview); gl.uniform1f(u.uBall, 0); many(boxes); if (balls.n) { gl.uniform1f(u.uBall, 1); many(balls); } }
    if (blades.n) { const u = use(grass, m); gl.uniform4f(u.uBun, L.bun.p[0], L.bun.p[2], 0, L.bun.on * clamp(1 - L.bun.lift / 3)); gl.bindVertexArray(blades.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 7, blades.n); }
    if (flowers.n) { use(flower, m); many(flowers); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); bunny(m, false); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use(petal, m); gl.bindVertexArray(pets.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, pets.v, PETALS);
    // drawn lines and rings glow, so they are added on top
    const M = []; for (const l of L.lines) for (let i = 1, s = l.c ? 1e4 : 0; i < l.length; i++) { const a = l[i - 1], b = l[i], d = sub(b, a), n = Math.hypot(...d); if (n < .01) continue; const e = unit(cross(d, sub(view.eye, a))).map(v => v * .09), c = [...(l.c || [.80, .68, 1]), l.c ? .8 : .95], q = [add(a, e), add(a, e, -1), add(b, e, -1), add(b, e)]; for (const j of [0, 1, 2, 0, 2, 3]) M.push(...q[j], s + (j > 1 ? n : 0), ...c); s += n; }
    for (let i = rings.length; i--;) { const r = rings[i], k = (L.t - r.t) / .8; if (k > 1) { rings.splice(i, 1); continue; } const e = r.r * (1 - (1 - k) ** 3); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) M.push(r.at[0] + x * e, r.at[1] + .15, r.at[2] + z * e, -1, x * .5 + .5, z * .5 + .5, 0, (1 - k) * 1.5); }
    if (M.length) { gl.bindBuffer(gl.ARRAY_BUFFER, markBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(M), gl.DYNAMIC_DRAW); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); use(mark, m); gl.bindVertexArray(marks.a); gl.drawArrays(gl.TRIANGLES, 0, M.length / 8); gl.depthMask(true); }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plate.f); gl.blitFramebuffer(0, 0, scene.w, scene.h, 0, 0, scene.w, scene.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dfbo); gl.blitFramebuffer(0, 0, scene.w, scene.h, 0, 0, scene.w, scene.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindVertexArray(null);
    const lens = [view.tx, view.ty, view.ox, view.oy]; G.pass(occl, ao, { uDepth: dtex, uRes: [ao.w, ao.h], uL: lens }); for (const d of [[1, 0], [0, 1]]) { G.pass(soft, ao2, { uV: ao, uRes: [ao.w, ao.h], uDir: d }); [ao, ao2] = [ao2, ao]; }
    G.pass(bright, b1, { uV: plate, uRes: [b1.w, b1.h] }); for (const d of [[1.2, 0], [0, 1.2]]) { G.pass(soft, b1x, { uV: b1, uRes: [b1.w, b1.h], uDir: d }); [b1, b1x] = [b1x, b1]; } G.pass(soft, b2, { uV: b1, uRes: [b2.w, b2.h], uDir: [1, 0] }); for (const d of [[0, 1], [2, 0], [0, 2]]) { G.pass(soft, b2x, { uV: b2, uRes: [b2.w, b2.h], uDir: d }); [b2, b2x] = [b2x, b2]; }
    G.pass(develop, null, { uV: plate, uAO: ao, uB1: b1, uB2: b2, uNz: nz, uRes: [scene.w, scene.h], uT: L.t % 600, uIn: smooth(L.t / 1.1) }); pace(raw);
  };
  // stands in for the shadow map while the shadow map is being drawn
  const blank = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1, 1, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, new Uint32Array([4294967295])); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t }; })();
  settle(9); L.dirty(true, true); return L;
};

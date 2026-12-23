import { angd, clamp, hash } from '../../math.js';
// Koi pond. The fish think on the CPU: they wander, keep clear of each other, come for food and
// shy from the pointer. The shader gives them scales, markings, veil fins, shadows on the bottom,
// and water that bends what is under it.
const N = 14; // points along a fish, nose to tail tip
const MAX = 6;
const KINDS = [0, 1, 2, 3, 4, 5]; // kohaku, showa, sanke, ogon, asagi, tancho
export default {
  threshold: 0.85,
  glow: 0.6,
  body: 0.6,
  edge: 0.5,
  make(F0) {
    let fish = [],
      food = [],
      pads = [];
    const sp = new Float32Array(MAX * N * 4),
      meta = new Float32Array(MAX * 4),
      pd = new Float32Array(10 * 4),
      fd = new Float32Array(8 * 4),
      box = new Float32Array(MAX * 4);
    const newFish = (i, F) => {
      const f = {
        x: F.W * (0.12 + hash(i, 3) * 0.76),
        y: F.H * (0.15 + hash(i, 5) * 0.7),
        a: hash(i, 9) * 6.28,
        v: 20,
        kind: KINDS[i % 6],
        big: 0.85 + hash(i, 12) * 0.35,
        seed: hash(i, 4) * 50,
        ph: i * 2,
        beat: 0,
        burst: hash(i, 8) * 2,
        row: i,
        scare: 0,
        sway: 0,
      };
      f.trail = Array.from({ length: 260 }, (_, k) => [f.x - Math.cos(f.a) * k * 2, f.y - Math.sin(f.a) * k * 2]);
      return f;
    };
    const build = (F) => {
      pads = Array.from({ length: Math.min(10, Math.round((F.W * F.H) / 190000) + 3) }, (_, i) => {
        // pads gather at the edges and leave the middle to the fish
        const e = hash(i, 71) * 4,
          u = hash(i, 72),
          k = 0.02 + 0.13 * hash(i, 73);
        const [x, y] = e < 1 ? [u, k] : e < 2 ? [u, 1 - k] : e < 3 ? [k, u] : [1 - k, u];
        return {
          x: x * F.W,
          y: y * F.H,
          r: (34 + 42 * hash(i, 74)) * clamp(Math.min(F.W, F.H) / 900, 0.6, 1.3),
          a: hash(i, 75) * 6.28,
          vx: 0,
          vy: 0,
          fl: hash(i, 76) < 0.42,
        };
      });
      fish = Array.from({ length: MAX }, (_, i) => newFish(i, F));
    };
    build(F0);
    const steer = (f, live, dt, t, F) => {
      const L = f.L,
        m = Math.min(F.W, F.H) * 0.1;
      const wa = Math.sin(t * 0.21 + f.seed) * 1.1 + Math.sin(t * 0.37 + f.seed * 2.3) * 0.9;
      let tx = Math.cos(f.a + wa),
        ty = Math.sin(f.a + wa);
      const ax = f.x + Math.cos(f.a) * L * 0.8,
        ay = f.y + Math.sin(f.a) * L * 0.8;
      tx += (3 * (Math.max(0, m - ax) - Math.max(0, ax - F.W + m))) / m;
      ty += (3 * (Math.max(0, m - ay) - Math.max(0, ay - F.H + m))) / m;
      const hx = f.x + Math.cos(f.a) * L * 0.45,
        hy = f.y + Math.sin(f.a) * L * 0.45;
      for (const o of live) {
        if (o === f) continue;
        for (let k = 0; k < Math.min(o.trail.length, o.L * 0.5); k += 10) {
          const ex = hx - o.trail[k][0],
            ey = hy - o.trail[k][1],
            d = Math.hypot(ex, ey) + 1e-3,
            c = (L + o.L) * 0.24;
          if (d < c) {
            const q = (c - d) / c;
            tx += (ex / d) * q * 5;
            ty += (ey / d) * q * 5;
          }
        }
      }
      f.scare -= dt;
      if (F.pon > 0.3) {
        const dx = f.x - F.px,
          dy = f.y - F.py,
          d = Math.hypot(dx, dy) + 1;
        if (d < 130) {
          tx += (dx / d) * 4;
          ty += (dy / d) * 4;
          if (f.scare <= 0) {
            f.burst = 0.9;
            f.scare = 2.5;
          }
        }
      }
      let best = null,
        bd = 900;
      for (const o of food) {
        const d = Math.hypot(o.x - f.x, o.y - f.y);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best) {
        tx += ((best.x - f.x) / bd) * 5;
        ty += ((best.y - f.y) / bd) * 5;
        f.burst = Math.max(f.burst, 0.4);
        if (bd < L * 0.09) best.t = 99;
      }
      const turn = angd(f.a, Math.atan2(ty, tx)),
        mt = (0.32 + f.beat * 0.9 + (best ? 0.6 : 0)) * dt,
        da = clamp(turn, -mt, mt);
      f.a += da;
      f.sway += (clamp((-da / Math.max(dt, 1e-3)) * 0.5, -0.5, 0.5) - f.sway) * Math.min(1, dt * 2);
      f.burst -= dt;
      if (f.burst < -2.5 - 3 * hash((f.seed * 9) | 0, t | 0)) f.burst = 0.7 + 1.1 * hash(t | 0, f.seed | 0);
      f.beat += ((f.burst > 0 ? 1 : 0) - f.beat) * Math.min(1, dt * 1.6);
      const vt = (18 + 62 * f.beat + (best ? 26 : 0)) * (L / 260);
      f.v += (vt - f.v) * Math.min(1, dt * (vt > f.v ? 1.6 : 0.5));
      f.ph += dt * (2.0 + 7.5 * f.beat) + Math.abs(da) * 1.5;
      f.row += dt * (1.3 + 0.8 * (1 - f.beat));
      f.x += Math.cos(f.a) * f.v * dt;
      f.y += Math.sin(f.a) * f.v * dt;
      const h = f.trail[0];
      if (Math.hypot(h[0] - f.x, h[1] - f.y) > 2) {
        f.trail.unshift([f.x, f.y]);
        f.trail.length = Math.min(f.trail.length, 320);
      }
    };
    const lay = (f, i) => {
      // points at equal steps along the path the nose took, then the swimming wave across it
      const step = f.L / (N - 1),
        pts = [[f.x, f.y]];
      let acc = 0,
        a = [f.x, f.y];
      for (const b of f.trail) {
        let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        while (acc + d >= step && pts.length < N) {
          const u = (step - acc) / d;
          a = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
          pts.push(a);
          d = Math.hypot(b[0] - a[0], b[1] - a[1]);
          acc = 0;
        }
        acc += d;
        a = b;
        if (pts.length >= N) break;
      }
      while (pts.length < N) {
        const l = pts[pts.length - 1],
          m = pts[pts.length - 2];
        pts.push([2 * l[0] - m[0], 2 * l[1] - m[1]]);
      }
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (let k = 0; k < N; k++) {
        const p = pts[Math.max(0, k - 1)],
          q = pts[Math.min(N - 1, k + 1)],
          tl = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1,
          s = k / (N - 1);
        const w =
          f.L * (0.006 + 0.1 * s * s) * (0.4 + 0.6 * f.beat) * Math.sin(f.ph - s * 4.6) +
          f.sway * f.L * 0.16 * s * s * s;
        const x = pts[k][0] - ((p[1] - q[1]) / tl) * w,
          y = pts[k][1] + ((p[0] - q[0]) / tl) * w;
        sp.set([x, y, 0, 0], (i * N + k) * 4);
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      const m = f.L * 0.24;
      box.set([x0 - m, y0 - m, x1 + m, y1 + m], i * 4);
      meta.set([f.L, f.kind, f.seed, 0.5 + 0.5 * Math.sin(f.row) * (1 - 0.6 * f.beat)], i * 4);
    };
    let n = 3;
    return {
      resize: build,
      prep(F) {
        food = [];
        fish.forEach((f, i) => {
          const a = i * 1.05 + 0.4,
            r = Math.max(F.W, F.H) * 0.47;
          f.x = F.W / 2 + Math.cos(a) * r;
          f.y = F.H / 2 + Math.sin(a) * r;
          f.a = a + Math.PI;
          f.burst = 2;
          f.trail = Array.from({ length: 260 }, (_, k) => [f.x - Math.cos(f.a) * k * 2, f.y - Math.sin(f.a) * k * 2]);
        });
      },
      press(x, y) {
        for (let k = 0; k < 4; k++)
          food.push({ x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 60, t: 0 });
        food = food.slice(-8);
      },
      step(dt, t, F) {
        const wave = (F.ent - 0.07) * 1.9; // the first ripple opens the pond, and the lilies as it reaches them
        const half = Math.hypot(F.W, F.H) / 2;
        n = 2 + Math.round(F.opt.density * 4);
        const live = fish.slice(0, n),
          sc = clamp(Math.min(F.W, F.H) / 900, 0.55, 1.4) * (0.65 + 0.7 * (F.opt.knob ?? 0.5));
        for (const f of live) f.L = 390 * f.big * sc;
        for (let q = dt; q > 0; q -= 0.034) for (const f of live) steer(f, live, Math.min(q, 0.034), t, F);
        live.forEach(lay);
        food = food.filter((o) => (o.t += dt) < 16);
        fd.fill(-1);
        food.forEach((o, i) => fd.set([o.x + Math.sin(o.t + i) * 3, o.y, 1 - o.t / 16, 1], i * 4));
        pd.fill(0);
        pads.forEach((p, i) => {
          for (const f of live) {
            const dx = p.x - f.x,
              dy = p.y - f.y,
              d = Math.hypot(dx, dy) + 1;
            if (d < p.r + 25) {
              p.vx += (dx / d) * 5 * dt;
              p.vy += (dy / d) * 5 * dt;
            }
          }
          p.vx *= 1 - dt * 0.3;
          p.vy *= 1 - dt * 0.3;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.a += Math.sin(t * 0.1 + i) * 0.02 * dt;
          const u = F.ent < 1 ? clamp((wave - Math.hypot(p.x - F.W / 2, p.y - F.H / 2) / half) / 0.35, 0, 1) - 1 : 0;
          const r = p.r * (1 + 2.5 * u ** 3 + 1.5 * u * u);
          pd.set([p.x + Math.sin(t * 0.3 + i) * 3, p.y + Math.cos(t * 0.24 + i * 2) * 3, p.fl ? -r : r, p.a], i * 4);
        });
      },
      uniforms: () => ({ SP: { v4: sp }, FM: { v4: meta }, BX: { v4: box }, PD: { v4: pd }, FD: { v4: fd }, NF: n }),
    };
  },
  frag: `
const int NP=${N};
uniform vec4 SP[${MAX * N}],FM[${MAX}],BX[${MAX}],PD[10],FD[8];uniform float NF;
// where p is on fish i: x along it 0..1, y across it in px; z 1 when near
vec3 on(int i,vec2 p){vec4 b=BX[i];if(p.x<b.x||p.y<b.y||p.x>b.z||p.y>b.w)return vec3(0.);
 float best=1e9;vec2 r=vec2(0.);
 for(int k=0;k<NP-1;k++){vec2 a=SP[i*NP+k].xy,c=SP[i*NP+k+1].xy-a,q=p-a;float l=dot(c,c),h=dot(q,c)/l;float hc=clamp(h,k==0?-1.:0.,k==NP-2?1.6:1.);
  vec2 d=q-c*hc;float dd=dot(d,d);if(dd<best){best=dd;r=vec2((float(k)+hc)/float(NP-1),sqrt(dd)*sign(c.x*q.y-c.y*q.x));}}
 return vec3(r,1.);}
float wide(float u){ // half width, share of length
 float w=.102*ss(-.012,.2,u)*(.62+.38*ss(-.01,.045,u));w=.102*sqrt(sat((u+.012)/.17))*(u<.158?1.:1.);w=min(w,.102);
 return w*(1.-.83*ss(.24,.8,u));}
float tail(float u,float L){float k=(u-.74)/.33;return k<0.||k>1.2?0.:L*(.016+.125*pw(k,.8));}
vec3 coat(int kind,float u,float v,float sd,out float sheen){
 sheen=.25;vec3 W=vec3(1.,.96,.9),Rr=vec3(1.,.17,.05),K_=vec3(.035,.035,.05);
 float a=n3(vec3(u*8.5+sd,v*1.25,sd))+.3*n3(vec3(u*26.,v*4.,sd)),b=n3(vec3(u*11.+sd*2.,v*1.8+3.,sd+9.))+.28*n3(vec3(u*30.,v*5.,sd));
 if(kind==0){float m=ss(.02,.1,a+(u<.13&&u>.035?.3-abs(v)*.4:0.)-.05*step(.7,u));return mix(W,Rr,m*step(u,.78));}
 if(kind==1){float r=ss(.02,.12,a),w=ss(.16,.24,-a+.02);return mix(mix(K_,W,w),Rr,r*(1.-ss(.22,.3,b)));}
 if(kind==2){float r=ss(.06,.14,a+(u<.12&&u>.04?.25-abs(v)*.4:0.));return mix(mix(W,Rr,r*step(u,.76)),K_,ss(.36,.42,b)*step(.16,u));}
 if(kind==3){sheen=.8;return mix(vec3(1.,.55,.1),vec3(1.,.8,.32),.5+.5*a);}
 if(kind==4){return mix(mix(vec3(.22,.36,.56),vec3(.75,.84,.92),step(u,.13)*.7),vec3(1.,.36,.1),ss(.62,.85,abs(v)+.25*a));}
 vec2 e=vec2((u-.085)/.042,v/.62);return mix(W,Rr,ss(1.15,.85,dot(e,e)));}
// colour and cover of fish i at p
vec4 koi(int i,vec2 p){
 vec3 c=on(i,p);if(c.z<.5)return vec4(0.);
 float L=FM[i].x,u=c.x,y=c.y,sd=FM[i].z,row=FM[i].w;int kind=int(FM[i].y);vec4 o=vec4(0.);float sheen;
 vec3 fin=kind==3?vec3(1.,.72,.3):kind==4?vec3(.95,.6,.42):vec3(1.,.95,.9);
 // tail: a veil split in two, with rays
 float tw=tail(u,L);if(tw>0.&&abs(y)<tw){float v=y/tw,k=(u-.74)/.33;float cut=1.12-.5*pw(1.-abs(v),1.6)*1.-.1*abs(v);
  float a=ss(cut,cut-.12,k);float ray=.5+.5*sin(v*21.+k*2.);a*=(.24+.42*ray)*(1.-.35*k)*ss(1.,.86,abs(v));o=vec4(fin*(.55+.55*ray),a);}
 // pectoral and pelvic fins, from their root on the flank
 for(int f=0;f<2;f++){int rk=f==0?3:7;vec2 r0=SP[i*NP+rk].xy,tg=normalize(SP[i*NP+rk-1].xy-SP[i*NP+rk+1].xy);vec2 e=p-r0;float al=-dot(e,tg),ac=dot(e,vec2(-tg.y,tg.x));float sg=sign(ac);ac=abs(ac)-L*(f==0?.075:.05);
  float an=f==0?.42+.62*row:.42+.15*row;vec2 q=vec2(cos(an)*al+sin(an)*ac,-sin(an)*al+cos(an)*ac)/(L*(f==0?.185:.1));
  if(q.x>0.&&q.x<1.){float w=(f==0?.36:.3)*sqrt(q.x)*sqrt(max(0.,1.-q.x*q.x))*1.5;if(abs(q.y)<w){float ray=.5+.5*sin(atan(q.y,q.x+.12)*24.);float a=(.28+.4*ray)*(1.-.4*q.x)*ss(1.,.8,abs(q.y)/w);vec3 fc=kind==1&&q.x<.38?vec3(.05):fin;if(a>o.a)o=vec4(fc*(.5+.6*ray),a);}}}
 // body
 float w=wide(u)*L;if(u>-.012&&u<.86&&abs(y)<w){float v=y/w,z=sqrt(max(0.,1.-v*v));vec3 b=coat(kind,u,v,sd,sheen);
  float sz=L*.021;vec2 g=vec2(u*L/sz,y/sz);g.y+=.5*mod(floor(g.x),2.);vec2 f=fract(g)-vec2(0.,.5);float sc=ss(.62,.42,length(vec2(f.x*.8,f.y*1.05)));
  float body=ss(.15,.2,u);float tex=mix(1.,mix(.6,1.08,sc),body*(kind==4?1.:.55)*ss(.95,.6,abs(v)));
  float lit=.3+.78*z+.22*z*(-v)*sign(SP[i*NP].x-SP[i*NP+5].x);
  vec3 k=b*lit*tex;float sp=pw(sat(1.-abs(v+.18)*2.3),3.)*(.5+.5*sc);k+=vec3(1.,.97,.9)*sp*sheen*(.55+.45*n3(vec3(u*20.,T*.8,sd)));
  float dors=ss(.09,.03,abs(v))*ss(.27,.33,u)*ss(.62,.52,u);k=mix(k,fin*(.62+.3*sin(u*150.)),dors*.55);
  // gill, eyes, nostril line
  k*=1.-.45*exp(-sq((u-.155-.03*v*v)*85.))*step(.2,abs(v));
  vec2 ey=vec2((u-.058)*L,(abs(y)-.052*L));float ed=length(ey)/(L*.0115);k=mix(k,vec3(.015),ss(1.15,.85,ed));if(ed<.5)k+=vec3(.9)*step(ey.x,0.)*step(ed,.45);
  float ce=ss(0.,PX*.9,w-abs(y));o=vec4(mix(o.rgb*o.a,k,ce),max(o.a,ce));if(ce<.01)o.rgb/=max(o.a,.01);else o.rgb=mix(o.rgb/max(o.a,.01),k,ce);}
 return o;}
float caus(vec2 q){vec2 w=q+.55*vec2(n3(vec3(q*1.1,T*.16)),n3(vec3(q*1.1+7.,T*.16)));float a=1.-abs(n3(vec3(w*1.5,T*.12))),b=1.-abs(n3(vec3(w*2.3+4.,T*.15+5.)));return pw(a*b,4.2);}
vec4 scene(vec2 p0){
 vec2 p=p0;float s=min(R.x,R.y);float lr=(E-.07)*1.9*length(R)*.5-length(p0-R*.5);float lightOn=E<1.?ss(-10.,70.,lr):1.;float ring=0.;
 // ripples bend what lies under them
 for(int i=0;i<7;i++){vec3 r=i<6?PR[i].xyz:vec3(R*.5,E<1.?E*3.:-1.);if(r.z<0.||r.z>4.)continue;
  vec2 d=p0-r.xy;float l=length(d)+1e-3,x=(l-r.z*120.)/22.;float a=exp(-x*x*.35)*exp(-r.z*1.1)*ss(0.,.15,r.z);float w=sin(x*2.4);p+=d/l*w*a*9.;ring+=max(0.,w)*a;}
 p+=1.6*vec2(n3(vec3(p0*.018,T*.5)),n3(vec3(p0*.018+9.,T*.5)));
 vec2 q=p/s*3.2;
 float bot=.5+.5*fb(vec3(q*.9,2.),4);
 vec3 c=mix(P3,P2,.45+1.1*bot)*2.6;
 // pebbles on the bottom, faint
 {vec2 g=p/(C*2.6);vec2 b=floor(g);float d1=9.;float id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 k=ivec2(b)+ivec2(i,j);vec2 o=vec2(i,j)+h2(k)*.8+.1-fract(g);float d=dot(o,o);if(d<d1){d1=d;id=h1(k+5);}}c*=.72+.75*id*ss(.45,.05,d1);}
 float cs=caus(q*1.45);
 vec2 so=vec2(15.,22.)*(s/800.);float sh=0.;
 for(int i=0;i<int(NF);i++){vec3 o=on(i,p-so);if(o.z>.5){float w=max(wide(o.x)*FM[i].x*step(o.x,.86),tail(o.x,FM[i].x)*.7);sh=max(sh,ss(1.15,.55,abs(o.y)/max(w,1.)));}}
 for(int i=0;i<10;i++){float r=abs(PD[i].z);if(r>1.)sh=max(sh,ss(1.1,.85,length(p-so*1.5-PD[i].xy)/r));}
 c+=(P1*.9+P0*.3)*cs*.95*(1.-.85*sh);c*=1.-.62*sh;
 for(int i=0;i<int(NF);i++){vec4 k=koi(i,p);if(k.a>0.)c=mix(c,k.rgb*(1.05+.6*cs)*mix(vec3(1.),P0,.18)*1.15,k.a);}
 for(int i=0;i<8;i++)if(FD[i].w>0.){vec2 d=p0-FD[i].xy;c=mix(c,vec3(1.,.55,.2)*1.3,ss(4.5,2.5,length(d))*FD[i].z);}
 // surface: sky light sliding over it
 float sk=n3(vec3(p0/s*vec2(2.2,5.)+vec2(T*.05,0.),T*.16));c+=P0*pw(sat(sk*1.25),4.)*.12;c+=P0*ring*.6;
 // lily pads
 for(int i=0;i<10;i++){float r=abs(PD[i].z);if(r<1.)continue;vec2 d=(p0-PD[i].xy)/r;float l=length(d);if(l>1.25)continue;
  float a=atan(d.y,d.x)-PD[i].w;a=mod(a,6.2832);float no=min(a,6.2832-a);float ed=1.+.025*sin(a*9.);
  if(l<ed&&no>.17*(1.2-l*.2)){float v=abs(fract(a/6.2832*13.)-.5)*2.;float ve=ss(.86,1.,v)*ss(.02,.25,l);
   vec3 g=mix(vec3(.05,.2,.07),vec3(.2,.5,.14),.5+.35*sin(a+2.2)+.3*n3(vec3(d*3.,float(i))));g=mix(g,vec3(.42,.72,.3),ve*.55);g+=vec3(.45,.75,.35)*ss(.9,.98,l)*.55;
   float dr=h1(i,3);vec2 dp=d-vec2(cos(dr*9.),sin(dr*9.))*.45;g+=vec3(1.5)*ss(.07,.03,length(dp));c=mix(c,g*(.9+.5*mix(P0,vec3(1.),.4)),ss(ed,ed-.05,l));}
  if(PD[i].z<0.){vec2 f=d-vec2(cos(PD[i].w+3.),sin(PD[i].w+3.))*.28;float fl=length(f)/.52,fa=atan(f.y,f.x);
   for(int k=0;k<3;k++){float sc=1.-.28*float(k);float pt=abs(cos((fa+float(k)*.4)*4.));float rr=sc*(.5+.5*pw(pt,.55));if(fl<rr){float t=fl/rr;c=mix(vec3(1.,.92,.95),vec3(1.,.3,.55),t*t*.9+.0)*(.55+.32*float(k)+.3*pt)*1.15;}}
   if(fl<.2)c=vec3(1.,.8,.2)*1.9;}
 }
 c*=lightOn;
 if(E<1.){float x=1.-E;c+=P0*(exp(-sq(lr/9.))*1.6+exp(-sq((lr-60.)/12.))*.5+exp(-sq((lr-130.)/16.))*.25)*x*x*step(.07,E);
  float k=E/.07;if(k<1.)c+=P0*2.5*exp(-dot(p0-R*.5,p0-R*.5)/sq(mix(34.,3.,k*k)));}
 return vec4(c,0.);
}`,
};

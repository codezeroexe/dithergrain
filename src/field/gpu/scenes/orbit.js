// Orbit. The planets move by Kepler on the CPU; everything you see is shaded here: a boiling sun
// with its corona, real coastlines on Earth, Jupiter's sheared bands, Saturn's rings and shadows.
const PLANETS = [
  // orbit, radius at 900 px tall, eccentricity, start, spin, tilt
  { a: 0.125, r: 7, e: 0.2, ph: 1.2, s: 0.05 },
  { a: 0.175, r: 12, e: 0.01, ph: 4.0, s: -0.04 },
  { a: 0.235, r: 15, e: 0.02, ph: 2.2, s: 0.16 },
  { a: 0.3, r: 10.5, e: 0.09, ph: 5.1, s: 0.16 },
  { a: 0.43, r: 41, e: 0.05, ph: 0.6, s: 0.3 },
  { a: 0.575, r: 32, e: 0.05, ph: 3.6, s: 0.28 },
  { a: 0.7, r: 20, e: 0.05, ph: 5.9, s: 0.2 },
  { a: 0.81, r: 19, e: 0.01, ph: 1.9, s: 0.2 },
];
const TILT = 0.34;
export default {
  threshold: 0.8,
  glow: 1.2,
  body: 0.7,
  land: true,
  make() {
    const pl = new Float32Array(9 * 4);
    const orb = new Float32Array(8 * 4);
    const comets = new Float32Array(3 * 4);
    let list = [];
    let next = 14;
    const pos = (a, M, e) => {
      let E = M;
      for (let i = 0; i < 5; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      return [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)];
    };
    const view = (F) => ({
      x: F.W * F.focusX(),
      y: F.H * 0.5,
      s: Math.max(F.W * 0.53, F.H * 0.92),
      k: Math.min(F.W, F.H) / 760,
    });
    return {
      prep: () => (list = []),
      press(x, y) {
        list.push({ x, y, vx: 0, vy: 0, life: 0, fresh: true });
        if (list.length > 3) list.shift();
      },
      step(dt, t, F) {
        const V = view(F);
        const year = t * 0.075;
        const size = (0.65 + 1.2 * (F.opt.knob ?? 0.45)) * V.k * 1.5;
        PLANETS.forEach((p, i) => {
          // flung out of the newborn sun, winding down into their orbits
          const u = Math.min(1, Math.max(0, (F.ent - 0.14 - i * 0.025) / 0.62)) - 1;
          const out = Math.max(0.02, 1 + 2 * u ** 3 + u * u);
          const M = p.ph + 5 * u ** 3 + (year / (p.a / 0.235) ** 1.5) * 2 * Math.PI;
          const [X, Z] = pos(p.a * out, M, p.e);
          pl.set([V.x + X * V.s, V.y - Z * V.s * TILT, Z * V.s, p.r * size * (1 - Z * 0.25)], i * 4);
          orb.set([p.a * out, p.e, ((M % 6.2832) + 6.2832) % 6.2832, p.s], i * 4);
        });
        const m = t * 0.7;
        const r = PLANETS[2].r * size * 2.4;
        pl.set([pl[8] + Math.cos(m) * r, pl[9] - Math.sin(m) * r * TILT, pl[10] + Math.sin(m) * r, 4.2 * size], 32);
        next -= dt;
        if (next < 0 && F.ent >= 1) {
          next = 26 + Math.random() * 30;
          const a = Math.random() * 6.28;
          list.push({
            x: V.x + Math.cos(a) * F.W * 0.8,
            y: V.y + Math.sin(a) * F.H * 0.6,
            vx: 0,
            vy: 0,
            life: 0,
            fresh: true,
          });
        }
        const GM = 2.2e6 * V.k;
        list = list
          .filter((c) => {
            c.life += dt;
            const dx = V.x - c.x,
              dy = V.y - c.y,
              d = Math.hypot(dx, dy) + 1;
            if (c.fresh) {
              const v = Math.sqrt(GM / d) * 0.75;
              c.vx = (-dy / d) * v + (dx / d) * 20;
              c.vy = (dx / d) * v + (dy / d) * 20;
              c.fresh = false;
            }
            c.vx += (((dx / d) * GM) / (d * d)) * dt;
            c.vy += (((dy / d) * GM) / (d * d)) * dt;
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            return c.life < 40 && d > 52 * V.k;
          })
          .slice(-3);
        comets.fill(-1);
        list.forEach((c, i) =>
          comets.set([c.x, c.y, Math.min(320, (6e4 * V.k) / Math.hypot(V.x - c.x, V.y - c.y)), 1], i * 4),
        );
      },
      uniforms(F) {
        const V = view(F);
        return { PL: { v4: pl }, OB: { v4: orb }, CM: { v4: comets }, SUN: [V.x, V.y, V.s, 56 * V.k] };
      },
    };
  },
  frag: `
uniform vec4 PL[9],OB[8],CM[3],SUN;uniform sampler2D LD;
const float TI=${TILT};
vec3 skin(int i,vec3 n,float spin,out float gloss,out float night){ // n: on the ball, y up, z to us
 gloss=0.;night=0.;float lon=atan(n.x,n.z)+spin,la=asin(clamp(n.y,-1.,1.));
 vec3 q=vec3(cos(lon)*cos(la),n.y,sin(lon)*cos(la));
 if(i==0||i==8){float c=.5+.5*fb(q*3.2+4.,4);float k=fb(q*8.,2);return (i==0?vec3(.74,.66,.58):vec3(.78,.78,.8))*(.45+.7*c+.35*k*k);}
 if(i==1){float v=.5+.5*fb(vec3(lon*.6+la*1.4,la*4.,T*.02+3.),4);return mix(vec3(.82,.56,.26),vec3(1.,.93,.7),v);}
 if(i==2){float l=ss(.35,.65,textureLod(LD,vec2(lon/(2.*PI)+.5,.5-la/PI),0.).r);
  float veg=.5+.5*fb(q*4.+2.,3);vec3 g=mix(vec3(.62,.5,.28),vec3(.16,.42,.14),ss(.4,.6,veg+.25*(abs(la)>.6?1.:abs(la)<.2?1.:-1.)));
  if(abs(la)>1.18)g=vec3(.95);vec3 c=mix(vec3(.03,.16,.5),g,l);gloss=1.-l;
  float cl=ss(.02,.42,fb(vec3(q.x*2.6+T*.02,q.y*4.2,q.z*2.6),5)+.05);night=l*(1.-cl);return mix(c,vec3(1.),cl*.88);}
 if(i==3){float m=.5+.5*fb(q*2.6+9.,4);return abs(la)>1.25?vec3(1.,.96,.93):mix(vec3(.45,.17,.08),vec3(.98,.5,.24),ss(.25,.7,m));}
 if(i==4){float w=.09*fb(vec3(lon*3.,la*9.,T*.03),4);float b=sin((la+w)*17.)*.5+.5;float b2=sin((la+w*.6)*39.+1.)*.5+.5;
  vec3 c=mix(vec3(.62,.36,.2),vec3(1.,.9,.74),b*.75+b2*.25);float dx=atan(sin(lon-1.),cos(lon-1.)),e=dx*dx/.09+(la+.36)*(la+.36)/.014;
  return mix(vec3(.88,.27,.13),c,ss(.5,1.15,e+.3*w*4.));}
 if(i==5){float b=.5+.5*sin(la*15.+.4*n3(vec3(lon,la*5.,1.)));return mix(vec3(.76,.6,.36),vec3(1.,.9,.66),b);}
 if(i==6)return mix(vec3(.42,.8,.86),vec3(.72,.97,.97),.5+.5*sin(la*5.));
 float s=.5+.5*fb(vec3(lon*2.,la*8.,T*.03),3);return mix(vec3(.09,.2,.8),vec3(.35,.55,1.),s);
}
vec4 rings(vec2 d,float R0){ // d from the planet's centre; colour, cover
 vec2 e=vec2(d.x,d.y/(TI*1.15));float r=length(e)/R0;if(r<1.24||r>2.3)return vec4(0.);
 float u=(r-1.24)/1.06;float b=.55+.3*n3(vec3(u*26.,1.,1.))+.25*n3(vec3(u*70.,4.,1.));
 b*=ss(0.,.12,u)*ss(1.,.95,u);b*=1.-.93*ss(.61,.63,u)*ss(.71,.69,u);if(u<.25)b*=.45;
 return vec4(vec3(1.,.86,.62)*b,sat(b*1.7));}
vec4 scene(vec2 p){
 float s=SUN.z,sr=SUN.w*(E<1.?max(.03,bk(.03,.34)):1.);vec2 ds=p-SUN.xy;float d=length(ds)/sr;
 vec3 c=stars(p+vec2(T*.6,0.),36.,.12+.4*A,.3)*.75*seg(0.,.08);
 float mw=fb(vec3(p/R.y*1.8,7.),4);c+=P3*max(0.,mw+.12)*.075*exp(-sq((p.y/R.y-.5+(p.x-SUN.x)/R.x*.6)*2.1));
 // orbits, brightest just behind their planet
 vec2 w=vec2(ds.x/s,-ds.y/(s*TI));
 for(int i=0;i<8;i++){float a=OB[i].x,e=OB[i].y;float app=seg(.14+float(i)*.025,.6+float(i)*.05);
  vec2 o=vec2(w.x+a*e,w.y);float r=length(vec2(o.x,o.y/sqrt(1.-e*e)));
  vec2 gr=vec2(o.x,o.y/TI)/max(r,1e-4)/s;float dl=abs(r-a)/length(gr)/PX;
  float an=atan(o.y,o.x),be=mod(OB[i].z-an,6.2832);if(be>app*6.2832)continue;float tr=exp(-be*1.5);
  c+=mix(P3,P0,tr*.5)*exp(-dl*dl*1.6)*(.5+1.3*tr*tr);}
 // the belt
 {float r=length(w)/max(.02,bk(.22,.8));float an=atan(w.y,w.x);if(r>.33&&r<.4){float bi=floor(r*260.);float sp=T*.075*6.28/pw(r/.235,1.5);vec2 g=vec2((an-sp)*r*210.,r*260.);ivec2 id=ivec2(floor(g));id.x=int(mod(float(id.x),floor(6.2832*r*210.)));
  float h=h1(id);if(h<.12+.4*A){vec2 f=fract(g)-.5;c+=vec3(.75,.66,.56)*exp(-dot(f,f)*9.)*(.25+1.1*h1(id+7))*exp(-sq((r-.365)*48.))*seg(.25,.6);}}}
 // the sun: corona first, then the disc, then anything in front
 float an=atan(ds.y,ds.x);vec2 u=ds/(length(ds)+1e-3);
 float st=.5+.5*fb(vec3(u*2.4,T*.05-d*.12),4);float st2=.5+.5*n3(vec3(u*9.,T*.12-d*.4));
 float on=seg(0.,.04);
 if(E<1.){float x=sat((E-.1)/.6),l=length(vec2(ds.x,ds.y/mix(1.,TI,.55)))/s;c+=P0*exp(-sq((E-.12)*22.))*exp(-l*7.)*2.4+mix(P0,P1,x)*exp(-sq((l-1.05*(1.-sq(1.-x)))/(.005+.04*x)))*1.8*sq(1.-x)*step(.1,E);}
 c+=(P1*pw(1./max(d,1.),2.1)*(.1+1.7*st*st+.2*st2)*.7+P2*pw(1./max(d,1.),1.15)*.2*(.5+st))*on*ss(.96,1.02,d);
 if(d<1.){float z=sqrt(1.-d*d);vec3 q=vec3(ds/sr,z);q.xz=rot(T*.03)*q.xz;
  float g=fb(q*3.4+vec3(0.,0.,T*.11),4),g2=1.-abs(n3(q*11.+T*.09));float sp=ss(.28,.5,fb(q*2.2+5.,3));
  vec3 k=mix(P1,P0,sat(z*.75+g*.75+.15*g2-.08));c=k*(1.15+.45*z+.5*g+.2*g2)*(1.-.45*sp)*on+P1*pw(1.-z,2.5)*1.3*on;}
 // planets, far to near
 float bz=1e9;
 for(int i=0;i<9;i++){vec4 q=PL[i];float app=seg(.14+float(min(i,7))*.025,.4+float(min(i,7))*.04);if(i==8)app=seg(.5,.7);
  float r=q.w*app;if(r<.5)continue;vec2 dd=p-q.xy;float l2=dot(dd,dd);float reach=i==5?2.4:1.35;
  if(l2>r*r*reach*reach||q.z>bz)continue;if(q.z>0.&&d<1.)continue;
  vec3 L=normalize(vec3(-(q.xy-SUN.xy)*vec2(1.,-1.),0.)+vec3(0.,0.,q.z*.7+.48*length(q.xy-SUN.xy)+.3*r));
  float l=sqrt(l2)/r;vec4 rg=vec4(0.);
  if(i==5){rg=rings(dd,r);vec2 sd=normalize(q.xy-SUN.xy);float al=dot(dd,sd),ac=abs(dot(dd,vec2(-sd.y,sd.x)));if(al>0.&&ac<r&&l>1.)rg.rgb*=.12+.88*ss(.85,1.02,ac/r);}
  if(i==5&&rg.a>0.&&dd.y<0.&&l>1.){c=mix(c,rg.rgb*1.7,rg.a);}
  if(l<1.){vec3 n=vec3(dd.x,-dd.y,0.)/r;n.z=sqrt(1.-l*l);float ti=i==2?.41:i==5?.45:i==6?1.4:.1;vec3 m=n;m.xy=rot(ti)*m.xy;
   float gl,nt;vec3 a=skin(i,m,T*(i<8?OB[i].w:.05),gl,nt);float nl=dot(n,L);float li=ss(-.12,1.,nl);
   vec3 k=a*(pw(li,.85)*1.6+.028)*mix(vec3(1.),P0,.35);
   if(gl>0.)k+=P0*gl*pw(max(0.,dot(reflect(-L,n),vec3(0.,0.,1.))),24.)*.9;
   if(i==2)k+=vec3(1.,.7,.3)*nt*step(.62,.5+.5*n3(m*38.))*ss(.1,-.2,nl)*.7;
   float fre=pw(1.-n.z,2.6);vec3 at=i==2?vec3(.3,.6,1.):i==1?vec3(1.,.85,.5):i==3?vec3(1.,.5,.3):i==7?vec3(.3,.5,1.):i==6?vec3(.5,.95,1.):vec3(.35,.3,.25);
   k+=at*fre*li*1.15;
   if(i==5){float ry=-dd.y/r;float sh=ss(.0,.05,abs(ry-(-.1+.0*n.x)));k*=.35+.65*sh;}
   float ed=ss(1.,1.-1.6*PX/r,l);c=mix(c,k,ed);bz=q.z;
  }else if((i==2||i==1||i==7||i==6)&&l<1.35){float li=sat(dot(normalize(vec3(dd.x,-dd.y,0.)),L)+.45);c+=(i==1?vec3(1.,.8,.45):vec3(.25,.55,1.))*exp(-(l-1.)*13.)*.42*li;}
  if(i==5&&rg.a>0.&&dd.y>=0.){c=mix(c,rg.rgb*1.8,rg.a);}
 }
 for(int i=0;i<3;i++)if(CM[i].w>0.){vec2 e=p-CM[i].xy;vec2 aw=normalize(CM[i].xy-SUN.xy);float al=dot(e,aw),ac=dot(e,vec2(-aw.y,aw.x)),L=CM[i].z;
  c+=vec3(1.1,1.2,1.4)*exp(-dot(e,e)/(PX*PX*1.6))*4.;if(al>0.&&al<L){float k=1.-al/L;float wd=PX*.7+al*.085;c+=mix(vec3(.35,.65,1.2),vec3(1.,.95,.85),.3+.7*k*k)*k*k*exp(-ac*ac/(wd*wd))*1.35*(.7+.4*n3(vec3(al*.05-T*4.,ac*.15,float(i))));}}
 return vec4(c,0.);
}`,
};

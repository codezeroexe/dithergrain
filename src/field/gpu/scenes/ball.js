// The design system's own picture and its five relatives: one light, one ink, ordered dither.
// Drawn in smaller square grains than before, from real shading: soft shadows, bounce, mirrors.
const SPHERE = `
float bnc(vec3 n){return .06*sat(-n.y*.5+.5);}
float hitS(vec3 o,vec3 d,vec3 c,float r){vec3 q=o-c;float b=dot(q,d),k=b*b-dot(q,q)+r*r;if(k<0.)return -1.;float t=-b-sqrt(k);return t;}
`;
const mono = { mode: 'grain', mono: true, threshold: 0.75, glow: 0.45 };

const ball = {
  ...mono,
  make() {
    let hop = 0,
      v = 0,
      land = 99; // seconds since it first touched the floor
    return {
      prep() {
        hop = 5.4;
        v = -5;
        land = -1;
      },
      press() {
        if (hop < 1.5) v = 5.2;
      },
      step(dt, t, F) {
        if (land < 4) dt = F.real;
        if (land >= 0) land += F.real;
        if (hop > 0 || v > 0) {
          v -= 9.5 * dt;
          hop += v * dt;
          if (hop <= 0) {
            hop = 0;
            if (land < 0) land = 0;
            v = v < -1 ? -v * 0.5 : 0;
          }
        }
      },
      uniforms: () => ({ HOP: hop, LANDED: land }),
    };
  },
  frag: `uniform float HOP,LANDED;${SPHERE}
vec4 scene(vec2 p){
 float s=min(R.x,R.y);vec2 q=vec2(p.x-FX,R.y*.5-p.y)/(s*.21); // ball radius 1
 vec3 ro=vec3(0.,1.15,-9.),rd=normalize(vec3(q.x,q.y-.62,9.));
 float a=T*.13;vec3 L=normalize(vec3(-.9+.75*cos(a),mix(.35,1.7,K),-.75+.35*sin(a*1.3)));
 vec3 cc=vec3(0.,-.0+HOP,0.);float fy=-1.;
 float v=0.;float t=hitS(ro,rd,cc,1.);float ring=LANDED<0.?-1.:LANDED*LANDED*9.+LANDED*9.; // the floor is laid by the landing
 if(t>0.){vec3 h=ro+rd*t,n=h-cc;float df=max(0.,dot(n,L));
  float gr=.035*n3(n*9.+vec3(T*.4,0.,0.));v=.012+1.02*pw(df,1.05)+gr*df;
  float fl=sat(-n.y)*exp(-HOP*1.2);v+=.13*fl*fl*(1.-.5*sat(dot(n,L)));
  v+=.55*pw(max(0.,dot(reflect(-L,n),-rd)),42.);v+=.1*pw(1.-max(0.,dot(n,-rd)),3.)*sat(.3-n.x*sign(L.x)*-1.);
 }else if(rd.y<-.012){
  t=(fy-ro.y)/rd.y;vec3 h=ro+rd*t;
  // the floor: a true grid of dots running to the horizon
  float fade=exp(-t*.026);float g0=t>26.?.6:t>14.?1.2:2.4;vec2 g=(floor(h.xz*g0)+.5)/g0;vec3 e=vec3(g.x,fy,g.y)-ro;vec2 sc=e.xy/e.z*9.+vec2(0.,.62);float dq=length((sc-q)*s*.21);float r=max(PX*.62,19./t*(s/700.));
  float fw=length(vec2(g.x,g.y));r*=1.+1.6*exp(-sq((fw-ring)*.8));float dt=fw>ring?0.:ss(r+PX*.3,r-PX*.3,dq);dt*=step(t,46.);
  float sh=1.;vec3 o=h-cc;float b=dot(o,L),k=dot(o,o)-b*b;if(b<0.){float pen=.12+.22*(-b)*.35;sh=ss(1.-pen,1.+pen,sqrt(k));}
  float ao=1.-.75/(1.+dot(h.xz,h.xz)*1.3)*exp(-HOP*1.5);
  float pool=.35+.9*exp(-dot(h.xz-L.xz*1.2,h.xz-L.xz*1.2)*.045);
  v=dt*step(h1(ivec2(floor(h.xz*g0))),sh*ao*2.2-.1)*1.1;
  vec3 rr=vec3(rd.x,-rd.y,rd.z);float t2=hitS(h,rr,cc,1.);if(t2>0.){vec3 n=h+rr*t2-cc;v+=.16*max(0.,dot(n,L))*(.3+.7*sh)*exp(-HOP);}
 }else{
  ivec2 c=ivec2(p/PX);v=c.y%8==0&&(c.x+(c.y/8%2)*8)%16==0&&length(q)<LANDED*4.?1.:0.;}
 return vec4(vec3(v),0.);
}`,
};

const globe = {
  mono: true,
  threshold: 0.8,
  glow: 0.9,
  body: 0.35,
  edge: 0.55,
  land: true,
  frag: `uniform sampler2D LD;
vec4 scene(vec2 p){
 float s=min(R.x,R.y),rr=s*(abs(SIDE)<.5?.27:.31)*(E<1.?max(.02,bk(0.,.45)):1.);vec2 c=vec2(FX,R.y*(abs(SIDE)<.5?.55:.5));vec2 q=vec2(p.x-c.x,c.y-p.y)/rr;float l=length(q);
 vec3 L=normalize(vec3(-.75,.35,.62));float v=stars(p,34.,.2+.3*A,.3).g*.7*seg(0.,.1)*ss(1.02,1.1,l);
 float on=seg(.05,.3);
 if(l<1.){vec3 n=vec3(q,sqrt(1.-l*l));vec3 m=n;m.yz=rot(-(K-.1)*.9)*m.yz;m.xy=rot(.2)*m.xy;
  float lon=atan(m.x,m.z)+T*.09+2.-9.*(1.-eo(0.,1.)),la=asin(clamp(m.y,-1.,1.));vec2 uv=vec2(lon/(2.*PI)+.5,.5-la/PI);
  float w=textureLod(LD,uv,0.).r,ld=ss(.38,.62,w);float co=ss(.02,.4,w)*ss(.98,.6,w);
  float nl=dot(n,L),li=ss(-.1,.95,nl);
  float rel=.5+.5*fb(vec3(cos(lon)*cos(la),sin(la),sin(lon)*cos(la))*7.,4);
  float cl=ss(.12,.5,fb(vec3(cos(lon+T*.012)*cos(la)*2.4,sin(la)*4.,sin(lon+T*.012)*cos(la)*2.4),5)+.06);
  v=li*mix(.13,.5+.75*rel,ld)*1.35+co*.22*li;v=mix(v,li*1.65,cl*.5);
  v+=(1.-ld)*pw(max(0.,dot(reflect(-L,n),vec3(0.,0.,1.))),14.)*.8;
  // cities on the night side
  vec2 g=vec2(lon*cos(la),la)*46.;float ct=step(h1(ivec2(floor(g))),.17)*step(.1,rel-.36)*ld;v+=ct*ss(.12,-.16,nl)*1.15*(1.-cl);
  // the grid is drawn first, then the world fills it in from the equator
  float fill=E<1.?ss(0.,.12,(E-.28)*2.-abs(m.y)):1.;v=v*fill+(E<1.?exp(-sq(((E-.28)*2.-abs(m.y))*14.))*.8:0.);
  vec2 gd=abs(fract(vec2(lon,la)/(PI/12.)+.5)-.5)*(PI/12.)*vec2(cos(la),1.);float gw=PX/rr/max(.25,n.z)*.55;v+=ss(gw,gw*.3,min(gd.x,gd.y))*(.05+.1*li+.6*(1.-fill));
  v+=pw(1.-n.z,3.)*(.15+1.3*li);
 }else{float li=sat(dot(normalize(q),L.xy)+.35);v+=exp(-(l-1.)*15.)*.55*li*on;}
 return vec4(vec3(v),0.);
}`,
};

const horizon = {
  ...mono,
  glow: 0.9,
  threshold: 0.8,
  frag: `
float disc(vec2 q,float hq){float l=length(q);if(l>1.)return -1.;float z=sqrt(1.-l*l);
 float v=.32+.75*sat(.5+q.y*.62)+.12*fb(vec3(q*vec2(2.2,5.),T*.05),3);
 float y=(q.y+1.)*.5;float bw=.05,k=(1.-y);float b=fract(y/ .082+T*.02);float gap=mix(.62,.02,sat((y-.12)/.55));v*=step(gap,b)+(1.-step(gap,b))*.05;return v*(.55+.45*z)*1.15;}
vec4 scene(vec2 p){
 float s=min(R.x,R.y),r=s*.33,hz=R.y*.64;float rise=.5+.5*sin(T*.05);float cy=mix(hz+r*1.25,hz-r*(.28+.36*rise),eo(.08,.95));
 float v=0.;vec2 c=vec2(FX,cy);
 if(p.y<hz){vec2 q=vec2(p.x-c.x,c.y-p.y)/r;float d=disc(q,0.);float l=length(q);
  if(d>=0.)v=d;else{v=stars(p,40.,.25+.3*A,.3).g*.8*ss(1.1,2.,l);
   v+=.2*exp(-(l-1.)*6.5);v+=.24*exp(-(hz-p.y)/s*16.);
   float cl=fb(vec3(p.x/s*1.3+T*.01,p.y/s*13.,2.),4);v+=.4*ss(.1,.42,cl)*exp(-(hz-p.y)/s*5.)*(.25+.75/(1.+l*l*.3));}
  // a far shore
  float sh=.012+.018*(.5+.5*n3(vec3(p.x/s*5.,1.,1.)))+.006*n3(vec3(p.x/s*21.,1.,3.));if((hz-p.y)/s<sh*ss(.5,.9,abs(p.x-FX)/s))v=.03;
 }else{float d=(p.y-hz)/(R.y-hz);float z=1./(d+.04);
  float w=(n3(vec3((p.x-FX)/s*z*1.4,z*5.-T*.0,T*.5))+.6*n3(vec3((p.x-FX)/s*z*3.4,z*11.,T*.8)))*(.25+1.6*K);
  float my=hz-(p.y-hz)*1.15*(1.+w*.35)-w*7.;vec2 q=vec2(p.x+w*(5.+26.*d)-c.x,c.y-my)/r;
  float g=disc(q,1.);float l=length(q);
  v=g>=0.?g*(.85-.45*d):.24*exp(-max(0.,l-1.)*5.)+.035;v*=.72+.6*w;
  float gl=exp(-sq((p.x-FX)/(r*(.5+1.1*d))));v+=gl*ss(.35,.9,w+.35)*.75*(1.-d*.4);
  v+=exp(-d*75.)*.5;}
 return vec4(vec3(max(0.,v)*(E<1.?p.y<hz?seg(0.,.1):ss(0.,.15,E*5.-abs(p.x-FX)/R.x*.9-(p.y-hz)/(R.y-hz)*1.6):1.)),0.);
}`,
};

const cradle = {
  ...mono,
  threshold: 0.85,
  glow: 0.55,
  make() {
    let ph = 0;
    return {
      prep() {
        ph = 0;
      },
      step(dt, t, F) {
        if (F.ent > 0.62) ph += dt * 2.7;
      },
      press() {
        ph = Math.PI / 2;
      },
      uniforms: () => ({ SW: Math.sin(ph) }),
    };
  },
  frag: `uniform float SW;${SPHERE}
const float LEN=2.5,RB=.62,TOP=2.35;
vec3 at(int i){float a=(i==0?min(0.,SW):i==4?max(0.,SW):0.)*(.25+.75*K)*seg(.62,.85);float f=float(i)*.05,l=LEN*(E<1.?bk(.24+f,.44+f):1.);return vec3((float(i)-2.)*RB*2.006+sin(a)*l,E<.24+f?99.:TOP-cos(a)*l,0.);}
float cap(vec3 ro,vec3 rd,vec3 a,vec3 b,float r){vec3 ba=b-a,oa=ro-a;float bb=dot(ba,ba),bd=dot(ba,rd),bo=dot(ba,oa),ro_=dot(rd,oa),oo=dot(oa,oa);float A_=bb-bd*bd,B=bb*ro_-bo*bd,C_=bb*oo-bo*bo-r*r*bb,h=B*B-A_*C_;if(h<0.)return -1.;float t=(-B-sqrt(h))/A_,y=bo+t*bd;return y>0.&&y<bb?t:-1.;}
float seg2(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*sat(dot(p-a,d)/(dot(d,d)+1e-6)));}
const vec3 L=vec3(-.52,.72,-.46);
float env(vec3 d){ // a studio: a big soft window, a strip, a dark room
 float w=ss(.08,.0,max(abs(d.x+.45)-.3,abs(d.y-.55)-.24));if(d.z>.3)w=0.;float st=ss(.05,0.,abs(d.x-.72)-.05)*step(-.2,d.y)*step(d.y,.75);
 return .1+.62*ss(-.1,.95,d.y)+w*1.5+st*.9;}
float shade(vec3 ro,vec3 rd,int depth){
 float best=1e9;int id=-1;vec3 cc;
 for(int i=0;i<5;i++){vec3 c=at(i);float t=hitS(ro,rd,c,RB);if(t>.001&&t<best){best=t;id=i;cc=c;}}
 const float FY=-1.25;float tf=rd.y<0.?(FY-ro.y)/rd.y:1e9;
 if(id>=0&&best<tf){vec3 h=ro+rd*best,n=(h-cc)/RB,r=reflect(rd,n);
  float v=env(r),b2=1e9;for(int i=0;i<5;i++){if(i==id)continue;vec3 c=at(i);float t=hitS(h+n*.002,r,c,RB);if(t>0.&&t<b2){b2=t;vec3 m=(h+r*t-c)/RB;v=env(reflect(r,m))*.75;}}
  if(b2>1e8&&r.y<0.){float t=(FY-h.y)/r.y;vec3 g=h+r*t;v=.03+.3*exp(-dot(g.xz,g.xz)*.1);}
  float fr=pw(1.-max(0.,dot(n,-rd)),3.);return v*(.8+.4*fr)+.28*max(0.,dot(n,L));}
 if(tf<1e8){vec3 h=ro+rd*tf;float v=.42*exp(-dot(h.xz,h.xz)*.075/max(.02,seg(.05,.4)));for(int i=0;i<5;i++){vec3 o=h-at(i);float b=dot(o,L),k=sqrt(max(0.,dot(o,o)-b*b));if(b<0.)v*=ss(RB*.55,RB*1.35,k);}
  if(depth==0){vec3 r=vec3(rd.x,-rd.y,rd.z);for(int i=0;i<5;i++){vec3 c=at(i);float t=hitS(h,r,c,RB);if(t>0.){vec3 n=(h+r*t-c)/RB;v+=env(reflect(r,n))*.28*exp(-(h.y-FY));break;}}}
  return v;}
 return -1.;}
vec4 scene(vec2 p){
 bool mid=abs(SIDE)<.5;float s=min(R.x,R.y)*(mid?.085:.102);vec2 q=vec2(p.x-FX,R.y*(mid?.72:.53)-p.y)/s;
 vec3 ro=vec3(1.1*SIDE*-1.,1.5,-15.);vec3 f=normalize(vec3(0.,.75,0.)-ro),rt=normalize(cross(vec3(0.,1.,0.),f)),up=cross(f,rt);
 vec3 rd=normalize(f*15.+rt*q.x+up*(q.y-.35));
 float v=shade(ro,rd,0);if(v<0.){v=stars(p,46.,.2+.2*A,.2).g*.6;}
 // frame and strings, thin enough to be drawn in the picture plane
 float w=PX/s;float fr=1e9,st=1e9;
 #define PJ(P) (vec2(dot((P)-ro,rt),dot((P)-ro,up))*15./dot((P)-ro,f)+vec2(0.,.35))
 for(int z=-1;z<=1;z+=2){float zz=float(z)*1.15;vec2 a=PJ(vec3(-4.3,-1.2,zz)),b=PJ(vec3(-4.3,TOP,zz)),c=PJ(vec3(4.3,TOP,zz)),d=PJ(vec3(4.3,-1.2,zz));
  // posts up from the floor, the bar in from both ends, then the balls let down on their strings
  float u1=E<1.?eo(.0,.16):1.,u2=E<1.?.5*seg(.12,.26):.5;fr=min(fr,min(seg2(q,a,mix(a,b,u1)),seg2(q,d,mix(d,c,u1))));if(u2>0.)fr=min(fr,min(seg2(q,b,mix(b,c,u2)),seg2(q,c,mix(c,b,u2))));
  for(int i=0;i<5;i++){vec3 e=at(i);if(e.y>50.)continue;st=min(st,seg2(q,PJ(vec3((float(i)-2.)*RB*2.006,TOP,zz)),PJ(e+vec3(0.,RB*.96,0.))));}}
 v=max(v,ss(w*.85,w*.35,st)*.62);v=mix(v,.95-.35*sat(-q.y*.2),ss(.05+w*.35,.045-w*.1,fr));
 return vec4(vec3(v),0.);
}`,
};

const moon = {
  ...mono,
  threshold: 0.8,
  glow: 0.8,
  make: () => ({
    uniforms(F) {
      // days since a known new moon, as a share of the month; or the phase picked by hand
      const today = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588) / 29.530588;
      return { PH: F.opt.phase ?? today };
    },
  }),
  frag: `uniform float PH;
// the seas, where they are: longitude, latitude (degrees), size, squash
const vec4 SEA[13]=vec4[13](vec4(-17.,33.,19.,.9),vec4(18.,28.,12.,.9),vec4(30.,8.,14.,.85),vec4(59.,17.,8.,.75),vec4(51.,-6.,11.,1.25),vec4(34.,-15.,6.5,1.),vec4(-39.,-24.,7.5,1.),vec4(-16.,-21.,12.,.95),vec4(-56.,18.,21.,1.5),vec4(-48.,-4.,14.,1.),vec4(0.,56.,24.,.2),vec4(-23.,7.,8.,.8),vec4(3.,13.,5.,.8));
const vec3 RAY[5]=vec3[5](vec3(-11.,-43.,3.4),vec3(-20.,9.6,2.6),vec3(-38.,8.,1.6),vec3(-47.,23.7,1.6),vec3(61.,-9.,1.5));
vec3 dirOf(float lo,float la){lo*=PI/180.;la*=PI/180.;return vec3(sin(lo)*cos(la),sin(la),cos(lo)*cos(la));}
float height(vec3 n){ // craters in four sizes
 float h=0.;float g=5.,a=1.;for(int o=0;o<4;o++){vec3 q=n*g,b=floor(q);for(int k=0;k<8;k++){vec3 c=b+floor(vec3(k&1,(k>>1)&1,k>>2)+fract(q)-.5+0.*q);
   vec3 r=vec3(h2(ivec2(c.xy)+int(c.z)*57+o*911),h1(ivec2(c.yz)+int(c.x)*31));float sz=.16+.3*r.z*r.z;float d=length(q-c-.5-(r-.5)*.5)/sz;
   if(d<1.6)h+=a*sz*(d<1.?(d*d-1.)*.9+.25*ss(.7,1.,d):.25*exp(-(d-1.)*5.));}g*=2.1;a*=.5;}
 return h*.1+.012*fb(n*14.,3);}
vec4 scene(vec2 p){
 float s=min(R.x,R.y);bool mid=abs(SIDE)<.5;float r=s*(mid?.2:.33);vec2 c=vec2(FX,R.y*(mid?.76:.49));vec2 q=vec2(p.x-c.x,c.y-p.y)/r;float l=length(q);
 float a=PH*2.*PI*(E<1.?eo(.05,1.):1.);vec3 L=normalize(vec3(sin(a),.08,-cos(a)));float lit=.5-.5*cos(a);
 float v=stars(p,36.,.25+.35*A,.3).g*.85*ss(1.,1.25,l);
 if(l<1.){vec3 n=vec3(q,sqrt(1.-l*l));vec3 m=n;float lb=.07*sin(T*.05);m.xz=rot(lb)*m.xz;
  float al=.86+.12*fb(m*5.,4);float sea=0.;
  for(int i=0;i<13;i++){vec4 e=SEA[i];vec3 d=dirOf(e.x,e.y);vec3 ea=normalize(cross(vec3(0.,1.,0.),d)),no=cross(d,ea);if(dot(m,d)<0.)continue;vec2 u=vec2(dot(m,ea),dot(m,no)/e.w)/sin(e.z*PI/180.);sea=max(sea,ss(1.3,.5,length(u)+.55*fb(m*6.+float(i),4)));}
  al*=1.-.6*sea*(.88+.24*n3(m*11.));
  for(int i=0;i<5;i++){vec3 d=dirOf(RAY[i].x,RAY[i].y);float g=acos(clamp(dot(m,d),-1.,1.))*180./PI/RAY[i].z;vec3 ea=normalize(cross(vec3(0.,1.,0.),d));float an=atan(dot(m,cross(d,ea)),dot(m,ea));
   float ry=pw(sat(.5+.5*n3(vec3(an*4.5,float(i)*7.,2.))+.25*n3(vec3(an*12.,2.,1.))),3.);al+=(ry*.6*exp(-g*(i==0?.075:.16))+.3*exp(-g*.55))*ss(.75,1.1,g);al-=.22*ss(1.,.6,g);}
  float e=.0045;vec3 tx=normalize(cross(vec3(0.,1.,0.),n)),ty=cross(n,tx);float h=height(m);vec3 mx=tx,my=ty;mx.xz=rot(lb)*mx.xz;my.xz=rot(lb)*my.xz;
  vec2 g=vec2(height(normalize(m+mx*e))-h,height(normalize(m+my*e))-h)/e;g*=.75-.5*sea;vec3 b=normalize(n-tx*g.x-ty*g.y);
  float nl=dot(b,L),sm=ss(-.03,.06,dot(n,L));float li=pw(max(0.,nl),.62)*sm;
  al=pw(max(0.,al),1.55);v=(al*li*1.12+K*.13*(1.-lit)*al*(.6+.4*n.z)*(1.-sm))*seg(0.,.1);
 }else v*=1.;
 return vec4(vec3(v),0.);
}`,
};

const lantern = {
  ...mono,
  threshold: 0.9,
  glow: 1.0,
  picture(F) {
    return F.picture('lantern', 1024, 256, (g, w, h) => {
      g.fillStyle = '#fff';
      let fs = 230;
      const set = () => (g.font = `400 ${fs}px "Geist Serif", Georgia, serif`);
      set();
      while (g.measureText('dithergrain').width > w * 0.96) {
        fs -= 4;
        set();
      }
      g.textAlign = 'center';
      g.fillText('dithergrain', w / 2, h * 0.7);
    });
  },
  frag: `uniform sampler2D PIC;
float word(vec2 u){return u.x<0.||u.x>1.||u.y<0.||u.y>1.?0.:textureLod(PIC,u,0.).a;}
vec4 scene(vec2 p){
 bool mid=abs(SIDE)<.5;float w=min(R.x*(mid?.56:.52),R.y*1.1),h=w*.25;vec2 o=vec2(clamp(FX-w*.5,R.x*.03,R.x*.97-w),R.y*(mid?.66:.4));
 vec2 u=(p-o)/vec2(w,h);float base=o.y+h*.7;
 float a=T*.33-7.*(1.-eo(.1,1.));float dep=sin(a);vec2 lp=vec2(o.x+w*(.5+.6*cos(a)),base-h*(.5-.42*dep));float rl=h*(.13+.045*dep);bool front=dep>0.;
 float on=E<1.?fk(.04):1.;vec2 d=lp-p;float dl=length(d);float v=p.y<base?stars(p,60.,.2+.25*A,.3).g*.6:0.;
 // light on its way here, cut by the letters it has to pass
 float jit=bayer(ivec2(p/PX)+3);float tr=1.;float acc=0.;const int N=30;
 for(int i=0;i<N;i++){float t=(float(i)+jit)/float(N);vec2 q=mix(p,lp,t);acc+=word((q-o)/vec2(w,h));}
 float vis=exp(-acc*(front?.32:.62));
 float beam=(.05/(sq(dl/w)*2.6+.035))*vis*(.6+1.9*K)*(front?.62:1.);
 float ink=word(u);
 if(p.y<base+1.){v+=beam*.55;
  // letters: lit on their faces when the lantern is in front, edged with light when it is behind
  if(ink>.03){vec2 e=vec2(3./w,3./h);vec2 g=vec2(word(u+vec2(e.x,0.))-word(u-vec2(e.x,0.)),word(u+vec2(0.,e.y))-word(u-vec2(0.,e.y)));
   float fc=front?1.15/(1.+sq(dl/w*2.6)):.09;float rim=max(0.,-dot(g,d/(dl+1.)))*(front?.5:1.5)/(1.+dl/w*2.);v=mix(v,.42+fc+rim,ink);}
 }else{
  // the floor: the word's shadow thrown away from the light, on boards
  float y=(p.y-base)/(R.y-base);float dy=p.y-base;float k=1.+dy/h*(front?-.18:.55);
  float sx=lp.x+(p.x-lp.x)/max(.3,k);float hh=dy/(h*(front?2.8:1.5));float sh=0.;
  for(int i=-2;i<=2;i++)sh+=word(vec2((sx+float(i)*dy*.022-o.x)/w,.7-hh*.62));sh/=5.;
  float fall=1./(1.+sq(length(vec2(p.x-lp.x,dy*2.1))/w*1.9)*1.5);
  float bd=.72+.28*ss(.0,.12,fract(pw(y,.55)*9.));
  v+=(.62*fall*(1.-sh*.93)*bd+.02)*exp(-y*1.1)*(.7+.3*n3(vec3(p.x*.02,p.y*.25,1.)));
  float my=2.*base-p.y;float wb=n3(vec3(p.x*.03,dy*.22,T*.6))*3.;v+=word((vec2(p.x+wb,my)-o)/vec2(w,h))*.22*exp(-y*4.);
  float rd=length(vec2(p.x-lp.x+wb*2.,(my-lp.y)*.8))/rl;v+=.5*exp(-rd*rd*.35);}
 // the lantern itself: a ball of light
 float b=dl/rl;if(b<1.&&!( !front&&ink>.4)){float z=sqrt(1.-b*b);v=1.1+3.4*z;}else if(front||ink<.4)v+=.42*exp(-(b-1.)*2.2)*(front?1.:.8);
 return vec4(vec3(v*on),0.);
}`,
};

export { ball, globe, horizon, cradle, moon, lantern };

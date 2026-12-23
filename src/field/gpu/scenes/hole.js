// Black hole. Every ray is bent step by step by the hole's gravity (Schwarzschild), so the far side
// of the disk really is seen over and under the shadow, the photon ring is light that went round,
// and the stars behind smear into arcs. The side turning toward us is brighter and hotter.
export default {
  threshold: 0.55,
  glow: 1.05,
  spread: 1.0,
  body: 0.75,
  frag: `
const float RI=2.6,RO=11.;
vec3 disk(vec3 h,vec3 v,float r){
 float a=atan(h.z,h.x),w=2.6*pw(r,-1.5);
 float s=(r-RI)/(RO-RI);
 float form=E<1.?ss(0.,1.,(E-.24)*2.7-s*.95):1.;float spin=8.*(1.-eo(.2,1.));
 float edge=ss(RI,RI+.35,r)*(1.-ss(.55,1.,s))*form;
 if(edge<.003)return vec3(0.);
 // the gas is sheared by its own turning: two copies, each fading out before it winds up too far
 float n=0.;
 for(int i=0;i<2;i++){float ph=fract(T/16.+float(i)*.5),b=a-w*(ph*16.+3.+spin);
  vec3 q=vec3(cos(b)*1.5,sin(b)*1.5,r*1.9+float(i)*17.);
  float m=.5+.5*fb(q,2);m=m*.55+.45*(.5+.5*n3(vec3(q.xy*2.6,r*8.+float(i)*9.)));
  m+=.35*n3(vec3(q.xy*1.2,r*21.));
  n+=max(0.,m)*(1.-abs(ph*2.-1.));}
 n=pw(max(0.,n),2.3)*2.3+.07;
 for(int i=0;i<6;i++){if(PR[i].z<0.)continue; // matter thrown in: spirals down, stretches, flares
  float g=PR[i].z,rr=mix(9.,RI,pw(sat(g/9.),1.4)),pa=PR[i].w*6.28+g*(1.2+g*.14);
  float da=atan(sin(a+pa),cos(a+pa));da=da<0.?da*.45:da*2.;
  n+=exp(-sq((r-rr)*2.4)-da*da*5.)*(3.+5.*sat(g/9.))*(1.-ss(8.6,9.6,g));}
 float be=sqrt(.5/(r-1.));vec3 tv=normalize(vec3(h.z,0.,-h.x));
 float g=sqrt(max(.02,1.-1.4/r))/(1.-be*dot(tv,v)*.8);
 float t=pw(RI/r,.62)*g;
 return heat(sat(t*.98))*edge*pw(2.9/r,1.35)*n*pw(g,2.2)*4.2;
}
vec4 scene(vec2 p){
 float s=min(R.x,R.y);bool mid=abs(SIDE)<.5;
 vec2 c=mid?vec2(R.x*.5,R.y*.3):vec2(FX+SIDE*.03*R.x,R.y*.47);
 vec2 q=(p-c)/(s*(mid?.15:.205))*2.6;
 // a star swells, falls in on itself, and the hole opens out of the point it leaves
 float g=E<1.?max(.012,bk(.2,.78)):1.;q/=g;
 q=rot(-SIDE*.2-.02*sin(T*.05))*q;q.y=-q.y;
 float inc=.045+.62*K*K+.05*K+.012*sin(T*.07);
 float ci=cos(inc),si=sin(inc);
 const float D=30.;
 vec3 ro=vec3(0.,0.,-D),rd=normalize(vec3(q,D));
 ro=vec3(ro.x,ro.y*ci-ro.z*si,ro.y*si+ro.z*ci);rd=vec3(rd.x,rd.y*ci-rd.z*si,rd.y*si+rd.z*ci);
 vec3 col=vec3(0.);float tr=1.;vec3 pos=ro,v=rd;bool hole=false;
 float b2=dot(q,q);
 if(b2<170.){
  float tb=-dot(ro,rd),cc=dot(ro,ro)-169.;pos=ro+rd*max(0.,tb-sqrt(max(0.,tb*tb-cc)));
  vec3 L=cross(pos,v);float h=dot(L,L);
  float jit=h1(ivec2(p/PX));
  for(int i=0;i<110;i++){
   float r2=dot(pos,pos),r=sqrt(r2);
   if(r<1.02){hole=true;break;}
   if(r>13.2&&dot(pos,v)>0.)break;
   float dt=clamp((r-.9)*.17,.05,.9);dt=min(dt,max(.1,abs(pos.y)*.8+.12));
   if(i==0)dt*=.4+.6*jit;
   vec3 a0=-1.5*h*pos/(r2*r2*r);
   vec3 np=pos+v*dt+.5*a0*dt*dt;
   float n2=dot(np,np);vec3 a1=-1.5*h*np/(n2*n2*sqrt(n2));
   v+=.5*(a0+a1)*dt;
   if(np.y*pos.y<0.){float k=pos.y/(pos.y-np.y);vec3 hp=mix(pos,np,k);float rr=length(hp.xz);
    if(rr>RI&&rr<RO){vec3 e=disk(hp,normalize(v),rr);col+=e*tr;tr*=1.-sat(max(e.r,max(e.g,e.b))*.55)*.8;}}
   // thin hot gas above and below the disk
   float rr=length(np.xz);
   if(rr>2.&&rr<9.){float gl=exp(-abs(np.y)*(3.2-rr*.16))*ss(2.,3.4,rr)*ss(9.,4.,rr);col+=tr*mix(P1,P2,sat(rr/7.-.25))*gl*dt*.055*seg(.35,.9);}
   pos=np;
  }
 }
 // the photon ring itself is thinner than a character: light that circled at 1.5 radii
 {float b=sqrt(b2);col+=tr*mix(P1,P0,.6)*exp(-sq((b-2.63)/.055))*(1.1-.5*q.x/2.6)*seg(.24,.4)*1.1*(1.+3.*(1.-seg(.3,.8)));}
 if(!hole){
  vec3 d=vec3(v.x,v.y*ci+v.z*si,-v.y*si+v.z*ci);
  vec2 pl=q/D*g+(b2<170.?d.xy/max(.15,abs(d.z))-q/D:-q*length(vec3(q,D))/(3.*b2*D))*g;
  vec2 sk=pl*s*1.7+vec2(T*1.2,0.);if(d.z<0.)sk+=999.;
  vec3 st=stars(sk,26.,.25+.5*A,.25)*1.1;
  float mw=fb(vec3(sk/s*1.5,3.),4);float bd=exp(-sq((sk.y/s+sk.x/s*.35+.1)*1.6));
  st+=P3*max(0.,mw*1.4+.25)*bd*.16;
  col+=st*tr*seg(0.,.07);
 }
 if(E<1.){float dl=length(p-c)/s,r=(.006+.02*ss(0.,.14,E))*(1.-ss(.15,.22,E))+.0015;
  col+=mix(P1,P0,ss(0.,.16,E))*(5.*exp(-sq(dl/r))+.05*r/(dl*dl+.004))*(1.-ss(.2,.27,E))*ss(0.,.03,E);
  col+=P0*exp(-sq((E-.225)*38.))*exp(-dl*5.)*2.2;
  float x=sat((E-.21)/.5);col+=mix(P0,P1,x)*exp(-sq((dl-1.3*(1.-sq(1.-x)))/(.006+.05*x)))*1.9*sq(1.-x)*step(.21,E);}
 return vec4(col,0.);
}`,
};

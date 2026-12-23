// Tide. A sea with real swell: each ray is walked over the waves until it meets one, then it
// carries the sky, the moon's broken path and the foam on the crest.
export default {
  threshold: 0.8,
  glow: 1.0,
  body: 0.5,
  frag: `
float am;
float wave(vec2 q,int o){float h=0.,a=.36,f=.75;float an=.35;vec2 w=q;
 for(int i=0;i<o;i++){vec2 d=vec2(sin(an),cos(an));float ph=dot(w,d)*f+T*sqrt(f)*1.15;float s=.5+.5*sin(ph);
  h+=a*(pw(s,2.2)-.35);w-=d*a*f*.35*cos(ph)*.55;f*=1.72;a*=.52;an+=1.9+.7*float(i);}
 return h*am;}
vec3 moonAt;float MR;
vec3 skyc(vec2 u){ // u: page px; the sky above the horizon
 float y=sat(1.-u.y/(R.y*.47));vec3 c=mix(P2*.95+P1*.1,P3,pw(y,.55));
 float d=length(u-moonAt.xy)/MR;
 float cl=fb(vec3(u.x/R.y*1.5-T*.012,u.y/R.y*7.,T*.012),5);float cv=ss(.0,.5,cl)*(1.-y*.35);
 c+=P1*(.3/(1.+d*d*.32))*.8;
 if(d<1.){vec2 m=(u-moonAt.xy)/MR;float z=sqrt(1.-d*d);float ma=.5+.5*fb(vec3(m*1.5+4.,2.),4);
  c+=P0*(.75+1.5*ss(.35,.7,ma))*moonAt.z;}
 c=mix(c,P2*.5+P1*(.16+.95/(1.+d*d*.16)),cv*.62);
 return c;}
vec4 scene(vec2 p){
 am=(.35+1.15*A)*(1.+.9*(1.-eo(.1,.85)));float s=R.y;MR=s*(.045+.085*K);moonAt=vec3(FX,mix(R.y*.47+MR*1.3,R.y*.21,eo(.3,.97)),seg(.3,.55)); // the tide comes in, then the moon climbs out of it
 float hz=R.y*mix(1.06,.47,eo(0.,.5));
 vec3 c;
 if(p.y<hz){c=skyc(vec2(p.x,p.y*(R.y*.47)/hz));float d=length(p-moonAt.xy)/MR;
  if(d>1.1)c+=stars(p,30.,.25+.3*A,.35)*.8*ss(1.,3.,d)*ss(0.,.25,1.-p.y/hz);}
 else{
  vec3 ro=vec3(0.,2.5,0.),rd=normalize(vec3((p.x-FX)/s*1.0,-(p.y-hz)/s*1.0-.0008,1.));
  float t=max(0.,(ro.y-1.1*am*.7)/-rd.y),pt=t;float far=(ro.y+.6)/-rd.y;float dt=(far-t)/26.;float hh=0.;bool hit=false;
  if(t<60.){for(int i=0;i<26;i++){vec3 q=ro+rd*t;hh=wave(q.xz,4);if(q.y<hh){hit=true;break;}pt=t;t+=dt;}
   for(int i=0;i<4;i++){float m=(pt+t)*.5;vec3 q=ro+rd*m;if(q.y<wave(q.xz,4))t=m;else pt=m;}}
  else t=ro.y/-rd.y;
  vec3 q=ro+rd*t;float e=max(.02,t*.0035);
  int oc=t>40.?5:7;
  float h=wave(q.xz,oc),hx=wave(q.xz+vec2(e,0.),oc),hzz=wave(q.xz+vec2(0.,e),oc);
  float fl=1./(1.+t*t*.0006);
  vec2 gr=vec2(h-hx,h-hzz)/e*fl;
  gr+=.09*vec2(n3(vec3(q.xz*3.1,T*.9)),n3(vec3(q.xz*3.1+9.,T*.9)))*fl;
  vec3 n=normalize(vec3(gr.x,1.,gr.y));
  vec3 r=reflect(rd,n);r.y=abs(r.y);
  float fr=.03+.97*pw(1.-max(0.,dot(n,-rd)),4.);
  vec2 su=vec2(FX+r.x/max(.2,r.z)*s,R.y*.47-r.y/max(.2,r.z)*s);
  float yy=sat(r.y*1.6);vec3 rs=mix(P2*.95+P1*.3,P3,pw(yy,.6));
  vec3 md=normalize(vec3(0.,(R.y*.47-moonAt.y)/s,1.));float rm=max(0.,dot(r,md));
  float gl=pw(rm,mix(60.,34.,sat(1.-t/30.)));float br=pw(rm,9.);
  c=mix(P3*.8+P2*.8*sat(.35+h/am),rs*1.3,fr);
  c+=P1*sq(sat(h/am*1.1+.1))*.42+P1*br*.34*moonAt.z*(.4+K);
  c+=P0*gl*2.*(.45+.55*sat(.5+h/am))*moonAt.z*(.5+K);
  // foam: on the crests, torn by noise, thicker close in
  float cr=ss(.34,.78,h/am);float fo=cr*ss(.02,.5,fb(vec3(q.xz*vec2(2.4,3.6),T*.25),4)+.12)*ss(22.,4.,t);
  c+=mix(P1,P0,.6)*fo*(.55+br*1.3);
  c=mix(c,P2*.95+P1*.12,ss(20.,240.,t)*.6);
  for(int i=0;i<6;i++)if(PR[i].z>=0.&&PR[i].z<5.){vec3 pd=normalize(vec3((PR[i].x-FX)/s,-max(4.,PR[i].y-hz)/s,1.));vec3 pq=ro+pd*(ro.y/-pd.y);
   float dd=length(q.xz-pq.xz)-PR[i].z*2.2;c+=P0*exp(-dd*dd*12.)*exp(-PR[i].z*.9)*1.1;}
  c+=P0*.8*exp(-(p.y-hz)/(PX*2.5))*(1.-seg(.2,.5));
 }
 return vec4(c,0.);
}`,
};

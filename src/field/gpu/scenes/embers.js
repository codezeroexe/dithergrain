// Embers. A bed of coals with fire standing on it; sparks ride the heat and cool as they climb.
export default {
  threshold: 0.7,
  glow: 1.0,
  body: 0.65,
  frag: `
vec3 sparks(vec2 p,float g,float sp,float sd,float wind){vec3 s=vec3(0.);
 // each lane of the grid rises at its own speed
 for(int i=-1;i<=1;i++){float lx=floor(p.x/g)+float(i);float r=h1(int(lx),int(sd));
  float v=sp*(.7+.8*r);float y=p.y+T*v;float ly=floor(y/(g*3.4));
  for(int j=0;j<=1;j++){ivec2 id=ivec2(lx,ly+float(j)+sd*100.);float q=h1(id);if(q>.25+.65*A)continue;
   float cy=(ly+float(j)+.5*h1(id+7))*g*3.4-T*v;float hh=sat((R.y-cy)/R.y); // how high it has climbed
   float cool=1.-hh/(.45+.75*h1(id+3));if(cool<=0.)continue;
   float x=(lx+.5)*g+g*.9*n3(vec3(hh*4.5+q*50.,sd,T*.22))+wind*hh*hh*R.y*.22+g*.3*sin(T*(2.+q*3.)+q*40.)*hh;
   vec2 d=p-vec2(x,cy);d.y*=.5;float w=PX*(.45+.5*q*cool);
   s+=heat(sat(cool*.95+.12))*exp(-dot(d,d)/(2.*w*w))*(.8+3.4*cool)*(.7+.3*n3(vec3(q*99.,T*7.,1.)));}}
 return s;}
vec4 scene(vec2 p){
 float u=(p.x-R.x*.5)/R.y,up=1.-p.y/R.y;
 // one spark falls in, the bed catches where it lands, and fire runs out both ways
 float u0=(FX-R.x*.5)/R.y,run=(E-.17)*3.6-abs(u-u0)*1.15;float sp=E<1.?ss(0.,1.,run):1.;
 float wind=n3(vec3(T*.12,2.,2.))*.8;
 float bank=.035+.045*(.5+.5*n3(vec3(u*2.3,1.,7.)))+.028*n3(vec3(u*7.,1.,3.));
 vec3 c=vec3(0.);
 // fire: noise carried upward, torn into tongues, thinner the higher it gets
 float hg=(up-bank*.6);
 float wx=u+wind*hg*hg*.8;
 float tall=(.12+.75*K)*(.55+.75*ss(-.5,.6,n3(vec3(u*1.7,T*.13,4.)))+.4*n3(vec3(u*4.5,T*.5,8.)));
 for(int i=0;i<6;i++)if(PR[i].z>=0.)tall+=.3*exp(-sq((p.x-PR[i].x)/R.y*7.))*exp(-PR[i].z*1.1)*sat(PR[i].z*6.);
 if(E<1.)tall+=.5*exp(-sq((run-.75)*1.7))*(1.-ss(.75,1.,E));
 float y=hg/max(.05,tall);
 if(y<1.8){
  vec2 f=vec2(wx*8.5,hg*3.6-T*1.25);
  vec2 wq=vec2(n3(vec3(f*.9,T*.3)),n3(vec3(f*.9+5.,T*.3)));
  float n=.5+.5*fb(vec3(f.x+wq.x*.8,f.y+wq.y*.5,T*.38),4)*1.3;
  n=n*.8+.2*(1.-abs(n3(vec3(f.x*2.1+wq.x,f.y*1.6,T*.6))));float t=n*1.5-y*.85-.13;t*=sp;
  float core=sat(t*1.35);
  c+=heat(sat(core*.98))*core*(.8+1.5*core*core)*ss(-.02,.05,hg);
 }
 // smoke, lit from below
 float sm=ss(.0,.6,fb(vec3(wx*2.4,up*2.-T*.16,T*.05),4)+.12);
 c+=P3*sm*exp(-max(0.,up-.2)*2.6)*.34*(.3+K)*sp*ss(.0,.3,up);
 c+=P2*exp(-up*5.5)*.32*sp;
 // coals: cracked lumps, their heat breathing
 if(up<bank){
  vec2 g=vec2(u*17.,up*30.);vec2 b=floor(g),f=g-b;float d1=9.,d2=9.;ivec2 id;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=ivec2(b)+ivec2(i,j);vec2 o=vec2(i,j)+h2(q)*.85-f;float d=dot(o,o);if(d<d1){d2=d1;d1=d;id=q;}else d2=min(d2,d);}
  float cr=sqrt(d2)-sqrt(d1),dp=(bank-up)/bank;
  float br=.5+.5*n3(vec3(vec2(id)*.37,T*.33));float ht=(.35+.65*br)*(.45+.65*dp);
  c=mix(c*.3,vec3(0.),sat(dp*3.));
  c+=heat(sat(ht*(1.15-cr*1.5)+.16))*(exp(-cr*8.)*2.4+.34*ht*(.6+.4*n3(vec3(g*3.,1.))))*sp;
 }
 float so=seg(.35,.8);
 c+=(sparks(p,34.,95.,1.,wind)+sparks(p,58.,150.,2.,wind)*1.3+sparks(p,100.,230.,3.,wind)*1.5)*so;
 for(int i=0;i<6;i++)if(PR[i].z>=0.&&PR[i].z<2.6)for(int j=0;j<14;j++){float a=PR[i].z,r=h1(j,int(PR[i].w*999.)),r2=h1(j+40,int(PR[i].w*999.));
  vec2 o=PR[i].xy+vec2(cos(r*6.28),sin(r*6.28)*.8)*(30.+130.*r2)*(1.-exp(-a*1.8))+vec2(wind*30.*a,-46.*a*a*(.4+r2));
  vec2 d=p-o;float k=1.-a/(1.2+1.4*r2);if(k>0.)c+=heat(sat(k+.15))*exp(-dot(d,d)/(PX*PX*.7))*4.*k;}
 if(E<1.){vec2 a=vec2(FX,R.y*(1.-bank));
  float k=sat(E/.17);if(k<1.){vec2 e=vec2(FX+R.y*.05*sin(k*5.)*(1.-k),mix(-R.y*.05,a.y,k*k)),d=p-e;d.y=d.y<0.?d.y*.16:d.y;c+=P0*exp(-dot(d,d)/(PX*PX*1.6))*4.+P1*exp(-dot(p-e,p-e)/(R.y*R.y*.0016))*.5;}
  float a2=(E-.17)*3.;c+=mix(P1,P0,.5)*exp(-length((p-a)/R.y)*7.)*2.*exp(-sq(a2*5.))*step(0.,a2);
  if(a2>0.&&a2<2.4)for(int j=0;j<26;j++){float r=h1(j,5),r2=h1(j+40,5),an=-PI*(.12+.76*r);vec2 o=vec2(FX,R.y*.93)+vec2(cos(an),sin(an))*R.y*(.12+.5*r2)*(1.-exp(-a2*2.4))+vec2(0.,R.y*.09*a2*a2);
   vec2 d=p-o;float q=1.-a2/(.9+1.4*h1(j+80,5));if(q>0.)c+=heat(sat(q+.2))*exp(-dot(d,d)/(PX*PX*.8))*4.5*q;}}
 return vec4(c,0.);
}`,
};

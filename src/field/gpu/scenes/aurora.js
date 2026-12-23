// Aurora. Four sheets of light, one behind the other, folding like cloth: green at the hem, violet
// where they thin out. Snow on the far range takes their colour and a lake mirrors all of it.
export default {
  threshold: 0.6,
  glow: 0.8,
  body: 0.55,
  frag: `
// a front of light crosses the sky: the hem first, then the rays shoot up out of it
float front(float x,float f){return E*3.3-.22*f-(x*(SIDE<0.?-1.:1.)+1.2)*.58;}
float ridge(float x,float f,float sd){float u=x*f;return .5+.5*n3(vec3(u,sd,1.))+.35*(1.-abs(n3(vec3(u*2.3,sd,5.))))+.12*n3(vec3(u*6.,sd,9.))+.05*n3(vec3(u*17.,sd,2.));}
// one sheet at a time, far to near. Where the drapery folds back on itself we look along it and it
// brightens; the rays lean together toward a point high overhead
vec3 curtain(vec2 q,float jit){vec3 s=vec3(0.);
 for(int c=0;c<4;c++){float f=float(c),z=1.+.5*(3.-f)*.6;
  float hem=.12+.075*f+.018*f*f;float hx=q.x*z;
  hem+=(.05+.035*f)*n3(vec3(hx*.9+f*9.,T*.03,f))+.022*n3(vec3(hx*3.1-T*.05,T*.07,f+5.));
  float up=q.y-hem;if(up<-.07)continue;
  float x=(q.x-.12*SIDE)/(1.+max(0.,up)*.55)*z;
  float w1=n3(vec3(x*1.25+f*13.,T*.045,f+2.)),w2=n3(vec3(x*4.2+f*5.-T*.06,T*.11,f+8.));
  float X=x+.34*w1+.075*w2;
  float e=.02,dX=e+.34*(n3(vec3((x+e)*1.25+f*13.,T*.045,f+2.))-w1)+.075*(n3(vec3((x+e)*4.2+f*5.-T*.06,T*.11,f+8.))-w2);
  float fold=1./(.34+abs(dX/e));
  float ray=.5+.5*n3(vec3(X*30.,T*.32,f*3.)),r2=.5+.5*n3(vec3(X*85.,T*.7,f*3.+1.));
  float len=(.13+.36*K)*(.45+1.*ray)*(.8+.14*f);
  float br=ss(-.55,.55,n3(vec3(x*.8+f*21.,T*.05,4.)))*fold;
  for(int k=0;k<6;k++)if(PR[k].z>=0.)br+=1.6*exp(-sq((q.x-(PR[k].x-R.x*.5)/R.y-(PR[k].w-.5)*PR[k].z*.5)*4.))*exp(-PR[k].z*.7);
  if(E<1.){float a=front(q.x+.06*w1,f);len*=.05+.95*(1.-sq(1.-sat((a-.12)/.8)));br*=ss(0.,.16,a)*(1.+2.6*exp(-sq((a-.22)*4.5)));}
  float u=max(0.,up)/len;float v=up<0.?exp(-up*up*5200.):exp(-u*1.55)*(1.+.9*exp(-up*42.));
  float I=br*v*(.5+1.5*ray*ray+.5*r2*r2*exp(-u));
  vec3 col=mix(P0,P1,sat(u*1.1));col=mix(col,P2,ss(.55,2.1,u));col=mix(col,mix(P2,vec3(1.,.5,.75),.4),.55*ss(.004,-.02,up));
  s+=col*I*(.5+.22*f);
 }
 return s*(.4+1.5*A)*1.25;}
vec3 sky(vec2 q,float jit,vec2 px){
 vec3 c=P3*(.22+.5*exp(-q.y*3.5));
 c+=stars(px+vec2(T*.8,0.),24.,.42,.4)*ss(.02,.3,q.y)*.9*seg(0.,.1);
 return c+curtain(q,jit);
}
vec4 scene(vec2 p){
 float hy=R.y*.735;vec2 q=vec2(p.x-R.x*.5,hy-p.y)/R.y;float jit=h1(ivec2(p/PX));
 float mx=(p.x-R.x*.5)/R.y;
 float m1=.05+.12*ridge(mx,1.5,2.)*(.6+.4*ss(-.4,.8,mx*SIDE)),m2=.012+.055*ridge(mx+4.,2.6,7.),tr=.004+.03*sq(.5+.5*n3(vec3(mx*42.,1.,4.)))+.018*(.5+.5*n3(vec3(mx*5.,3.,4.)));
 bool lake=q.y<0.;vec2 u=q;
 if(lake){float d=-q.y;float wv=n3(vec3(mx*5.,d*90./(1.+d*5.),T*.9))+.5*n3(vec3(mx*14.,d*190./(1.+d*6.),T*1.4));
  u=vec2(q.x+wv*.012*(1.+d*7.),d*1.08+wv*.022*(d*4.+.25));u.y=abs(u.y);}
 vec3 c;float on=E<1.?.22*seg(0.,.06)+.78*ss(0.,1.,front(q.x,1.)):1.;
 if(u.y<m1||u.y<m2||u.y<tr){
  if(u.y<tr)c=vec3(.004,.006,.006);
  else if(u.y<m2)c=P3*.3;
  else{ // snow on the far range, lit by the sky's own colour
   float e=.004,sl=(ridge(mx+e,1.5,2.)-ridge(mx-e,1.5,2.))*.12/(2.*e);
   float up=u.y/m1;float sn=ss(.42,.8,up+.25*n3(vec3(mx*30.,u.y*70.,2.)));
   float li=.35+.65*sat(.5-sl*SIDE*.9+.4*n3(vec3(mx*24.+u.y*20.,u.y*40.,5.)));
   c=(P3*1.6+P1*.2)*li*(.2+1.1*sn);}
  c*=on;
 }else c=sky(u,jit,vec2(p.x+(u.x-q.x)*R.y,hy-u.y*R.y));
 if(lake){float d=-q.y;c=c*(.62-.55*d)*vec3(.85,.95,1.05)+P3*.04;
  float mist=exp(-d*60.);c+=(P3*.5+P1*.05)*mist*on*.5;}
 return vec4(c,0.);
}`,
};

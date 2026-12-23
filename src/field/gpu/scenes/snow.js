// Snow. Seven depths of flakes over a moonlit wood, and one lamp that lights the fall around it.
export default {
  threshold: 0.8,
  glow: 1.1,
  body: 0.4,
  frag: `
float bank(float x,float i){return (E<1.?.1+.9*eo(.05,.85):1.)*(.055+.05*i+.03*n3(vec3(x*(1.1+i*.7),i*7.,2.))+.012*n3(vec3(x*(3.5+i),i*3.,8.)));}
// a row of firs: distance to the nearest edge, positive inside
float firs(vec2 q,float g,float sd,float base){float b=-1.;float c=floor(q.x/g);
 for(int i=-1;i<=1;i++){float id=c+float(i);float r=h1(int(id),int(sd)),r2=h1(int(id)+77,int(sd));if(r>.8)continue;
  float x=q.x-(id+.5+.5*(r2-.5))*g,ht=g*(1.5+1.5*r2)*max(.004,bk(.05+.35*r2,.45+.35*r2));float y=(q.y-base)/ht;if(y<-.1||y>1.)continue;
  float t=fract(y*6.5),w=(1.-y)*g*.34*(1.-.42*t)+.0;w*=.86+.3*n3(vec3(q*70.,sd));
  if(y<.05)w=g*.03;b=max(b,(w-abs(x))/g);}
 return b;}
vec4 scene(vec2 p){
 float s=R.y;vec2 q=vec2(p.x/s,1.-p.y/s);float on=fk(.4);
 float lx=(FX+SIDE*.09*R.x)/s;vec2 lamp=vec2(lx,bank(lx,1.)+.335);
 vec2 tl=q-lamp;float ld=length(tl);float lk=K*1.5*on*(.97+.03*n3(vec3(T*3.,1.,1.)));
 
 float halo=lk*(.13/(ld*ld*30.+.3));
 vec3 c=P3*(.55+3.4*exp(-q.y*2.6))+P2*exp(-max(0.,q.y-.12)*5.)*.1;
 c+=P2*.07*ss(-.1,.6,fb(vec3(q.x*1.6-T*.01,q.y*3.,T*.01),4));
 float h2_=bank(q.x,2.2);float f1=firs(q,.055,3.,h2_-.012);
 if(f1>0.)c=P3*1.15+P2*.13*sat(1.-f1*10.);
 if(q.y<h2_){c=P2*(.3+.12*n3(vec3(q.x*6.,q.y*40.,1.)))+P2*.26*exp(-(h2_-q.y)*70.);}
 float f2=firs(q+vec2(.3,0.),.13,9.,bank(q.x,1.)-.012);
 vec2 toL=normalize(lamp-q);
 if(f2>0.){float sn=sat(1.-f2*13.);c=P3*.4+(P2*.55+P1*halo*1.6)*sn*(.4+.8*ss(.4,.9,.5+.5*n3(vec3(q*vec2(45.,80.),2.))));}
 float b1=bank(q.x,1.);
 // the ground, lit by the lamp, with its own soft hollows
 for(int k=0;k<2;k++){float b=k==0?b1:bank(q.x+3.,0.)+.004;if(q.y<b){float d=b-q.y;
  float n=n3(vec3(q.x*9.,q.y*46.,3.+float(k)))*.5+.35*n3(vec3(q.x*31.,q.y*120.,7.));
  vec2 g=vec2(q.x-lx,(b1-q.y-.055)*3.2);float pool=lk*exp(-dot(g,g)*9.)*1.15;
  float cr=exp(-d*90.);
  c=P2*(.46+.2*n+.5*cr)*(k==0?.85:.62)+mix(P1,P0,.35*sat(pool))*pool*(.72+.35*n+.4*cr);
  c+=P0*step(.9965,h1(ivec2(p/PX)))*(.4+pool*2.)*(.5+.5*sin(T*2.+h1(ivec2(p/PX)+5)*60.));}}
 // the lamp post
 float pw=.0032;if(abs(q.x-lx)<pw&&q.y<lamp.y&&q.y>b1-.02)c=mix(vec3(.02),P1*.5,exp(-(lamp.y-q.y)*16.)*lk);
 vec2 hd=q-lamp;if(abs(hd.x)<.017-.25*max(0.,hd.y-.004)&&hd.y>.014&&hd.y<.03)c=P2*.75;
 else if(abs(hd.x)<.0095+hd.y*.15&&abs(hd.y)<.0155)c=mix(P1,P0,.6)*(.25+7.*lk);
 float cone=exp(-sq(abs(tl.x)/(.03+max(0.,-tl.y)*.62))*1.4)*ss(.02,-.04,tl.y);
 c+=P1*halo*.95+P1*cone*lk*.2*exp(tl.y*2.2);
 // flakes: near ones are large, soft and quick
 float gust=n3(vec3(T*.09,3.,1.))*.75+.3*n3(vec3(T*.33,8.,1.));
 for(int l=0;l<7;l++){float f=float(l),z=(f+1.)/7.;float g=mix(17.,120.,z*z);
  float v=mix(20.,120.,z);vec2 m=p+vec2(-(gust*55.*z+T*14.*z),-T*v);m.x+=f*77.;
  vec2 b=floor(m/g);for(int i=-1;i<=1;i++){ivec2 id=ivec2(b)+ivec2(i,0);float r=h1(id+l*991);if(r>.2+.75*A)continue;
   vec2 o=h2(id+l*37);vec2 d=m-(vec2(id)+vec2(o.x,.2+.6*o.y))*g;d.x+=sin(T*(.7+o.y)+r*40.)*g*.16;
   float w=PX*mix(.42,1.15,z*z)*(.75+.5*o.y);float a=exp(-dot(d,d)/(2.*w*w));
   float fy=1.-z*.0;if(E<1.&&p.y>R.y*(E*2.2-.6*r))continue;
   vec2 fp=q;float li=lk*(.1/(ld*ld*20.+.06))*(.5+.5*z);
   float beh=(l<2&&(q.y<h2_||f2>0.))?.0:1.;
   c+=a*beh*(mix(P2,P0,.35+.5*z)*(.32+.75*z)+mix(P1,P0,.4)*li*1.4);}}
 for(int i=0;i<6;i++)if(PR[i].z>=0.&&PR[i].z<3.5)for(int j=0;j<16;j++){float a=PR[i].z,r=h1(j,int(PR[i].w*999.)),r3=h1(j+40,int(PR[i].w*999.));
  vec2 o=PR[i].xy+vec2(cos(r*6.28),sin(r*6.28))*(24.+90.*r3)*(1.-exp(-a*2.2))+vec2(gust*20.*a+6.*sin(a*3.+r*9.),(18.+30.*r3)*a);
  vec2 d=p-o;c+=P0*exp(-dot(d,d)/(PX*PX*(.5+r3)))*1.2*sat(3.5-a);}
 return vec4(c,0.);
}`,
};

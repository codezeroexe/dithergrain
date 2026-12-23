// Night. The Milky Way with its dust lanes over layered hills, turning slowly about the pole.
export default {
  threshold: 0.75,
  glow: 0.8,
  body: 0.4,
  frag: `
float hill(float x,float f,float sd){return .5+.5*n3(vec3(x*f,sd,1.))+.22*n3(vec3(x*f*3.1,sd,4.))+.07*n3(vec3(x*f*9.,sd,6.));}
vec4 scene(vec2 p){
 float s=R.y;vec2 q=(p-vec2(R.x*.5,R.y*.5))/s;
 float up=1.-p.y/R.y;vec3 c=vec3(0.);
 // the sky's own frame, turning
 vec2 pole=vec2(-R.x*.35,-R.y*.5);float sp=1.-eo(0.,.9);vec2 w=rot(-T*.0035-1.5*sp)*(p-pole)+pole; // the night winds past, then slows to now
 if(E<.9)TRL=vec2(pole.y-w.y,w.x-pole.x)*.2*pw(sp,.667);vec2 g=(w-vec2(R.x*.5,R.y*.5))/s;
 float bx=dot(g,normalize(vec2(.62,-.78))),by=dot(g,normalize(vec2(.78,.62)))+.06*SIDE-.05;
 float on=E<1.?ss(0.,1.,(E-.12)*4.-(bx+.9)*.95):1.;
 by+=.05*n3(vec3(bx*2.2,1.,2.));
 float core=exp(-sq((bx+.15)*1.05));
 float wd=.15+.09*core;float band=exp(-by*by/(wd*wd));
 float cl=.5+.5*fb(vec3(bx*6.5,by*10.,4.),5)*1.5;
 float la=fb(vec3(bx*4.4+3.,by*13.,9.),5);float lane=ss(-.02,.24,la+.24*exp(-by*by/(wd*wd*.09))-.09);
 float dust=band*(.25+1.25*cl*cl)*(1.-.88*lane*exp(-by*by/(wd*wd*.5)));
 float nearP=ss(.75,0.,length(q-vec2(0.)))*1.;
 vec3 mw=mix(P1,P0,sat(core*1.2*band+.1))*dust*(.42+1.05*core);
 mw+=P2*band*ss(.0,.6,fb(vec3(bx*7.,by*9.,21.),4))*.4;
 c+=P3*(.5+1.3*pw(1.-up,2.5))+mw/(1.+.75*max(mw.r,mw.b))*K*1.75*on;
 // three depths of stars, thicker inside the band
 float ign=ss(0.,.12,E*6.-length(q)*.9);
 c+=(stars(w,13.,(.2+.45*A)*(.35+.9*band*(1.-lane*.7)),0.)*.5+stars(w+300.,30.,.3+.5*A,.35)+stars(w+800.,95.,.35+.4*A,.45)*2.3)*ign;
 TRL=vec2(0.);
 // meteors: one now and then, and one for every press
 for(int i=0;i<8;i++){vec2 a;float t,r;
  if(i<6){if(PR[i].z<0.)continue;a=PR[i].xy;t=PR[i].z;r=PR[i].w;}
  else{float per=i==6?9.:15.5,n=floor(T/per);r=h1(int(n),i);t=T-n*per-r*3.;if(t<0.||E<1.)continue;a=vec2(h1(int(n),i+9)*.8+.1,h1(int(n),i+19)*.35+.03)*R;}
  float life=.8+.5*r;if(t>life*2.)continue;
  float an=a.x<R.x*.5?.35+.4*r:PI-.35-.4*r;vec2 d=vec2(cos(an),sin(an));
  float hd=min(t,life)*(620.+300.*r);vec2 e=p-a;float al=dot(e,d),ac=abs(dot(e,vec2(-d.y,d.x)));
  float x=(hd-al)/(170.+90.*r);if(x<0.||x>1.||al<0.)continue;
  float k=t<life?sin(PI*pw(t/life,.7)):.25*(1.-(t-life)/life);
  c+=mix(vec3(1.,.97,.9),mix(P1,vec3(.5,1.,.75),.4),sqrt(x))*exp(-ac*ac/(PX*PX*(.35+.5*(1.-x))))*pw(1.-x,1.8)*3.2*k;
 }
 // hills, each nearer one darker; a glow behind the last town
 float mx=p.x/s;float gl=exp(-sq((p.x-FX)/(R.x*.33)));
 c+=(P0*.45+P2*.22)*gl*exp(-max(0.,up-.1)*11.)*.62*seg(.3,.85);
 for(int i=0;i<3;i++){float fi=float(i);float h=(.165-.052*fi)+(.07-.012*fi)*(hill(mx+fi*5.,1.7+fi*1.3,fi*3.)-.5);
  if(i==2)h+=.016*pw(.5+.5*n3(vec3(mx*75.,3.,3.)),1.6);
  h-=.34*(1.-bk(.04+.1*(2.-fi),.5+.1*(2.-fi)));
  float d=h-up;if(d>0.){vec3 hc=(P3*(2.3-.8*fi)+P0*.09*gl*(2.-fi))*(.6+.35*n3(vec3(mx*20.,up*46.,fi)));
   c=hc+(P3*3.+P0*.3*gl)*exp(-d*120.)*(1.-.3*fi);
   if(i==1&&up<h-.012){vec2 b=floor(p/(PX*2.));float r=h1(ivec2(b));float cl2=exp(-sq((p.x-FX)/(R.x*.07)));if(r<.05*cl2&&(E>=1.||E>.55+.4*h1(ivec2(b)+3)))c+=vec3(1.6,1.,.45)*(.55+.45*n3(vec3(b*.7,T*.8)));}
  }}
 return vec4(c,0.);
}`,
};

// Your image: a picture of your own, in characters, and in slow motion. The view moves over it, its
// light parts slide in front of the dark ones, it ripples, and light drifts across.
export default {
  threshold: 0.95,
  glow: 0.7,
  spread: 0.7,
  body: 0.4,
  edge: 0.2,
  image: true,
  frag: `
uniform sampler2D PIC;
uniform vec4 FIT;             // page px to picture: scale, then offset
uniform vec4 LV;              // darkest, lightest, light side up (-1: inverted), drawn in its own colours
uniform float LOD;            // how much smaller than its pixels the picture is drawn
uniform float CAM;            // 1: it fills the page, so there is room to move across it
float h3(int a,int b,int c){return h1(ivec2(a+c*157,b-c*113));}
vec3 at(vec2 p,float lod){vec2 u=p*FIT.xy+FIT.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0.);
 vec4 c=textureLod(PIC,u,lod);vec3 v=clamp((c.rgb-LV.x)/(LV.y-LV.x),0.,1.);return (LV.z<0.?1.-v:v)*c.a;}
vec4 scene(vec2 p){
 float m=K*2.,row=C*.5;vec2 mid=R*.5,q=p;
 // a slow camera: in and out a little, and across
 q=mid+(p-mid)/(1.+CAM*m*(.055+.02*sin(T*.13)))+CAM*m*R*vec2(.007*sin(T*.17),.007*cos(T*.21));
 // depth: light parts stand in front of dark ones, and slide against them as the view sways
 float d=dot(at(q,LOD+4.5),vec3(.3,.59,.11))-.45;
 q+=d*m*C*vec2(1.5*sin(T*.42),.7*cos(T*.33));
 // and all of it moves like something under water, or in a light wind
 vec2 w=q/(C*13.);
 q+=m*C*.55*vec2(n3(vec3(w,T*.22)),n3(vec3(w+7.3,T*.22)));
 q+=m*C*.16*vec2(sin(p.y*.035+T*.9),sin(p.x*.028-T*.7));
 // a click sends a ring through it
 for(int i=0;i<6;i++){float a=PR[i].z;if(a<0.||a>2.2)continue;vec2 v=p-PR[i].xy;float l=length(v)+.01,x=(l-a*300.)/34.;
  q-=v/l*C*2.4*exp(-x*x)*(1.-a/2.2);}
 // entrance: a few big blocks, sliding in bands, settle into the finest cells
 float lod=LOD,in0=E<1.?1.-ss(.15,.92,E):0.;
 float part=0.;
 if(in0>0.){int bt=int(floor(E*40.));
  float shift=0.;int b1=int(floor(p.y/(row*10.))),b2=int(floor(p.y/row));
  if(h3(b1,bt/2,2)<.2+.45*in0)shift+=(h3(b1,bt/2,4)-.5)*R.x*.22*in0;
  if(h3(b2,bt,6)<.19*in0)shift+=(h3(b2,bt,8)-.5)*R.x*.1*in0;
  q.x+=shift;part=row*4.*in0+abs(shift)*.12;}
 if(E<1.){float z=exp2(floor((1.-sat(E/.72))*6.));if(z>1.){vec2 b=vec2(row*z);q=(floor(q/b)+.5)*b;lod+=log2(z);}}
 vec3 c;
 if(part>.01){vec2 o=vec2(part,0.);c=vec3(at(q+o,lod).r,at(q,lod).g,at(q-o,lod).b);}
 else c=at(q,lod);
 // local contrast, so that fine detail survives in characters
 vec3 soft=at(q,lod+3.);c=max(vec3(0.),c+(c-soft)*.7);
 float l=dot(c,vec3(.3,.59,.11));
 float gain=.35+2.1*A;
 vec3 o;
 if(LV.w>.5)o=mix(vec3(l),c,1.25)*pw(l,.55);
 else o=heat(sat(l*1.05))*pw(l,.35)+P0*pw(l,4.)*.5;
 o=max(o,0.)*gain;
 // cloud shadow and sun drift over it
 o*=1.+.5*m*n3(vec3(p/R.y*2.2-vec2(T*.1,T*.03),T*.07));
 if(E<1.)o*=step(h1(ivec2(floor(p/(row*8.)))),E*3.2)*(1.+1.2*in0*step(.93,h3(int(floor(p.y/row)),int(floor(E*40.)),31)));
 return vec4(o,0.);
}`,
};

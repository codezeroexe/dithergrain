import { MAP, MID, distances } from '../../tide-mark.js';

// Ripple. The Nihilum mark, and its own outline repeated round it without end; line and gap are
// equal and travel outward. A line is round: its crest is dense, its sides thin out into dots.
export default {
  threshold: 0.95,
  glow: 0.45,
  body: 0.3,
  edge: 3,
  map: { ...MAP, make: distances },
  frag: `
uniform sampler2D DM; // distances on a grid
float U; // px to a unit
float away(vec2 p){
 vec2 u=((p-vec2(FX,R.y*.5))/U+vec2(${MID}.)-vec2(${MAP.x}.,${MAP.y}.))*${MAP.fine}.,c=clamp(u,vec2(0.),vec2(${MAP.w - 1}.,${MAP.h - 1}.)-.001),f=fract(c);ivec2 i=ivec2(c);
 float a=mix(texelFetch(DM,i,0).r,texelFetch(DM,i+ivec2(1,0),0).r,f.x),b=mix(texelFetch(DM,i+ivec2(0,1),0).r,texelFetch(DM,i+ivec2(1),0).r,f.x);
 return (mix(a,b,f.y)+length(u-c)/${MAP.fine}.)*U;}
// P0 the lines, P1 the ground, P2 the mark
vec4 scene(vec2 p){
 U=max(R.x,R.y)/420.*(.4+K*2.4);
 float W=max(14.*U*exp2(1.-2.*A),C*2.2),d=away(p); // W: from line to line
 for(int i=0;i<6;i++)if(PR[i].z>=0.){ // a press sends one swell through the lines
  float a=PR[i].z,x=(length(p-PR[i].xy)-a*260.)/90.;d+=W*.55*exp(-x*x-a*.9)*min(1.,a*6.);}
 float w=.25,cut=0.;
 if(E<1.){ // the mark opens from its middle, then the lines leave it one after another
  float a=1.-min(1.,E/.35);cut=a*a*a*30.*U;
  float far=length(max(vec2(FX,R.y*.5),R-vec2(FX,R.y*.5))),t=ss(.12,1.,E)*(far+W*4.);w*=sat((t-d)/(W*3.));}
 float u=d/W-(T*.25-.25),x=abs(fract(u)-.5);
 float grain=1.+.45*n3(vec3(p/150.,T*.12));
 // across a line, from its crest (0) to its side (1); the ground between them the same way
 float c=x/max(w,1e-3),line=w>.004?ss(-PX,PX,(w-x)*W):0.;
 float g=(.5-x)/.25;
 vec3 col=P0*line*mix(2.6,.16,pw(min(c,1.),1.4))+P1*(1.-line)*mix(1.7,.12,pw(min(g,1.),1.4));
 float m=ss(PX,-PX,d+(d<0.?cut:0.));
 float deep=sat(-d/(U*12.));
 col=mix(col,P2*(.3+2.*deep),m);
 return vec4(col*grain,0.);
}`,
};

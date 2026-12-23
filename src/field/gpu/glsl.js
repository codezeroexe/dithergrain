// Shared by every scene: what the engine tells a shader, and the noise, stars and shapes they use.
// A scene is one function, `vec4 scene(vec2 p)`: p is a place on the page in css pixels (y down),
// the answer is light (rgb, free to run past 1) and, for scenes that choose their own characters,
// a character code in a.
export const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
uniform vec2 R;          // page size, css px
uniform float T,E,A,K,FX,SIDE,C,PX; // time, entrance 0..1, amount, own control, focus x, text side, cell, sample size
uniform vec3 P0,P1,P2,P3; // the palette
uniform vec4 PR[6];      // presses: x, y, age in seconds (<0: none), a random number
uniform vec3 M;          // pointer x, y, strength
uniform sampler3D NT;
#define sat(x) clamp(x,0.,1.)
const float PI=3.14159265;
// GLSL leaves pow of a negative and a falling smoothstep undefined, and GPUs differ: these do not
float sq(float x){return x*x;}
float pw(float a,float b){return pow(max(a,0.),b);}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
uint uh(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v.x^v.y;}
float h1(ivec2 v){return float(uh(uvec2(v))>>8u)/16777216.;}
float h1(int a,int b){return h1(ivec2(a,b));}
float h1(float a){return h1(ivec2(floatBitsToInt(a),77));}
vec2 h2(ivec2 v){uint a=uh(uvec2(v));uint b=uh(uvec2(a,v.x));return vec2(float(a>>8u),float(b>>8u))/16777216.;}
// value noise, one texture read: about -1..1
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(NT,(i+f+.5)/64.,0.).r*2.-1.;}
float fb(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*n3(p);p=p*2.03+vec3(11.3,5.7,3.1);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float seg(float a,float b){return ss(a,b,E);}
// entrance curves, all 1 once E is 1: ease out, ease out past the mark and back, and a lamp that catches
float eo(float a,float b){float x=1.-sat((E-a)/(b-a));return 1.-x*x*x;}
float bk(float a,float b){float x=sat((E-a)/(b-a))-1.;return 1.+2.5*x*x*x+1.5*x*x;}
float fk(float a){float x=(E-a)*20.;return x<0.?0.:x<.7?.9:x<1.6?.08:x<2.2?.75:x<3.?.15:mix(.15,1.,ss(3.,6.,x));}
vec2 TRL=vec2(0.); // while a star moves fast it leaves this trail, px
// blackbody-like ramp through the palette: 0 dark, P2, P1, P0 at 1
vec3 heat(float t){return t<.33?P2*(t/.33):t<.66?mix(P2,P1,(t-.33)/.33):mix(P1,P0,sat((t-.66)/.34));}
// stars on a grid of g px; m: size (0..1) of the brightest, returns light
vec3 stars(vec2 q,float g,float dens,float tw){vec2 b=floor(q/g);vec3 s=vec3(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 c=ivec2(b)+ivec2(i,j);float r=h1(c);if(r>dens)continue;
  vec2 o=h2(c+91);float m=pw(h1(c+37),5.);vec2 d=q-(vec2(c)+o)*g;if(TRL.x!=0.||TRL.y!=0.){vec2 t=TRL*min(1.,g*.9/length(TRL));d-=t*clamp(dot(d,t)/dot(t,t),0.,1.);}float w=PX*(.42+.35*m);
  float f=exp(-dot(d,d)/(2.*w*w))*(.3+2.3*m);
  if(m>.45){vec2 ad=abs(d);f+=m*.55*(exp(-ad.y/(PX*.35))*exp(-ad.x/(PX*2.6))+exp(-ad.x/(PX*.35))*exp(-ad.y/(PX*2.6)));}
  if(tw>0.)f*=1.+tw*n3(vec3(r*900.,T*(1.+2.*o.x),o.y*50.));
  float k=h1(c+53);s+=f*mix(vec3(.72,.84,1.2),vec3(1.2,.92,.7),k*k);}
 return s;}
float bayer(ivec2 p){int x=p.x&7,y=p.y&7,v=0;x^=y;v=((x&1)<<5)|((y&1)<<4)|((x&2)<<2)|((y&2)<<1)|((x&4)>>1)|((y&4)>>2);return (float(v)+.5)/64.;}
`;

// Runs the scene, then does what every background does: light under the pointer and on the rings of
// a click, and room for the parts of the page.
export const RINGS = 12;
export const MAIN = `
uniform vec4 RG[${RINGS}];uniform float RN,CL,PLAIN;uniform sampler2D MK;out vec4 o;
void main(){vec2 p=gl_FragCoord.xy*PX;o=scene(p);if(!(o.r+o.g+o.b<1e6))o=vec4(0.);
 float up=0.;
 if(M.z>.01){vec2 d=p-M.xy;float f=1.-dot(d,d)/19600.;if(f>0.)up=f*f*M.z*.55;}
 for(int i=0;i<int(RN);i++){float d=abs(length(p-RG[i].xy)-RG[i].z);up+=max(0.,1.-d/24.)*RG[i].w;}
 if(up>0.)o.rgb=o.rgb*(1.+up*2.2)+up*.16*(1.-sat(max(o.r,max(o.g,o.b))*8.));
 if(PLAIN>.5){ivec2 c=ivec2(p/CL);vec2 k=texelFetch(MK,c,0).rg;
  if(o.a>127.){c=c/2*2;for(int i=0;i<4;i++)k.r=min(k.r,texelFetch(MK,c+ivec2(i&1,i>>1),0).r);}
  o.rgb=o.rgb*(1.+.6*k.g)+.12*k.g*k.g;if(k.r<.5)o=vec4(0.);}
 o.rgb=clamp(o.rgb,0.,60.);o.a/=255.;
#ifdef PACK
 o.rgb=sqrt(o.rgb/16.);
#endif
}`;

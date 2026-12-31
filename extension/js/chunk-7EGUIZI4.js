import{A as mA,B as gA,D as L,E as uA,a as Z,g as U,h as $,i as vA,l as dA,o as T,p as _,q as AA,u as xA,y as j,z as pA}from"./chunk-PZU76HOE.js";import{c as hA,e as O}from"./chunk-7FR6NQLK.js";var wA=`#version 300 es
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
`;var yA=`
uniform vec4 RG[12];uniform float RN,CL,PLAIN;uniform sampler2D MK;out vec4 o;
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
}`;var PA="AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA6O//PwAAYP////8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/r///z/073z+//+fEwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGL///v9D/v////////w/AAAAAAAAAAAAAACAAwAAAAAAgAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP8BwP83/v//////////AAAAAAAAAAAAAAByAHAAAAAAAPgDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIj/7/c/B/D/////////ZwAAAAAAj/0/AAAAAAAAAAAAAADcPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwA+D/+NwD//////////w8AAAAAAP4PAAAAAAAAAAAAAAAAgD8LAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgA/48/Hy/x/+//////////8DAAAAAAAd5wAAAAAAAAAAAAAAAADAHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAHAoAHuP8B8P//////////TQAAAAAA4MMHAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAHAACAAfx/APj//////////z8AAAAAAMAAAAAAAAAAAAABAAAAAAH/AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAB8ODigHPUBYADAr/////////8BAAAAAAAAAAAAAAAAAID8AQAAAADg//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAwPDjQxzjgT8AAADg////////DwAAAAAAAAAAAAAAAAD4AwAAAAD/////AwAAAPp7AAAAAAAAAAAAAAAAAAAAAACADwCA5/9/AAAAgP///////wsAAAAAAAAAAAAAAAAAPwAAAAD4/////wAAAACwBDwAAAAAAAAAAAAAAAAAAID/AQAAAAAAAAAAAID///////8GAAAAAAAAAAAAAAAAwAcAAAAA+P///48BAAAAgAEAAAAAAAAAAAAAAAAAAACA/w8ABz9/PO4DAAAA/v////+PBwAAAAAAAAAAAAAAAOABABAY+P/////4/4E/AAAPAAAAAAAAAAAAAAAAAAAAwH++ycM+E94/AAAAAP///////wEAAAAAAAAAAAAAAAB4AAB8BPn//////////wAAAQAAAAAAAAAAAAAAAAAAAOCf/78HPgLf/z8AAAD+/////38AAAAAAAAAAAAAAAAAfgAAfITn/////////38AgH8eAAAAAAD4//////////////////////////////////////////////////////////////////////////////////9/AAAA8H8AAAAAAACe/x8AH/7//z8AALz/////zwEAAAAAAAAAqQYAAACAAkB//L//////////////////BwAAAAAAAP7//x8AQE4A/v//gB8A3Pz/AAAY//////8AAAAAAAAAyP8DAAAAADCAf/7//////////////////weAGAAAAAD/////h/f/f8D/fnA8gA/1/wEAgP////8PAAAAAAAAAP3//wEAYADAH37+////////////////////f/h//P////////////////////////////////////////////8AAADAP/5nEAADQgAAAAAAAAAAAAAAAAAAAAAAAMD///////////////////////////////////////////8fAAAAAH4cAAAAAAMAAAAAAAAAAAAAAAAAAAAAAACA////////////////////////////////////////////DwAAIAB4DgAAAMABAAAAAAAAAAAAAAAAAAAAAAAAAOH//////////////////////////////////////////wcAAAADbAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAALg//////////////////////////////////////////8DAAcA/gEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAB/j/////////////////7wP+/yEAwP8/AAAA/x8AAAAA/n/4/zH+////////////////////HwAAAAAAAAAIAAIA+P///////////////+cPDP8HAID/PwAAAP4HAAAAgP8//P/H////////////////////////////////PwAgAPj////////////////QEAS8BwCA/z8AAAB4AAAAAND/D////////////////////////////////////z8AAMD///////////////8/AAQA+AgAAP8fAAAAAAAAAAD8/8P///////////////////////////////////9/AADg////////////////DwBA3oADAAD8DwAAAAAAQAAA///B//////////////////////////////////7/AwAA8P///////////////wcAAPwDCAAA/A8AAAAAAAAAgP//gP//////////////////////////////f3D+fwAAAKD//x7///////////8DAAD+HwAAAMgHAAAAAAAAAID//8H//////////////////////////////z8Q/w8AAADM/39/+P//////////AQAA/B8AAAAABwAAAAAAAAAA/v8DBvz///////////////////////////8PwBcAAAAAAPwfAwD8/////////wEAAP4fGAAAAAAAAAAAAAAAgP//A/z///////////////////////////8OH/AAAAAAAACkPgAAsP////////8HAAD/f34AAAAAAAAAAAAAAAAf/wD+//////////////////////////8DAAB4AAAAAAAAAE8AAMD9////////DwAA/L9/AAAAAAAAAAAAQAMAAP+A+P//////////////////////////AAAAPgAAAAAAAIBxAACA/P///////x8AAPj//wAAAAAAAAAAACAfAEB+hPn/////////////////////////PwAAgH8AAAAAAABgAAAAAPf/////////AwD4//8AAAAAAAAAAAAADwBw/MD//////////////////////////x8AAMD/AAAAAAAANAAAAADU/////////w8A+P//AwAAAAAAAAAAgB4AMA/A//////////////////////////8HAADgPwAAAAAAABsAAAAAzP//////////A/7//wcAAAAAAAAAAGA+AHABwP//////////////////////////AQAA4D8AAAAAAAAAAAAAAID//////////4f///8/AAAAAAAAAADweAAggPP//////////////////////////wcAAOAPAAAAAAAEAAAAAACI/v////////8H////dwAAAAAAAAAAfPAA8O/////////////////////////////vAADABwAAAAAAAAAAAAAAEP//////////H/////8BAAAAAAAAAHj8AP///////////////////////////////w0AwAMAAAAAAAAAAAAAAAD8/////////w//////AQAAAAAAAAB8/MP///////////////////////////////8NAMABAAAAEAAAAAAAAAAA9P////////8f/////wAAAAAAAAAADPzh////////////////////////////////DQCAAQAAAAAAAAAAAAAAAPj//////////////48BAAAAAAAAAAD8+f///////////////////////////////wwAAAAAAAAAAAAAAAAAAAD8/////////////6fHAAAAAAAAAAAABfz///////////////////////////////8cACAAAAAAAAAAAAAAAAAAMP////////////9gwAAAAAAAAAAAACD/////////////////////////////////HAAAAAAAAAAAAAAAAAAAAMD+//////////8/H+AHAAAAAAAAAADA/////////////////////////////////wQAAAAAAAAAAAAAAAAAAACA/P//////////3w/wDwAAAAAAAAAA/P///////////////////////////////38EAAAAAAAAAAAAAAAAAAAAgP////////////8PABwAAAAAAAAAAOD///////////////////////////////8/BAAAAAAAAAAAAAAAAAAAAAD////////////7HwIQAAAAAAAAAADg////////j/9/8P//////////////////HwwAAAAAAAAAAAAAAAAAAAAA/////////////x8EAAAAAAAAAAAAwP//////B8P/H/j//////////////////w8AIAAAAAAAAAAAAAAAAAAAAP/////////////HAQAAAAAAAAAAAMD///n//8P7/wf2//////////////////8HAggAAAAAAAAAAAAAAAAAAAD/////////////OAAAAAAAAAAAAADA///h//8Bwf8D/v//////////////////AwQAAAAAAAAAAAAAAAAAAACA////////////HwwAAAAAAAAAAAAAwP/P4///AQD/B////////////////////wE+AAAAAAAAAAAAAAAAAAAAgP///////////w8AAAAAAAAAAAAA+P8fgQ///wAA/g/+/////////////////3cAfgAAAAAAAAAAAAAAAAAAAID///////////8HAAAAAAAAAAAAAPj/DzAP/H8AAPgP+P////////////////8DgA0AAAAAAAAAAAAAAAAAAACA////////////HwAAAAAAAAAAAAD4/w8QfvD/wAP4H+D/////////////////AYABAAAAAAAAAAAAAAAAAAAAgP///////////wAAAAAAAAAAAAAA8P8DAPDw/+8f/D/A/////////////////wAAAAAAAAAAAAAAAAAAAAAAAID//////////38AAAAAAAAAAAAAAPj/ATDg8hL+////+P//////////////z38AgAMAAAAAAAAAAAAAAAAAAAAA//////////9/AAAAAAAAAAAAAAD4/xAwwPDh////P/D//////////////2McAIADAAAAAAAAAAAAAAAAAAAAAP//////////NwAAAAAAAAAAAAAA+P8AEIDA4f///z/g/////////////38APACAAwAAAAAAAAAAAAAAAAAAAAD+/////////xMAAAAAAAAAAAAAAPh/AAAAAOP///8/4P////////////9/AHwAwAEAAAAAAAAAAAAAAAAAAAAA/P////////8HAAAAAAAAAAAAAAD4fwAAPICB////P+D//////////////wnwAOABAAAAAAAAAAAAAAAAAAAAAPj/////////DwAAAAAAAAAAAAAAgB8A9jAAAf/////w//////////////8f4AD0AAAAAAAAAAAAAAAAAAAAAAD4/////////w8AAAAAAAAAAAAAAIAA/n8AAIDE+P//////////////////D/Ag/AAAAAAAAAAAAAAAAAAAAAAA8P////////8LAAAAAAAAAAAAAACAwf//AAAAAPj//////////////////wPwoP8AAAAAAAAAAAAAAAAAAAAAAPD/////////BwAAAAAAAAAAAAAAgP//fwAAAMD4//////////////////8DMPA7AAAAAAAAAAAAAAAAAAAAAACA/////////wEAAAAAAAAAAAAAAMD//z8AAAAA+P//////////////////BwBcAwAAAAAAAAAAAAAAAAAAAAAAgP7//////38AAAAAAAAAAAAAAADw////AAAAAPz//////////////////w8ANgAAAAAAAAAAAAAAAAAAAAAAAAD+//////8/AAAAAAAAAAAAAAAA+P///w/AAQD8//////////////////8PAAQAAAAAAAAAAAAAAAAAAAAAAAAA/P//////HwAAAAAAAAAAAAAAAPj///8/8AcA/v//////////////////HwAGAAAAAAAAAAAAAAAAAAAAAAAAAJz//////w8AAAAAAAAAAAAAAAD8////f+B/GP7//////////////////x8AAgAAAAAAAAAAAAAAAAAAAAAAAACY//////8PAAAAAAAAAAAAAAAA/P/////z//////////////////////8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAGP////uBDgAAAAAAAAAAAAAAAPz///////////+f////////////////PwAAAAAAAAAAAAAAAAAAAAAAAAAAACD///8BABwAAAAAAAAAAAAAAAD+////////v/3/D////////////////x8AAAAAAAAAAAAAAAAAAAAAAAAAAABA/v9/AAAcAAAAAAAAAAAAAAAA/////////////x/+//////////////8fAAAAAAAAAAAAAAAAAAAAAAAAAAAA0Pj/PwAAPAAAAAAAAAAAAABA4P///////////P8f/P//////////////DwAAAAAAAAAAAAAAAAAAAAAAAAAAAMDx/z8AADgAAAAAAAAAAAAAAOD///////////j/f/D+/////////////wcAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4/8fAAAwAAAAAAAAAAAAAADw///////////x/38A/v////////////8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOL/PwAAMAAAAAAAAAAAAAAA+P//////////8f9/gfz/////////////AwAAAAAAAAAAAAAAAAAAAAAAAAAAAADG/x8AAAAAAAAAAAAAAAAAAPj//////////+P//8EAgP///////////xEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAhP8fAAAAAgAAAAAAAAAAAAD8///////////D///hAQD///////////8YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAj/HwAAAAAAAAAAAAAAAAAA/v//////////h////w8A/v////////8/GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/h8AAD4AAAAAAAAAAAAAAP7//////////4f///8PAPT/////////HQgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPwfAADhAQAAAAAAAAAAAAD///////////8P////HwD8////+////wEAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAD8PwAMAAcAAAAAAAAAAAAA////////////H////w8A+P//D/j//zEAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAA/D+ADwAOAAAAAAAAAAAAAP///////////x////8HAAD//w/4//8QAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAPx/gA8APAEAAAAAAAAAAAD+//////////8f/v//AwCA//8H4P9/IAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAD4f4AHEAAeAAAAAAAAAAAA/v//////////H/z//wMAAP//AeD/PxgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4P/RBwBAfgAAAAAAAAAAAP7//////////z/4//8BAAD//wDA/z8YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID//wcADgQAAAAAAAAAAAD+//////////9/+P//AAAA/38AwP9/AAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8DAAAAAAAAAAAAAAAA/v//////////f/D/fwAAAP8fAMD//wAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/AwAAAAAAAAAAAAAAAP7////////////g/wcAAAD/HwDA/f8BADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADA+OsAAAAAAAAAAAAAAAD/////////////4P8DAAAA/gMAAPj/AwAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/AwAAAAAAAAAAAEAA/////////////+H/AAAAAP4DAAD4/wcAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADg/wMAAAAAAAAAAAAAAP/////////////nPwAAAAD8AwAA+P8HABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP8BAAAAAAAAAAAAAAD/////////////zw8AAAAA/AMAAPD/BwCQAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4AQAAAAAAAAAAAAAA/////////////98AAAAAAPwDAAAw/w8AEAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AEABAAAAAAAAAAAAP////////////8/AAAAAAD4AwAAMPwHALACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOABAAMAAAAAAAAAAAD4////////////H4ABAAAA+AEAADD4BwAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAeB/AAAAAAAAAAAA+P///////////z/4AQAAAPADAAAQ8AMA4AIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAPg+3cBAAAAAAAAAPD//////////////wAAAADwAQAAEOAAAAICAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH8Pv/AQAAAAAAAADg//////////////8AAAAA4AQAABBgAADBBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAbvv//wEAAAAAAAAA4P//////////////AAAAAGAEAAAwIACAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADD+//8PAAAAAAAAAMD/////////////fwAAAAAADAAAcAAAAMAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAg/v//HwAAAAAAAADA/////////////38AAAAAAAwAAGAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPz//z8AAAAAAAAAAP////////////8/AAAAAAAMAADAAQBAIAsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8//9/AgAAAAAAAAD8/4H/////////PwAAAAAABAAAgAMAYBAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P///x8AAAAAAAAA+HcA/////////x8AAAAAAAAAgIEHAPADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPz///8/AAAAAAAAADAAAO////////8PAAAAAAAAAACPBwD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8////fwAAAAAAAAAAAADA////////BwAAAAAAAAAAjgcAfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P///38AAAAAAAAAAAAAwP///////wMAAAAAAAAAADwHAH4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//////AAAAAAAAAAAAAMD///////8BAAAAAAAAAAB4DoD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//////wEAAAAAAAAAAADA////////AAAAAAAAAAAA8A3I/wAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA//////8BAAAAAAAAAAAAwP//////fwAAAAAAAAAAAOQX+P8xYgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//////AAAAAAAAAAAAAOL//////x8AAAAAAAAAAADgA/h/hAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAMD/////fwcAAAAAAAAAAADg//////8fAAAAAAAAAAAAwA/4fwQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADg//////8/AAAAAAAAAAAA4P//////DwAAAAAAAAAAAJAP8H9kAHgCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4P///////AEAAAAAAAAAAOD//////wcAAAAAAAAAAACAX/AfHAJwHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKD///////8FAAAAAAAAAADA//////8DAAAAAAAAAAAAAD/gPx4AYPwAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAADA/////////wAAAAAAAAAAgP//////AQAAAAAAAAAAAAB/gB822OP+BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4P////////8BAAAAAAAAAAD//////wEAAAAAAAAAAAAAfAAINACg/z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/////////AwAAAAAAAAAA/v////8AAAAAAAAAAAAAAHgAACQAAPx/AAMAAAAAAAAAAAAAAAAAAAAAAAAAAADg/////////z8AAAAAAAAAAP7/////AQAAAAAAAAAAAABwAAAkAADwf4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4P////////8/AAAAAAAAAAD8////fwAAAAAAAAAAAAAAAAEAAACA4P9zEAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD/////////PwAAAAAAAAAA/P////8AAAAAAAAAAAAAAMBjAAAAAOD/AyAAAAAAAAAAAAAAAAAAAAAAAAAAAACA/////////z8AAAAAAAAAAPz/////AAAAAAAAAAAAAACA/wAAAADA/wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP////////8/AAAAAAAAAAD4/////wAAAAAAAAAAAAAAAOAHAAAA0A8HgAQAAAAAAAAAAAAAAAAAAAAAAAAAAAD/////////PwAAAAAAAAAA+P////8AAAAAAAAAAAAAAAAA4D0MAAAPBwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/////////x8AAAAAAAAAAPj/////AAAAAAAAAAAAAAAAAAAGAwAAAE4ACAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7///////8fAAAAAAAAAAD4/////wEAAAAAAAAAAAAAAAAAiAEAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+////////BwAAAAAAAAAA8P////8DAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P///////wcAAAAAAAAAAPD/////IwAAAAAAAAAAAAAAAAAAAAYABAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj///////8DAAAAAAAAAAD4/////wMAAAAAAAAAAAAAAAAAAAD8BQwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4////////AQAAAAAAAAAA/P////8DQAAAAAAAAAAAAAAAAAAA/gMOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P///////wEAAAAAAAAAAPz/////A3AAAAAAAAAAAAAAAAAAAP4BDgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD///////8BAAAAAAAAAAD8/////wNwAAAAAAAAAAAAAAAAADj/AT4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADg////////AQAAAAAAAAAA/v////8D+AAAAAAAAAAAAAAAAAD8/wF+AAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAwP///////wEAAAAAAAAAAP7/////Af4AAAAAAAAAAAAAAAAA/v8DfgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD///////8AAAAAAAAAAAD+/////4B/AID///////////////////////////8CAAAAAAAAAAAAAAAAAAAAAAAA/P//////AAAAAAAAAAAA/v///z+APwAAAAAAAAAAAAAAAED//z//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj//////wAAAAAAAAAAAP7///8fgD8AAAAAAAAAAAAAAADA/////wAAAAAAMAABAAAAAAAAAAAAAAAAAAAAAADw/////38AAAAAAAAAAAD+////D4A/AAAAAAAAAAAAAAAA4P////8AAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAA8P//////AAAAAAAAAAAA/P///wOAPwAAAAAAAAAAAAAAAOD/////AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/////fwAAAAAAAAAAAPj///8BgB8AAAAAAAAAAAAAAAD+/////wcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw/////z8AAAAAAAAAAAD4////A4AfAAAAAAAAAAAAAADA//////8PAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P////8/AAAAAAAAAAAA8P///wPAHwAAAAAAAAAAAAAA8P//////DwAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD/////HwAAAAAAAAAAAPD///8DwA8AAAAAAAAAAAAAAPj//////x8AABAAAAAAAAAAAAAAAAAAAAAAAAAAAADw/////w8AAAAAAAAAAADg////B8APAAAAAAAAAAAAAAD8//////8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8P////8AAAAAAAAAAAAA4P///wPADwAAAAAAAAAAAAAA/P//////fwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD///8fAAAAAAAAAAAAAOD///8DwAcAAAAAAAAAAAAAAP7///////8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw////DwAAAAAAAAAAAADg////AYAHAAAAAAAAAAAAAAD8////////AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+P///wcAAAAAAAAAAAAA4P//fwAAAAAAAAAAAAAAAAAA/v///////wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPD///8HAAAAAAAAAAAAAOD//38AAAAAAAAAAAAAAAAAAPz///////8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4////BwAAAAAAAAAAAADA//9/AAAAAAAAAAAAAAAAAAD8////////AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+P///wcAAAAAAAAAAAAAwP//PwAAAAAAAAAAAAAAAAAA/P///////wMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPj///8HAAAAAAAAAAAAAID//z8AAAAAAAAAAAAAAAAAAPj///////8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8////AQAAAAAAAAAAAAAA//8fAAAAAAAAAAAAAAAAAAD4////////AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+P///wEAAAAAAAAAAAAAAP//DwAAAAAAAAAAAAAAAAAA+P///////wMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPz//38AAAAAAAAAAAAAAAD+/wcAAAAAAAAAAAAAAAAAAPD///////8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8//+/AAAAAAAAAAAAAAAA/v8HAAAAAAAAAAAAAAAAAADw////////AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P//PwAAAAAAAAAAAAAAAPz/AQAAAAAAAAAAAAAAAAAA4P8/4P///wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPz//x8AAAAAAAAAAAAAAAD8/wAAAAAAAAAAAAAAAAAAAPD/A4D///8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8//8fAAAAAAAAAAAAAAAA/H8AAAAAAAAAAAAAAAAAAADw/wAA9/9/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/P//DwAAAAAAAAAAAAAAAPgAAAAAAAAAAAAAAAAAAAAA8AMAAPP/fwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP7/PwMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAADo/z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+/38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4P8/AAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAA//9/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAID/PwAAAIACAAAAAAAAAAAAAAAAAAAAAAAAAP//fwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACA/x8AAAAAAQAAAAAAAAAAAAAAAAAAAAAAAID//38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgP8fAAAAACIAAAAAAAAAAAAAAAAAAAAAAACA//8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADcAQAAAAA/AAAAAAAAAAAAAAAAAAAAAAAAAP9/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAAAAAACA/38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAAAAAAgP8nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAYAAACgAgAAAAAAAAAAAAAAAAAAAAAAAAD/DwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAHAAAA8AAAAAAAAAAAAAAAAAAAAAAAAAAA/z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAwAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAQP8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAEAAAA8AAAAAAAAAAAAAAAAAAAAAAAAAAD/BwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHwAAAAAAAAAAAAAAAAAAAAAAAABA/gcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAcAAAAAAAAAAAAAAAAAAAAAAAAAAP8BAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAHAAAAAAAAAAAAAAAAAAAAAAAAAOD/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAwAAAAAAAAAAAAAAAAAAAAAAAADw/wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8DAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGD/AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADw/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMA/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgHwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4D8ANAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADcAwAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgDgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABYAAAAAAAAAAAAAAAAAAAAAAAAAAD/AQAAAAAAAJD/4AcADP4PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADADwAAAAAAAAAAAAAAAAAAAAAAAABg/wcAAAAA/f/////n8v///z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAA/////wUA+P//////////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAmAAAAAAAAAAAAAAAAAAAAAAAA+P////8HAP///////////////38IAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOvgAAAAAAAAAAAAAAAAAAAACAA/7/////B8D//////////////////wEAAAAAAAAAAAAAAAAAAAAAAAAAAAAwvH8AAAAAAAAAAAAAAAAAQAAAgP///////wH///////////////////8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAYHj/AgAAAAAAAAAAAACAf/7HBv7///////+D////////////////////3x8AAAAAAAAAAAAAAAAAAAAAAAAAAIB+/wEAAAAAAAAAgOZf////////////////wf//////////////////////AQAAAAAAAAAAAAAAAAAAwE8AAABAeP4DAAAAAAAAAAD///////////////////D//////////////////////wMAAAAAAAAAAAAAAAAAACAAQAIAAAD/AwAAAAAAAADg/////////////////3/+//////////////////////8DAAAAAAAAAAAAABgAAAAA/P9/8CD//wAAAAAAAAAA/v////////////////////////////////////////87AgAAAAAAAAAAAADADmIAAP////////8BAAAAAAAABPz/////////////////////////////////////////BwAAAAAAAAAAAMB///+/BwD+//////+/AAAAAAAAAMD/////////////////////////////////////////fwAAAAAAAAAAALH/////////////////HwAAAAAAAAD8//////////////////////////////////////////8AAAAAAAAAAHD+////////////////PwAAAAAAAAD///////////////////////////////////////////9/AAAAAAAAAAAU/v//////////////BwAAAAAAAAD4////////////////////////////////////////////fwAAAAAAAID/8/////////////////8AAAAAAACA//////////////////////////////////////////////8hAAAAAAAA8P////////////////8DAAEAAP4D4P//////////////////////////////////////////////DwAAAADAB+D///////////////8PADwAAAD/A6D/////////////////////////////////////////////HwAAAAAAADgA4P///////////////wcABgaA/wcAGMD//////////////////////////////////////////wcAAAAAAAAAAPz///////////////8fAPwH+A8AAPz///////////////////////////////////////////8PAAAAAAAAAP7///////////////////8AAAAAwP//////////////////////////////////////////////HwAAAAAAAEDw////////////////////AwAACPj///////////////////////////////////////////////8AAAAAAAAAwP///////////////////38A////////////////////////////////////////////////////DwAAAOA/AP//////////////////////8P///////////////////////////////////////////////////38AAAAAgP///////////////////////////////////////////////////////////////////////////////wcAAP4fAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==";var bA=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`,B=`#version 300 es
precision highp float;precision highp int;
#ifdef PACK
#define UN(c) ((c)*(c)*16.)
#define PK(c) sqrt((c)/16.)
#else
#define UN(c) (c)
#define PK(c) (c)
#endif
out vec4 o;
`,DA=`${B}
uniform sampler2D S;uniform vec2 N;uniform float BODY,EDGE,CODE,SS;
float bay(ivec2 p){int x=p.x&3,y=p.y&3;x^=y;return (float(((x&1)<<3)|((y&1)<<2)|(x&2)|((y&2)>>1))+.5)/16.;}
float L(vec2 c){vec3 l=UN(texture(S,(c+.5)/N).rgb);return 1.-exp(-1.7*max(l.r,max(l.g,l.b)));}
void main(){vec2 c=floor(gl_FragCoord.xy);
 vec3 l=UN(texture(S,(c+.5)/N).rgb);float m=max(l.r,max(l.g,l.b));
 float fill=BODY*smoothstep(.3,2.,m);
 if(CODE>.5){float g=floor(texelFetch(S,ivec2(c*SS),0).a*255.+.5);
  if(g>.5){float big=step(127.5,g);o=vec4((g-128.*big)/255.,fill,big,1.);return;}}
 float t=pow(1.-exp(-1.7*m),.86);
 if(t<.05){o=vec4(0.);return;}
 float gx=L(c+vec2(1.,0.))-L(c-vec2(1.,0.)),gy=L(c+vec2(0.,1.))-L(c-vec2(0.,1.));
 float e=length(vec2(gx,gy));float g;
 if(e>EDGE&&t<.86){float a=atan(gy,gx)/3.14159265*4.;int q=int(floor(a+8.5))&3;g=q==0?10.:q==1?11.:q==2?3.:12.;}
 else g=clamp(floor(t*9.6+(bay(ivec2(c))-.5)*1.1),1.,9.);
 o=vec4(g/255.,fill,0.,1.);}`,EA=`${B}
uniform sampler2D S;uniform vec2 N;uniform float TH;
void main(){vec2 u=gl_FragCoord.xy/N,d=.5/N;vec3 s=vec3(0.);float w=0.;
 for(int i=0;i<4;i++){vec3 c=UN(texture(S,u+d*vec2(i&1,i>>1)*1.-d*.5).rgb);float m=max(c.r,max(c.g,c.b));
  c*=max(0.,m-TH)/(m+1e-4);float k=1./(1.+m*.25);s+=c*k;w+=k;}
 o=vec4(PK(s/w),1.);}`,qA=`${B}
uniform sampler2D S;uniform vec2 N;
void main(){vec2 u=gl_FragCoord.xy/N,d=.5/N;vec3 s=UN(texture(S,u).rgb)*4.;
 s+=UN(texture(S,u+d).rgb)+UN(texture(S,u-d).rgb)+UN(texture(S,u+vec2(d.x,-d.y)).rgb)+UN(texture(S,u-vec2(d.x,-d.y)).rgb);
 o=vec4(PK(s/8.),1.);}`,TA=`${B}
uniform sampler2D S,B;uniform vec2 N,ND;uniform float W;
void main(){vec2 u=gl_FragCoord.xy/N,d=1./ND;vec3 s=vec3(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=UN(texture(S,u+d*vec2(i,j)).rgb)*float((2-abs(i))*(2-abs(j)));
 o=vec4(PK(UN(texture(B,u).rgb)+s/16.*W),1.);}`,tA=`
uniform float MONO,GLOW,LIFT;uniform vec3 TINT;
vec3 grade(vec3 c){if(MONO<.5)return c;float l=dot(c,vec3(.3,.59,.11));l=mix(l,max(c.r,max(c.g,c.b)),.35);
 return MONO<1.5?vec3(l):TINT*l*1.25+vec3(.5)*max(0.,l-1.1);}
// bright light keeps its colour, then burns toward white
vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b))+1e-5;float t=pow(1.-exp(-1.45*m),.74);return mix(c/m,vec3(1.),smoothstep(1.4,7.,m)*.75)*t;}
float nz(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
`,RA=`${B}
uniform sampler2D S,K,B,AF,AC;uniform vec2 RES,N;uniform float FD,CD,TF,TC,CODE;${tA}
const float G=${Z.length}.;
void main(){vec2 p=vec2(gl_FragCoord.x,RES.y-gl_FragCoord.y);vec2 q=p/FD;
 vec4 k=texelFetch(K,ivec2(q),0);vec3 c=vec3(0.);
 vec3 b=grade(UN(texture(B,q/N).rgb))*GLOW;
 if(k.a>.5){float g=floor(k.r*255.+.5),a;
  if(k.b>.5){vec2 l=clamp(fract(p/CD),.5/TC,1.-.5/TC);a=texture(AC,vec2((g+l.x)/G,l.y)).a;}
  else{vec2 l=clamp(fract(q),.5/TF,1.-.5/TF);a=texture(AF,vec2((g+l.x)/G,l.y)).a;}
  vec2 at=CODE>.5?(floor(q)+.5)/N:q/N;
  c=tone(grade(UN(texture(S,at).rgb))*LIFT);
  c*=min(1.,a*1.15)+k.g*(1.-min(1.,a*1.15));}
 b=tone(b);
 c=1.-(1.-c)*(1.-b);
 o=vec4(c+nz(gl_FragCoord.xy)/255.,1.);}`,kA=`${B}
uniform sampler2D S,B;uniform vec2 RES,N;uniform float FD;${tA}
float bayer(ivec2 p){int x=p.x&7,y=p.y&7;x^=y;int v=((x&1)<<5)|((y&1)<<4)|((x&2)<<2)|((y&2)<<1)|((x&4)>>1)|((y&4)>>2);return (float(v)+.5)/64.;}
void main(){vec2 p=vec2(gl_FragCoord.x,RES.y-gl_FragCoord.y);vec2 q=p/FD;ivec2 c=ivec2(q);
 vec3 l=grade(UN(texelFetch(S,c,0).rgb))*LIFT;float v=max(l.r,max(l.g,l.b));v=v*1.03-.03;
 vec2 f=fract(q)*FD;float e=max(1.,floor(FD*.24+.25));
 float on=step(bayer(c),v)*step(f.x,FD-e+.01)*step(f.y,FD-e+.01);
 vec3 ink=MONO>1.5?mix(TINT,vec3(1.),.15):vec3(.96);
 vec3 b=tone(grade(UN(texture(B,q/N).rgb))*GLOW);
 vec3 c3=ink*on;c3=1.-(1.-c3)*(1.-b);o=vec4(c3+nz(gl_FragCoord.xy)/255.,1.);}`,X=64,zA=`${B}
uniform vec4 BOX[${X}];uniform float ON[${X}],COUNT,CL,C;
uint uh(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;return v.x^(v.x>>16u);}
void main(){vec2 c=floor(gl_FragCoord.xy),p=(c+.5)*CL;float h=float(uh(uvec2(c))>>8u)/16777216.,u=C*.5,keep=1.,edge=0.;
 for(int i=0;i<int(COUNT);i++){if(h>=ON[i])continue;vec4 b=BOX[i];vec2 m=(b.xy+b.zw)*.5,s=(b.zw-b.xy)*.5;float r=min(10.,min(s.x,s.y));
  float d=(length(max(abs(p-m)-s+r,0.))-r)/u;if(d<1.5)keep=0.;else if(d<3.7)edge=max(edge,1.-(d-1.5)/2.2);}
 o=vec4(keep,edge*keep,0.,1.);}`,eA=`${B}
uniform sampler2D S;uniform vec2 N;${tA}
void main(){vec2 u=gl_FragCoord.xy/N,d=.25/N;vec3 s=vec3(0.);
 for(int j=0;j<2;j++)for(int i=0;i<2;i++)s+=tone(grade(UN(texture(S,u+d*(vec2(i,j)*2.-1.)).rgb))*LIFT);
 s*=.25;o=vec4(s*(.25+.4*max(s.r,max(s.g,s.b))),1.);}`,oA=`${B}
uniform sampler2D S;uniform vec2 N,STEP;
void main(){vec2 u=gl_FragCoord.xy/N;vec3 c=texture(S,u).rgb*.227;
 c+=(texture(S,u+STEP*1.385).rgb+texture(S,u-STEP*1.385).rgb)*.316;
 c+=(texture(S,u+STEP*3.231).rgb+texture(S,u-STEP*3.231).rgb)*.0702;o=vec4(c,1.);}`,aA=`${B}
uniform sampler2D S;uniform vec2 RES,FULL;uniform vec4 BOX;uniform float RAD,FROST,TINTED,NOISE,ON;
void main(){vec2 p=vec2(gl_FragCoord.x,RES.y-gl_FragCoord.y);
 vec2 c=(BOX.xy+BOX.zw)*.5,h=(BOX.zw-BOX.xy)*.5;float rad=min(RAD,min(h.x,h.y));
 vec2 q=abs(p-c)-h+rad;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;
 float m=clamp(.5-d,0.,1.); // a hard edge, smooth over one pixel only
 m*=ON;
 if(m<=0.)discard;
 vec3 b=texture(S,p/FULL).rgb;
 b*=1.9-1.25*TINTED;
 float l=max(b.r,max(b.g,b.b));b*=1./(1.+l*(1.6+5.*TINTED)); // light under text stays dark enough to read it
 // no blur is clear glass: the characters stay, only darker; they are gone from a third of the way
 float veil=mix(.42+.4*TINTED,1.,smoothstep(0.,.34,FROST));
 vec3 g=b*smoothstep(0.,.34,FROST)+vec3(.018,.019,.022)*(1.+FROST);
 float n=fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453)-.5;g+=n*NOISE*(.03+.17*NOISE);
 o=vec4(g,m*veil);}`,sA=`#version 300 es
in vec3 b;uniform vec2 RES;uniform float FD;out float v;
void main(){vec2 p=(floor(b.xy+.5)+.5)*FD;gl_Position=vec4(p.x/RES.x*2.-1.,1.-p.y/RES.y*2.,0.,1.);gl_PointSize=FD;v=b.z;}`,iA=`${B}
in float v;uniform sampler2D AF;uniform float TF;
void main(){float g=clamp(floor(sqrt(v)*9.6),1.,9.);vec2 l=clamp(gl_PointCoord,.5/TF,1.-.5/TF);
 o=vec4(vec3(sqrt(v)),texture(AF,vec2((g+l.x)/${Z.length}.,l.y)).a);}`;var MA={threshold:.6,glow:.8,body:.55,frag:`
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
}`};var BA=`
float bnc(vec3 n){return .06*sat(-n.y*.5+.5);}
float hitS(vec3 o,vec3 d,vec3 c,float r){vec3 q=o-c;float b=dot(q,d),k=b*b-dot(q,q)+r*r;if(k<0.)return -1.;float t=-b-sqrt(k);return t;}
`,G={mode:"grain",mono:!0,threshold:.75,glow:.45},SA={...G,make(){let m=0,A=0,t=99;return{prep(){m=5.4,A=-5,t=-1},press(){m<1.5&&(A=5.2)},step(o,e,i){t<4&&(o=i.real),t>=0&&(t+=i.real),(m>0||A>0)&&(A-=9.5*o,m+=A*o,m<=0&&(m=0,t<0&&(t=0),A=A<-1?-A*.5:0))},uniforms:()=>({HOP:m,LANDED:t})}},frag:`uniform float HOP,LANDED;${BA}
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
}`},IA={mono:!0,threshold:.8,glow:.9,body:.35,edge:.55,land:!0,frag:`uniform sampler2D LD;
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
}`},LA={...G,glow:.9,threshold:.8,frag:`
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
}`},NA={...G,threshold:.85,glow:.55,make(){let m=0;return{prep(){m=0},step(A,t,o){o.ent>.62&&(m+=A*2.7)},press(){m=Math.PI/2},uniforms:()=>({SW:Math.sin(m)})}},frag:`uniform float SW;${BA}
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
}`},CA={...G,threshold:.8,glow:.8,make:()=>({uniforms(m){let A=(Date.now()-Date.UTC(2e3,0,6,18,14))/864e5%29.530588/29.530588;return{PH:m.opt.phase??A}}}),frag:`uniform float PH;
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
}`},FA={...G,threshold:.9,glow:1,picture(m){return m.picture("lantern",1024,256,(A,t,o)=>{A.fillStyle="#fff";let e=230,i=()=>A.font=`400 ${e}px "Geist Serif", Georgia, serif`;for(i();A.measureText("dithergrain").width>t*.96;)e-=4,i();A.textAlign="center",A.fillText("dithergrain",t/2,o*.7)})},frag:`uniform sampler2D PIC;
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
}`};var HA={threshold:1.1,glow:.35,body:.12,edge:.45,mode:"code",ss:1,lift:1.25,frag:`
float g2(vec2 p,float z){ // smooth gradient noise: the lines need an exact slope
 vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float r[4];
 for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1);float a=h1(ivec2(i+o))*6.2831+z*(.6+h1(ivec2(i+o)+31));r[k]=dot(vec2(cos(a),sin(a)),f-o);}
 return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y);}
float land(vec2 q){float h=0.,a=.7;vec2 o=q;for(int i=0;i<3;i++){h+=a*g2(o,T*.045*(1.+float(i)*.4));o=mat2(1.7,1.1,-1.1,1.7)*o+3.7;a*=.33;}
 return h+.3*(.5-abs(g2(q*.8+9.,T*.03)));}
vec3 hyp(float h){return h<.5?mix(P2,P1,sat((h-.18)/.32)):mix(P1,P0,sat((h-.5)/.35));}
vec4 scene(vec2 p){
 float z=2.2/R.y;vec2 q=p*z+vec2(T*.012,0.)+4.;
 for(int i=0;i<6;i++)if(PR[i].z>=0.){}
 float e=PX*.75*z;
 float h=land(q),hx=(land(q+vec2(e,0.))-land(q-vec2(e,0.)))*.5,hy=(land(q+vec2(0.,e))-land(q-vec2(0.,e)))*.5;
 for(int i=0;i<6;i++)if(PR[i].z>=0.){vec2 d=(p-PR[i].xy)/R.y;float w=.3*exp(-PR[i].z*.35)*sat(PR[i].z*1.5),g=exp(-dot(d,d)*30.)*w;h+=g;hx-=60.*d.x*g*PX*.75/R.y;hy-=60.*d.y*g*PX*.75/R.y;}
 float hn=h*.95+.34-.95*(1.-eo(.05,.95));hn=clamp(hn,E<1.?-2.:0.,1.); // the land rises out of the sea
 float N=8.+A*18.,sl=length(vec2(hx,hy))*N*.95/.75+1e-4;
 float lev=hn*N,k=round(lev),dist=abs(lev-k)/sl; // in samples
 bool major=mod(k,5.)<.5;
 float rd=E*7.-length(p-vec2(FX,R.y*.5))/R.y;float rev=E<1.?ss(0.,.12,rd):1.;
 float pen=E<1.?exp(-sq(rd*9.))+.5*(1.-seg(.4,.95))*ss(.2,.3,hn):0.;
 const float SEA=.235;
 vec3 col=hyp(hn);
 float li=sat(.5-(hx*.8+hy)/e*.42);
 if(hn<SEA){
  float d=min(1.,(SEA-hn)/SEA);float w=n3(vec3(q*vec2(5.,16.),T*.35));
  float sh=exp(-sq((SEA-hn)*N*1.3));
  vec3 c=P3*(.3+.6*ss(.15,.75,w)*(1.-d*.6)+.6*sh);
  if(dist<.5&&k<SEA*N-.5)return vec4(P3*(.55)*rev,3.);
  return vec4(c*rev,w>.35?14.:0.);
 }
 if(dist<(major?.85:.5)){
  float a=atan(hy,hx)/PI*4.;int q4=int(floor(a+8.5))&3;float ch=q4==0?10.:q4==1?11.:q4==2?3.:12.;
  float b=(major?2.6:1.25)*(1.-.35*dist)*(.55+.9*li)*rev+pen*3.;
  return vec4(mix(col,vec3(1.),major?.18:0.)*b,ch);
 }
 float sh=pw(li,2.2)*K*1.1*(.55+.5*hn)+.03;
 return vec4(col*sh*rev,0.);
}`};var OA={threshold:1.05,glow:.6,spread:.75,body:.34,frag:`
float gr3(ivec3 c,vec3 f){float a=h1(ivec2(c.x+c.z*157,c.y-c.z*113))*6.2831853,z=h1(ivec2(c.y+c.z*71,c.x+c.z*191))*2.-1.;float r=sqrt(1.-z*z);return dot(vec3(r*cos(a),r*sin(a),z),f);}
float pn(vec3 p){vec3 b=floor(p),f=p-b,u=f*f*f*(f*(f*6.-15.)+10.);ivec3 c=ivec3(b);
 vec4 l,h;for(int k=0;k<4;k++){ivec3 o=ivec3(k&1,k>>1,0);l[k]=gr3(c+o,f-vec3(o));o.z=1;h[k]=gr3(c+o,f-vec3(o));}
 vec4 m=mix(l,h,u.z);return mix(mix(m.x,m.y,u.x),mix(m.z,m.w,u.x),u.y)*1.8;}
// the near fog in its own bent space
float bankAt(vec2 w){return .5+.5*(pn(vec3(w,T*.063))*.6+pn(vec3(w*2.03+7.,T*.107))*.3);}
vec4 scene(vec2 p){
 float wind=T*.9-9.*(1.-eo(0.,1.));vec2 q=p*vec2(.035,.05)/12.;
 // a slow swell runs through the whole field, and the banks ride it
 float sw=sin(q.x*1.9-T*.32+1.7*n3(vec3(q*.8,T*.03)))*.11+sin(q.x*4.3-T*.51+q.y*2.)*.035;q.y+=sw;
 vec2 b=vec2(pn(vec3(q.x*.7+wind*.05,q.y*.9,T*.05)),pn(vec3(q.x*.7+5.2,q.y*.9+1.3+wind*.02,T*.05)))*.62;
 b+=.22*vec2(n3(vec3(q*1.7+vec2(wind*.09,0.),T*.09)),n3(vec3(q*1.7+vec2(wind*.09+9.,4.),T*.09)));
 vec2 w=q+1.6*b-vec2(wind*.12,0.);
 float th=.585-A*.38;
 float roll=E<1.?.42*(1.-sat(E*3.8+.12-p.x/R.x*1.5+.9*(b.x+b.y)))*(1.-ss(.8,1.,E)):0.; // it comes in on the wind
 float v=bankAt(w)-roll;
 // strands: ridges stretched along the flow, finer and finer, curling with it
 vec2 f=w*vec2(3.2,8.5)+b*2.4;float s1=1.-abs(n3(vec3(f,T*.13))),s2=1.-abs(n3(vec3(f*2.3+3.,T*.2))),s3=.5+.5*n3(vec3(f*5.1+8.,T*.3));
 float str=s1*.5+s2*.33+s3*.17;
 float edge=v+(str-.6)*.16;
 float d=ss(th,th+.3,edge);
 // light from above and a little to the side, losing strength in what it passes through
 vec2 l=vec2(SIDE*.016,-.05);float e1=bankAt(w+l)-roll,e2=bankAt(w+l*3.4)-roll;
 float slope=max(0.,v-e1)*9.+max(0.,v-e2)*1.6;
 float sh=exp(-(max(0.,e1-th)*.8+max(0.,e2-th)*1.5)*mix(.5,3.6,K));
 float lit=sat(slope*(.55+.9*K))*ss(.0,.5,d);
 vec3 c=vec3(0.);
 // far banks, slower and dimmer, seen only through the gaps
 float far=.5+.5*(pn(vec3(q.x*.55-wind*.05+40.,q.y*.75,T*.04))*.62+n3(vec3(q.x*1.5-wind*.11,q.y*2.6+b.x*2.,T*.06+9.))*.26)-roll;
 float df=ss(th+.05,th+.42,far+(s2-.6)*.07);c=(P3*1.1+P2*.25)*df*(.35+.75*df)*(1.-.5*s1*(1.-df));
 // near banks
 vec3 body=mix(P2,P1,sat(sh*1.3-.3)*d*d);
 vec3 n=body*(.2+1.75*sh*d*d)*(.5+1.15*str*str);
 n+=mix(P1,P0,lit)*lit*(1.+2.3*lit)*(.6+.75*str);
 n+=P0*pw(s2,9.)*d*sh*.8; // bright threads where the light gets in
 c=mix(c,n,ss(.0,.55,d));
 // motes ride the same wind, faster in front
 for(int i=0;i<2;i++){float z=.45+.5*float(i),g0=95.;vec2 m=p-vec2(T*(24.+50.*z),6.*sin(T*.7+z*9.));vec2 g=floor(m/g0);vec2 dd=m-(g+.1+.8*h2(ivec2(g)+i*50))*g0;
  c+=P0*exp(-dot(dd,dd)/(PX*PX*.6))*(.3+.5*z)*(1.-d*.7)*seg(.4,1.);}
 return vec4(c,0.);
}`};var _A={threshold:.7,glow:1,body:.65,frag:`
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
}`};var XA={threshold:.55,glow:1.05,spread:1,body:.75,frag:`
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
}`};var UA={threshold:.95,glow:.7,spread:.7,body:.4,edge:.2,image:!0,frag:`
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
}`};var S=14,C=6,ZA=[0,1,2,3,4,5],jA={threshold:.85,glow:.6,body:.6,edge:.5,make(m){let A=[],t=[],o=[],e=new Float32Array(C*S*4),i=new Float32Array(C*4),n=new Float32Array(40),s=new Float32Array(32),r=new Float32Array(C*4),f=(a,y)=>{let l={x:y.W*(.12+T(a,3)*.76),y:y.H*(.15+T(a,5)*.7),a:T(a,9)*6.28,v:20,kind:ZA[a%6],big:.85+T(a,12)*.35,seed:T(a,4)*50,ph:a*2,beat:0,burst:T(a,8)*2,row:a,scare:0,sway:0};return l.trail=Array.from({length:260},(p,P)=>[l.x-Math.cos(l.a)*P*2,l.y-Math.sin(l.a)*P*2]),l},h=a=>{o=Array.from({length:Math.min(10,Math.round(a.W*a.H/19e4)+3)},(y,l)=>{let p=T(l,71)*4,P=T(l,72),v=.02+.13*T(l,73),[b,g]=p<1?[P,v]:p<2?[P,1-v]:p<3?[v,P]:[1-v,P];return{x:b*a.W,y:g*a.H,r:(34+42*T(l,74))*_(Math.min(a.W,a.H)/900,.6,1.3),a:T(l,75)*6.28,vx:0,vy:0,fl:T(l,76)<.42}}),A=Array.from({length:C},(y,l)=>f(l,a))};h(m);let d=(a,y,l,p,P)=>{let v=a.L,b=Math.min(P.W,P.H)*.1,g=Math.sin(p*.21+a.seed)*1.1+Math.sin(p*.37+a.seed*2.3)*.9,c=Math.cos(a.a+g),x=Math.sin(a.a+g),u=a.x+Math.cos(a.a)*v*.8,w=a.y+Math.sin(a.a)*v*.8;c+=3*(Math.max(0,b-u)-Math.max(0,u-P.W+b))/b,x+=3*(Math.max(0,b-w)-Math.max(0,w-P.H+b))/b;let D=a.x+Math.cos(a.a)*v*.45,z=a.y+Math.sin(a.a)*v*.45;for(let k of y)if(k!==a)for(let I=0;I<Math.min(k.trail.length,k.L*.5);I+=10){let H=D-k.trail[I][0],cA=z-k.trail[I][1],K=Math.hypot(H,cA)+.001,J=(v+k.L)*.24;if(K<J){let fA=(J-K)/J;c+=H/K*fA*5,x+=cA/K*fA*5}}if(a.scare-=l,P.pon>.3){let k=a.x-P.px,I=a.y-P.py,H=Math.hypot(k,I)+1;H<130&&(c+=k/H*4,x+=I/H*4,a.scare<=0&&(a.burst=.9,a.scare=2.5))}let R=null,M=900;for(let k of t){let I=Math.hypot(k.x-a.x,k.y-a.y);I<M&&(M=I,R=k)}R&&(c+=(R.x-a.x)/M*5,x+=(R.y-a.y)/M*5,a.burst=Math.max(a.burst,.4),M<v*.09&&(R.t=99));let W=xA(a.a,Math.atan2(x,c)),F=(.32+a.beat*.9+(R?.6:0))*l,N=_(W,-F,F);a.a+=N,a.sway+=(_(-N/Math.max(l,.001)*.5,-.5,.5)-a.sway)*Math.min(1,l*2),a.burst-=l,a.burst<-2.5-3*T(a.seed*9|0,p|0)&&(a.burst=.7+1.1*T(p|0,a.seed|0)),a.beat+=((a.burst>0?1:0)-a.beat)*Math.min(1,l*1.6);let lA=(18+62*a.beat+(R?26:0))*(v/260);a.v+=(lA-a.v)*Math.min(1,l*(lA>a.v?1.6:.5)),a.ph+=l*(2+7.5*a.beat)+Math.abs(N)*1.5,a.row+=l*(1.3+.8*(1-a.beat)),a.x+=Math.cos(a.a)*a.v*l,a.y+=Math.sin(a.a)*a.v*l;let nA=a.trail[0];Math.hypot(nA[0]-a.x,nA[1]-a.y)>2&&(a.trail.unshift([a.x,a.y]),a.trail.length=Math.min(a.trail.length,320))},E=(a,y)=>{let l=a.L/(S-1),p=[[a.x,a.y]],P=0,v=[a.x,a.y];for(let w of a.trail){let D=Math.hypot(w[0]-v[0],w[1]-v[1]);for(;P+D>=l&&p.length<S;){let z=(l-P)/D;v=[v[0]+(w[0]-v[0])*z,v[1]+(w[1]-v[1])*z],p.push(v),D=Math.hypot(w[0]-v[0],w[1]-v[1]),P=0}if(P+=D,v=w,p.length>=S)break}for(;p.length<S;){let w=p[p.length-1],D=p[p.length-2];p.push([2*w[0]-D[0],2*w[1]-D[1]])}let b=1e9,g=1e9,c=-1e9,x=-1e9;for(let w=0;w<S;w++){let D=p[Math.max(0,w-1)],z=p[Math.min(S-1,w+1)],R=Math.hypot(D[0]-z[0],D[1]-z[1])||1,M=w/(S-1),W=a.L*(.006+.1*M*M)*(.4+.6*a.beat)*Math.sin(a.ph-M*4.6)+a.sway*a.L*.16*M*M*M,F=p[w][0]-(D[1]-z[1])/R*W,N=p[w][1]+(D[0]-z[0])/R*W;e.set([F,N,0,0],(y*S+w)*4),b=Math.min(b,F),g=Math.min(g,N),c=Math.max(c,F),x=Math.max(x,N)}let u=a.L*.24;r.set([b-u,g-u,c+u,x+u],y*4),i.set([a.L,a.kind,a.seed,.5+.5*Math.sin(a.row)*(1-.6*a.beat)],y*4)},q=3;return{resize:h,prep(a){t=[],A.forEach((y,l)=>{let p=l*1.05+.4,P=Math.max(a.W,a.H)*.47;y.x=a.W/2+Math.cos(p)*P,y.y=a.H/2+Math.sin(p)*P,y.a=p+Math.PI,y.burst=2,y.trail=Array.from({length:260},(v,b)=>[y.x-Math.cos(y.a)*b*2,y.y-Math.sin(y.a)*b*2])})},press(a,y){for(let l=0;l<4;l++)t.push({x:a+(Math.random()-.5)*60,y:y+(Math.random()-.5)*60,t:0});t=t.slice(-8)},step(a,y,l){let p=(l.ent-.07)*1.9,P=Math.hypot(l.W,l.H)/2;q=2+Math.round(l.opt.density*4);let v=A.slice(0,q),b=_(Math.min(l.W,l.H)/900,.55,1.4)*(.65+.7*(l.opt.knob??.5));for(let g of v)g.L=390*g.big*b;for(let g=a;g>0;g-=.034)for(let c of v)d(c,v,Math.min(g,.034),y,l);v.forEach(E),t=t.filter(g=>(g.t+=a)<16),s.fill(-1),t.forEach((g,c)=>s.set([g.x+Math.sin(g.t+c)*3,g.y,1-g.t/16,1],c*4)),n.fill(0),o.forEach((g,c)=>{for(let w of v){let D=g.x-w.x,z=g.y-w.y,R=Math.hypot(D,z)+1;R<g.r+25&&(g.vx+=D/R*5*a,g.vy+=z/R*5*a)}g.vx*=1-a*.3,g.vy*=1-a*.3,g.x+=g.vx*a,g.y+=g.vy*a,g.a+=Math.sin(y*.1+c)*.02*a;let x=l.ent<1?_((p-Math.hypot(g.x-l.W/2,g.y-l.H/2)/P)/.35,0,1)-1:0,u=g.r*(1+2.5*x**3+1.5*x*x);n.set([g.x+Math.sin(y*.3+c)*3,g.y+Math.cos(y*.24+c*2)*3,g.fl?-u:u,g.a],c*4)})},uniforms:()=>({SP:{v4:e},FM:{v4:i},BX:{v4:r},PD:{v4:n},FD:{v4:s},NF:q})}},frag:`
const int NP=${S};
uniform vec4 SP[${C*S}],FM[${C}],BX[${C}],PD[10],FD[8];uniform float NF;
// where p is on fish i: x along it 0..1, y across it in px; z 1 when near
vec3 on(int i,vec2 p){vec4 b=BX[i];if(p.x<b.x||p.y<b.y||p.x>b.z||p.y>b.w)return vec3(0.);
 float best=1e9;vec2 r=vec2(0.);
 for(int k=0;k<NP-1;k++){vec2 a=SP[i*NP+k].xy,c=SP[i*NP+k+1].xy-a,q=p-a;float l=dot(c,c),h=dot(q,c)/l;float hc=clamp(h,k==0?-1.:0.,k==NP-2?1.6:1.);
  vec2 d=q-c*hc;float dd=dot(d,d);if(dd<best){best=dd;r=vec2((float(k)+hc)/float(NP-1),sqrt(dd)*sign(c.x*q.y-c.y*q.x));}}
 return vec3(r,1.);}
float wide(float u){ // half width, share of length
 float w=.102*ss(-.012,.2,u)*(.62+.38*ss(-.01,.045,u));w=.102*sqrt(sat((u+.012)/.17))*(u<.158?1.:1.);w=min(w,.102);
 return w*(1.-.83*ss(.24,.8,u));}
float tail(float u,float L){float k=(u-.74)/.33;return k<0.||k>1.2?0.:L*(.016+.125*pw(k,.8));}
vec3 coat(int kind,float u,float v,float sd,out float sheen){
 sheen=.25;vec3 W=vec3(1.,.96,.9),Rr=vec3(1.,.17,.05),K_=vec3(.035,.035,.05);
 float a=n3(vec3(u*8.5+sd,v*1.25,sd))+.3*n3(vec3(u*26.,v*4.,sd)),b=n3(vec3(u*11.+sd*2.,v*1.8+3.,sd+9.))+.28*n3(vec3(u*30.,v*5.,sd));
 if(kind==0){float m=ss(.02,.1,a+(u<.13&&u>.035?.3-abs(v)*.4:0.)-.05*step(.7,u));return mix(W,Rr,m*step(u,.78));}
 if(kind==1){float r=ss(.02,.12,a),w=ss(.16,.24,-a+.02);return mix(mix(K_,W,w),Rr,r*(1.-ss(.22,.3,b)));}
 if(kind==2){float r=ss(.06,.14,a+(u<.12&&u>.04?.25-abs(v)*.4:0.));return mix(mix(W,Rr,r*step(u,.76)),K_,ss(.36,.42,b)*step(.16,u));}
 if(kind==3){sheen=.8;return mix(vec3(1.,.55,.1),vec3(1.,.8,.32),.5+.5*a);}
 if(kind==4){return mix(mix(vec3(.22,.36,.56),vec3(.75,.84,.92),step(u,.13)*.7),vec3(1.,.36,.1),ss(.62,.85,abs(v)+.25*a));}
 vec2 e=vec2((u-.085)/.042,v/.62);return mix(W,Rr,ss(1.15,.85,dot(e,e)));}
// colour and cover of fish i at p
vec4 koi(int i,vec2 p){
 vec3 c=on(i,p);if(c.z<.5)return vec4(0.);
 float L=FM[i].x,u=c.x,y=c.y,sd=FM[i].z,row=FM[i].w;int kind=int(FM[i].y);vec4 o=vec4(0.);float sheen;
 vec3 fin=kind==3?vec3(1.,.72,.3):kind==4?vec3(.95,.6,.42):vec3(1.,.95,.9);
 // tail: a veil split in two, with rays
 float tw=tail(u,L);if(tw>0.&&abs(y)<tw){float v=y/tw,k=(u-.74)/.33;float cut=1.12-.5*pw(1.-abs(v),1.6)*1.-.1*abs(v);
  float a=ss(cut,cut-.12,k);float ray=.5+.5*sin(v*21.+k*2.);a*=(.24+.42*ray)*(1.-.35*k)*ss(1.,.86,abs(v));o=vec4(fin*(.55+.55*ray),a);}
 // pectoral and pelvic fins, from their root on the flank
 for(int f=0;f<2;f++){int rk=f==0?3:7;vec2 r0=SP[i*NP+rk].xy,tg=normalize(SP[i*NP+rk-1].xy-SP[i*NP+rk+1].xy);vec2 e=p-r0;float al=-dot(e,tg),ac=dot(e,vec2(-tg.y,tg.x));float sg=sign(ac);ac=abs(ac)-L*(f==0?.075:.05);
  float an=f==0?.42+.62*row:.42+.15*row;vec2 q=vec2(cos(an)*al+sin(an)*ac,-sin(an)*al+cos(an)*ac)/(L*(f==0?.185:.1));
  if(q.x>0.&&q.x<1.){float w=(f==0?.36:.3)*sqrt(q.x)*sqrt(max(0.,1.-q.x*q.x))*1.5;if(abs(q.y)<w){float ray=.5+.5*sin(atan(q.y,q.x+.12)*24.);float a=(.28+.4*ray)*(1.-.4*q.x)*ss(1.,.8,abs(q.y)/w);vec3 fc=kind==1&&q.x<.38?vec3(.05):fin;if(a>o.a)o=vec4(fc*(.5+.6*ray),a);}}}
 // body
 float w=wide(u)*L;if(u>-.012&&u<.86&&abs(y)<w){float v=y/w,z=sqrt(max(0.,1.-v*v));vec3 b=coat(kind,u,v,sd,sheen);
  float sz=L*.021;vec2 g=vec2(u*L/sz,y/sz);g.y+=.5*mod(floor(g.x),2.);vec2 f=fract(g)-vec2(0.,.5);float sc=ss(.62,.42,length(vec2(f.x*.8,f.y*1.05)));
  float body=ss(.15,.2,u);float tex=mix(1.,mix(.6,1.08,sc),body*(kind==4?1.:.55)*ss(.95,.6,abs(v)));
  float lit=.3+.78*z+.22*z*(-v)*sign(SP[i*NP].x-SP[i*NP+5].x);
  vec3 k=b*lit*tex;float sp=pw(sat(1.-abs(v+.18)*2.3),3.)*(.5+.5*sc);k+=vec3(1.,.97,.9)*sp*sheen*(.55+.45*n3(vec3(u*20.,T*.8,sd)));
  float dors=ss(.09,.03,abs(v))*ss(.27,.33,u)*ss(.62,.52,u);k=mix(k,fin*(.62+.3*sin(u*150.)),dors*.55);
  // gill, eyes, nostril line
  k*=1.-.45*exp(-sq((u-.155-.03*v*v)*85.))*step(.2,abs(v));
  vec2 ey=vec2((u-.058)*L,(abs(y)-.052*L));float ed=length(ey)/(L*.0115);k=mix(k,vec3(.015),ss(1.15,.85,ed));if(ed<.5)k+=vec3(.9)*step(ey.x,0.)*step(ed,.45);
  float ce=ss(0.,PX*.9,w-abs(y));o=vec4(mix(o.rgb*o.a,k,ce),max(o.a,ce));if(ce<.01)o.rgb/=max(o.a,.01);else o.rgb=mix(o.rgb/max(o.a,.01),k,ce);}
 return o;}
float caus(vec2 q){vec2 w=q+.55*vec2(n3(vec3(q*1.1,T*.16)),n3(vec3(q*1.1+7.,T*.16)));float a=1.-abs(n3(vec3(w*1.5,T*.12))),b=1.-abs(n3(vec3(w*2.3+4.,T*.15+5.)));return pw(a*b,4.2);}
vec4 scene(vec2 p0){
 vec2 p=p0;float s=min(R.x,R.y);float lr=(E-.07)*1.9*length(R)*.5-length(p0-R*.5);float lightOn=E<1.?ss(-10.,70.,lr):1.;float ring=0.;
 // ripples bend what lies under them
 for(int i=0;i<7;i++){vec3 r=i<6?PR[i].xyz:vec3(R*.5,E<1.?E*3.:-1.);if(r.z<0.||r.z>4.)continue;
  vec2 d=p0-r.xy;float l=length(d)+1e-3,x=(l-r.z*120.)/22.;float a=exp(-x*x*.35)*exp(-r.z*1.1)*ss(0.,.15,r.z);float w=sin(x*2.4);p+=d/l*w*a*9.;ring+=max(0.,w)*a;}
 p+=1.6*vec2(n3(vec3(p0*.018,T*.5)),n3(vec3(p0*.018+9.,T*.5)));
 vec2 q=p/s*3.2;
 float bot=.5+.5*fb(vec3(q*.9,2.),4);
 vec3 c=mix(P3,P2,.45+1.1*bot)*2.6;
 // pebbles on the bottom, faint
 {vec2 g=p/(C*2.6);vec2 b=floor(g);float d1=9.;float id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 k=ivec2(b)+ivec2(i,j);vec2 o=vec2(i,j)+h2(k)*.8+.1-fract(g);float d=dot(o,o);if(d<d1){d1=d;id=h1(k+5);}}c*=.72+.75*id*ss(.45,.05,d1);}
 float cs=caus(q*1.45);
 vec2 so=vec2(15.,22.)*(s/800.);float sh=0.;
 for(int i=0;i<int(NF);i++){vec3 o=on(i,p-so);if(o.z>.5){float w=max(wide(o.x)*FM[i].x*step(o.x,.86),tail(o.x,FM[i].x)*.7);sh=max(sh,ss(1.15,.55,abs(o.y)/max(w,1.)));}}
 for(int i=0;i<10;i++){float r=abs(PD[i].z);if(r>1.)sh=max(sh,ss(1.1,.85,length(p-so*1.5-PD[i].xy)/r));}
 c+=(P1*.9+P0*.3)*cs*.95*(1.-.85*sh);c*=1.-.62*sh;
 for(int i=0;i<int(NF);i++){vec4 k=koi(i,p);if(k.a>0.)c=mix(c,k.rgb*(1.05+.6*cs)*mix(vec3(1.),P0,.18)*1.15,k.a);}
 for(int i=0;i<8;i++)if(FD[i].w>0.){vec2 d=p0-FD[i].xy;c=mix(c,vec3(1.,.55,.2)*1.3,ss(4.5,2.5,length(d))*FD[i].z);}
 // surface: sky light sliding over it
 float sk=n3(vec3(p0/s*vec2(2.2,5.)+vec2(T*.05,0.),T*.16));c+=P0*pw(sat(sk*1.25),4.)*.12;c+=P0*ring*.6;
 // lily pads
 for(int i=0;i<10;i++){float r=abs(PD[i].z);if(r<1.)continue;vec2 d=(p0-PD[i].xy)/r;float l=length(d);if(l>1.25)continue;
  float a=atan(d.y,d.x)-PD[i].w;a=mod(a,6.2832);float no=min(a,6.2832-a);float ed=1.+.025*sin(a*9.);
  if(l<ed&&no>.17*(1.2-l*.2)){float v=abs(fract(a/6.2832*13.)-.5)*2.;float ve=ss(.86,1.,v)*ss(.02,.25,l);
   vec3 g=mix(vec3(.05,.2,.07),vec3(.2,.5,.14),.5+.35*sin(a+2.2)+.3*n3(vec3(d*3.,float(i))));g=mix(g,vec3(.42,.72,.3),ve*.55);g+=vec3(.45,.75,.35)*ss(.9,.98,l)*.55;
   float dr=h1(i,3);vec2 dp=d-vec2(cos(dr*9.),sin(dr*9.))*.45;g+=vec3(1.5)*ss(.07,.03,length(dp));c=mix(c,g*(.9+.5*mix(P0,vec3(1.),.4)),ss(ed,ed-.05,l));}
  if(PD[i].z<0.){vec2 f=d-vec2(cos(PD[i].w+3.),sin(PD[i].w+3.))*.28;float fl=length(f)/.52,fa=atan(f.y,f.x);
   for(int k=0;k<3;k++){float sc=1.-.28*float(k);float pt=abs(cos((fa+float(k)*.4)*4.));float rr=sc*(.5+.5*pw(pt,.55));if(fl<rr){float t=fl/rr;c=mix(vec3(1.,.92,.95),vec3(1.,.3,.55),t*t*.9+.0)*(.55+.32*float(k)+.3*pt)*1.15;}}
   if(fl<.2)c=vec3(1.,.8,.2)*1.9;}
 }
 c*=lightOn;
 if(E<1.){float x=1.-E;c+=P0*(exp(-sq(lr/9.))*1.6+exp(-sq((lr-60.)/12.))*.5+exp(-sq((lr-130.)/16.))*.25)*x*x*step(.07,E);
  float k=E/.07;if(k<1.)c+=P0*2.5*exp(-dot(p0-R*.5,p0-R*.5)/sq(mix(34.,3.,k*k)));}
 return vec4(c,0.);
}`};var GA={threshold:.75,glow:.8,body:.4,frag:`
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
}`};var QA=[{a:.125,r:7,e:.2,ph:1.2,s:.05},{a:.175,r:12,e:.01,ph:4,s:-.04},{a:.235,r:15,e:.02,ph:2.2,s:.16},{a:.3,r:10.5,e:.09,ph:5.1,s:.16},{a:.43,r:41,e:.05,ph:.6,s:.3},{a:.575,r:32,e:.05,ph:3.6,s:.28},{a:.7,r:20,e:.05,ph:5.9,s:.2},{a:.81,r:19,e:.01,ph:1.9,s:.2}],rA=.34,WA={threshold:.8,glow:1.2,body:.7,land:!0,make(){let m=new Float32Array(36),A=new Float32Array(32),t=new Float32Array(12),o=[],e=14,i=(s,r,f)=>{let h=r;for(let d=0;d<5;d++)h-=(h-f*Math.sin(h)-r)/(1-f*Math.cos(h));return[s*(Math.cos(h)-f),s*Math.sqrt(1-f*f)*Math.sin(h)]},n=s=>({x:s.W*s.focusX(),y:s.H*.5,s:Math.max(s.W*.53,s.H*.92),k:Math.min(s.W,s.H)/760});return{prep:()=>o=[],press(s,r){o.push({x:s,y:r,vx:0,vy:0,life:0,fresh:!0}),o.length>3&&o.shift()},step(s,r,f){let h=n(f),d=r*.075,E=(.65+1.2*(f.opt.knob??.45))*h.k*1.5;QA.forEach((l,p)=>{let P=Math.min(1,Math.max(0,(f.ent-.14-p*.025)/.62))-1,v=Math.max(.02,1+2*P**3+P*P),b=l.ph+5*P**3+d/(l.a/.235)**1.5*2*Math.PI,[g,c]=i(l.a*v,b,l.e);m.set([h.x+g*h.s,h.y-c*h.s*rA,c*h.s,l.r*E*(1-c*.25)],p*4),A.set([l.a*v,l.e,(b%6.2832+6.2832)%6.2832,l.s],p*4)});let q=r*.7,a=QA[2].r*E*2.4;if(m.set([m[8]+Math.cos(q)*a,m[9]-Math.sin(q)*a*rA,m[10]+Math.sin(q)*a,4.2*E],32),e-=s,e<0&&f.ent>=1){e=26+Math.random()*30;let l=Math.random()*6.28;o.push({x:h.x+Math.cos(l)*f.W*.8,y:h.y+Math.sin(l)*f.H*.6,vx:0,vy:0,life:0,fresh:!0})}let y=22e5*h.k;o=o.filter(l=>{l.life+=s;let p=h.x-l.x,P=h.y-l.y,v=Math.hypot(p,P)+1;if(l.fresh){let b=Math.sqrt(y/v)*.75;l.vx=-P/v*b+p/v*20,l.vy=p/v*b+P/v*20,l.fresh=!1}return l.vx+=p/v*y/(v*v)*s,l.vy+=P/v*y/(v*v)*s,l.x+=l.vx*s,l.y+=l.vy*s,l.life<40&&v>52*h.k}).slice(-3),t.fill(-1),o.forEach((l,p)=>t.set([l.x,l.y,Math.min(320,6e4*h.k/Math.hypot(h.x-l.x,h.y-l.y)),1],p*4))},uniforms(s){let r=n(s);return{PL:{v4:m},OB:{v4:A},CM:{v4:t},SUN:[r.x,r.y,r.s,56*r.k]}}}},frag:`
uniform vec4 PL[9],OB[8],CM[3],SUN;uniform sampler2D LD;
const float TI=${rA};
vec3 skin(int i,vec3 n,float spin,out float gloss,out float night){ // n: on the ball, y up, z to us
 gloss=0.;night=0.;float lon=atan(n.x,n.z)+spin,la=asin(clamp(n.y,-1.,1.));
 vec3 q=vec3(cos(lon)*cos(la),n.y,sin(lon)*cos(la));
 if(i==0||i==8){float c=.5+.5*fb(q*3.2+4.,4);float k=fb(q*8.,2);return (i==0?vec3(.74,.66,.58):vec3(.78,.78,.8))*(.45+.7*c+.35*k*k);}
 if(i==1){float v=.5+.5*fb(vec3(lon*.6+la*1.4,la*4.,T*.02+3.),4);return mix(vec3(.82,.56,.26),vec3(1.,.93,.7),v);}
 if(i==2){float l=ss(.35,.65,textureLod(LD,vec2(lon/(2.*PI)+.5,.5-la/PI),0.).r);
  float veg=.5+.5*fb(q*4.+2.,3);vec3 g=mix(vec3(.62,.5,.28),vec3(.16,.42,.14),ss(.4,.6,veg+.25*(abs(la)>.6?1.:abs(la)<.2?1.:-1.)));
  if(abs(la)>1.18)g=vec3(.95);vec3 c=mix(vec3(.03,.16,.5),g,l);gloss=1.-l;
  float cl=ss(.02,.42,fb(vec3(q.x*2.6+T*.02,q.y*4.2,q.z*2.6),5)+.05);night=l*(1.-cl);return mix(c,vec3(1.),cl*.88);}
 if(i==3){float m=.5+.5*fb(q*2.6+9.,4);return abs(la)>1.25?vec3(1.,.96,.93):mix(vec3(.45,.17,.08),vec3(.98,.5,.24),ss(.25,.7,m));}
 if(i==4){float w=.09*fb(vec3(lon*3.,la*9.,T*.03),4);float b=sin((la+w)*17.)*.5+.5;float b2=sin((la+w*.6)*39.+1.)*.5+.5;
  vec3 c=mix(vec3(.62,.36,.2),vec3(1.,.9,.74),b*.75+b2*.25);float dx=atan(sin(lon-1.),cos(lon-1.)),e=dx*dx/.09+(la+.36)*(la+.36)/.014;
  return mix(vec3(.88,.27,.13),c,ss(.5,1.15,e+.3*w*4.));}
 if(i==5){float b=.5+.5*sin(la*15.+.4*n3(vec3(lon,la*5.,1.)));return mix(vec3(.76,.6,.36),vec3(1.,.9,.66),b);}
 if(i==6)return mix(vec3(.42,.8,.86),vec3(.72,.97,.97),.5+.5*sin(la*5.));
 float s=.5+.5*fb(vec3(lon*2.,la*8.,T*.03),3);return mix(vec3(.09,.2,.8),vec3(.35,.55,1.),s);
}
vec4 rings(vec2 d,float R0){ // d from the planet's centre; colour, cover
 vec2 e=vec2(d.x,d.y/(TI*1.15));float r=length(e)/R0;if(r<1.24||r>2.3)return vec4(0.);
 float u=(r-1.24)/1.06;float b=.55+.3*n3(vec3(u*26.,1.,1.))+.25*n3(vec3(u*70.,4.,1.));
 b*=ss(0.,.12,u)*ss(1.,.95,u);b*=1.-.93*ss(.61,.63,u)*ss(.71,.69,u);if(u<.25)b*=.45;
 return vec4(vec3(1.,.86,.62)*b,sat(b*1.7));}
vec4 scene(vec2 p){
 float s=SUN.z,sr=SUN.w*(E<1.?max(.03,bk(.03,.34)):1.);vec2 ds=p-SUN.xy;float d=length(ds)/sr;
 vec3 c=stars(p+vec2(T*.6,0.),36.,.12+.4*A,.3)*.75*seg(0.,.08);
 float mw=fb(vec3(p/R.y*1.8,7.),4);c+=P3*max(0.,mw+.12)*.075*exp(-sq((p.y/R.y-.5+(p.x-SUN.x)/R.x*.6)*2.1));
 // orbits, brightest just behind their planet
 vec2 w=vec2(ds.x/s,-ds.y/(s*TI));
 for(int i=0;i<8;i++){float a=OB[i].x,e=OB[i].y;float app=seg(.14+float(i)*.025,.6+float(i)*.05);
  vec2 o=vec2(w.x+a*e,w.y);float r=length(vec2(o.x,o.y/sqrt(1.-e*e)));
  vec2 gr=vec2(o.x,o.y/TI)/max(r,1e-4)/s;float dl=abs(r-a)/length(gr)/PX;
  float an=atan(o.y,o.x),be=mod(OB[i].z-an,6.2832);if(be>app*6.2832)continue;float tr=exp(-be*1.5);
  c+=mix(P3,P0,tr*.5)*exp(-dl*dl*1.6)*(.5+1.3*tr*tr);}
 // the belt
 {float r=length(w)/max(.02,bk(.22,.8));float an=atan(w.y,w.x);if(r>.33&&r<.4){float bi=floor(r*260.);float sp=T*.075*6.28/pw(r/.235,1.5);vec2 g=vec2((an-sp)*r*210.,r*260.);ivec2 id=ivec2(floor(g));id.x=int(mod(float(id.x),floor(6.2832*r*210.)));
  float h=h1(id);if(h<.12+.4*A){vec2 f=fract(g)-.5;c+=vec3(.75,.66,.56)*exp(-dot(f,f)*9.)*(.25+1.1*h1(id+7))*exp(-sq((r-.365)*48.))*seg(.25,.6);}}}
 // the sun: corona first, then the disc, then anything in front
 float an=atan(ds.y,ds.x);vec2 u=ds/(length(ds)+1e-3);
 float st=.5+.5*fb(vec3(u*2.4,T*.05-d*.12),4);float st2=.5+.5*n3(vec3(u*9.,T*.12-d*.4));
 float on=seg(0.,.04);
 if(E<1.){float x=sat((E-.1)/.6),l=length(vec2(ds.x,ds.y/mix(1.,TI,.55)))/s;c+=P0*exp(-sq((E-.12)*22.))*exp(-l*7.)*2.4+mix(P0,P1,x)*exp(-sq((l-1.05*(1.-sq(1.-x)))/(.005+.04*x)))*1.8*sq(1.-x)*step(.1,E);}
 c+=(P1*pw(1./max(d,1.),2.1)*(.1+1.7*st*st+.2*st2)*.7+P2*pw(1./max(d,1.),1.15)*.2*(.5+st))*on*ss(.96,1.02,d);
 if(d<1.){float z=sqrt(1.-d*d);vec3 q=vec3(ds/sr,z);q.xz=rot(T*.03)*q.xz;
  float g=fb(q*3.4+vec3(0.,0.,T*.11),4),g2=1.-abs(n3(q*11.+T*.09));float sp=ss(.28,.5,fb(q*2.2+5.,3));
  vec3 k=mix(P1,P0,sat(z*.75+g*.75+.15*g2-.08));c=k*(1.15+.45*z+.5*g+.2*g2)*(1.-.45*sp)*on+P1*pw(1.-z,2.5)*1.3*on;}
 // planets, far to near
 float bz=1e9;
 for(int i=0;i<9;i++){vec4 q=PL[i];float app=seg(.14+float(min(i,7))*.025,.4+float(min(i,7))*.04);if(i==8)app=seg(.5,.7);
  float r=q.w*app;if(r<.5)continue;vec2 dd=p-q.xy;float l2=dot(dd,dd);float reach=i==5?2.4:1.35;
  if(l2>r*r*reach*reach||q.z>bz)continue;if(q.z>0.&&d<1.)continue;
  vec3 L=normalize(vec3(-(q.xy-SUN.xy)*vec2(1.,-1.),0.)+vec3(0.,0.,q.z*.7+.48*length(q.xy-SUN.xy)+.3*r));
  float l=sqrt(l2)/r;vec4 rg=vec4(0.);
  if(i==5){rg=rings(dd,r);vec2 sd=normalize(q.xy-SUN.xy);float al=dot(dd,sd),ac=abs(dot(dd,vec2(-sd.y,sd.x)));if(al>0.&&ac<r&&l>1.)rg.rgb*=.12+.88*ss(.85,1.02,ac/r);}
  if(i==5&&rg.a>0.&&dd.y<0.&&l>1.){c=mix(c,rg.rgb*1.7,rg.a);}
  if(l<1.){vec3 n=vec3(dd.x,-dd.y,0.)/r;n.z=sqrt(1.-l*l);float ti=i==2?.41:i==5?.45:i==6?1.4:.1;vec3 m=n;m.xy=rot(ti)*m.xy;
   float gl,nt;vec3 a=skin(i,m,T*(i<8?OB[i].w:.05),gl,nt);float nl=dot(n,L);float li=ss(-.12,1.,nl);
   vec3 k=a*(pw(li,.85)*1.6+.028)*mix(vec3(1.),P0,.35);
   if(gl>0.)k+=P0*gl*pw(max(0.,dot(reflect(-L,n),vec3(0.,0.,1.))),24.)*.9;
   if(i==2)k+=vec3(1.,.7,.3)*nt*step(.62,.5+.5*n3(m*38.))*ss(.1,-.2,nl)*.7;
   float fre=pw(1.-n.z,2.6);vec3 at=i==2?vec3(.3,.6,1.):i==1?vec3(1.,.85,.5):i==3?vec3(1.,.5,.3):i==7?vec3(.3,.5,1.):i==6?vec3(.5,.95,1.):vec3(.35,.3,.25);
   k+=at*fre*li*1.15;
   if(i==5){float ry=-dd.y/r;float sh=ss(.0,.05,abs(ry-(-.1+.0*n.x)));k*=.35+.65*sh;}
   float ed=ss(1.,1.-1.6*PX/r,l);c=mix(c,k,ed);bz=q.z;
  }else if((i==2||i==1||i==7||i==6)&&l<1.35){float li=sat(dot(normalize(vec3(dd.x,-dd.y,0.)),L)+.45);c+=(i==1?vec3(1.,.8,.45):vec3(.25,.55,1.))*exp(-(l-1.)*13.)*.42*li;}
  if(i==5&&rg.a>0.&&dd.y>=0.){c=mix(c,rg.rgb*1.8,rg.a);}
 }
 for(int i=0;i<3;i++)if(CM[i].w>0.){vec2 e=p-CM[i].xy;vec2 aw=normalize(CM[i].xy-SUN.xy);float al=dot(e,aw),ac=dot(e,vec2(-aw.y,aw.x)),L=CM[i].z;
  c+=vec3(1.1,1.2,1.4)*exp(-dot(e,e)/(PX*PX*1.6))*4.;if(al>0.&&al<L){float k=1.-al/L;float wd=PX*.7+al*.085;c+=mix(vec3(.35,.65,1.2),vec3(1.,.95,.85),.3+.7*k*k)*k*k*exp(-ac*ac/(wd*wd))*1.35*(.7+.4*n3(vec3(al*.05-T*4.,ac*.15,float(i))));}}
 return vec4(c,0.);
}`};var KA={threshold:.8,glow:1.15,body:.1,edge:9,mode:"code",ss:1,lift:1.15,frag:`
const int MXN=${U.length};const float MXG[${U.length}]=float[${U.length}](${U.map(m=>m+".").join(",")});
// one column's light at row y: x light, y how close to the head
vec2 fall(int col,float y,float rows,int sd,float sp,float dens){vec2 b=vec2(0.);float fr=1e6;
 if(E<1.){ // the first drops: the middle column lands first, the rest follow it down
  float r=h1(col,sd+70);fr=floor(rows*(E*2.9-.85*r-.7*abs(float(col)*(sd==1?C:C*.5)-FX)/R.x));if(y>fr)return b;
  float k=fr-y;if(k<14.&&h1(col,sd+71)<.75)b=vec2(k<1.?1.25:pw(1.-k/14.,1.3),k<1.?1.:exp(-k*.5)*.7);}
 for(int i=0;i<2;i++){float r=h1(col,sd+i*17),r2=h1(col+900,sd+i*17);
  float len=(9.+24.*r2),L=rows+len+14.*r,h=T*sp*(.55+.9*r)+r2*L*3.;
  float n=floor(h/L);if(h1(ivec2(col+int(n)*131,sd+i))>dens)continue;
  float k=floor(mod(h,L))-y;if(k<0.||k>=len)continue;
  float u=k/len;float l=k<1.?1.:pw(1.-u,1.5)*.72;if(l>b.x)b=vec2(l,k<1.?1.:exp(-k*.55)*.6);}
 for(int i=0;i<6;i++)if(PR[i].z>=0.){float cx=PR[i].x/(sd==1?C:C*.5);float r=h1(col,int(PR[i].w*999.));if(abs(float(col)-cx)<4.&&r>.25){
  float k=floor(PR[i].z*(24.+26.*r)+PR[i].y/(sd==1?C:C*.5)-3.)-y;if(k>=0.&&k<16.){float l=k<1.?1.3:pw(1.-k/16.,1.4);if(l>b.x)b=vec2(l,k<1.?1.:0.);}}}
 return b;}
float glyph(ivec2 c,int sd){float w=.5+h1(c+sd)*2.6;int n=int(floor(T*w*(h1(c+sd+5)<.22?2.2:.16)+h1(c)*9.));return MXG[int(h1(ivec2(c.x*71+n,c.y*13+sd))*float(MXN))%MXN];}
vec4 scene(vec2 p){
 ivec2 f=ivec2(p/PX),c=f/2;
 vec2 b=fall(c.x,float(c.y),R.y/(PX*2.),1,15.,.25+.6*A);
 if(b.x>.03){
  float fl=.86+.2*h1(c+int(T*7.));
  vec3 l=mix(mix(P2,P1,sat(b.x*1.5)),P0,b.y*.8)*(b.x*1.3+b.y*1.9)*fl;
  return vec4(l,glyph(c,1)+128.);}
 b=fall(f.x,float(f.y),R.y/PX,2,17.,(.12+.75*K)*(.5+.6*A));
 if(b.x>.03)return vec4(mix(P2,P1,.35*b.x+.4*b.y)*(b.x*.62+b.y*.5),glyph(f,2));
 return vec4(0.);
}`};var $A={mode:"lines",map:{...L,make:uA},frag:`#version 300 es
precision highp float;precision highp int;
uniform sampler2D D;       // distances on a grid
uniform vec2 AT;           // the middle of the mark, css px
uniform vec3 G,L,F,M;      // ground, lines, the mark; the pointer
uniform vec4 PR[6];        // presses: x, y, age
uniform float S,W,T,E,FAR; // px to a unit, px from line to line, time, entrance, the farthest corner
uniform float PX,FLIP;     // css px to a sample; the page's height where rows run upward, or 0
out vec4 o;
float far(vec2 p){
 vec2 u=((p-AT)/S+vec2(${102}.)-vec2(${L.x}.,${L.y}.))*${L.fine}.,c=clamp(u,vec2(0.),vec2(${L.w-1}.,${L.h-1}.)-.001),f=fract(c);ivec2 i=ivec2(c);
 float a=mix(texelFetch(D,i,0).r,texelFetch(D,i+ivec2(1,0),0).r,f.x),b=mix(texelFetch(D,i+ivec2(0,1),0).r,texelFetch(D,i+ivec2(1),0).r,f.x);
 return (mix(a,b,f.y)+length(u-c)/${L.fine}.)*S;}
void main(){
 vec2 p=gl_FragCoord.xy*PX;if(FLIP>0.)p.y=FLIP-p.y;
 float d=far(p),w=.25;
 for(int i=0;i<6;i++)if(PR[i].z>=0.){ // a press sends one swell through the lines
  float a=PR[i].z,x=(length(p-PR[i].xy)-a*260.)/90.;d+=W*.55*exp(-x*x-a*.9)*min(1.,a*6.);}
 if(M.z>.01){vec2 q=p-M.xy;float x=max(0.,1.-dot(q,q)/32400.);w+=.11*x*x*M.z;} // lines swell under the pointer
 float out_=0.,in_=1.;
 if(E<1.){ // the mark opens from its middle, then the lines leave it one after another
  float a=1.-min(1.,E/.35);in_=step(0.,1.-a*a*a-.001);d+=d<0.?a*a*a*30.*S:0.;
  float t=clamp((E-.12)/.88,0.,1.);out_=t*t*(3.-2.*t)*(FAR+W*4.);w*=clamp((out_-d)/(W*3.),0.,1.);}
 float u=d/W-(T*.25-.25),line=clamp((w-abs(u-floor(u)-.5))*W/PX+.5,0.,1.);
 vec3 c=mix(G,L,w>.001?line:0.);
 c=mix(c,F,clamp(.5-d/PX,0.,1.)*in_);
#ifdef PACK
 if(FLIP<=0.)c=sqrt(c/16.);
#endif
 o=vec4(c,1.);}`,uniforms(m){let{opt:A,W:t,H:o}=m,[e,i,n]=tt(A),s=Math.max(t,o)/420*(.4+(A.knob??O.ripple.knob.def)*2.4),r=[m.focusX()*t,o/2];return{AT:r,G:i,L:e,F:n,S:s,W:14*s*2**(1-2*A.density),FAR:Math.hypot(Math.max(r[0],t-r[0]),Math.max(r[1],o-r[1]))}}};function tt(m){let{palettes:A}=O.ripple;return m.ink?[j(m.ink),A.Ink[1],j(m.ink)]:m.color?A[m.palette]||A.Ink:[A.Ink[0],A.Ink[1],A.Ink[0]]}var YA={threshold:.8,glow:1.1,body:.4,frag:`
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
}`};var VA={threshold:.8,glow:1,body:.5,frag:`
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
}`};var Q={hole:XA,orbit:WA,koi:jA,aurora:MA,night:GA,tide:VA,embers:_A,snow:YA,drift:OA,contour:HA,rain:KA,ball:SA,"ball-globe":IA,"ball-horizon":LA,"ball-cradle":NA,"ball-moon":CA,"ball-lantern":FA,image:UA,ripple:$A,bare:{}};var Y=5,ot=14,at=37297;function st(m){let A=m.getExtension("WEBGL_debug_renderer_info"),t=m.getParameter(A?A.UNMASKED_RENDERER_WEBGL:m.RENDERER);return/swiftshader|llvmpipe|softpipe|software|basic render/i.test(t)}var V=class extends gA{constructor(A,{anyway:t=!1}={}){if(super(A),this.gl=A.getContext("webgl2",{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!t}),!this.gl||!t&&st(this.gl))throw new Error("no graphics chip");this.renderer={kind:"gpu"},this.quality=2,this.gpuMs=0,this.states=new Map,this.presses=[],this.pace=1,this.lost=!1,this.setup(),A.addEventListener?.("webglcontextlost",o=>{o.preventDefault(),this.lost=!0}),A.addEventListener?.("webglcontextrestored",()=>{this.lost=!1,this.setup()})}setup(){let{gl:A}=this;this.half=!!(A.getExtension("EXT_color_buffer_float")||A.getExtension("EXT_color_buffer_half_float")),this.parallel=A.getExtension("KHR_parallel_shader_compile"),this.timer=A.getExtension("EXT_disjoint_timer_query_webgl2"),this.query=null,this.programs=new Map,this.targets=new Map,this.atlases=new Map,this.landTex=this.mapTex=this.pic=this.shotTex=this.keepKey=null,this.tri=A.createVertexArray(),A.bindVertexArray(this.tri),this.quadBuf=A.createBuffer(),A.bindBuffer(A.ARRAY_BUFFER,this.quadBuf),A.bufferData(A.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3,0,0,0,0,0,0,0,0]),A.DYNAMIC_DRAW),A.enableVertexAttribArray(0),A.vertexAttribPointer(0,2,A.FLOAT,!1,0,0),this.bitsVao=A.createVertexArray(),A.bindVertexArray(this.bitsVao),this.bitsBuf=A.createBuffer(),A.bindBuffer(A.ARRAY_BUFFER,this.bitsBuf),A.enableVertexAttribArray(0),A.vertexAttribPointer(0,3,A.FLOAT,!1,0,0),A.bindVertexArray(this.tri),A.disable(A.DITHER),A.blendFunc(A.SRC_ALPHA,A.ONE_MINUS_SRC_ALPHA),this.noiseTex=this.makeNoise()}program(A,t,o=bA){let e=this.programs.get(A);if(e)return e;let{gl:i}=this;return this.half||(t=t.replace("#version 300 es",`#version 300 es
#define PACK`)),e={key:A,p:i.createProgram(),u:null},e.shaders=[[i.VERTEX_SHADER,o],[i.FRAGMENT_SHADER,t]].map(([n,s])=>{let r=i.createShader(n);return i.shaderSource(r,s),i.compileShader(r),i.attachShader(e.p,r),r}),i.linkProgram(e.p),this.programs.set(A,e),e}ready(A){if(A.u)return!0;let{gl:t}=this;if(this.parallel&&!t.getProgramParameter(A.p,at))return!1;if(!t.getProgramParameter(A.p,t.LINK_STATUS)){if(t.isContextLost())return!1;let o=A.shaders.map(e=>t.getShaderInfoLog(e)).join(`
`)||t.getProgramInfoLog(A.p);throw new Error(`${A.key}: ${o}`)}A.u={};for(let o=0,e=t.getProgramParameter(A.p,t.ACTIVE_UNIFORMS);o<e;o++){let i=t.getActiveUniform(A.p,o).name.replace("[0]","");A.u[i]=t.getUniformLocation(A.p,i)}return A.shaders.forEach(o=>t.deleteShader(o)),!0}need(A){let t=A.mode==="lines",o=[this.program(`scene-${this.key}`,t?A.frag:wA+A.frag+yA)],e=(i,n,s)=>o.push(this.program(i,n,s));return t?(this.panes.size&&e("pane",aA),this.panes.size&&this.opt.glass&&(e("gather",eA),e("blur",oA)),this.bits.length&&e("bits",iA,sA),o.map(i=>this.ready(i)).every(Boolean)):(e("bright",EA),e("down",qA),e("up",TA),A.mode==="grain"?e("grain",kA):(e("pick",DA),e("compose",RA)),this.panes.size&&this.opt.glass?(e("gather",eA),e("blur",oA),e("pane",aA)):this.panes.size&&e("keep",zA),this.bits.length&&e("bits",iA,sA),o.map(i=>this.ready(i)).every(Boolean))}compiled(){return!this.scene.frag||this.need(this.scene)}texture(A,t,o=this.gl.TEXTURE_2D){let{gl:e}=this,i=e.createTexture();e.activeTexture(e.TEXTURE7),e.bindTexture(o,i),e.texParameteri(o,e.TEXTURE_MIN_FILTER,A),e.texParameteri(o,e.TEXTURE_MAG_FILTER,A);for(let n of[e.TEXTURE_WRAP_S,e.TEXTURE_WRAP_T,e.TEXTURE_WRAP_R])e.texParameteri(o,n,t);return i}makeNoise(){let{gl:A}=this,t=64,o=new Uint8Array(t**3),e=20231217;for(let n=0;n<o.length;n++)o[n]=(e=e*48271%2147483647)>>>8&255;let i=this.texture(A.LINEAR,A.REPEAT,A.TEXTURE_3D);return A.pixelStorei(A.UNPACK_ALIGNMENT,1),A.texImage3D(A.TEXTURE_3D,0,A.R8,t,t,t,0,A.RED,A.UNSIGNED_BYTE,o),i}land(){if(this.landTex)return this.landTex;let{gl:A}=this,t=Uint8Array.from(atob(PA),e=>e.charCodeAt(0)),o=new Uint8Array(512*256);for(let e=0;e<o.length;e++)o[e]=t[e>>3]>>(e&7)&1?255:0;return this.landTex=this.texture(A.LINEAR,A.REPEAT),A.texImage2D(A.TEXTURE_2D,0,A.R8,512,256,0,A.RED,A.UNSIGNED_BYTE,o),this.landTex}picture(A,t,o,e){if(this.pic?.key===A)return this.pic.t;let{gl:i}=this,n=$(t,o);e(n.getContext("2d"),t,o);let s=this.texture(i.LINEAR,i.CLAMP_TO_EDGE);return i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,n),this.pic={key:A,t:s},s}shotTexture(){let{gl:A,shot:t}=this;if(this.shotTex?.of===t)return this.shotTex.t;this.shotTex&&A.deleteTexture(this.shotTex.t);let o=this.texture(A.LINEAR,A.CLAMP_TO_EDGE);return A.texImage2D(A.TEXTURE_2D,0,A.RGBA,A.RGBA,A.UNSIGNED_BYTE,t.bitmap),A.generateMipmap(A.TEXTURE_2D),A.texParameteri(A.TEXTURE_2D,A.TEXTURE_MIN_FILTER,A.LINEAR_MIPMAP_LINEAR),this.shotTex={of:t,t:o},o}shotUniforms(A){let{opt:t,shot:o,W:e,H:i}=this,{width:n,height:s}=o.bitmap,r=t.fit==="fit"?Math.min(e/n,i/s):Math.max((e+t.cell*2)/n,(i+t.cell*2)/s),f=!(t.color&&!t.ink&&O.image.palettes[t.palette]);return{FIT:[1/(n*r),1/(s*r),.5-e/(2*n*r),.5-i/(2*s*r)],LV:[o.lo,o.hi,t.invert?-1:1,f?1:0],CAM:t.fit==="fit"?0:1,LOD:Math.max(0,Math.log2(A/r))}}glyphs(A){let t=vA(A),o=this.atlases.get(t);if(!o){let{gl:e}=this;o=this.texture(e.LINEAR,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),this.atlases.set(t,o)}return{t:o,size:t.height}}target(A,t,o,e){let i=`${A}:${t}x${o}`,n=this.targets.get(i);if(n)return n;let{gl:s}=this;return n={t:this.texture(e?s.NEAREST:s.LINEAR,s.CLAMP_TO_EDGE),f:s.createFramebuffer(),w:t,h:o},this.half&&!e?s.texImage2D(s.TEXTURE_2D,0,s.RGBA16F,t,o,0,s.RGBA,s.HALF_FLOAT,null):s.texImage2D(s.TEXTURE_2D,0,s.RGBA8,t,o,0,s.RGBA,s.UNSIGNED_BYTE,null),s.bindFramebuffer(s.FRAMEBUFFER,n.f),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,n.t,0),this.targets.set(i,n),n}dropTargets(){for(let A of this.targets.values())this.gl.deleteTexture(A.t),this.gl.deleteFramebuffer(A.f);this.targets.clear(),this.keepKey=null}use(A,t,o){let{gl:e}=this,{p:i,u:n}=this.programs.get(A);e.useProgram(i);let s=0;for(let[r,f,h]of t)n[r]!==void 0&&(e.activeTexture(e.TEXTURE0+s),e.bindTexture(h||e.TEXTURE_2D,f),e.uniform1i(n[r],s++));for(let r in o){let f=n[r];if(f===void 0)continue;let h=o[r];typeof h=="number"?e.uniform1f(f,h):h.v4?e.uniform4fv(f,h.v4):h.v1?e.uniform1fv(f,h.v1):e[`uniform${h.length}fv`](f,h)}return n}aim(A){let{gl:t}=this;t.bindFramebuffer(t.FRAMEBUFFER,A?A.f:null),t.viewport(0,0,A?A.w:this.pw,A?A.h:this.ph)}pass(A,t,o,e){this.use(A,o,e),this.aim(t),this.gl.drawArrays(this.gl.TRIANGLES,0,3)}resize(A,t,o){this.W=A,this.H=t,this.dpr=o,this.c=this.opt.cell,this.pw=Math.max(1,Math.round(A*o)),this.ph=Math.max(1,Math.round(t*o)),this.dropTargets();for(let e of this.states.values())e.resize?.(this)}useScene(A){this.key=A in Q?A:"night",this.states.clear(),this.presses=[],this.quality=2,this.gpuMs=0,this.enter(),Q[this.key].frag&&this.need(Q[this.key])}enter(){this.scene=Q[this.key],this.scene.make&&!this.states.has(this.key)&&this.states.set(this.key,this.scene.make(this)),this.state=this.states.get(this.key)}intro(A){let t=hA(this.key);this.entDur=t*this.opt.motion*A,this.ent=this.entDur?0:1,this.pace=this.entDur?t/this.entDur:1,this.entT0=0,this.presses=[],this.entDur&&this.state?.prep?.(this)}press(A,t){this.presses.push({x:A,y:t,t:0,r:Math.random()}),this.presses.length>6&&this.presses.shift(),this.state?.press?.(A,t,this)}rearrange(){}resetFonts(){this.atlases.clear(),this.pic=null}frame(A,t){let{gl:o,opt:e,scene:i}=this;if(!this.W||!i||this.lost||((this.canvas.width!==this.pw||this.canvas.height!==this.ph)&&(this.canvas.width=this.pw,this.canvas.height=this.ph),i.image&&this.shot===void 0))return!1;if(!i.frag||i.image&&!this.shot)return this.ent=1,this.aim(null),o.clearColor(0,0,0,1),o.clear(o.COLOR_BUFFER_BIT),this.stepPanes(t*1e3,!t),this.stepBits(A,t,()=>{}),!0;if(!this.need(i))return!1;if(this.ent<1&&(this.entT0||=A,this.ent=Math.min(1,(A-this.entT0)/this.entDur),this.ent===1&&(this.pace=1)),this.real=t*this.pace,this.dt=t*(.2+e.speed*.16),this.t+=this.dt,this.stepFocus(t),this.stepPointer(A),this.stepPanes(t*1e3,!t),this.presses=this.presses.filter(y=>(y.t+=this.dt)<ot),this.state?.step?.(this.dt,this.t,this),this.startTimer(),o.bindVertexArray(this.tri),o.disable(o.BLEND),i.mode==="lines")return this.lines(i,A,t),this.timing&&o.endQuery(this.timer.TIME_ELAPSED_EXT),!0;let n=i.mode==="grain",s=n?e.cell/3:e.cell/2,r=n?1:Math.min(i.ss||2,this.quality),f=[Math.ceil(this.W/s),Math.ceil(this.H/s)],h=this.lightPass(i,s,r,f,A),d=e.glow*2*(i.glow??1),E=this.glowPasses(i,h,d),q=e.ink&&j(e.ink),a={RES:[this.pw,this.ph],N:f,FD:s*this.dpr,GLOW:d*.2,LIFT:i.lift??1,MONO:q?2:i.mono||!e.color?1:0,TINT:q||[1,1,1]};return n?this.pass("grain",null,[["S",h.t],["B",E.t]],a):this.stamp(i,h,E,s,r,a),e.glass&&this.panes.size&&this.glass(h,s,a),this.bits.length&&this.grains(A,t),this.timing&&o.endQuery(this.timer.TIME_ELAPSED_EXT),!0}lines(A,t,o){let{opt:e}=this,i=e.cell/2,n=[Math.ceil(this.W/i),Math.ceil(this.H/i)],s={RES:[this.pw,this.ph],N:n,FD:i*this.dpr,LIFT:1,MONO:0,TINT:[1,1,1]},r={T:this.t,E:this.ent,PR:{v4:this.pressed()},M:e.pointer?[this.sx,this.sy,this.pon]:[0,0,0],...A.uniforms(this)},f=[["D",this.map(A.map)]],h=`scene-${this.key}`;if(this.panes.size){let d=this.target("light",...n);e.glass&&this.pass(h,d,f,{...r,PX:i,FLIP:0}),this.pass(h,null,f,{...r,PX:1/this.dpr,FLIP:this.H}),this.glass(d,i,s,!e.glass)}else this.pass(h,null,f,{...r,PX:1/this.dpr,FLIP:this.H});this.bits.length&&this.grains(t,o)}map({w:A,h:t,make:o}){if(this.mapTex)return this.mapTex;let{gl:e}=this;return this.mapTex=this.texture(e.NEAREST,e.CLAMP_TO_EDGE),this.mapData||=o(),e.texImage2D(e.TEXTURE_2D,0,e.R32F,A,t,0,e.RED,e.FLOAT,this.mapData),this.mapTex}pressed(){let A=new Float32Array(24).fill(-1);return this.presses.forEach((t,o)=>A.set([t.x,t.y,t.t,t.r],o*4)),A}lightPass(A,t,o,e,i){let{gl:n,opt:s}=this,r=O[this.key],f=r.palettes&&(r.palettes[s.palette]||Object.values(r.palettes)[0]),h=new Float32Array(48);this.rings.forEach((a,y)=>{let l=(i-a.t0)/1e3;h.set([a.x,a.y,l*a.v,(1-l/a.life)*.9*a.s],y*4)});let d=[["NT",this.noiseTex,n.TEXTURE_3D]];A.land&&d.push(["LD",this.land()]),A.picture&&d.push(["PIC",A.picture(this)]),A.image&&d.push(["PIC",this.shotTexture()]);let E=!s.glass&&this.panes.size>0;d.push(["MK",(E?this.keepClear(t,e):this.target("none",1,1,!0)).t]);let q=this.target("light",e[0]*o,e[1]*o);return this.pass(`scene-${this.key}`,q,d,{R:[this.W,this.H],T:this.t,E:this.ent,A:s.density,K:s.knob??r.knob.def,FX:this.focusX()*this.W,SIDE:s.align==="right"?-1:s.align==="center"?0:1,C:s.cell,PX:t/o,CL:t,PR:{v4:this.pressed()},M:s.pointer?[this.sx,this.sy,this.pon]:[0,0,0],RG:{v4:h},RN:this.rings.length,PLAIN:E?1:0,...f&&{P0:f[0],P1:f[1],P2:f[2],P3:f[3]},...A.image&&this.shotUniforms(t/o),...this.state?.uniforms?.(this)}),q}keepClear(A,t){let o=this.target("keep",t[0],t[1],!0),e=[...this.panes.values()].slice(0,X),i=new Float32Array(X*4),n=new Float32Array(X);e.forEach((r,f)=>{i.set([r.x0,r.y0,r.x1,r.y1],f*4),n[f]=r.on});let s=`${t}|${i.map(r=>Math.round(r*4)/4)}|${n}`;return s!==this.keepKey&&this.pass("keep",o,[],{BOX:{v4:i},ON:{v1:n},COUNT:e.length,CL:A,C:this.opt.cell}),this.keepKey=s,o}glowPasses(A,t,o){let e=[],{w:i,h:n}=t;for(let r=0;r<Y;r++)i=Math.max(2,i>>1),n=Math.max(2,n>>1),e.push(this.target(`d${r}`,i,n));if(o<=.001)return e[0];this.pass("bright",e[0],[["S",t.t]],{N:[e[0].w,e[0].h],TH:A.threshold??.7});for(let r=1;r<Y;r++)this.pass("down",e[r],[["S",e[r-1].t]],{N:[e[r].w,e[r].h]});let s=e[Y-1];for(let r=Y-2;r>=0;r--){let f=this.target(`u${r}`,e[r].w,e[r].h),h=[["S",s.t],["B",e[r].t]];this.pass("up",f,h,{N:[f.w,f.h],ND:[s.w,s.h],W:A.spread??.9}),s=f}return s}stamp(A,t,o,e,i,n){let s=A.mode==="code",r=this.target("pick",...n.N,!0);this.pass("pick",r,[["S",t.t]],{N:n.N,BODY:A.body??.5,EDGE:A.edge??9,CODE:s?1:0,SS:i});let f=this.glyphs(e*this.dpr),h=s?this.glyphs(e*2*this.dpr):f,d=[["S",t.t],["K",r.t],["B",o.t],["AF",f.t],["AC",h.t]],E={CD:e*2*this.dpr,TF:f.size,TC:h.size,CODE:s?1:0};this.pass("compose",null,d,{...n,...E})}glass(A,t,o,e){let{gl:i,opt:n}=this,s=this.dpr,r=Math.max(8,Math.round(this.W/n.cell)),f=Math.max(8,Math.round(this.H/n.cell)),h=e?.34:AA(n.frost),d=this.target("frost",r,f),E=this.target("frost2",r,f);if(e)d=this.target("none",1,1,!0);else{this.pass("gather",d,[["S",A.t]],{...o,N:[r,f]});for(let l of mA(h))for(let p of[[l/r,0],[0,l/f]])this.pass("blur",E,[["S",d.t]],{N:[r,f],STEP:p}),[d,E]=[E,d]}i.enable(i.BLEND);let q=this.use("pane",[["S",d.t]],{RES:o.RES,FULL:[o.N[0]*o.FD,o.N[1]*o.FD],RAD:pA(n)*s,FROST:h,TINTED:AA(n.tint),NOISE:n.noise});this.aim(null);let a=1,y=new Float32Array(8);i.bindBuffer(i.ARRAY_BUFFER,this.quadBuf);for(let l of this.panes.values()){let[p,P,v,b]=[l.x0*s,l.y0*s,l.x1*s,l.y1*s],g=(p-a)/this.pw*2-1,c=(v+a)/this.pw*2-1,x=1-(P-a)/this.ph*2,u=1-(b+a)/this.ph*2;y.set([g,u,c,u,g,x,c,x]),i.bufferSubData(i.ARRAY_BUFFER,24,y),i.uniform4f(q.BOX,p,P,v,b),i.uniform1f(q.ON,l.on),i.drawArrays(i.TRIANGLE_STRIP,3,4)}i.disable(i.BLEND)}grains(A,t){let{gl:o}=this,e=this.opt.cell/2,i=new Float32Array(this.bits.length*3),n=0;if(this.stepBits(A,t,(r,f)=>i.set([r.x/e,r.y/e,f],n++*3)),!n||!this.programs.get("bits")?.u)return;let s=this.glyphs(e*this.dpr);this.use("bits",[["AF",s.t]],{RES:[this.pw,this.ph],FD:e*this.dpr,TF:s.size}),this.aim(null),o.bindVertexArray(this.bitsVao),o.bindBuffer(o.ARRAY_BUFFER,this.bitsBuf),o.bufferData(o.ARRAY_BUFFER,i.subarray(0,n*3),o.STREAM_DRAW),o.enable(o.BLEND),o.drawArrays(o.POINTS,0,n),o.disable(o.BLEND),o.bindVertexArray(this.tri)}startTimer(){let{gl:A,timer:t}=this;if(this.timing=!1,!!t){if(this.query){if(!A.getQueryParameter(this.query,A.QUERY_RESULT_AVAILABLE))return;if(!A.getParameter(t.GPU_DISJOINT_EXT)){let o=A.getQueryParameter(this.query,A.QUERY_RESULT)/1e6;this.gpuMs+=(o-this.gpuMs)*(this.gpuMs?.15:1)}A.deleteQuery(this.query)}this.query=A.createQuery(),A.beginQuery(t.TIME_ELAPSED_EXT,this.query),this.timing=!0}}};var it=1e3/30;async function rt(m,A){try{return new V(m,{anyway:A})}catch{let{Field:t}=await import("./chunk-XPTRSC3Z.js");return new t(m)}}async function lt(m,A){if(!A)return null;let t=await createImageBitmap(A),o=64,e=$(o,o).getContext("2d",{willReadFrequently:!0});e.drawImage(t,0,0,o,o);let i=e.getImageData(0,0,o,o).data,n=[];for(let f=0;f<i.length;f+=4)i[f+3]>127&&n.push((.3*i[f]+.59*i[f+1]+.11*i[f+2])/255);n.sort((f,h)=>f-h);let s=f=>n[Math.floor(f*(n.length-1))]??f,r=Math.min(s(.02),.45);return{id:m,bitmap:t,lo:r,hi:Math.max(s(.985),r+.3)}}async function ae(m,{anyway:A}={}){let t=await rt(m,A),o=!1,e=!1,i=!1,n=0,s=0,r=0,f=!1,h=null,d={display:1e3/60,cost:0,late:0,every:1,n:0,lo:1/0};function E(c,x){if(d.cost+=(x-d.cost)*.08,c>2&&(d.lo=Math.min(d.lo,c)),d.late+=((c>d.display*1.5&&c<500?1:0)-d.late)*.03,++d.n%30)return;d.lo<60&&(d.display=Math.min(1e3/50,Math.max(1e3/240,d.lo))),d.lo=1/0;let u=d.display*.55,w=Math.max(1,Math.ceil(d.cost/u),d.late>.6?Math.round(it/d.display):1);if(w>d.every&&t.quality>1&&d.display*d.every>15){t.quality=1,t.gpuMs=d.cost=d.late=0;return}(w>d.every||d.cost<u*(d.every-1)*.8)&&(d.every=Math.min(w,8))}function q(c,x){try{if(!t.frame(c,x))return!1}catch(u){if(t.renderer?.kind!=="gpu")throw u;return a(u),!1}return s=c,!0}async function a(c){console.warn("Dithergrain: drawing without the graphics chip.",c);let x=t;x.W=0;let{Field:u}=await import("./chunk-XPTRSC3Z.js"),w=new u(m);Object.assign(w.opt,x.opt),w.shot=x.shot,w.panes=x.panes,w.fxTo=x.fxTo,w.resize(h.w,h.h,h.dpr),w.useScene(w.opt.style),t=w,p(),v()}let y=0;function l(c){n=requestAnimationFrame(l);let x=r?c-r:d.display;r=c;let u=t.opt.cap<1e3?1e3/t.opt.cap:0;if(u&&c-s<u-1.5||++y<d.every)return;y=0;let w=performance.now();q(c,Math.min(.1,s?(c-s)/1e3:1/60))&&!u&&E(x,Math.max(performance.now()-w,t.gpuMs||0))}function p(){if(!(i||!t.W)){if(e||t.opt.cap===0){P(),t.ent=1,v();return}o||(o=!0,s=r=0,n=requestAnimationFrame(l))}}function P(){o=!1,cancelAnimationFrame(n)}function v(){o||f||i||!t.W||(f=!0,requestAnimationFrame(c=>{f=!1,!o&&!q(c,0)&&t.W&&v()}))}function b(c){let x={...t.opt};Object.assign(t.opt,c);let{opt:u}=t;t.W&&(u.cell!==x.cell&&t.resize(t.W,t.H,t.dpr),u.style!==x.style?(t.useScene(u.style),!e&&u.cap&&t.intro(1,performance.now())):(u.density!==x.density||u.align!==x.align)&&t.rearrange(),u.cap!==x.cap&&p(),v())}let g={start({opt:c,w:x,h:u,dpr:w,reduced:D}){e=D,h={w:x,h:u,dpr:w},Object.assign(t.opt,c),t.resize(x,u,w),t.useScene(t.opt.style),p()},set:({opt:c})=>b(c),size({w:c,h:x,dpr:u}){h={w:c,h:x,dpr:u},t.resize(c,x,u),v()},motion({reduced:c}){e=c,p()},async picture({id:c,blob:x}){let u=t.shot,w=await lt(c,x);t.shot=w,t.opt.style==="image"&&(u&&!e&&t.opt.cap?t.intro(1,performance.now()):t.ent<1&&(t.entT0=performance.now()),v())},panes({list:c,focus:x}){t.setPanes(c,performance.now()),t.fxTo=x,v()},pointer({x:c,y:x,on:u}){t.px=c,t.py=x,t.ptarget=u?1:0},press:({x:c,y:x})=>t.press(c,x),pulse:({x:c,y:x,s:u})=>t.pulse(c,x,u,performance.now()),scatter:({x:c,y:x,cols:u,ink:w})=>o&&t.scatter(c,x,u,w,performance.now()),intro({k:c}){t.intro(c,performance.now()),p()},visible({hidden:c}){i=c,c?P():p()},fonts(){dA(),t.resetFonts(),v()},stats:(c,x)=>x({cost:d.cost,gpu:t.gpuMs,quality:t.quality,every:d.every,display:d.display,running:o,renderer:t.renderer?.kind})};return{handle:(c,x)=>g[c.type]?.(c,x)}}export{rt as a,lt as b,ae as c};

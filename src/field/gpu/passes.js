// The passes that turn a scene's picture of light into the page's background: light to characters,
// glow, the characters themselves, then the glass. GLSL ES 3.00; textures are stored top row first.
import { GLYPHS } from '../glyphs.js';

export const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

// without float targets, light is packed into 8 bits as a square root
const TOP = `#version 300 es
precision highp float;precision highp int;
#ifdef PACK
#define UN(c) ((c)*(c)*16.)
#define PK(c) sqrt((c)/16.)
#else
#define UN(c) (c)
#define PK(c) (c)
#endif
out vec4 o;
`;

// light to characters, one texel per cell: character, ground behind it, big or small
export const PICK = `${TOP}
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
 o=vec4(g/255.,fill,0.,1.);}`;

// what glows: only light above the threshold, eased in, so a dim field never turns to haze
export const BRIGHT = `${TOP}
uniform sampler2D S;uniform vec2 N;uniform float TH;
void main(){vec2 u=gl_FragCoord.xy/N,d=.5/N;vec3 s=vec3(0.);float w=0.;
 for(int i=0;i<4;i++){vec3 c=UN(texture(S,u+d*vec2(i&1,i>>1)*1.-d*.5).rgb);float m=max(c.r,max(c.g,c.b));
  c*=max(0.,m-TH)/(m+1e-4);float k=1./(1.+m*.25);s+=c*k;w+=k;}
 o=vec4(PK(s/w),1.);}`;

export const DOWN = `${TOP}
uniform sampler2D S;uniform vec2 N;
void main(){vec2 u=gl_FragCoord.xy/N,d=.5/N;vec3 s=UN(texture(S,u).rgb)*4.;
 s+=UN(texture(S,u+d).rgb)+UN(texture(S,u-d).rgb)+UN(texture(S,u+vec2(d.x,-d.y)).rgb)+UN(texture(S,u-vec2(d.x,-d.y)).rgb);
 o=vec4(PK(s/8.),1.);}`;

export const UP = `${TOP}
uniform sampler2D S,B;uniform vec2 N,ND;uniform float W;
void main(){vec2 u=gl_FragCoord.xy/N,d=1./ND;vec3 s=vec3(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=UN(texture(S,u+d*vec2(i,j)).rgb)*float((2-abs(i))*(2-abs(j)));
 o=vec4(PK(UN(texture(B,u).rgb)+s/16.*W),1.);}`;

const GRADE = `
uniform float MONO,GLOW,LIFT;uniform vec3 TINT;
vec3 grade(vec3 c){if(MONO<.5)return c;float l=dot(c,vec3(.3,.59,.11));l=mix(l,max(c.r,max(c.g,c.b)),.35);
 return MONO<1.5?vec3(l):TINT*l*1.25+vec3(.5)*max(0.,l-1.1);}
// bright light keeps its colour, then burns toward white
vec3 tone(vec3 c){float m=max(c.r,max(c.g,c.b))+1e-5;float t=pow(1.-exp(-1.45*m),.74);return mix(c/m,vec3(1.),smoothstep(1.4,7.,m)*.75)*t;}
float nz(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
`;

export const COMPOSE = `${TOP}
uniform sampler2D S,K,B,AF,AC;uniform vec2 RES,N;uniform float FD,CD,TF,TC,CODE;${GRADE}
const float G=${GLYPHS.length}.;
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
 o=vec4(c+nz(gl_FragCoord.xy)/255.,1.);}`;

// one-bit pictures, as on the design system's cover: square grains, ordered dither
export const GRAIN = `${TOP}
uniform sampler2D S,B;uniform vec2 RES,N;uniform float FD;${GRADE}
float bayer(ivec2 p){int x=p.x&7,y=p.y&7;x^=y;int v=((x&1)<<5)|((y&1)<<4)|((x&2)<<2)|((y&2)<<1)|((x&4)>>1)|((y&4)>>2);return (float(v)+.5)/64.;}
void main(){vec2 p=vec2(gl_FragCoord.x,RES.y-gl_FragCoord.y);vec2 q=p/FD;ivec2 c=ivec2(q);
 vec3 l=grade(UN(texelFetch(S,c,0).rgb))*LIFT;float v=max(l.r,max(l.g,l.b));v=v*1.03-.03;
 vec2 f=fract(q)*FD;float e=max(1.,floor(FD*.24+.25));
 float on=step(bayer(c),v)*step(f.x,FD-e+.01)*step(f.y,FD-e+.01);
 vec3 ink=MONO>1.5?mix(TINT,vec3(1.),.15):vec3(.96);
 vec3 b=tone(grade(UN(texture(B,q/N).rgb))*GLOW);
 vec3 c3=ink*on;c3=1.-(1.-c3)*(1.-b);o=vec4(c3+nz(gl_FragCoord.xy)/255.,1.);}`;

// ---- plain: the field keeps clear of each part of the page --------------------------------
// one texel per cell: r, whether anything is drawn there; g, how much it thickens along the edge
export const MAX_PANES = 64;
export const KEEP = `${TOP}
uniform vec4 BOX[${MAX_PANES}];uniform float ON[${MAX_PANES}],COUNT,CL,C;
uint uh(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;return v.x^(v.x>>16u);}
void main(){vec2 c=floor(gl_FragCoord.xy),p=(c+.5)*CL;float h=float(uh(uvec2(c))>>8u)/16777216.,u=C*.5,keep=1.,edge=0.;
 for(int i=0;i<int(COUNT);i++){if(h>=ON[i])continue;vec4 b=BOX[i];vec2 m=(b.xy+b.zw)*.5,s=(b.zw-b.xy)*.5;float r=min(10.,min(s.x,s.y));
  float d=(length(max(abs(p-m)-s+r,0.))-r)/u;if(d<1.5)keep=0.;else if(d<3.7)edge=max(edge,1.-(d-1.5)/2.2);}
 o=vec4(keep,edge*keep,0.,1.);}`;

// ---- glass -------------------------------------------------------------------------------
// the light itself, a few hundred texels wide, is what gets blurred, never the full-size picture
export const GATHER = `${TOP}
uniform sampler2D S;uniform vec2 N;${GRADE}
void main(){vec2 u=gl_FragCoord.xy/N,d=.25/N;vec3 s=vec3(0.);
 for(int j=0;j<2;j++)for(int i=0;i<2;i++)s+=tone(grade(UN(texture(S,u+d*(vec2(i,j)*2.-1.)).rgb))*LIFT);
 s*=.25;o=vec4(s*(.25+.4*max(s.r,max(s.g,s.b))),1.);}`;

export const BLUR = `${TOP}
uniform sampler2D S;uniform vec2 N,STEP;
void main(){vec2 u=gl_FragCoord.xy/N;vec3 c=texture(S,u).rgb*.227;
 c+=(texture(S,u+STEP*1.385).rgb+texture(S,u-STEP*1.385).rgb)*.316;
 c+=(texture(S,u+STEP*3.231).rgb+texture(S,u-STEP*3.231).rgb)*.0702;o=vec4(c,1.);}`;

// a pane: frameless, tinted, its edge melting into the field; it arrives cell by cell in an
// ordered dither, like everything else on the page
export const PANE = `${TOP}
uniform sampler2D S;uniform vec2 RES,FULL;uniform vec4 BOX;uniform float RAD,FROST,TINTED,NOISE,ON,FD;
float bayer2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bayer(vec2 a){return bayer2(a*.5)*.25+bayer2(a);}
void main(){vec2 p=vec2(gl_FragCoord.x,RES.y-gl_FragCoord.y);
 vec2 c=(BOX.xy+BOX.zw)*.5,h=(BOX.zw-BOX.xy)*.5;float rad=min(RAD,min(h.x,h.y));
 vec2 q=abs(p-c)-h+rad;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-rad;
 float m=clamp(.5-d,0.,1.); // a hard edge, smooth over one pixel only
 if(ON<1.&&bayer(p/FD)>=ON)m=0.;
 if(m<=0.)discard;
 vec3 b=texture(S,p/FULL).rgb;
 b*=1.9-1.25*TINTED;
 float l=max(b.r,max(b.g,b.b));b*=1./(1.+l*(1.6+5.*TINTED)); // light under text stays dark enough to read it
 // no blur is clear glass: the characters stay, only darker; they are gone from a third of the way
 float veil=mix(.42+.4*TINTED,1.,smoothstep(0.,.34,FROST));
 vec3 g=b*smoothstep(0.,.34,FROST)+vec3(.018,.019,.022)*(1.+FROST);
 float n=fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453)-.5;g+=n*NOISE*(.03+.17*NOISE);
 o=vec4(g,m*veil);}`;

// ---- the clock's grains: one character each, over the glass ----------------------------------
export const BITS_VERT = `#version 300 es
in vec3 b;uniform vec2 RES;uniform float FD;out float v;
void main(){vec2 p=(floor(b.xy+.5)+.5)*FD;gl_Position=vec4(p.x/RES.x*2.-1.,1.-p.y/RES.y*2.,0.,1.);gl_PointSize=FD;v=b.z;}`;
export const BITS = `${TOP}
in float v;uniform sampler2D AF;uniform float TF;
void main(){float g=clamp(floor(sqrt(v)*9.6),1.,9.);vec2 l=clamp(gl_PointCoord,.5/TF,1.-.5/TF);
 o=vec4(vec3(sqrt(v)),texture(AF,vec2((g+l.x)/${GLYPHS.length}.,l.y)).a);}`;

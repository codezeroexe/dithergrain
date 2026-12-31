import { rgb } from '../../math.js';
import { LOOKS } from '../../looks.js';
import { MAP, MID, distances } from '../../tide-mark.js';

// Ripple. The Nihilum mark, and its own outline repeated round it without end; line and gap are
// equal and travel outward. Not made of characters: it is drawn sharp, straight onto the page.
export default {
  mode: 'lines',
  map: { ...MAP, make: distances },
  frag: `#version 300 es
precision highp float;precision highp int;
uniform sampler2D D;       // distances on a grid
uniform vec2 AT;           // the middle of the mark, css px
uniform vec3 G,L,F,M;      // ground, lines, the mark; the pointer
uniform vec4 PR[6];        // presses: x, y, age
uniform float S,W,T,E,FAR; // px to a unit, px from line to line, time, entrance, the farthest corner
uniform float PX,FLIP;     // css px to a sample; the page's height where rows run upward, or 0
out vec4 o;
float far(vec2 p){
 vec2 u=((p-AT)/S+vec2(${MID}.)-vec2(${MAP.x}.,${MAP.y}.))*${MAP.fine}.,c=clamp(u,vec2(0.),vec2(${MAP.w - 1}.,${MAP.h - 1}.)-.001),f=fract(c);ivec2 i=ivec2(c);
 float a=mix(texelFetch(D,i,0).r,texelFetch(D,i+ivec2(1,0),0).r,f.x),b=mix(texelFetch(D,i+ivec2(0,1),0).r,texelFetch(D,i+ivec2(1),0).r,f.x);
 return (mix(a,b,f.y)+length(u-c)/${MAP.fine}.)*S;}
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
 o=vec4(c,1.);}`,
  uniforms(F) {
    const { opt, W, H } = F;
    const [lines, ground, mark] = colorsOf(opt);
    const s = (Math.max(W, H) / 420) * (0.4 + (opt.knob ?? LOOKS.ripple.knob.def) * 2.4);
    const at = [F.focusX() * W, H / 2];
    return {
      AT: at,
      G: ground,
      L: lines,
      F: mark,
      S: s,
      W: 14 * s * 2 ** (1 - 2 * opt.density),
      FAR: Math.hypot(Math.max(at[0], W - at[0]), Math.max(at[1], H - at[1])),
    };
  },
};

// lines, ground, mark
export function colorsOf(opt) {
  const { palettes } = LOOKS.ripple;
  if (opt.ink) return [rgb(opt.ink), palettes.Ink[1], rgb(opt.ink)];
  if (!opt.color) return [palettes.Ink[0], palettes.Ink[1], palettes.Ink[0]];
  return palettes[opt.palette] || palettes.Ink;
}

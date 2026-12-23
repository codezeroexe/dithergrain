import { MX } from '../../glyphs.js';
// Matrix rain. Two depths of falling code: big characters near, small ones far behind, heads hot
// enough to glow.
export default {
  threshold: 0.8,
  glow: 1.15,
  body: 0.1,
  edge: 9,
  mode: 'code',
  ss: 1,
  lift: 1.15,
  frag: `
const int MXN=${MX.length};const float MXG[${MX.length}]=float[${MX.length}](${MX.map((v) => v + '.').join(',')});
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
}`,
};

// Contour. A survey map of slowly moving ground: exact lines at any size, drawn in strokes that run
// along the slope, with shaded relief and water in the low places.
export default {
  threshold: 1.1,
  glow: 0.35,
  body: 0.12,
  edge: 0.45,
  mode: 'code',
  ss: 1,
  lift: 1.25,
  frag: `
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
}`,
};

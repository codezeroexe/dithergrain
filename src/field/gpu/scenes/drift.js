// Drift. The 4.0 fog's shape, wind and black gaps, drawn at the fine resolution of the other
// scenes: two depths of banks that roll like slow surf, combed into strands along the flow, their
// crests lit from above and their bellies left dark.
export default {
  threshold: 1.05,
  glow: 0.6,
  spread: 0.75,
  body: 0.34,
  frag: `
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
}`,
};

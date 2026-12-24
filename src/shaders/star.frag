varying vec2 vUv;
uniform float uTime,uMorph;
uniform vec3 uGold;
void main(){
  vec2 p=(vUv-.5)*2.;
  float r=length(p);
  float a=atan(p.x,p.y);
  float f=abs(mod(a+.6283185,1.256637)-.6283185);
  float edge=.188*.309/cos(f-1.256637);
  float shape=1.-smoothstep(edge-.007,edge+.007,r);
  float shimmer=.87+.13*sin(uTime*2.7);
  vec3 light=uGold*(.12*exp(-r*4.)+1.6*exp(-r*13.))*shimmer;
  light+=mix(uGold,vec3(1.),.26)*shape*(1.9+1.4*sin(a*5.)+1.2*smoothstep(edge-.03,edge,r));
  vec2 b=abs(p);
  float ray=exp(-b.x*160.)*exp(-b.y*4.5)+exp(-b.y*235.)*exp(-b.x*5.2);
  ray+=.45*exp(-abs(b.x-b.y)*155.)*exp(-r*6.);
  light+=uGold*ray*shimmer*2.+vec3(4.)*exp(-r*24.);
  gl_FragColor=vec4(light*(1.-smoothstep(.6,1.,r))*(1.-smoothstep(.0,.55,uMorph)),1.);
}

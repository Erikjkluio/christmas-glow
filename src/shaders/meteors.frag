uniform vec3 uGold;
varying vec3 vLocal;
varying float vLight;
void main(){
  float x=vLocal.x;
  float d=abs(vLocal.y);
  float falloff=max(0.,1.-abs(x));
  float tail=step(0.,x)*falloff*falloff*(exp(-d*24.)+.084*exp(-d*4.));
  float head=exp(-length(vLocal.zy)*7.6);
  vec3 tint=mix(vec3(.48,.69,1.),uGold,.24);
  gl_FragColor=vec4(vLight*(tint*tail*1.45+head*vec3(2.8,3.1,3.5)),1.);
}

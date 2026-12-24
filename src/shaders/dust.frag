varying vec3 vColor;
varying float vType;
void main(){
  vec2 p=abs(gl_PointCoord*2.-1.);
  float r=dot(p,p);
  if(r>1.)discard;
  float light=exp(-15.*r)+.125*exp(-3.*r);
  if(vType>.5) light=exp(-80.*r)*2.+exp(-min(p.x,p.y)*62.)*pow(1.-max(p.x,p.y),2.)+.08*exp(-4.*r);
  if(vType>1.5) light=.36*(1.-smoothstep(.16,1.,r))+.23*exp(-r*6.);
  gl_FragColor=vec4(vColor*light,1.);
}

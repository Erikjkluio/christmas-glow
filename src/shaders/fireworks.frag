varying vec3 vLight;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  gl_FragColor=vec4(vLight*(1.6*exp(-r*15.)+.16*exp(-r*3.6)),1.);
}

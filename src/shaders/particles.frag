varying vec3 vColor;
varying float vFlare;
void main(){
  vec2 p = abs(gl_PointCoord*2.-1.);
  float r = dot(p,p);
  if(r>1.) discard;
  float light = 1.75*exp(-r*22.)+.24*exp(-r*5.)+.036*exp(-r*2.5);
  if(vFlare>.5){
    light = 3.5*exp(-r*120.)+.24*exp(-r*12.)+.04*exp(-r*3.);
    light += exp(-min(p.x,p.y)*56.)*pow(1.-max(p.x,p.y),2.)*1.6;
  }
  gl_FragColor=vec4(vColor*light,1.);
}

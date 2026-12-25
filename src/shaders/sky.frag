uniform sampler2D uNoise;
uniform float uAspect,uTime,uMorph,uTheme;
uniform vec3 uMeteor;
varying vec2 vUv;

float clouds(vec2 p){
  float v=0.,a=.5;
  for(int i=0;i<6;i++){
    v+=texture2D(uNoise,p/256.).r*a;
    p=mat2(1.8,1.1,-1.1,1.8)*p+43.;
    a*=.54;
  }
  return v;
}
void main(){
  vec2 p=(vUv-.5)*vec2(uAspect,1.);
  vec2 n=vec2(p.x,p.y-p.x*.38);
  float mist=clouds(n*vec2(5.,11.)+vec2(45.,73.));
  float band=exp(-pow(abs(n.y+.035+(mist-.52)*.44)*4.4,2.));
  float cloud=pow(max(mist-.23,0.),2.6)*(band*3.+.42);
  vec3 col=vec3(.0027,.006,.017)+vec3(.016,.044,.112)*cloud;
  col+=vec3(.002,.009,.029)*exp(-5.*dot(p,p));
  col+=vec3(.004,.009,.022)*exp(-abs(p.y+.255)*15.)*(1.-uMorph);
  if(uTheme>2.5){
    col=vec3(col.b*.43,col.g*.56,col.b*1.26);
    col+=vec3(.05,.004,.045)*cloud*band;
  }
  col*=1.-.77*smoothstep(.21,.83,length(vec2(vUv.x-.5,p.y)*vec2(1.,1.25)));
  col+=.0008*(texture2D(uNoise,gl_FragCoord.xy/256.).r-.5);
  if(uMeteor.x>0.&&uMeteor.x<1.){
    vec2 d=p-uMeteor.yz;
    d=mat2(.86,-.51,.51,.86)*d;
    float fade=sin(uMeteor.x*3.14159);
    float tail=step(0.,d.x)*max(0.,1.-d.x/.29);
    col+=vec3(.75,.84,1.)*fade*(3.*exp(-length(d)*640.)+tail*tail*(exp(-abs(d.y)*1400.)+.07*exp(-abs(d.y)*170.)));
  }
  gl_FragColor=vec4(col,1.);
}

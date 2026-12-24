attribute vec4 aData;
uniform float uWidth,uTime,uScale,uPixel,uMorph,uAspect;
uniform vec3 uGold;
varying vec3 vColor;
varying float vType;
void main(){
  float kind=aData.x, size=aData.y, seed=aData.z, phase=aData.w;
  vec3 p=position;
  float t=uTime;
  float pulse=.66+.34*sin(t*(.55+seed)+phase);
  vColor=mix(vec3(.52,.68,1.),uGold,step(.62,seed))*pulse;
  vType=0.;
  float scale=uPixel;
  if(kind<3.){
    if(kind<.5){
      vColor*=.12+.8*seed*seed;
      if(size>9.) {vType=1.;vColor*=2.;}
    } else {
      p.y=fract(p.y-t*(.008+.019*seed));
      p.x+=.026*sin(t*.3+phase);
      vColor*=.64;
      if(kind>1.5){vType=2.;vColor*=.26;}
    }
    gl_Position=vec4(2.*p.xy-1.,.99,1.);
  }else if(kind<8.){
    float a=t*.045*(kind-2.);
    p.xz=uWidth*mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
    vColor=uGold*pulse*(.12+seed*.95)*(.55+.45*sin(atan(p.x,p.z)*3.+a*3.));
    if(kind>6.5)vColor*=.64;
    vColor*=1.-smoothstep(0.,.67,uMorph);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    scale=uScale;
  }else{
    float x=p.x-.5;
    float y=.225+p.y+.055*sin(10.*x+p.z*1.4+.2*sin(t*.27))+.12*x*x;
    gl_Position=vec4(2.*x,y*2.-1.,.99,1.);
    vColor=mix(vec3(.31,.54,1.),uGold,step(.48,seed))*pulse*.52*smoothstep(.08,.42,abs(x))*(1.-uMorph);
  }
  gl_PointSize=clamp(size*scale,1.,64.);
}

uniform float uAspect,uPixel,uTime;
uniform vec4 uBurst;
uniform vec3 uColor,uGold;
attribute vec3 aData;
varying vec3 vLight;

void main(){
  float elapsed=uTime-uBurst.z;
  float seed=aData.x;
  float trail=aData.y;
  float age=elapsed-.67;
  float scale=clamp(uAspect*.77,.38,1.);
  vec2 p=vec2((uBurst.x-.5)*uAspect,.5-uBurst.y);
  float pointSize=0.;
  vLight=vec3(0.);
  if(age<0.){
    // A curved, slowing launch. Use only a few strands until detonation.
    if(aData.z<.043 && elapsed>=0.){
      float t=max(0.,elapsed/.67-.3*trail);
      float h=1.-t;
      p.y-=h*(1.+h)*(.25+p.y*.2)*scale;
      p.x+=h*(uBurst.w-.5)*.19*scale+sin(seed*82.+trail*3.)*.004*trail;
      pointSize=6.-3.*trail;
      vLight=mix(uGold,vec3(1.),.38)*(1.-trail)*smoothstep(0.,.14,t)*.9;
    }
  }else{
    float life=1.1+seed*.88;
    float t=max(0.,age-trail*(.105+.22*min(age,1.)));
    float angle=uBurst.w*6.283;
    vec2 velocity=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xy;
    float drag=1.-exp(-2.3*t);
    float radius=.13+.084*uBurst.w;
    vec2 offset=velocity*radius*drag;
    offset.y-=.066*t*t;
    offset.x+=.012*t*t;
    p+=offset*scale/(1.-position.z*drag*.13);
    float ember=1.-smoothstep(.4*life,life,age);
    float flicker=.78+.22*sin(36.*t+seed*81.);
    float hot=exp(-age*6.);
    vec3 color=mix(uColor,uGold,step(.76,seed));
    color=mix(color,vec3(1.),.28*hot+.24*step(.93,seed));
    float strength=trail==0.?2.4:.38*pow(1.-trail,2.);
    // Attenuate the first samples so the launch point stays small under bloom.
    vLight=color*ember*flicker*strength*smoothstep(0.,.07,t);
    pointSize=trail==0.?5.6+seed*3.6:3.8;
  }
  gl_Position=vec4(p*vec2(2./uAspect,2.),.97,1.);
  gl_PointSize=clamp(uPixel*pointSize*mix(.72,1.,scale),1.,32.);
  if(pointSize==0.||elapsed>2.75)gl_Position.xy=vec2(3.);
}

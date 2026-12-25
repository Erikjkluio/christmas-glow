attribute vec4 aSeed;
uniform float uAspect,uTime,uStart;
varying vec3 vLocal;
varying float vLight;
float hash(float x){return fract(sin(x)*43758.5453);}
void main(){
  float elapsed=uTime-uStart;
  float cycle=elapsed/(3.4+2.7*aSeed.y)+aSeed.x;
  float id=floor(cycle)+aSeed.z*11.;
  float phase=fract(cycle);
  float fly=phase*(2.2+aSeed.w);
  float scale=min(1.,uAspect*1.13);
  float angle=.49+.23*aSeed.z;
  vec2 dir=vec2(cos(angle),sin(angle));
  vec2 origin=vec2((hash(id+7.)-.5)*uAspect,.03+hash(id+14.)*.41);
  vec2 head=origin-dir*(fly-.55)*.65*scale;
  float len=(.13+.19*aSeed.w)*scale;
  float dx=mix(-.018,len,uv.x);
  vec2 p=head+dir*dx+vec2(-dir.y,dir.x)*(uv.y-.5)*.035;
  gl_Position=vec4(p*vec2(2./uAspect,2.),.98,1.);
  vLocal=vec3(dx/len,uv.y*2.-1.,dx/.0175);
  float clearCenter=smoothstep(.04,.25,abs(head.x/uAspect));
  float clearTitle=1.-smoothstep(.29,.45,head.y);
  vLight=smoothstep(0.,.2,fly)*(1.-smoothstep(.65,1.,fly))*(.24+.76*clearCenter)*clearTitle;
}

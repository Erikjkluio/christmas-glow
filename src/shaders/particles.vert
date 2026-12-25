attribute vec3 aTreePos, aGalaxyPos, aColor;
attribute float aSize, aPhase, aRandom;
uniform float uWidth, uTime, uMorph, uScale, uSize, uAngle, uGalaxyScale, uTheme, uDensity;
varying vec3 vColor;
varying float vFlare;

mat2 rot(float t) {
  float s=sin(t), c=cos(t);
  return mat2(c,s,-s,c);
}
void main(){
  float m = smoothstep(0.0, 1.0, uMorph);
  float swirl = sin(uMorph*3.14159265);
  vec3 pos = mix(aTreePos, aGalaxyPos, smoothstep(0.0, 1.0, uMorph));
  pos.y -= (1.0-m)*3.15;
  float dist = length(aGalaxyPos.xz);
  float spin = uAngle*(1.0+m)+m*.7*sin(uAngle)/(1.0+dist);
  pos.xz = rot(spin+swirl*(2.5+aRandom*1.8+pos.y*.6))*pos.xz;
  pos += swirl*vec3(cos(aPhase),.65*sin(aPhase*5.0),sin(aPhase))*(.35+aRandom*1.7);
  pos.xz *= mix(uWidth,1.,m);
  pos *= mix(1.0,uGalaxyScale,m);
  float portrait = 1.0-smoothstep(.55,.94,uGalaxyScale);
  pos.yz = rot(m*(.53+.2*portrait))*pos.yz;
  pos.xy = rot(m*(.24+.48*portrait))*pos.xy;
  vec4 mv = modelViewMatrix * vec4(pos,1.0);
  gl_Position = projectionMatrix*mv;
  float flicker = .5+.5*sin(uTime*(1.5+2.3*aRandom)+aPhase);
  float pointSize = aSize*uSize*uScale*(.85+.24*flicker)*17.0/max(1.0,-mv.z);
  gl_PointSize = clamp(pointSize,1.0,64.0);
  bool ribbon = gl_VertexID >= CROWN;
  vec3 col = aColor;
  if(uTheme>.5 && uTheme<1.5) col = mix(vec3(.11,.43,1.),vec3(.88,.99,1.),aColor.b);
  if(uTheme>1.5 && uTheme<2.5) col = mix(vec3(1.,.13,.37),vec3(1.,.87,.84),aColor.b);
  if(uTheme>2.5){
    col=mix(vec3(.25,.045,1.),vec3(.89,.28,1.),aRandom);
    col=mix(col,vec3(.84,.69,1.),ribbon?.72:aColor.b*.63);
    col=mix(col,vec3(.19,.34,1.),m*smoothstep(1.5,5.,dist)*.64);
  }
  if(uTheme<.5) col=mix(col,vec3(.37,.62,1.),m*smoothstep(1.,4.8,dist)*(.42+.58*aRandom));
  float energy = (.25+.75*flicker*flicker)*mix(.8,1.35,aRandom);
  if(aSize>7.) energy*=2.0;
  if(ribbon) energy*=mix(1.45,1.0,m); else energy*=mix(.54,1.0,m);
  float depth = smoothstep(-2.0,1.6,-mv.z-length(cameraPosition));
  float face = mix(1.0, .085, depth);
  vColor = col*energy*mix(face,.42,m)*uDensity;
  vFlare = step(18.,aSize);
}

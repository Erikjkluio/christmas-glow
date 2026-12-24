import * as T from 'three'
import { randomSource, TAU, height } from './particles'
import sky from '../shaders/sky.frag?raw'
import star from '../shaders/star.frag?raw'
import dustVertex from '../shaders/dust.vert?raw'
import dustFragment from '../shaders/dust.frag?raw'

export function atmosphere(
  scene: T.Scene,
  uniforms: NonNullable<T.ShaderMaterialParameters['uniforms']>,
  mobile: boolean,
) {
  const rand = randomSource(2412)
  const additive = {
    transparent: true,
    blending: T.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  }
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rand() * 256),
    256,
    256,
    T.RedFormat,
  )
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.needsUpdate = true
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, uNoise: { value: noise } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: sky,
      depthTest: false,
      depthWrite: false,
    }),
  )
  backdrop.frustumCulled = false
  scene.add(backdrop)
  const topper = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      ...additive,
      vertexShader: `varying vec2 vUv;
      uniform float uMorph;
      void main(){
        vUv=uv;
        vec4 mv = modelViewMatrix*vec4(0.,0.,0.,1.);
        mv.xy += position.xy*3.0*(1.-smoothstep(0.,.8,uMorph));
        gl_Position = projectionMatrix*mv;
      }`,
      fragmentShader: star,
    }),
  )
  topper.position.y = height - 3.15 + 0.18
  scene.add(topper)

  const points: number[] = [],
    data: number[] = []
  function add(x: number, y: number, z: number, kind: number, size: number) {
    points.push(x, y, z)
    data.push(kind, size, rand(), TAU * rand())
  }
  // Screen-space stars, drifting snow and foreground bokeh.
  for (let i = 0; i < (mobile ? 1350 : 3450); i++) {
    const q = rand()
    add(rand(), rand(), 0, 0, q < 0.016 ? 10 + rand() * 24 : 1 + rand() ** 3 * 5)
  }
  for (let i = 0; i < (mobile ? 105 : 245); i++) add(rand(), rand(), 0, 1, 1 + rand() ** 3 * 8)
  for (let i = 0; i < (mobile ? 14 : 36); i++) add(rand(), rand(), 0, 2, 7 + rand() ** 2 * 32)
  // Dense thin orbits, broken trails and scattered light near the ground.
  for (const [j, rad] of [1.82, 2.47, 2.94, 3.36].entries()) {
    const n = mobile ? 900 : 1800
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n
      const r = rad + (rand() - 0.5) * (rand() < 0.8 ? 0.024 : 0.21)
      add(Math.cos(a) * r, -3.15, Math.sin(a) * r, 3 + j, rand() ** 4 * 4 + 1.6)
    }
  }
  for (let i = 0; i < (mobile ? 1300 : 3600); i++) {
    const a = rand() * TAU,
      r = 1.25 + rand() ** 1.6 * 3.8
    add(Math.cos(a) * r, -3.15 + rand() ** 3 * 0.19, Math.sin(a) * r, 7, 1.3 + rand() ** 4 * 5)
  }
  // Gently curved trails of fine dust along the edges of the snowfield.
  for (let i = 0; i < (mobile ? 2300 : 6500); i++) {
    const x = rand(),
      s = rand()
    add(x, (rand() + rand() + rand() - 1.5) * (0.01 + rand() ** 3 * 0.15), s, 8, 1 + rand() ** 5 * 4)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('aData', new T.Float32BufferAttribute(data, 4))
  const dust = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      ...additive,
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
}

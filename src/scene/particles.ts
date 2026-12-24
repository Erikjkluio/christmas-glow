import * as T from 'three'
import vertexShader from '../shaders/particles.vert?raw'
import fragmentShader from '../shaders/particles.frag?raw'

export const TAU = 2 * Math.PI
export const height = 6.35
export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function particles(mobile: boolean, uniforms: T.ShaderMaterialParameters['uniforms']) {
  const rand = randomSource(1225)
  const normal = () => (rand() + rand() + rand() - 1.5) * 2
  const count = mobile ? 15000 : 35000
  const lights = mobile ? 3200 : 6200
  const n = count + lights
  const tree = new Float32Array(n * 3),
    galaxy = new Float32Array(n * 3)
  const color = new Float32Array(n * 3),
    size = new Float32Array(n)
  const phase = new Float32Array(n),
    noise = new Float32Array(n)
  const palette = [0xffa330, 0xffce79, 0xffedcf, 0xffac95, 0xcde4ff].map((c) => new T.Color(c))

  for (let i = 0; i < n; i++) {
    const ribbon = i >= count
    let r: number, a: number, y: number
    // Fan the tips out in clusters. The outer needles droop more than the core.
    if (!ribbon) {
      const t = 1 - Math.pow(rand(), 0.56)
      const f = t * TAU * 7.5
      a = rand() * TAU
      const scallop = Math.sin(a * 13 + 2 * Math.sin(f * 0.44)) * 0.55 + 0.3 * Math.cos(7 * a + f)
      const wave = f + 0.55 * scallop
      const radial = Math.pow(rand(), 0.4)
      const radius = 2.58 * (1 - t) * (0.85 + 0.15 * Math.sin(wave))
      r = radius * radial * (1 + 0.075 * scallop) + normal() * 0.043
      y =
        0.16 +
        t * (height - 0.16) +
        0.31 * (1 - radial) * (1 - t) -
        0.1 * scallop * (1 - t) +
        normal() * 0.047
      if (rand() < 0.048) {
        r += rand() * 0.32
        y += normal() * 0.15
      }
    } else {
      const band = (i - count) % 2
      const t = 1 - Math.pow(rand(), 0.78)
      const jitter = (rand() < 0.72 ? 0.012 : 0.068) * (1.15 - t * 0.55)
      a = t * TAU * 3.22 + band * 2.95 + 0.65
      r = 2.58 * (1 - t) * (0.98 + 0.026 * Math.sin(a * 3)) + normal() * jitter
      y = 0.27 + t * (height - 0.31) + 0.1 * Math.sin(a * 2 + 0.5) * (1 - t) + normal() * jitter
    }
    const z = r * Math.sin(a)
    tree.set([r * Math.cos(a), y, z], 3 * i)

    // Four logarithmic arms with a compact bulge and diffuse outer dust.
    const core = rand() < 0.14
    const dust = rand() < 0.19
    const radius = core ? rand() ** 0.85 * 0.97 : 0.27 + (dust ? 5.48 : 4.9) * rand() ** 0.86
    const angle =
      (Math.floor(rand() * 4) * TAU) / 4 +
      2.82 * Math.log(radius + 0.29) +
      normal() * (dust || core ? 1.6 : 0.105 + 0.19 / (radius + 0.25))
    galaxy.set(
      [
        radius * Math.cos(angle),
        normal() * (core ? 0.11 + 0.2 * radius : dust ? 0.42 : 0.08 + 0.18 / (radius + 0.6)),
        radius * Math.sin(angle),
      ],
      3 * i,
    )

    const k = rand()
    palette[
      ribbon ? (k < 0.66 ? 1 : 2) : k < 0.38 ? 0 : k < 0.64 ? 1 : k < 0.83 ? 2 : k < 0.97 ? 3 : 4
    ].toArray(color, i * 3)
    phase[i] = TAU * rand()
    noise[i] = rand()
    const bright = rand()
    size[i] =
      bright > 0.994 ? 19 + rand() * 16 : bright > 0.94 ? 7 + rand() * 6 : 2.1 + rand() ** 2 * 4.7
    if (ribbon) size[i] *= 1.1
  }
  const geo = new T.BufferGeometry()
  for (const [key, data] of Object.entries({
    aTreePos: tree,
    aGalaxyPos: galaxy,
    aColor: color,
    aSize: size,
    aPhase: phase,
    aRandom: noise,
  })) {
    geo.setAttribute(key, new T.BufferAttribute(data, data.length / n))
  }
  // Reuse the tree buffer for the renderer's draw count.
  geo.setAttribute('position', geo.getAttribute('aTreePos'))
  const mat = new T.ShaderMaterial({
    uniforms,
    defines: { CROWN: count },
    vertexShader,
    fragmentShader,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  return points
}

import * as T from 'three'
import { randomSource } from './particles'
import meteorVertex from '../shaders/meteors.vert?raw'
import meteorFragment from '../shaders/meteors.frag?raw'
import fireworkVertex from '../shaders/fireworks.vert?raw'
import fireworkFragment from '../shaders/fireworks.frag?raw'

type SkyUniforms = {
  uTime: T.IUniform<number>
  uAspect: T.IUniform<number>
  uGold: T.IUniform<T.Color>
  uPixel: T.IUniform<number>
}

const glow = {
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  depthTest: false,
}

export function celebration(scene: T.Scene, u: SkyUniforms, mobile: boolean) {
  const random = randomSource(20261225)
  // One small quad per streak avoids doing a full-screen pass for each meteor.
  const sheet = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry(1, 1)
  sheet.setIndex(plane.index)
  sheet.setAttribute('position', plane.getAttribute('position'))
  sheet.setAttribute('uv', plane.getAttribute('uv'))
  sheet.instanceCount = mobile ? 9 : 16
  const seeds = []
  for (let i = 0; i < sheet.instanceCount; i++) {
    seeds.push(i / sheet.instanceCount, random(), random(), random())
  }
  sheet.setAttribute('aSeed', new T.InstancedBufferAttribute(new Float32Array(seeds), 4))
  const rainStart = { value: 0 }
  const rain = new T.Mesh(
    sheet,
    new T.ShaderMaterial({
      ...glow,
      uniforms: { ...u, uStart: rainStart },
      vertexShader: meteorVertex,
      fragmentShader: meteorFragment,
    }),
  )
  rain.frustumCulled = false
  scene.add(rain)

  // The same immutable velocity buffer is reused by every shell. Trail samples
  // step backwards through the same ballistic curve as the luminous tip.
  const sparks = new T.BufferGeometry()
  const velocities: number[] = [],
    data: number[] = []
  const rays = mobile ? 94 : 170
  const trail = mobile ? 18 : 26
  for (let i = 0; i < rays; i++) {
    const z = (2 * (i + 0.5)) / rays - 1
    const a = i * 2.39996323 + random() * 0.09
    const r = Math.sqrt(1 - z * z) * (0.76 + 0.28 * random()) * (i % 5 === 0 ? 0.56 : 1)
    const phase = random()
    for (let j = 0; j < trail; j++) {
      velocities.push(r * Math.cos(a), r * Math.sin(a), z)
      data.push(phase, j / trail, i / rays)
    }
  }
  sparks.setAttribute('position', new T.Float32BufferAttribute(velocities, 3))
  sparks.setAttribute('aData', new T.Float32BufferAttribute(data, 3))
  const shells = Array.from({ length: mobile ? 3 : 5 }, () => {
    const burst = { value: new T.Vector4() }
    const color = { value: new T.Color() }
    const material = new T.ShaderMaterial({
      ...glow,
      uniforms: { ...u, uBurst: burst, uColor: color },
      vertexShader: fireworkVertex,
      fragmentShader: fireworkFragment,
    })
    const points = new T.Points(sparks, material)
    points.frustumCulled = false
    points.visible = false
    scene.add(points)
    return { points, burst, color }
  })
  const colors = [0xffb461, 0xb391ff, 0xff78aa, 0x64cfff, 0xffdd88]
  let index = 0
  let fireworks = true
  let nextShow = 1.4
  function launch(x: number, y: number, delay = 0) {
    if (!fireworks) return
    const shell = shells[index % shells.length]
    shell.burst.value.set(x, y, u.uTime.value + delay, random())
    shell.color.value.set(colors[index % colors.length]).lerp(u.uGold.value, 0.34)
    shell.points.visible = true
    index++
  }
  function show() {
    const side = random() > 0.5
    const x = 0.14 + random() * 0.09
    launch(side ? x : 1 - x, 0.26 + random() * 0.14)
    launch(side ? 1 - x : x, 0.32 + random() * 0.14, 0.62)
    if (!mobile) launch(side ? 0.27 : 0.73, 0.22 + random() * 0.1, 1.25)
    nextShow = u.uTime.value + 7 + random() * 5
  }
  return {
    rain(enabled: boolean) {
      rain.visible = enabled
      rainStart.value = u.uTime.value
    },
    fireworks(enabled: boolean) {
      fireworks = enabled
      if (enabled) show()
      else for (const shell of shells) shell.points.visible = false
    },
    tap(x: number, y: number) {
      // A tap starts closer to detonation because double-tap detection already waited.
      launch(x, y, -0.49)
      nextShow = u.uTime.value + 6
    },
    update() {
      const now = u.uTime.value
      if (fireworks && now >= nextShow) show()
      for (const shell of shells) {
        if (now - shell.burst.value.z > 2.8) shell.points.visible = false
      }
    },
  }
}

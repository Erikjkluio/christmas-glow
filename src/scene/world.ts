import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { particles } from './particles'
import { atmosphere } from './atmosphere'
import { celebration } from './celebration'

export function createWorld(canvas: HTMLCanvasElement, notify: (s: string) => void) {
  const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 700
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 100)
  camera.position.set(0, 0.84, 17)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.085
  controls.enablePan = false
  controls.minDistance = 9
  controls.maxDistance = 29
  controls.minPolarAngle = 0.36
  controls.maxPolarAngle = 1.82
  const scene = new T.Scene()
  const u = {
    uTime: { value: 0 },
    uAngle: { value: 0 },
    uMorph: { value: 0 },
    uScale: { value: 1 },
    uSize: { value: 1 },
    uPixel: { value: 1 },
    uAspect: { value: 1 },
    uMeteor: { value: new T.Vector3(-1, 0, 0) },
    uGalaxyScale: { value: 1 },
    uWidth: { value: 1 },
    uDensity: { value: 1 },
    uTheme: { value: 0 },
    uGold: { value: new T.Color(0xffbf6b) },
  }
  scene.add(particles(mobile, u))
  atmosphere(scene, u, mobile)
  const effects = celebration(scene, u, mobile)

  class ScaledBloom extends UnrealBloomPass {
    override setSize(w: number, h: number) {
      const scale = mobile ? 0.55 : 0.86
      super.setSize(Math.round(w * scale), Math.round(h * scale))
    }
  }
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer: false,
  })
  const composer = new EffectComposer(renderer, target)
  const bloom = new ScaledBloom(new T.Vector2(2, 2), 0.65, 0.42, 0.68)
  composer.addPass(new RenderPass(scene, camera))
  if (hdr) composer.addPass(bloom)
  composer.addPass(new OutputPass())

  let width = 0,
    height = 0
  function resolution(ratio: number) {
    renderer.setDrawingBufferSize(width, height, ratio)
    composer.setSize(canvas.width, canvas.height)
    uPixelScale(ratio)
  }
  function uPixelScale(ratio: number) {
    u.uPixel.value = ratio * Math.max(0.78, Math.min(height / 870, 1.6))
    u.uScale.value =
      (((ratio * height) / 870) * (mobile ? 1.24 : 1) * 12) / camera.getViewSize(17, new T.Vector2()).y
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    const aspect = width / height
    const viewHeight = Math.max(
      12.4,
      12.05 + (0.74 - aspect) * 5.2,
      height < 540 ? 13.9 : height < 651 ? 13.55 : height < 800 ? 13.15 : 0,
    )
    camera.aspect = aspect
    camera.fov = (2 * Math.atan(viewHeight / 34) * 180) / Math.PI
    camera.updateProjectionMatrix()
    u.uAspect.value = aspect
    u.uWidth.value = Math.min(1, (viewHeight * aspect) / 7.55)
    u.uGalaxyScale.value = Math.min(1, (viewHeight * aspect) / (aspect < 0.65 ? 11.7 : 12.25))
    u.uDensity.value = mobile ? 1.05 : 1
    resolution(Math.min(devicePixelRatio, mobile ? 1.5 : 2))
  }
  const api = {
    effects,
    targetMorph: 0,
    speed: 1,
    rotate(delta: number) {
      controls.rotateLeft(delta)
    },
    theme(id: number) {
      u.uTheme.value = id
      u.uGold.value.set([0xffbf6b, 0x94ceff, 0xff91b6, 0xc69aff][id])
    },
    bloom(value: number) {
      bloom.strength = value * 0.24
    },
    size(value: number) {
      u.uSize.value = value
    },
    capture() {
      const ratio = renderer.getPixelRatio()
      try {
        const longEdge = Math.max(width, height)
        const exportRatio = Math.min(
          renderer.capabilities.maxTextureSize / longEdge,
          Math.max(ratio, (mobile ? 1920 : 2560) / longEdge),
        )
        resolution(exportRatio)
        composer.render(0)
        return new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((blob) => (blob ? resolve(blob) : reject()), 'image/png'),
        )
      } finally {
        resolution(ratio)
        composer.render(0)
      }
    },
  }

  let raf = 0,
    last = 0,
    lost = false
  let nextMeteor = 4 + Math.random() * 4,
    start = -2,
    x = 0,
    y = 0
  function frame(now: number) {
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.12)
    last = now
    u.uTime.value += dt
    u.uAngle.value += dt * api.speed * 0.116
    u.uMorph.value += (api.targetMorph - u.uMorph.value) * (1 - Math.pow(0.94, 60 * dt))
    const t = u.uTime.value
    if (t > nextMeteor) {
      start = t
      nextMeteor = t + 4 + Math.random() * 4
      x = (Math.random() > 0.5 ? 0.37 : -0.12) * camera.aspect
      y = 0.28 + Math.random() * 0.22
    }
    const age = (t - start) / 1.17
    u.uMeteor.value.set(age, x - 0.54 * age, y - 0.32 * age)
    effects.update()
    controls.update(dt)
    composer.render(dt)
    raf = requestAnimationFrame(frame)
  }
  function updateLoop() {
    cancelAnimationFrame(raf)
    if (document.hidden || lost) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    lost = true
    updateLoop()
    notify('图形渲染暂时中断，正在恢复…')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    resize()
    updateLoop()
    notify('画面已恢复')
  })
  document.addEventListener('visibilitychange', updateLoop)
  window.addEventListener('resize', resize)
  new ResizeObserver(resize).observe(canvas)
  resize()
  updateLoop()
  return api
}

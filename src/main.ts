import './ui/style.css'
import { createWorld } from './scene/world'
import { setupUI } from './ui/controls'

let timer = 0
function notify(message: string) {
  const box = document.querySelector<HTMLElement>('#message')!
  box.textContent = message
  box.hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (box.hidden = true), 4200)
}
const canvas = document.querySelector<HTMLCanvasElement>('#scene')!
if (
  canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
) {
  const world = createWorld(canvas, notify)
  setupUI(canvas, world, notify)
} else {
  notify('此设备暂不支持 WebGL 2，请开启浏览器硬件加速后刷新。')
  clearTimeout(timer)
}

import { drawHand, interpret } from './hand'
import type { HandLandmarker } from '@mediapipe/tasks-vision'

export function setupHands(
  button: HTMLElement,
  morph: (v: number) => void,
  rotate: (d: number) => void,
  notify: (s: string) => void,
) {
  const panel = document.querySelector<HTMLElement>('#hands')!
  const canvas = panel.querySelector('canvas')!
  const text = document.querySelector<HTMLElement>('#tracking')!
  const label = button.querySelector('span')!
  let enabled = false,
    generation = 0,
    raf = 0
  let video: HTMLVideoElement | undefined,
    stream: MediaStream | undefined,
    detector: HandLandmarker | undefined

  function stop() {
    enabled = false
    generation++
    cancelAnimationFrame(raf)
    button.setAttribute('aria-pressed', 'false')
    panel.hidden = true
    label.textContent = '手势'
    if (video) {
      video.pause()
      video.srcObject = null
      video = undefined
    }
    stream?.getTracks().forEach((t) => t.stop())
    stream = undefined
    detector?.close()
    detector = undefined
    drawHand(canvas)
  }
  function failed(message: string) {
    stop()
    notify(message + '，仍可正常使用触控交互')
  }
  button.onclick = async () => {
    if (enabled) {
      stop()
      return
    }
    if (!window.isSecureContext) {
      notify('浏览器安全策略要求 HTTPS 才能调用摄像头，仍可正常使用触控交互')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      notify('浏览器不支持摄像头访问，仍可正常使用触控交互')
      return
    }
    enabled = true
    const token = ++generation
    button.setAttribute('aria-pressed', 'true')
    label.textContent = '取消'
    panel.hidden = false
    text.textContent = '等待摄像头授权…'
    try {
      const camera = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
      })
      if (token !== generation) {
        camera.getTracks().forEach((t) => t.stop())
        return
      }
      stream = camera
      camera.getVideoTracks()[0].onended = () => {
        if (token === generation) failed('摄像头已断开')
      }
      const feed = document.createElement('video')
      video = feed
      feed.playsInline = feed.muted = feed.autoplay = true
      feed.setAttribute('muted', '')
      feed.srcObject = camera
      await feed.play()
      if (token !== generation) return
      text.textContent = '正在加载手势模型…'
      const { loadDetector } = await import('./detector')
      if (token !== generation) return
      const model = await loadDetector()
      if (token !== generation) {
        model.close()
        return
      }
      detector = model
      label.textContent = '手势'
      const read = interpret(morph, rotate)
      let last = -100,
        lastFrame = -1
      const interval = 1000 / (matchMedia('(pointer:coarse)').matches ? 17 : 24)
      function tick(now: number) {
        if (generation !== token) return
        if (
          !document.hidden &&
          feed.readyState >= 2 &&
          now - last >= interval &&
          lastFrame !== feed.currentTime
        ) {
          last = now
          lastFrame = feed.currentTime
          try {
            const hand = model.detectForVideo(feed, now).landmarks[0]
            drawHand(canvas, hand)
            text.textContent = read(hand, feed.videoWidth / feed.videoHeight)
          } catch {
            failed('手势识别暂时不可用')
            return
          }
        }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    } catch (err) {
      if (generation !== token) return
      const reason = (err as Error).name
      failed(
        reason === 'NotAllowedError'
          ? '未获得摄像头权限'
          : reason === 'NotFoundError'
            ? '未找到摄像头'
            : stream
              ? '手势模型或视频加载失败'
              : '摄像头暂时不可用',
      )
    }
  }
  window.addEventListener('pagehide', stop)
}

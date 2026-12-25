import type { createWorld } from '../scene/world'
import { setupHands } from '../gestures/controller'
import { setupMusic } from './music'

export function setupUI(
  canvas: HTMLCanvasElement,
  world: ReturnType<typeof createWorld>,
  notify: (s: string) => void,
) {
  const el = (selector: string) => document.querySelector<HTMLElement>(selector)!
  function date() {
    const d = new Date()
    const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
    let christmas = Date.UTC(d.getFullYear(), 11, 25)
    if (today > christmas) christmas = Date.UTC(d.getFullYear() + 1, 11, 25)
    const days = (christmas - today) / 86400000
    el('#countdown').textContent = days ? '还有 ' + days + ' 天' : '圣诞快乐'
  }
  date()
  setInterval(date, 30000)
  setupMusic(notify)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  for (const id of ['rain', 'fireworks'] as const) {
    const button = el('#' + id)
    function setEffect(enabled: boolean) {
      button.setAttribute('aria-pressed', String(enabled))
      world.effects[id](enabled)
      if (id === 'fireworks') el('#tap-tip').hidden = !enabled
    }
    if (reduced) setEffect(false)
    button.onclick = () => setEffect(button.getAttribute('aria-pressed') !== 'true')
  }

  function morph(value = 1 - world.targetMorph) {
    world.targetMorph = value
    el('#morph span').textContent = value ? '聚拢' : '散开'
    canvas.setAttribute('aria-label', (value ? '旋转星河' : '发光粒子圣诞树') + '，双击切换形态')
  }
  el('#morph').onclick = () => morph()
  let pendingSpark = 0,
    tap = 0,
    x = 0,
    y = 0,
    down = 0
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) {
      clearTimeout(pendingSpark)
      tap = down = 0
      return
    }
    if (Math.hypot(x - e.clientX, y - e.clientY) > 30) tap = 0
    down = performance.now()
    x = e.clientX
    y = e.clientY
  })
  canvas.addEventListener('pointermove', (e) => {
    if (down && Math.hypot(x - e.clientX, y - e.clientY) > 10) tap = down = 0
  })
  canvas.addEventListener('pointercancel', () => (tap = down = 0))
  canvas.addEventListener('pointerup', (e) => {
    const now = performance.now()
    if (e.isPrimary && down && !document.hidden && now - down < 330) {
      if (tap && now - tap < 350) {
        clearTimeout(pendingSpark)
        morph()
        tap = 0
      } else {
        tap = now
        const px = e.clientX / canvas.clientWidth,
          py = e.clientY / canvas.clientHeight
        pendingSpark = window.setTimeout(() => world.effects.tap(px, py), 350)
      }
    }
    down = 0
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(pendingSpark)
      tap = down = 0
    }
  })
  const settings = el('#settings')
  function panel(open: boolean) {
    settings.hidden = !open
    el('#prefs').setAttribute('aria-expanded', String(open))
  }
  el('#prefs').onclick = () => panel(!!settings.hidden)
  el('#close').onclick = () => panel(false)
  document.addEventListener('pointerdown', (e) => {
    if (!(e.target as HTMLElement).closest('#settings,#prefs')) panel(false)
  })
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') panel(false)
    if (
      e.code === 'Space' &&
      !e.repeat &&
      !el('#preview').matches('[open]') &&
      !(
        e.target instanceof HTMLInputElement ||
        (e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
      )
    ) {
      e.preventDefault()
      morph()
    }
  })
  for (const [id, change] of Object.entries({
    bloom: world.bloom,
    size: world.size,
    speed: (v: number) => (world.speed = v),
  })) {
    const input = el('#' + id) as HTMLInputElement
    const update = () => {
      change(input.valueAsNumber)
      input.nextElementSibling!.textContent = input.valueAsNumber.toFixed(2)
    }
    input.oninput = update
    update()
  }
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme]')
  buttons.forEach(
    (button, index) =>
      (button.onclick = () => {
        world.theme(index)
        document.documentElement.dataset.palette = String(index)
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
      }),
  )

  setupHands(el('#gesture'), morph, world.rotate, notify)
  const save = el('#save') as HTMLButtonElement
  save.onclick = async () => {
    save.disabled = true
    try {
      const url = URL.createObjectURL(await world.capture())
      const dialog = el('#preview') as HTMLDialogElement
      const link = dialog.querySelector('a')!
      link.href = url
      if (matchMedia('(pointer:coarse)').matches) {
        dialog.querySelector('img')!.src = url
        dialog.querySelector('button')!.onclick = () => dialog.close()
        dialog.onclose = () => URL.revokeObjectURL(url)
        dialog.showModal()
      } else {
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      }
    } catch {
      notify('截图暂时无法保存，请稍后重试')
    } finally {
      save.disabled = false
    }
  }
}

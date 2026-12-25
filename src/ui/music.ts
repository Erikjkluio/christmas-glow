export function setupMusic(notify: (s: string) => void) {
  const button = document.querySelector<HTMLButtonElement>('#music')!
  const volume = document.querySelector<HTMLInputElement>('#volume')!
  const track = new Audio()
  document.body.append(track)
  track.loop = true
  track.preload = 'none'
  let context: AudioContext | undefined
  let gain: GainNode | undefined
  let wanted = false
  let attempt = 0

  function level() {
    const n = volume.valueAsNumber / 100
    volume.nextElementSibling!.textContent = volume.value + '%'
    if (context && gain) gain.gain.setTargetAtTime(n, context.currentTime, 0.03)
    else track.volume = n
  }
  volume.oninput = level

  function status() {
    button.setAttribute('aria-pressed', String(wanted))
    button.title = wanted ? '暂停音乐' : '播放音乐'
    button.setAttribute('aria-label', button.title)
  }
  function update() {
    const id = ++attempt
    status()
    if (!wanted || document.hidden) {
      track.pause()
      void context?.suspend().catch(() => {})
      return
    }
    if (track.error) track.load()
    if (!track.src) {
      track.src = new URL(import.meta.env.BASE_URL + 'violet-snow.mp3', document.baseURI).href
      // iOS locks the media element volume. Route it through a gain node.
      if (window.AudioContext) {
        try {
          context = new AudioContext()
          gain = context.createGain()
          context.createMediaElementSource(track).connect(gain).connect(context.destination)
        } catch {
          gain = undefined
        }
      }
      if (gain) gain.gain.value = 0
      level()
    }
    // Start both during the same user gesture, including on mobile Safari.
    Promise.all([context?.resume(), track.play()]).catch(() => {
      if (attempt !== id) return
      wanted = false
      update()
      notify('音乐加载失败，请点音符重试')
    })
  }
  button.onclick = () => {
    wanted = !wanted
    if (wanted && volume.valueAsNumber === 0) {
      volume.value = '55'
      level()
    }
    update()
  }
  document.addEventListener('visibilitychange', () => {
    if (wanted) update()
  })
}

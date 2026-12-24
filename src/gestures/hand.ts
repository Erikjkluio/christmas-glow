type Point = { x: number; y: number }
const chains = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [17, 0],
]

export function drawHand(canvas: HTMLCanvasElement, hand?: Point[]) {
  const ctx = canvas.getContext('2d')!
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)
  if (!hand) return
  const points = hand.map((p) => ({ x: width * (1 - p.x), y: height * p.y }))
  ctx.strokeStyle = '#ffd38a'
  ctx.shadowColor = '#ffae4a'
  ctx.shadowBlur = 10
  ctx.lineWidth = 3
  ctx.beginPath()
  for (const chain of chains) {
    const start = points[chain[0]]
    ctx.moveTo(start.x, start.y)
    for (const i of chain.slice(1)) ctx.lineTo(points[i].x, points[i].y)
  }
  ctx.stroke()
  ctx.fillStyle = '#fff7e2'
  for (const p of points) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function interpret(morph: (v: number) => void, rotate: (d: number) => void) {
  let lastX: number | undefined
  let stable = -1,
    candidate = -1,
    frames = 0,
    ratio = 0
  return (hand: Point[] | undefined, aspect: number) => {
    if (!hand) {
      lastX = undefined
      stable = candidate = -1
      ratio = frames = 0
      return '请将手掌放入画面'
    }
    const distance = (i: number) => Math.hypot((hand[i].x - hand[0].x) * aspect, hand[i].y - hand[0].y)
    const palm = Math.max(0.01, distance(9))
    const current = [4, 8, 12, 16, 20].reduce((sum, i) => sum + distance(i), 0) / (5 * palm)
    ratio = ratio ? 0.6 * ratio + 0.4 * current : current
    const next = ratio > 1.49 ? 1 : ratio < 1.06 ? 0 : stable
    if (next !== candidate) {
      candidate = next
      frames = 0
    }
    if (++frames >= 3 && candidate >= 0 && candidate !== stable) {
      stable = candidate
      morph(stable)
    }
    const x = 1 - (hand[0].x + hand[9].x) / 2
    if (lastX !== undefined) {
      const dx = x - lastX
      if (Math.abs(dx) > 0.007 && Math.abs(dx) < 0.28) rotate(dx * 3.6)
      lastX += dx * 0.5
    } else lastX = x
    return stable === 1 ? '张开 · 星河' : stable === 0 ? '握拳 · 圣诞树' : '已识别手掌'
  }
}

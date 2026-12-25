import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { preview } from 'vite'
import { interpret } from '../src/gestures/hand.ts'

const changes = [],
  angles = []
const read = interpret(
  (v) => changes.push(v),
  (a) => angles.push(a),
)
function pose(ratio, frames, x = 0.5) {
  const hand = Array.from({ length: 21 }, () => ({ x, y: 0.8 }))
  hand[9].y = 0.6
  for (const i of [4, 8, 12, 16, 20]) hand[i].y -= 0.2 * ratio
  for (let i = 0; i < frames; i++) read(hand, 4 / 3)
}
pose(1.8, 2)
assert.deepEqual(changes, [])
pose(1.8, 2)
pose(1.25, 8, 0.45)
assert.deepEqual(changes, [1])
assert.ok(angles[0] > 0)
pose(0.75, 8)
assert.deepEqual(changes, [1, 0])

const server = process.env.APP_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 4180 } })
const url = process.env.APP_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ],
})
const errors = []
await mkdir('test-results', { recursive: true })
try {
  for (const [name, width, height, mobile] of [
    ['desktop', 1440, 900, false],
    ['phone', 390, 844, true],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: mobile ? 3 : 1,
    })
    const assets = []
    p.on('request', (request) => {
      if (/\.task|\.wasm|vision_wasm|detector[.-]/.test(request.url())) assets.push(request.url())
    })
    p.on('pageerror', (err) => errors.push(err.message))
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 500))
      if (m.type() === 'error') errors.push(m.text())
    })
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    p.setDefaultTimeout(60000)
    const shot = (label) => p.screenshot({ path: 'test-results/' + name + label + '.png', scale: 'css' })
    await p.goto(url)
    await p.evaluate(async () => {
      await document.fonts.ready
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    })
    assert.equal(assets.length, 0)
    const layout = await p.evaluate(() => ({
      width: document.querySelector('#scene').width,
      controls: [...document.querySelectorAll('nav button')].map(
        (n) => n.getBoundingClientRect().height,
      ),
      title: document.querySelector('h1').getBoundingClientRect().bottom,
      tools: document.querySelector('nav').getBoundingClientRect().top,
    }))
    console.log(name, layout)
    assert.ok(
      layout.controls.every((h) => h >= 44) &&
        layout.title < height * 0.23 &&
        layout.tools > height * 0.78,
    )
    assert.equal(layout.width, mobile ? 585 : 1440)
    await shot('')
    const track = p.locator('audio')
    assert.equal(await track.getAttribute('src'), null)
    await p.click('#music')
    await p.waitForFunction(() => document.querySelector('audio').currentTime > 0.15)
    assert.ok(await track.evaluate((a) => a.loop && !a.paused && a.duration > 20))
    await p.click('#prefs')
    await p.click('[data-theme="3"]')
    await p.locator('#volume').fill('32')
    assert.equal(await p.textContent('#volume + output'), '32%')
    for (const id of ['rain', 'fireworks']) {
      await p.click('#' + id)
      assert.equal(await p.getAttribute('#' + id, 'aria-pressed'), 'false')
      await p.click('#' + id)
      assert.equal(await p.getAttribute('#' + id, 'aria-pressed'), 'true')
    }
    await shot('-panel')
    await p.click('#close')
    await p.waitForTimeout(1250)
    await shot('-violet')
    await p.click('#music')
    assert.ok(await track.evaluate((a) => a.paused))
    await p.mouse.click(width * 0.22, height * 0.34)
    await p.waitForTimeout(1500)
    assert.ok((await p.textContent('#morph')).includes('散开'))
    await shot('-burst')
    console.log(name, 'music, effects and color controls ok')
    if (mobile) {
      await p.touchscreen.tap(194, 440)
      await p.touchscreen.tap(194, 440)
    } else await p.mouse.dblclick(720, 450)
    await p.waitForFunction(() => document.querySelector('#morph').textContent.includes('聚拢'))
    await p.evaluate(async () => {
      const t = performance.now()
      for (let i = 0; i < 14 || performance.now() - t < 2000; i++)
        await new Promise((r) => requestAnimationFrame(r))
    })
    await shot('-galaxy')
    await p.keyboard.press('Space')
    assert.ok((await p.textContent('#morph')).includes('散开'))
    await p.click('#prefs')
    await p.click('[data-theme="1"]')
    await p.locator('#size').fill('1.15')
    await p.locator('#speed').fill('0')
    await p.waitForTimeout(1700)
    await shot('-settings')
    await p.click('#close')
    await p.click('#morph')
    assert.ok((await p.textContent('#morph')).includes('聚拢'))
    if (mobile) {
      const cdp = await p.context().newCDPSession(p)
      const pinch = (type, d) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: d
            ? [
                { x: 195 - d, y: 422, id: 0 },
                { x: 195 + d, y: 422, id: 1 },
              ]
            : [],
        })
      await pinch('touchStart', 50)
      await pinch('touchMove', 66)
      await pinch('touchMove', 80)
      await pinch('touchEnd', 0)
      assert.equal(await p.evaluate(() => visualViewport.scale), 1)
      assert.ok((await p.textContent('#morph')).includes('聚拢'))
    }
    await p.mouse.move(width / 2, height / 2)
    await p.mouse.down()
    await p.mouse.move(width * 0.61, height * 0.47, { steps: 4 })
    await p.mouse.up()
    await p.mouse.wheel(0, 120)
    if (!mobile) {
      const downloading = p.waitForEvent('download')
      await p.click('#save')
      const file = await (await downloading).path()
      const data = await readFile(file)
      console.log('PNG', data.readUInt32BE(16), data.readUInt32BE(20))
      assert.ok(data.readUInt32BE(16) >= 2560)
    } else {
      await p.click('#save')
      await p.waitForSelector('dialog[open]')
      await p.waitForFunction(() => document.querySelector('dialog img').naturalHeight >= 1920)
      await p.click('dialog button')
    }
    console.log(name, 'interactions and PNG ok')
    await p.setViewportSize({ width: 640, height: 480 })
    await p.click('#gesture')
    await p.waitForFunction(
      () =>
        /放入/.test(document.querySelector('#tracking').textContent) ||
        !document.querySelector('#message').hidden,
    )
    console.log(name, await p.textContent('#tracking'), await p.textContent('#message'), assets)
    assert.ok((await p.textContent('#tracking')).includes('放入'))
    await p.click('#gesture')
    assert.ok(await p.isHidden('#hands'))
    await p.evaluate(() => {
      window.lose = document
        .querySelector('#scene')
        .getContext('webgl2')
        .getExtension('WEBGL_lose_context')
      window.lose.loseContext()
    })
    await p.waitForTimeout(400)
    await p.evaluate(() => window.lose.restoreContext())
    await p.waitForFunction(() => document.querySelector('#message').textContent.includes('已恢复'))
    await p.waitForTimeout(700)
    console.log(name, 'context restored')
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  console.log('Browser errors', errors)
  await browser.close()
  await server?.close()
}

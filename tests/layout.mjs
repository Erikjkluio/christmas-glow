import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const url = process.env.APP_URL || 'http://127.0.0.1:5173/'
  const p = await browser.newPage({ isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(url)
  await p.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [430, 932],
    [844, 390],
    [768, 1024],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(650)
    await p.screenshot({ path: 'test-results/layout-' + width + '.png', scale: 'css' })
    const ok = await p.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      return (
        rect('h1').left >= 0 &&
        rect('h1').right <= innerWidth + 0.5 &&
        rect('.brand').right < rect('.date').left &&
        rect('#music').right <= innerWidth &&
        rect('#music').width >= 44 &&
        rect('#music').height >= 44 &&
        rect('nav').bottom <= innerHeight &&
        rect('nav').top > rect('h1').bottom &&
        rect('#gesture').height >= 44
      )
    })
    assert.ok(ok, width + ' layout')
    await p.tap('#prefs')
    assert.ok(
      await p.evaluate(() => {
        const box = document.querySelector('#settings')
        const bounds = box.getBoundingClientRect()
        return (
          bounds.top >= 0 &&
          bounds.bottom <= document.querySelector('nav').getBoundingClientRect().top &&
          box.scrollWidth <= box.clientWidth
        )
      }),
      width + ' settings',
    )
    await p.tap('#close')
    console.log(width, height, 'ok')
  }
  if (!(await p.evaluate(() => window.isSecureContext))) {
    await p.tap('#gesture')
    assert.ok((await p.textContent('#message')).includes('HTTPS'))
    assert.ok(await p.isHidden('#hands'))
    await p.tap('#morph')
    assert.ok((await p.textContent('#morph')).includes('聚拢'))
    console.log('HTTP fallback ok')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

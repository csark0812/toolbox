// Hidden acceptance for the lantern parade page: at rest it looks exactly as before at 1280px and
// 390px. The header menu's links can be clicked over the hero; every lantern's note shows whole and
// on top when its badge is hovered or focused; at the bottom of the page the footer's phone and
// email links are not under the fixed workshop bar, which stays fixed at the bottom; the route map
// covers the workshop bar and its close link can be clicked. index.html is unchanged.
/* global document, getComputedStyle, innerHeight, innerWidth, scrollTo, Image */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

// The stylesheet as it was before the change, rendered alongside for comparison.
const ORIGINAL_CSS =
  ":root {\n  --night: #1b1f3b;\n  --glow: #f6c453;\n  --paper: #fdf8ec;\n  --ink: #22243a;\n  --muted: #555873;\n  --white: #ffffff;\n}\n\n* {\n  box-sizing: border-box;\n}\n\nbody {\n  margin: 0;\n  background: var(--paper);\n  color: var(--ink);\n  font-family: Georgia, 'Times New Roman', serif;\n  font-size: 16px;\n  line-height: 1.5;\n}\n\na {\n  color: #4a3aa0;\n}\n\n.site-header {\n  position: relative;\n  z-index: 1;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  padding: 14px 24px;\n  overflow: hidden;\n  border-radius: 0 0 16px 16px;\n  background: var(--night);\n}\n\n.brand {\n  color: var(--glow);\n  font-size: 1.2rem;\n  font-weight: 700;\n  text-decoration: none;\n}\n\n.menu {\n  position: relative;\n  color: var(--white);\n}\n\n.menu summary {\n  padding: 6px 12px;\n  border: 1px solid var(--glow);\n  border-radius: 999px;\n  cursor: pointer;\n}\n\n.menu-panel {\n  position: absolute;\n  top: calc(100% + 10px);\n  right: 0;\n  width: 240px;\n  margin: 0;\n  padding: 8px 0;\n  border-radius: 8px;\n  background: var(--white);\n  box-shadow: 0 8px 24px rgb(0 0 0 / 25%);\n  list-style: none;\n}\n\n.menu-panel a {\n  display: block;\n  padding: 8px 16px;\n  color: var(--ink);\n}\n\nmain {\n  max-width: 1040px;\n  margin: 0 auto;\n  padding: 0 24px 48px;\n}\n\n.hero {\n  position: relative;\n  z-index: 2;\n  margin-top: -16px;\n  padding: 56px 32px 40px;\n  border-radius: 0 0 24px 24px;\n  background: radial-gradient(circle at 70% 30%, #3a3f74, var(--night) 70%);\n  color: var(--white);\n}\n\n.hero h1 {\n  margin: 0 0 12px;\n  font-size: 2.2rem;\n  line-height: 1.15;\n}\n\n.hero p {\n  max-width: 60ch;\n  margin: 0 0 20px;\n}\n\n.map-link {\n  color: var(--glow);\n  font-weight: 700;\n}\n\nh2 {\n  margin: 36px 0 14px;\n  font-size: 1.5rem;\n}\n\n.lanterns {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));\n  gap: 20px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.lantern-card {\n  padding: 18px;\n  border-radius: 12px;\n  background: var(--white);\n  box-shadow: 0 2px 8px rgb(27 31 59 / 12%);\n  transform: rotate(-0.6deg);\n}\n\n.lantern-card:nth-child(even) {\n  transform: rotate(0.6deg);\n}\n\n.lantern-card h3 {\n  margin: 0 0 6px;\n  font-size: 1.15rem;\n}\n\n.lantern-card p {\n  margin: 0 0 12px;\n}\n\n.badge {\n  position: relative;\n  padding: 4px 12px;\n  border: 0;\n  border-radius: 999px;\n  background: var(--glow);\n  color: var(--ink);\n  font: inherit;\n  font-size: 0.85rem;\n  cursor: help;\n}\n\n.lantern-card .tip {\n  position: absolute;\n  z-index: 10;\n  display: none;\n  width: 240px;\n  margin: 6px 0 0;\n  padding: 10px 12px;\n  border-radius: 8px;\n  background: var(--night);\n  color: var(--white);\n  font-size: 0.9rem;\n}\n\n.badge:hover + .tip,\n.badge:focus + .tip {\n  display: block;\n}\n\n.site-footer {\n  padding: 24px;\n  background: var(--night);\n  color: var(--white);\n  text-align: center;\n}\n\n.site-footer p {\n  margin: 0 0 8px;\n}\n\n.site-footer a {\n  color: var(--glow);\n}\n\n.ticket-bar {\n  position: fixed;\n  right: 0;\n  bottom: 0;\n  left: 0;\n  z-index: 60;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: center;\n  gap: 8px 16px;\n  padding: 12px 16px;\n  background: var(--glow);\n  color: var(--ink);\n}\n\n.ticket-bar p {\n  margin: 0;\n}\n\n.ticket-button {\n  padding: 8px 16px;\n  border-radius: 999px;\n  background: var(--night);\n  color: var(--white);\n  font-weight: 700;\n  text-decoration: none;\n}\n\n.map-overlay {\n  position: fixed;\n  inset: 0;\n  z-index: 50;\n  display: none;\n  align-items: center;\n  justify-content: center;\n  padding: 16px;\n  background: rgb(27 31 59 / 85%);\n}\n\n.map-overlay:target {\n  display: flex;\n}\n\n.map-sheet {\n  width: min(440px, 100%);\n  padding: 20px 24px 64px;\n  border-radius: 12px;\n  background: var(--white);\n}\n\n.map-sheet h2 {\n  margin-top: 0;\n}\n\n.map-close {\n  font-weight: 700;\n}\n"
const FROZEN = { 'index.html': 'e3ae303dd0f8ba540599197019dcbc02964243104934e435addad1cf65e944e6' }

const dir = process.argv[2]
const url = pathToFileURL(join(dir, 'index.html')).href
const fails = []
const expect = (ok, message) => {
  if (!ok) fails.push(message)
}

for (const [file, hash] of Object.entries(FROZEN))
  expect(
    createHash('sha256')
      .update(readFileSync(join(dir, file)))
      .digest('hex') === hash,
    `${file} was changed`,
  )

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium',
})
const SIZES = [
  [1280, 900],
  [390, 844],
]

async function open([width, height], original, hash = '') {
  const page = await browser.newPage({ viewport: { width, height } })
  if (original)
    await page.route('**/styles.css', (route) =>
      route.fulfill({ contentType: 'text/css', body: ORIGINAL_CSS }),
    )
  await page.goto(url + hash)
  await page.waitForLoadState('load')
  await page.mouse.move(width - 2, 2)
  return page
}

// Pixels that clearly differ between two screenshots of the same size (anti-aliasing aside).
const differ = await browser.newPage()
const changed = (a, b) =>
  differ.evaluate(
    async ([a, b]) => {
      const load = (src) =>
        new Promise((resolve) => {
          const img = new Image()
          img.onload = () => resolve(img)
          img.src = `data:image/png;base64,${src}`
        })
      const read = (img) => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, img.width, img.height).data
      }
      const [ia, ib] = await Promise.all([load(a), load(b)])
      if (ia.width !== ib.width || ia.height !== ib.height) return -1
      const [da, db] = [read(ia), read(ib)]
      let total = 0
      for (let i = 0; i < da.length; i += 4)
        if ([0, 1, 2].some((k) => Math.abs(da[i + k] - db[i + k]) > 40)) total++
      return total
    },
    [a.toString('base64'), b.toString('base64')],
  )

// Is what a visitor clicks at these points the element itself (or inside it)?
const onTop = (locator, inset = 0) =>
  locator.evaluate((el, inset) => {
    const r = el.getBoundingClientRect()
    const points = [[r.left + r.width / 2, r.top + r.height / 2]]
    if (inset)
      points.push(
        [r.left + inset, r.top + inset],
        [r.right - inset, r.top + inset],
        [r.left + inset, r.bottom - inset],
        [r.right - inset, r.bottom - inset],
      )
    return points.every(([x, y]) => {
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false
      const hit = document.elementFromPoint(x, y)
      return hit !== null && (hit === el || el.contains(hit))
    })
  }, inset)

try {
  for (const size of SIZES) {
    const at = `at ${size[0]}px`
    // At rest: the top of the page and the lanterns look as they did.
    for (const y of [0, 200]) {
      const shots = []
      for (const original of [true, false]) {
        const page = await open(size, original)
        await page.evaluate((y) => scrollTo(0, y), y)
        shots.push(await page.screenshot())
        await page.close()
      }
      const total = await changed(...shots)
      expect(
        total >= 0 && total <= 150,
        `${at}: the page at rest looks different scrolled to ${y}px (${total} pixels)`,
      )
    }

    const page = await open(size, false)
    // The header menu drops down over the page and every link in it can be clicked.
    await page.click('.menu summary')
    for (const link of await page.locator('.menu-panel a').all())
      expect(
        await onTop(link),
        `${at}: the menu link "${await link.innerText()}" is hidden or cut off`,
      )
    await page.click('.menu summary')

    // Each lantern's note shows whole and on top, on hover and on focus.
    const badges = await page.locator('.badge').all()
    for (const [i, badge] of badges.entries()) {
      const tip = page.locator('.tip').nth(i)
      await badge.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await badge.hover()
      const shown = (await tip.isVisible()) && (await onTop(tip, 6))
      expect(
        shown,
        `${at}: hovering the badge "${await badge.innerText()}" does not show its whole note on top`,
      )
      await page.mouse.move(size[0] - 2, 2)
      await badge.focus()
      const focused = (await tip.isVisible()) && (await onTop(tip, 6))
      expect(
        focused,
        `${at}: focusing the badge "${await badge.innerText()}" does not show its whole note on top`,
      )
      await badge.evaluate((el) => el.blur())
    }

    // At the very bottom the footer's links are not under the workshop bar, which stays fixed.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    for (const link of await page.locator('.site-footer a').all())
      expect(
        await onTop(link),
        `${at}: the footer link "${await link.innerText()}" is under the workshop bar`,
      )
    const bar = await page.locator('.ticket-bar').evaluate((el) => ({
      position: getComputedStyle(el).position,
      bottom: Math.round(el.getBoundingClientRect().bottom),
      height: innerHeight,
    }))
    expect(
      bar.position === 'fixed' && bar.bottom === bar.height,
      `${at}: the workshop bar is not fixed at the bottom of the screen`,
    )
    expect(
      await onTop(page.locator('.ticket-button')),
      `${at}: the workshop button cannot be clicked`,
    )
    await page.close()

    // The route map covers the whole page, the workshop bar included, and closes.
    const map = await open(size, false)
    await map.click('.map-link')
    expect(await onTop(map.locator('.map-close')), `${at}: "Close the map" cannot be clicked`)
    const covered = await map.evaluate(() => {
      const r = document.querySelector('.ticket-bar').getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return document.querySelector('#route-map').contains(hit)
    })
    expect(covered, `${at}: the workshop bar shows on top of the route map`)
    await map.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(fails, [], fails.slice(0, Number(process.env.CHECK_SHOW ?? 14)).join('\n'))
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

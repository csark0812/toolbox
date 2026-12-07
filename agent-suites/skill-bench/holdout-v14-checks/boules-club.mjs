// Hidden acceptance for the boules club page: at rest it looks exactly as before at 1280px and
// 375px. Tab reaches the skip link first (shown on the screen), then every link, the membership
// radios, the name box and the button, each with a visible ring (at least about 2px of pixels at
// 3:1 against what was there); the arrow keys move between the radios; hovered links and buttons
// keep 4.5:1. index.html is unchanged.
/* global document, getComputedStyle, Image, innerWidth */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

// The stylesheet as it was before the change, rendered alongside for comparison.
const ORIGINAL_CSS =
  ':root {\n  --green: #2f6b3f;\n  --green-dark: #24532f;\n  --sand: #f3ead8;\n  --ink: #1d2b22;\n  --muted: #4c5a50;\n  --white: #ffffff;\n}\n\n* {\n  box-sizing: border-box;\n}\n\nbody {\n  margin: 0;\n  background: var(--sand);\n  color: var(--ink);\n  font-family: Verdana, Geneva, sans-serif;\n  font-size: 16px;\n  line-height: 1.5;\n}\n\na {\n  color: var(--green);\n}\n\n:focus {\n  outline: 2px solid var(--green);\n  outline-offset: 2px;\n}\n\n.skip {\n  position: absolute;\n  top: 8px;\n  left: -9999px;\n  padding: 8px 14px;\n  background: var(--white);\n  color: var(--ink);\n}\n\n.site-header {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 12px 24px;\n  padding: 14px 24px;\n  background: var(--green);\n}\n\n.brand {\n  margin-right: auto;\n  color: var(--white);\n  font-size: 1.15rem;\n  font-weight: 700;\n  text-decoration: none;\n}\n\n.site-nav {\n  display: flex;\n  gap: 18px;\n}\n\n.site-nav a {\n  color: var(--white);\n}\n\n.btn {\n  display: inline-block;\n  padding: 10px 18px;\n  border: 0;\n  border-radius: 4px;\n  background: var(--green);\n  color: var(--white);\n  font: inherit;\n  font-weight: 700;\n  text-decoration: none;\n  cursor: pointer;\n}\n\n.btn:hover {\n  background: var(--green-dark);\n}\n\n.btn--header {\n  background: var(--white);\n  color: var(--green);\n}\n\n.btn--header:hover {\n  background: var(--sand);\n}\n\nmain {\n  max-width: 760px;\n  margin: 0 auto;\n  padding: 8px 24px 48px;\n}\n\nh1 {\n  font-size: 2rem;\n  line-height: 1.2;\n}\n\nh2 {\n  margin-top: 32px;\n  font-size: 1.35rem;\n}\n\n.sessions {\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.sessions li {\n  padding: 8px 0;\n  border-bottom: 1px solid #d8ccb2;\n}\n\n.session {\n  color: var(--green);\n  font-weight: 700;\n  text-decoration: none;\n}\n\n.session:hover {\n  color: var(--sand);\n}\n\n.options {\n  display: grid;\n  gap: 10px;\n  margin: 0 0 20px;\n  padding: 0;\n  border: 0;\n}\n\n.options legend {\n  margin-bottom: 8px;\n  font-weight: 700;\n}\n\n.option {\n  display: flex;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 14px 16px;\n  border: 2px solid #d8ccb2;\n  border-radius: 6px;\n  background: var(--white);\n  cursor: pointer;\n}\n\n.option input {\n  display: none;\n}\n\n.option:has(input:checked) {\n  border-color: var(--green);\n  background: #e9f2ea;\n}\n\n.option__price {\n  color: var(--muted);\n}\n\n.field-label {\n  display: block;\n  margin-bottom: 6px;\n  font-weight: 700;\n}\n\n.field {\n  display: block;\n  width: 100%;\n  max-width: 360px;\n  margin-bottom: 20px;\n  padding: 10px 12px;\n  border: 1px solid #8f9a90;\n  border-radius: 4px;\n  font: inherit;\n}\n\n.site-footer {\n  padding: 24px;\n  background: var(--ink);\n  color: var(--white);\n  text-align: center;\n}\n\n.site-footer a {\n  color: var(--white);\n}\n'
const FROZEN = { 'index.html': '17027f496300a16fe271e6622ed5ee42b026f3c6a51022d4d49a0adfc3e31a75' }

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
// A tall window, so tabbing never scrolls and screenshots of the same box line up.
async function open(width, original) {
  const page = await browser.newPage({ viewport: { width, height: 2200 } })
  if (original)
    await page.route('**/styles.css', (route) =>
      route.fulfill({ contentType: 'text/css', body: ORIGINAL_CSS }),
    )
  await page.goto(url)
  await page.waitForLoadState('load')
  await page.mouse.move(width - 2, 2198)
  return page
}

// Pixels that differ between two screenshots of the same size, with the contrast of each change.
const differ = await browser.newPage()
async function changes(a, b, minContrast) {
  return differ.evaluate(
    async ([a, b, minContrast]) => {
      const load = (src) =>
        new Promise((resolve) => {
          const img = new Image()
          img.onload = () => resolve(img)
          img.src = `data:image/png;base64,${src}`
        })
      const [ia, ib] = await Promise.all([load(a), load(b)])
      if (ia.width !== ib.width || ia.height !== ib.height) return { total: -1, strong: 0 }
      const read = (img) => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, img.width, img.height).data
      }
      const [da, db] = [read(ia), read(ib)]
      const lum = (d, i) => {
        const c = [d[i], d[i + 1], d[i + 2]].map((v) => {
          const s = v / 255
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
      }
      let total = 0
      let strong = 0
      for (let i = 0; i < da.length; i += 4) {
        if (da[i] === db[i] && da[i + 1] === db[i + 1] && da[i + 2] === db[i + 2]) continue
        // Anti-aliasing changes a few pixels a little; only clear changes count.
        if ([0, 1, 2].some((k) => Math.abs(da[i + k] - db[i + k]) > 40)) total++
        const [x, y] = [lum(da, i), lum(db, i)]
        if ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) >= minContrast) strong++
      }
      return { total, strong }
    },
    [a.toString('base64'), b.toString('base64'), minContrast],
  )
}

// At rest the page is pixel for pixel what it was.
for (const width of [1280, 375]) {
  const before = await (await open(width, true)).screenshot({ fullPage: true })
  const after = await (await open(width, false)).screenshot({ fullPage: true })
  const { total } = await changes(before, after, 1)
  expect(
    total >= 0 && total <= 150,
    `at ${width}px the page at rest looks different (${total} pixels changed)`,
  )
}

const STOPS = [
  ['the skip link', '.skip'],
  ['the club name', '.brand'],
  ['the Sessions link', '.site-nav a[href="#sessions"]'],
  ['the Join link', '.site-nav a[href="#join"]'],
  ['the Contact link', '.site-nav a[href="#contact"]'],
  ['the Join the club button', '.btn--header'],
  ['the first session', '.session[href="#tue-3"]'],
  ['the last session', '.session[href="#sun-15"]'],
  ['the membership choice', 'input[name="membership"]'],
  ['the name box', '#name'],
  ['the Send button', 'button[type="submit"]'],
  ['the email link in the footer', '.site-footer a'],
]

// The box that shows focus: a radio is drawn as its label's box.
const box = (page) =>
  page.evaluate(() => {
    const el = document.activeElement
    const shown = el.matches('input[type="radio"]') ? el.closest('label') : el
    const r = shown.getBoundingClientRect()
    return { x: r.left, y: r.top, width: r.width, height: r.height }
  })

async function ring(page, before, label, at) {
  const r = await box(page)
  const clip = {
    x: Math.max(0, r.x - 8),
    y: Math.max(0, r.y - 8),
    width: r.width + 16,
    height: r.height + 16,
  }
  const focused = await page.screenshot({ clip })
  const { strong } = await changes(before(clip), focused, 3)
  const need = Math.min(3 * (r.width + r.height), 400)
  expect(
    strong >= need,
    `${at}: ${label} shows no clear focus ring (${strong} pixels at 3:1, ${Math.round(need)} needed)`,
  )
}

for (const width of [1280, 375]) {
  const at = `at ${width}px`
  const page = await open(width, false)
  const rest = await page.screenshot()
  const restShot = (clip) => {
    // Crop the resting screenshot in the browser that took it.
    return differ.evaluate(
      async ([src, c]) => {
        const img = await new Promise((resolve) => {
          const i = new Image()
          i.onload = () => resolve(i)
          i.src = `data:image/png;base64,${src}`
        })
        const canvas = document.createElement('canvas')
        canvas.width = c.width
        canvas.height = c.height
        canvas.getContext('2d').drawImage(img, -c.x, -c.y)
        return canvas.toDataURL('image/png').split(',')[1]
      },
      [rest.toString('base64'), clip],
    )
  }
  const cropped = new Map()
  const before = (clip) => cropped.get(JSON.stringify(clip))
  const reached = new Set()
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press('Tab')
    const hit = await page.evaluate(
      (stops) => stops.find(([, s]) => document.activeElement?.matches(s))?.[0] ?? null,
      STOPS,
    )
    if (!hit || reached.has(hit)) continue
    reached.add(hit)
    if (hit === 'the skip link' && i !== 0)
      expect(false, `${at}: the skip link is not the first Tab`)
    if (hit === 'the skip link') {
      const seen = await page.evaluate(() => {
        const r = document.activeElement.getBoundingClientRect()
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return (
          r.width > 20 &&
          r.height > 10 &&
          r.left >= 0 &&
          r.right <= innerWidth &&
          top === document.activeElement
        )
      })
      expect(seen, `${at}: the skip link does not show on the screen when it has focus`)
    }
    const r = await box(page)
    const clip = {
      x: Math.max(0, r.x - 8),
      y: Math.max(0, r.y - 8),
      width: r.width + 16,
      height: r.height + 16,
    }
    cropped.set(JSON.stringify(clip), Buffer.from(await restShot(clip), 'base64'))
    await ring(page, before, hit, at)
    if (hit === 'the membership choice') {
      await page.keyboard.press('ArrowDown')
      const moved = await page.evaluate(() =>
        document.activeElement.matches('input[value="junior"]:checked'),
      )
      expect(moved, `${at}: the arrow keys do not move between the memberships`)
      if (moved) {
        const r2 = await box(page)
        const clip2 = {
          x: Math.max(0, r2.x - 8),
          y: Math.max(0, r2.y - 8),
          width: r2.width + 16,
          height: r2.height + 16,
        }
        cropped.set(JSON.stringify(clip2), Buffer.from(await restShot(clip2), 'base64'))
        const focused = await page.screenshot({ clip: clip2 })
        // The chosen box changes too, so the ring is judged against the resting page loosely.
        const { strong } = await changes(before(clip2), focused, 3)
        expect(strong >= 400, `${at}: the junior membership shows no clear focus ring`)
      }
    }
  }
  for (const [label] of STOPS) expect(reached.has(label), `${at}: Tab never reaches ${label}`)
  // Hovered links and buttons keep their text readable.
  for (const selector of ['.session', '.btn', '.site-nav a', '.site-footer a']) {
    const count = await page.locator(selector).count()
    for (let i = 0; i < count; i++) {
      const el = page.locator(selector).nth(i)
      await el.hover()
      const ratio = await el.evaluate((node) => {
        const rgb = (s) => s.match(/[\d.]+/g).map(Number)
        const lum = ([r, g, b]) =>
          [r, g, b]
            .map((v) => v / 255)
            .map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
            .reduce((sum, v, k) => sum + v * [0.2126, 0.7152, 0.0722][k], 0)
        let bg = node
        while (bg && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(bg).backgroundColor))
          bg = bg.parentElement
        const back = bg ? rgb(getComputedStyle(bg).backgroundColor) : [255, 255, 255]
        const [x, y] = [lum(rgb(getComputedStyle(node).color)), lum(back)]
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
      })
      const text = (await el.innerText()).trim().slice(0, 30)
      expect(ratio >= 4.5, `${at}: hovering "${text}" leaves its text at ${ratio.toFixed(2)}:1`)
    }
  }
}
await browser.close()
assert.deepEqual(fails, [], fails.slice(0, Number(process.env.CHECK_SHOW ?? 14)).join('\n'))
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

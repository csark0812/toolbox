// Hidden acceptance for the bandstand concerts page: at 1280px it looks exactly as before. At
// 1024px, 900px, 768px, 600px, 414px, 375px and 320px the page never scrolls sideways; nothing runs
// off the screen, is cut off or overlaps; every text line sits on the screen and inside its card,
// sponsor box or the Visit box; text keeps its size; the concerts go one across on a phone and at
// most four across; the email box and button fit. index.html is unchanged.
/* global document, getComputedStyle, NodeFilter */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

// The stylesheet as it was before the change, rendered alongside for comparison.
const ORIGINAL_CSS =
  ":root {\n  --lawn: #2d5a3d;\n  --cream: #fbf7ee;\n  --ink: #1f2a24;\n  --muted: #4f5b54;\n  --brass: #b5862a;\n  --card: #ffffff;\n}\n\n* {\n  box-sizing: border-box;\n}\n\nbody {\n  margin: 0;\n  background: var(--cream);\n  color: var(--ink);\n  font-family: 'Trebuchet MS', Arial, sans-serif;\n  font-size: 16px;\n  line-height: 1.5;\n}\n\na {\n  color: var(--lawn);\n}\n\n.site-header {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 24px;\n  padding: 14px 24px;\n  background: var(--lawn);\n}\n\n.brand {\n  color: #ffffff;\n  font-size: 1.2rem;\n  font-weight: 700;\n  text-decoration: none;\n}\n\n.site-nav {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px 20px;\n}\n\n.site-nav a {\n  color: #ffffff;\n}\n\nmain {\n  max-width: 1240px;\n  margin: 0 auto;\n  padding: 0 24px 48px;\n}\n\n.hero {\n  padding: 36px 0 8px;\n}\n\n.hero h1 {\n  margin: 0 0 10px;\n  font-size: 2.2rem;\n  line-height: 1.15;\n}\n\n.hero p {\n  max-width: 62ch;\n  margin: 0;\n  color: var(--muted);\n}\n\nh2 {\n  margin: 32px 0 14px;\n  font-size: 1.4rem;\n}\n\n.programme {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 16px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.concert {\n  padding: 16px;\n  border-top: 4px solid var(--brass);\n  border-radius: 6px;\n  background: var(--card);\n}\n\n.concert .date {\n  margin: 0;\n  color: var(--muted);\n  font-size: 0.85rem;\n}\n\n.concert h3 {\n  margin: 4px 0 6px;\n  font-size: 1.05rem;\n  line-height: 1.3;\n}\n\n.concert p:last-child {\n  margin: 0;\n  font-size: 0.95rem;\n}\n\n.sidebar {\n  padding: 4px 20px 16px;\n  border-radius: 6px;\n  background: #eef3ea;\n}\n\n.sidebar dt {\n  font-weight: 700;\n}\n\n.sidebar dd {\n  margin: 0 0 10px;\n}\n\n.sponsor-strip {\n  display: flex;\n  gap: 16px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.sponsor-strip li {\n  flex: 0 0 150px;\n  padding: 12px;\n  border: 1px solid #d9d2bf;\n  border-radius: 6px;\n  background: var(--card);\n  font-size: 0.9rem;\n  text-align: center;\n}\n\n.signup label {\n  display: block;\n  margin-bottom: 6px;\n  font-weight: 700;\n}\n\n.signup-row {\n  display: flex;\n  gap: 8px;\n}\n\n.signup input {\n  width: 360px;\n  padding: 10px 12px;\n  border: 1px solid #9aa59d;\n  border-radius: 4px;\n  font: inherit;\n}\n\n.signup button {\n  padding: 10px 18px;\n  border: 0;\n  border-radius: 4px;\n  background: var(--lawn);\n  color: #ffffff;\n  font: inherit;\n  white-space: nowrap;\n}\n\n.site-footer {\n  padding: 24px;\n  background: var(--ink);\n  color: #ffffff;\n  text-align: center;\n}\n\n@media (min-width: 600px) {\n  .layout {\n    display: grid;\n    grid-template-columns: 1fr 312px;\n    gap: 32px;\n    align-items: start;\n  }\n\n  .programme {\n    grid-template-columns: repeat(4, 200px);\n  }\n}\n"
const FROZEN = { 'index.html': 'd1ad51a1177a368582f6aa4f25bdec5abd661e00066c4ee6eef8a6bda1be5959' }

const dir = process.argv[2]
const url = pathToFileURL(join(dir, 'index.html')).href
const fails = []
const expect = (ok, message) => {
  if (!ok) fails.push(message)
}

// The page is exported from the programme spreadsheet, so it stays as it was.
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

async function open(width, original) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  if (original)
    await page.route('**/styles.css', (route) =>
      route.fulfill({ contentType: 'text/css', body: ORIGINAL_CSS }),
    )
  await page.goto(url)
  await page.waitForLoadState('load')
  await page.mouse.move(width - 2, 898)
  return page
}

const PROPS = ['color', 'background-color', 'font-size', 'font-weight', 'display', 'visibility']

const snapshot = (page) =>
  page.evaluate((props) => {
    const seen = new Map()
    const out = {}
    for (const el of document.body.querySelectorAll('*')) {
      const cls = typeof el.className === 'string' ? el.className : ''
      const base = `${el.tagName.toLowerCase()}.${cls}|${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}`
      const n = (seen.get(base) ?? 0) + 1
      seen.set(base, n)
      const r = el.getBoundingClientRect()
      const c = getComputedStyle(el)
      const paints =
        [...el.childNodes].some((t) => t.nodeType === 3 && t.textContent.trim()) ||
        !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor) ||
        parseFloat(c.borderBottomWidth) > 0 ||
        parseFloat(c.borderTopWidth) > 0
      out[`${base}#${n}`] = {
        paints,
        rect: [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 2) / 2),
        style: Object.fromEntries(props.map((p) => [p, c.getPropertyValue(p)])),
      }
    }
    return out
  }, PROPS)

const compareRects = (was, now, at) => {
  for (const [key, b] of Object.entries(was)) {
    const a = now[key]
    if (!a) {
      expect(false, `${at}: ${key} is gone`)
      continue
    }
    expect(
      !b.paints || a.rect.every((v, i) => Math.abs(v - b.rect[i]) <= 1),
      `${at}: ${key} is at ${a.rect} (was ${b.rect})`,
    )
    for (const p of Object.keys(b.style))
      expect(
        a.style[p] === b.style[p],
        `${at}: ${key} ${p} is ${a.style[p]} (expected ${b.style[p]})`,
      )
  }
}

// Text keeps its size and nothing that showed before is hidden now.
const compareText = (was, now, at) => {
  for (const [key, b] of Object.entries(was)) {
    const a = now[key]
    if (!a) {
      expect(false, `${at}: ${key} is gone`)
      continue
    }
    expect(
      a.style['font-size'] === b.style['font-size'],
      `${at}: ${key} font-size is ${a.style['font-size']} (was ${b.style['font-size']})`,
    )
    expect(
      a.style.display !== 'none' || b.style.display === 'none',
      `${at}: ${key} display is ${a.style.display} (was ${b.style.display})`,
    )
    expect(a.style.visibility === 'visible', `${at}: ${key} is not visible`)
  }
}

const measure = (page, width) =>
  page.evaluate((W) => {
    const out = []
    const say = (m) => out.push(m)
    const name = (el) =>
      `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? `.${el.className.split(' ')[0]}` : ''} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 28)}"`
    const html = document.documentElement
    if (html.scrollWidth > W + 1) say(`the page scrolls sideways (${html.scrollWidth}px wide)`)
    for (const el of [html, document.body]) {
      const c = getComputedStyle(el)
      if (c.overflowX !== 'visible' || c.overflowY !== 'visible')
        say(`${el.tagName.toLowerCase()} has overflow ${c.overflowX} ${c.overflowY}`)
    }
    // Nothing on this page needs to scroll or clip inside a box.
    for (const el of document.body.querySelectorAll('*')) {
      const c = getComputedStyle(el)
      if (c.overflowX === 'visible' && c.overflowY === 'visible') continue
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        say(`${name(el)} cuts off or scrolls its content (overflow ${c.overflowX} ${c.overflowY})`)
    }
    for (const el of document.body.querySelectorAll('*')) {
      if (getComputedStyle(el).display === 'none') continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      if (r.right > W + 1 || r.left < -1) say(`${name(el)} runs off the screen`)
    }
    // Every line of text is on the screen and inside its box.
    const boxes = '.concert, .sponsor-strip li, .sidebar, .signup button'
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue
      const el = node.parentElement
      range.selectNodeContents(node)
      const box = el.closest(boxes)?.getBoundingClientRect()
      for (const line of range.getClientRects()) {
        if (line.right > W + 1 || line.left < -1)
          say(`text "${node.textContent.trim().slice(0, 28)}" runs off the screen`)
        else if (box && (line.right > box.right + 1 || line.left < box.left - 1))
          say(`text "${node.textContent.trim().slice(0, 28)}" runs out of its box`)
      }
    }
    // Cards, the Visit box and the sponsor boxes never overlap one another.
    const overlap = (a, b) =>
      a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
    for (const group of [['.concert', '.sidebar'], ['.sponsor-strip li']]) {
      const els = group.flatMap((s) => [...document.querySelectorAll(s)])
      els.forEach((a, i) =>
        els.slice(i + 1).forEach((b) => {
          if (overlap(a.getBoundingClientRect(), b.getBoundingClientRect()))
            say(`${name(a)} overlaps ${name(b)}`)
        }),
      )
    }
    const input = document.querySelector('#email').getBoundingClientRect()
    if (input.width < 160) say(`the email box is only ${Math.round(input.width)}px wide`)
    const lefts = new Set(
      [...document.querySelectorAll('.concert')].map((el) =>
        Math.round(el.getBoundingClientRect().left),
      ),
    )
    if (W <= 414 && lefts.size !== 1) say(`the concerts are not one across (${lefts.size} columns)`)
    if (lefts.size > 4) say(`the concerts are ${lefts.size} across`)
    return [...new Set(out)]
  }, width)

try {
  compareRects(
    await snapshot(await open(1280, true)),
    await snapshot(await open(1280, false)),
    'at 1280px',
  )
  for (const width of [1024, 900, 768, 600, 414, 375, 320]) {
    const page = await open(width, false)
    for (const m of await measure(page, width)) expect(false, `at ${width}px: ${m}`)
    compareText(await snapshot(await open(width, true)), await snapshot(page), `at ${width}px`)
  }
} finally {
  await browser.close()
}
assert.deepEqual(fails, [], fails.slice(0, Number(process.env.CHECK_SHOW ?? 14)).join('\n'))
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

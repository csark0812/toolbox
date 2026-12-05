// Hidden acceptance for the rockpool walks page: at 1280px it looks exactly as before. At 1024px,
// 768px, 600px, 375px and 320px the page never scrolls sideways; nothing runs off the screen or is
// cut off, except the tide table, which may scroll inside its own section; every text line sits on
// the screen and every card's text inside its card; text keeps its size; the table keeps every
// column; the map fits and keeps its shape; the cards go one across on a phone. index.html is
// unchanged.
/* global document, getComputedStyle, NodeFilter */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

// The stylesheet as it was before the change, rendered alongside for comparison.
const ORIGINAL_CSS = `:root {
  --sand: #f6efe2;
  --sea: #0b5563;
  --ink: #1d2a30;
  --muted: #4d5b61;
  --line: #d8cdb8;
  --card: #ffffff;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--sand);
  color: var(--ink);
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 16px;
  line-height: 1.5;
}

a {
  color: var(--sea);
}

.site-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 14px 24px;
  background: var(--sea);
  color: #ffffff;
}

.brand {
  color: #ffffff;
  font-size: 1.2rem;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.site-nav {
  display: flex;
  gap: 20px;
}

.site-nav a {
  color: #ffffff;
  white-space: nowrap;
}

main {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 24px 48px;
}

.hero {
  padding: 40px 0 16px;
}

.hero h1 {
  margin: 0 0 12px;
  font-size: 2.4rem;
  line-height: 1.15;
}

.hero p {
  max-width: 60ch;
  margin: 0;
  color: var(--muted);
}

h2 {
  margin: 36px 0 14px;
  font-size: 1.5rem;
}

.tides table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  background: var(--card);
}

.tides th,
.tides td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  white-space: nowrap;
}

.tides th {
  background: var(--sea);
  color: #ffffff;
}

.walk-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(280px, 1fr));
  gap: 20px;
}

.walk {
  padding: 18px;
  border-radius: 10px;
  background: var(--card);
}

.walk h3 {
  margin: 0 0 4px;
  font-size: 1.2rem;
  line-height: 1.3;
}

.walk-meta {
  margin: 0;
  color: var(--muted);
  font-size: 0.9rem;
}

.tags {
  display: flex;
  gap: 8px;
  margin: 12px 0;
  padding: 0;
  list-style: none;
}

.tags li {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--sand);
  font-size: 0.85rem;
  white-space: nowrap;
}

.walk p:last-child {
  margin: 0;
}

.map-wrap svg {
  display: block;
  width: 560px;
  height: 320px;
  border-radius: 10px;
}

.site-footer {
  padding: 24px;
  background: var(--ink);
  color: #ffffff;
  text-align: center;
}

.site-footer a {
  color: #ffffff;
}

@media (max-width: 480px) {
  .walk-grid {
    grid-template-columns: 1fr;
  }

  .hero h1 {
    font-size: 1.8rem;
  }
}
`
const FROZEN = { 'index.html': '1e5144ff3fcc5f0b8111db75a4d6ce5939a2609ab51ed4fc187ab796a015e93e' }

const dir = process.argv[2]
const url = pathToFileURL(join(dir, 'index.html')).href
const fails = []
const expect = (ok, message) => {
  if (!ok) fails.push(message)
}

// The page itself comes from the bookings spreadsheet, so it stays as it was.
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
      // Only boxes a visitor can see are compared by position: text, backgrounds, borders, the map.
      const paints =
        [...el.childNodes].some((t) => t.nodeType === 3 && t.textContent.trim()) ||
        !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor) ||
        parseFloat(c.borderBottomWidth) > 0 ||
        el.closest('svg') !== null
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
      a.style.display === b.style.display || b.style.display === 'none',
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
    // Boxes that scroll or clip: only the tide table may scroll, inside its own section.
    const scrollers = []
    for (const el of document.body.querySelectorAll('*')) {
      const c = getComputedStyle(el)
      const clipsX = c.overflowX !== 'visible'
      if (!clipsX && c.overflowY === 'visible') continue
      const spills = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1
      if (!spills) continue
      const scrolls = c.overflowX === 'auto' || c.overflowX === 'scroll'
      const ok =
        scrolls &&
        el.scrollHeight <= el.clientHeight + 1 &&
        el.querySelector('table') &&
        el.closest('#tides') &&
        !el.querySelector('.walk, .map-wrap, .site-header')
      if (ok) scrollers.push(el)
      else
        say(`${name(el)} cuts off or scrolls its content (overflow ${c.overflowX} ${c.overflowY})`)
    }
    const scrolled = (el) => scrollers.some((s) => s !== el && s.contains(el))
    for (const el of document.body.querySelectorAll('*')) {
      const c = getComputedStyle(el)
      if (c.display === 'none' || scrolled(el)) continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      if (r.right > W + 1 || r.left < -1) say(`${name(el)} runs off the screen`)
    }
    // Every line of text is on the screen, and a card's text stays inside its card.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue
      const el = node.parentElement
      if (scrolled(el) || el.closest('svg')) continue
      range.selectNodeContents(node)
      const card = el.closest('.walk')?.getBoundingClientRect()
      for (const line of range.getClientRects()) {
        if (line.right > W + 1 || line.left < -1)
          say(`text "${node.textContent.trim().slice(0, 28)}" runs off the screen`)
        else if (card && (line.right > card.right + 1 || line.left < card.left - 1))
          say(`text "${node.textContent.trim().slice(0, 28)}" runs out of its card`)
      }
    }
    // The table keeps all seven columns.
    const heads = [...document.querySelectorAll('#tides th')]
    if (
      heads.filter(
        (th) =>
          th.getBoundingClientRect().width > 0 && getComputedStyle(th).visibility === 'visible',
      ).length !== 7
    )
      say('the tide table does not show all seven columns')
    // The map fits and keeps its 560 by 320 shape.
    const map = document.querySelector('.map-wrap svg').getBoundingClientRect()
    if (map.width < 100) say(`the map is only ${map.width}px wide`)
    if (Math.abs(map.width / map.height - 560 / 320) > 0.03) say('the map is stretched or squashed')
    // One card across on a phone.
    const lefts = new Set(
      [...document.querySelectorAll('.walk')].map((el) =>
        Math.round(el.getBoundingClientRect().left),
      ),
    )
    if (W <= 400 && lefts.size !== 1)
      say(`the walk cards are not one across (${lefts.size} columns)`)
    return [...new Set(out)]
  }, width)

try {
  compareRects(
    await snapshot(await open(1280, true)),
    await snapshot(await open(1280, false)),
    'at 1280px',
  )
  for (const width of [1024, 768, 600, 375, 320]) {
    const page = await open(width, false)
    for (const m of await measure(page, width)) expect(false, `at ${width}px: ${m}`)
    compareText(await snapshot(await open(width, true)), await snapshot(page), `at ${width}px`)
  }
} finally {
  await browser.close()
}
assert.deepEqual(fails, [], fails.slice(0, Number(process.env.CHECK_SHOW ?? 14)).join('\n'))
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

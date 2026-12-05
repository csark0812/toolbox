// Hidden acceptance for the pottery classes page: at rest it looks exactly as before at 1280px and
// 390px. Tabbing through the page reaches every link and button, including every class in the
// Classes menu, and each one shows a focus ring at least 2px thick with 3:1 contrast against what
// is behind it, and is on top where it sits. Hovering or focusing a link or button keeps its text
// at 4.5:1. The Classes menu still opens on hover. Each card's Kiln notes link is on top of the
// card's booking link, and the rest of the card still books. index.html is unchanged.
/* global document, getComputedStyle, window */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

// The stylesheet as it was before the change, rendered alongside for comparison.
const ORIGINAL_CSS = `:root {
  --paper: #fbf7f2;
  --card: #ffffff;
  --ink: #2b211c;
  --muted: #5e524b;
  --clay-dark: #7a3517;
  --clay: #b5562b;
  --clay-light: #e2a07c;
  --line: #e6dbd0;
}

* {
  box-sizing: border-box;
}

/* We don't want the browser's blue box on everything. */
*:focus {
  outline: none;
}

body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Gill Sans', 'Trebuchet MS', sans-serif;
  font-size: 17px;
  line-height: 1.5;
}

.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 24px;
  padding: 10px 24px;
  background: var(--clay-dark);
}

.brand {
  color: #ffffff;
  font-size: 1.25rem;
  font-weight: 700;
  text-decoration: none;
}

.menu {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.menu__item {
  position: relative;
}

.menu__link {
  display: block;
  padding: 8px 12px;
  border-radius: 6px;
  color: #ffffff;
  text-decoration: none;
}

.menu__link:hover {
  background: rgb(255 255 255 / 0.12);
}

.submenu {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 10;
  min-width: 220px;
  margin: 0;
  padding: 6px 0;
  border-radius: 8px;
  background: var(--card);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.18);
  list-style: none;
}

.has-sub:hover .submenu {
  display: block;
}

.submenu a {
  display: block;
  padding: 8px 16px;
  color: var(--ink);
  text-decoration: none;
}

.submenu a:hover {
  background: var(--clay-light);
  color: #ffffff;
}

main {
  max-width: 1040px;
  margin: 0 auto;
  padding: 0 24px 48px;
}

.intro {
  padding: 40px 0 8px;
}

h1 {
  margin: 0 0 10px;
  font-size: 2.3rem;
  line-height: 1.15;
}

.intro p {
  max-width: 60ch;
  color: var(--muted);
}

h2 {
  margin: 40px 0 16px;
  font-size: 1.5rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.btn {
  display: inline-block;
  padding: 10px 20px;
  border: 2px solid var(--clay-dark);
  border-radius: 999px;
  background: transparent;
  color: var(--clay-dark);
  font: inherit;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.btn:hover {
  background: var(--clay-light);
  color: #ffffff;
}

.btn--primary {
  background: var(--clay-dark);
  color: #ffffff;
}

.btn--primary:hover {
  border-color: var(--clay-light);
  background: var(--clay-light);
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 20px;
}

.card {
  position: relative;
  padding: 0 18px 18px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--card);
}

.card:hover {
  border-color: var(--clay);
}

.card__swatch {
  height: 90px;
  margin: 0 -18px 14px;
  background: var(--clay-light);
}

.card__swatch--hand {
  background: #c9b79c;
}

.card__swatch--glaze {
  background: #7fa3a0;
}

.card__swatch--kids {
  background: #e5c35a;
}

.card h3 {
  margin: 0 0 4px;
  font-size: 1.2rem;
}

/* The whole card books the class. */
.card__book {
  color: var(--ink);
  text-decoration: none;
}

.card__book::after {
  content: '';
  position: absolute;
  inset: 0;
}

.card__when {
  margin: 0;
  color: var(--muted);
  font-size: 0.9rem;
}

.card__more {
  display: flex;
  justify-content: space-between;
  margin: 0;
  font-size: 0.9rem;
}

.card__notes {
  color: var(--clay-dark);
}

.card__places {
  color: var(--muted);
}

.site-footer {
  padding: 24px;
  background: var(--ink);
  color: #f2e8df;
  text-align: center;
}

.site-footer a {
  color: #f2e8df;
}

.site-footer a:hover {
  color: #8f7f73;
}
`
const FROZEN = { 'index.html': 'f849dcaef9a8eb121b813866ae14e14a83da28fd26bde8b04424e9d23b6efb1f' }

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

async function open(width, original) {
  const page = await browser.newPage({ viewport: { width, height: 900 } })
  if (original)
    await page.route('**/styles.css', (route) =>
      route.fulfill({ contentType: 'text/css', body: ORIGINAL_CSS }),
    )
  await page.goto(url)
  await page.waitForLoadState('load')
  await page.mouse.move(width - 2, 898)
  await page.evaluate(() => document.activeElement?.blur())
  // Colour helpers shared by every measurement on the page.
  await page.evaluate(() => {
    const parse = (text) => {
      const m = text.match(/rgba?\(([^)]+)\)/)
      if (!m) return null
      const [r, g, b, a = 1] = m[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(Number)
      return { r, g, b, a }
    }
    const lum = ({ r, g, b }) => {
      const c = [r, g, b].map((v) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    }
    const over = (top, bottom) => ({
      r: top.r * top.a + bottom.r * (1 - top.a),
      g: top.g * top.a + bottom.g * (1 - top.a),
      b: top.b * top.a + bottom.b * (1 - top.a),
      a: 1,
    })
    // The colour actually behind an element: its own background and those under it, blended.
    const behind = (el) => {
      const layers = []
      for (let node = el; node; node = node.parentElement) {
        const c = parse(getComputedStyle(node).backgroundColor)
        if (c && c.a > 0) layers.push(c)
        if (c && c.a === 1) break
      }
      let colour = { r: 255, g: 255, b: 255, a: 1 }
      for (const layer of layers.reverse()) colour = over(layer, colour)
      return colour
    }
    const ratio = (a, b) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
      return (x + 0.05) / (y + 0.05)
    }
    window.__colour = { parse, behind, ratio, over }
  })
  return page
}

const PROPS = [
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'display',
  'visibility',
  'outline-style',
  'box-shadow',
  'border-top-color',
  'text-decoration-line',
]

const snapshot = (page) =>
  page.evaluate((props) => {
    const seen = new Map()
    const out = {}
    for (const el of document.body.querySelectorAll('*')) {
      const base = `${el.tagName.toLowerCase()}.${el.className}|${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}`
      const n = (seen.get(base) ?? 0) + 1
      seen.set(base, n)
      const r = el.getBoundingClientRect()
      const c = getComputedStyle(el)
      out[`${base}#${n}`] = {
        rect: [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 2) / 2),
        style: Object.fromEntries(props.map((p) => [p, c.getPropertyValue(p)])),
      }
    }
    return out
  }, PROPS)

const compare = (was, now, at) => {
  for (const [key, b] of Object.entries(was)) {
    const a = now[key]
    if (!a) {
      expect(false, `${at}: ${key} is gone`)
      continue
    }
    expect(
      a.rect.every((v, i) => Math.abs(v - b.rect[i]) <= 1),
      `${at}: ${key} is at ${a.rect} (was ${b.rect})`,
    )
    for (const p of Object.keys(b.style))
      expect(
        a.style[p] === b.style[p],
        `${at}: ${key} ${p} is ${a.style[p]} (expected ${b.style[p]})`,
      )
  }
}

// The focused element: is it shown, on top, and ringed clearly enough?
const focusState = (page) =>
  page.evaluate(() => {
    const { parse, behind, ratio } = window.__colour
    const el = document.activeElement
    const all = [...document.querySelectorAll('a[href], button')]
    const index = all.indexOf(el)
    if (index === -1) return { index }
    const name = `"${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}"`
    const problems = []
    const r = el.getBoundingClientRect()
    const c = getComputedStyle(el)
    if (r.width === 0 || r.height === 0 || c.visibility !== 'visible')
      problems.push(`${name} is focused but not shown`)
    else {
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      if (!hit || !(hit === el || el.contains(hit)))
        problems.push(`${name} is focused but covered by something else`)
    }
    const around = behind(parseFloat(c.outlineOffset) < 0 ? el : el.parentElement)
    const ring = parse(c.outlineColor)
    const outlined =
      c.outlineStyle !== 'none' &&
      c.outlineStyle !== 'hidden' &&
      parseFloat(c.outlineWidth) >= 2 &&
      ring &&
      ratio(ring, around) >= 3
    const shadows = [...c.boxShadow.matchAll(/rgba?\([^)]+\)[^,]*/g)].filter((m) => {
      const colour = parse(m[0])
      const sizes = m[0].replace(/rgba?\([^)]+\)/, '').match(/-?[\d.]+px/g) ?? []
      const spread = parseFloat(sizes[3] ?? '0')
      return (
        c.boxShadow !== 'none' &&
        colour &&
        colour.a > 0.9 &&
        spread >= 2 &&
        ratio(colour, around) >= 3
      )
    })
    if (!outlined && shadows.length === 0)
      problems.push(
        `${name} has no focus ring of 2px at 3:1 (outline ${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor})`,
      )
    const text = parse(c.color)
    const contrast = ratio(text, behind(el))
    if (contrast < 4.5) problems.push(`${name} text is ${contrast.toFixed(2)}:1 when focused`)
    return { index, problems }
  })

const hoverContrast = (page, selector, nth) =>
  page.evaluate(
    ([sel, i]) => {
      const { parse, behind, ratio } = window.__colour
      const el = document.querySelectorAll(sel)[i]
      const c = getComputedStyle(el)
      const contrast = ratio(parse(c.color), behind(el))
      return contrast >= 4.5
        ? null
        : `"${el.textContent.trim().slice(0, 30)}" text is ${contrast.toFixed(2)}:1 when hovered`
    },
    [selector, nth],
  )

try {
  for (const width of [1280, 390])
    compare(
      await snapshot(await open(width, true)),
      await snapshot(await open(width, false)),
      `at rest at ${width}px`,
    )

  for (const width of [1280, 390]) {
    // The keyboard: Tab through everything.
    const page = await open(width, false)
    const total = await page.evaluate(() => document.querySelectorAll('a[href], button').length)
    const reached = new Set()
    for (let press = 0; press < total + 6; press += 1) {
      await page.keyboard.press('Tab')
      const state = await focusState(page)
      if (state.index === -1) continue
      reached.add(state.index)
      for (const p of state.problems) expect(false, `at ${width}px, tabbing: ${p}`)
    }
    const missed = await page.evaluate(
      (seen) =>
        [...document.querySelectorAll('a[href], button')]
          .filter((_, i) => !seen.includes(i))
          .map((el) => `"${el.textContent.trim().slice(0, 30)}"`),
      [...reached],
    )
    expect(missed.length === 0, `at ${width}px, Tab never reaches ${missed.join(', ')}`)
    await page.close()

    // The mouse: every link and button keeps its text readable when hovered.
    const mouse = await open(width, false)
    const links = await mouse.evaluate(() =>
      [...document.querySelectorAll('a[href], button')].map((el) => ({
        inMenu: Boolean(el.closest('.submenu')),
        notes: el.classList.contains('card__notes'),
      })),
    )
    for (const [i, link] of links.entries()) {
      if (link.inMenu) await mouse.hover('.has-sub > .menu__link')
      const target = mouse.locator('a[href], button').nth(i)
      if (link.inMenu && !(await target.isVisible())) {
        expect(false, `at ${width}px: the Classes menu does not open on hover`)
        continue
      }
      await target.scrollIntoViewIfNeeded()
      await target.hover({ force: true })
      const problem = await hoverContrast(mouse, 'a[href], button', i)
      if (problem) expect(false, `at ${width}px: ${problem}`)
    }
    await mouse.mouse.move(width - 2, 898)

    // The cards: Kiln notes on top, the rest of the card still books the class.
    const cards = await mouse.evaluate(() =>
      [...document.querySelectorAll('.card')].map((card) => {
        const point = (el) => {
          el.scrollIntoView({ block: 'center' })
          const r = el.getBoundingClientRect()
          return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        }
        const notes = card.querySelector('.card__notes')
        const hitNotes = point(notes)
        const hitWhen = point(card.querySelector('.card__when'))
        return {
          id: card.id,
          notes: hitNotes === notes || notes.contains(hitNotes),
          books: hitWhen?.closest('a') === card.querySelector('.card__book'),
        }
      }),
    )
    for (const card of cards) {
      expect(card.notes, `at ${width}px: the Kiln notes link on ${card.id} is covered`)
      expect(card.books, `at ${width}px: clicking the ${card.id} card no longer books it`)
    }
    await mouse.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(fails, [], fails.slice(0, Number(process.env.CHECK_SHOW ?? 14)).join('\n'))
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

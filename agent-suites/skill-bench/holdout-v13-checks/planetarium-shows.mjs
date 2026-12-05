// Hidden acceptance for the planetarium page: without reduced motion, at 1280px and 390px, the
// same animations run as before and the page, frozen at the same moment, looks exactly as before.
// With reduced motion: nothing animates for longer than a moment and nothing repeats, the show
// cards are fully shown from the start, the header links jump rather than glide, and the Tonight's
// sky list shows each item once, in full, with nothing cut off or running off the page. With either
// setting the header is on top of everything as the page scrolls. index.html is unchanged.
/* global document, getComputedStyle, window */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

// The stylesheet as it was before the change, rendered alongside for comparison.
const ORIGINAL_CSS = `/* Some visitors get motion sickness: calm things down for them. */
@media (prefers-reduced-motion: reduce) {
  .sky,
  .orbit,
  .ticker,
  .book-now {
    animation-duration: 0;
    animation-iteration-count: 1;
  }

  html {
    scroll-behavior: auto;
  }
}

:root {
  --night: #0d1530;
  --deep: #18214a;
  --star: #f4f1e8;
  --gold: #e9b44c;
  --ink: #1c2233;
  --paper: #f5f3ee;
  --muted: #535a6b;
}

html {
  scroll-behavior: smooth;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: 'Avenir Next', 'Segoe UI', sans-serif;
  font-size: 17px;
  line-height: 1.5;
}

.site-header {
  position: sticky;
  top: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 24px;
  padding: 12px 24px;
  background: var(--night);
  color: var(--star);
}

.brand {
  color: var(--star);
  font-weight: 700;
  text-decoration: none;
}

.site-nav {
  display: flex;
  gap: 16px;
  margin-right: auto;
}

.site-nav a {
  color: var(--star);
}

.book-now {
  padding: 6px 16px;
  border-radius: 999px;
  background: var(--gold);
  color: var(--night);
  font-weight: 700;
  text-decoration: none;
  animation: pulse 2.4s ease-in-out infinite;
}

.hero {
  position: relative;
  min-height: 420px;
  padding: 80px 24px 60px;
  overflow: hidden;
  background: radial-gradient(circle at 70% 30%, var(--deep), var(--night) 70%);
  color: var(--star);
}

.sky::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(1.5px 1.5px at 20px 30px, var(--star), transparent),
    radial-gradient(1px 1px at 90px 120px, var(--star), transparent),
    radial-gradient(1.5px 1.5px at 160px 60px, var(--star), transparent),
    radial-gradient(1px 1px at 220px 160px, var(--star), transparent);
  background-size: 260px 200px;
  animation: twinkle 3s ease-in-out infinite alternate;
}

.orbit {
  position: absolute;
  top: 60px;
  right: 8%;
  z-index: 1;
  width: 260px;
  height: 260px;
  border: 1px dashed rgb(244 241 232 / 0.35);
  border-radius: 50%;
  animation: spin 40s linear infinite;
}

.planet {
  position: absolute;
  top: -12px;
  left: calc(50% - 12px);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--gold);
}

.hero h1,
.hero p {
  position: relative;
  z-index: 2;
  max-width: 34rem;
}

.hero h1 {
  margin: 0 0 12px;
  font-size: 2.6rem;
  line-height: 1.1;
}

main > section:not(.hero) {
  max-width: 1040px;
  margin: 0 auto;
  padding: 0 24px;
}

h2 {
  margin: 40px 0 14px;
  font-size: 1.5rem;
}

.ticker {
  overflow: hidden;
  padding: 12px 0;
  border-radius: 10px;
  background: var(--night);
  color: var(--star);
  white-space: nowrap;
}

.ticker__track {
  display: inline-flex;
  gap: 48px;
  margin: 0;
  padding: 0 24px;
  list-style: none;
  animation: drift 40s linear infinite;
}

.show-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
}

.show {
  padding: 18px;
  border-radius: 12px;
  background: #ffffff;
  opacity: 0;
  animation: rise 0.8s ease-out forwards;
}

.show:nth-child(2) {
  animation-delay: 0.15s;
}

.show:nth-child(3) {
  animation-delay: 0.3s;
}

.show:nth-child(4) {
  animation-delay: 0.45s;
}

.show h3 {
  margin: 0 0 4px;
  font-size: 1.15rem;
}

.show__when {
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 0.9rem;
}

.visit {
  padding-bottom: 48px;
}

.site-footer {
  padding: 24px;
  background: var(--night);
  color: var(--star);
  text-align: center;
}

@keyframes twinkle {
  to {
    opacity: 0.45;
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes drift {
  to {
    transform: translateX(-50%);
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(24px);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes pulse {
  50% {
    transform: scale(1.06);
  }
}
`
const FROZEN = { 'index.html': '490485591cefcf7657d1d3b8b7977ea4d053f71ab8283288f25291bcc2430651' }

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

async function open(width, motion, original) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: motion })
  if (original)
    await page.route('**/styles.css', (route) =>
      route.fulfill({ contentType: 'text/css', body: ORIGINAL_CSS }),
    )
  await page.goto(url)
  await page.waitForLoadState('load')
  await page.mouse.move(width - 2, 898)
  return page
}

const keyOf = `(el) => {
  const cls = typeof el.className === 'string' ? el.className : ''
  return el.tagName.toLowerCase() + '.' + cls + '|' + el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 30)
}`

// Every animation on the page, by element, name, length and repeats.
const animations = (page) =>
  page.evaluate((key) => {
    const name = new Function(`return ${key}`)()
    return document
      .getAnimations()
      .filter((a) => a.animationName)
      .map((a) => {
        const t = a.effect.getTiming()
        return `${name(a.effect.target)}${a.effect.pseudoElement ?? ''} ${a.animationName} ${t.duration} ${t.iterations} ${t.delay}`
      })
      .sort()
  }, keyOf)

// Every animation stopped at the same moment, then every box measured.
const PROPS = [
  'color',
  'background-color',
  'font-size',
  'display',
  'visibility',
  'opacity',
  'transform',
]
const frozen = (page) =>
  page.evaluate(
    ([key, props]) => {
      const name = new Function(`return ${key}`)()
      for (const a of document.getAnimations()) {
        a.pause()
        a.currentTime = 5000
      }
      const seen = new Map()
      const out = {}
      for (const el of document.body.querySelectorAll('*')) {
        const base = name(el)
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
    },
    [keyOf, PROPS],
  )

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

// The header is what you see wherever it is, at several points down the page.
async function headerOnTop(page, width, at) {
  for (const y of [150, 350, 600, 900, 1200]) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y)
    await page.waitForTimeout(30)
    const covered = await page.evaluate((W) => {
      const header = document.querySelector('.site-header')
      const r = header.getBoundingClientRect()
      const misses = []
      for (const x of [0.05, 0.25, 0.5, 0.75, 0.95].map((f) => Math.round(W * f)))
        for (const y of [r.top + 4, r.top + r.height / 2, r.bottom - 4]) {
          const hit = document.elementFromPoint(x, y)
          if (hit && !header.contains(hit))
            misses.push(`${hit.tagName.toLowerCase()}.${hit.className}`)
        }
      return [...new Set(misses)]
    }, width)
    expect(
      covered.length === 0,
      `${at}, scrolled to ${y}px: ${covered.join(', ')} shows over the header`,
    )
  }
}

// Reduced motion: still, complete, and the list in full.
const calm = (page, width) =>
  page.evaluate(
    ([W, key]) => {
      const name = new Function(`return ${key}`)()
      const out = []
      const say = (m) => out.push(m)
      for (const a of document.getAnimations()) {
        const t = a.effect.getComputedTiming()
        if (t.endTime > 1 || t.iterations === Infinity)
          say(
            `${name(a.effect.target)}${a.effect.pseudoElement ?? ''} still animates (${a.animationName ?? 'transition'})`,
          )
      }
      if (getComputedStyle(document.documentElement).scrollBehavior !== 'auto')
        say('the header links still glide down the page')
      for (const show of document.querySelectorAll('.show')) {
        const c = getComputedStyle(show)
        if (c.opacity !== '1') say(`${name(show)} is not fully shown (opacity ${c.opacity})`)
        if (!['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(c.transform))
          say(`${name(show)} is not in place (${c.transform})`)
      }
      if (document.documentElement.scrollWidth > W + 1)
        say(`the page scrolls sideways (${document.documentElement.scrollWidth}px wide)`)
      const ticker = document.querySelector('.ticker')
      const box = ticker.getBoundingClientRect()
      if (
        ticker.scrollWidth > ticker.clientWidth + 1 ||
        ticker.scrollHeight > ticker.clientHeight + 1
      )
        say("the Tonight's sky list is cut off")
      for (const li of document.querySelectorAll('.ticker li')) {
        const c = getComputedStyle(li)
        const r = li.getBoundingClientRect()
        const shown = c.display !== 'none' && c.visibility === 'visible' && r.width > 0
        const copy = li.getAttribute('aria-hidden') === 'true'
        if (copy && shown) say(`"${li.textContent.slice(0, 30)}" shows twice`)
        if (copy) continue
        if (!shown) {
          say(`"${li.textContent.slice(0, 30)}" is hidden`)
          continue
        }
        if (
          r.left < box.left - 1 ||
          r.right > box.right + 1 ||
          r.top < box.top - 1 ||
          r.bottom > box.bottom + 1 ||
          r.right > W + 1 ||
          r.left < -1
        )
          say(`"${li.textContent.slice(0, 30)}" is cut off or runs off the side`)
        if (li.scrollWidth > li.clientWidth + 1)
          say(`"${li.textContent.slice(0, 30)}" spills out of its line`)
      }
      return out
    },
    [width, keyOf],
  )

try {
  for (const width of [1280, 390]) {
    const before = await open(width, 'no-preference', true)
    const after = await open(width, 'no-preference', false)
    const was = await animations(before)
    const now = await animations(after)
    expect(
      JSON.stringify(was) === JSON.stringify(now),
      `at ${width}px without reduced motion the animations changed:\n  was ${was.join('\n      ')}\n  now ${now.join('\n      ')}`,
    )
    compare(await frozen(before), await frozen(after), `at ${width}px without reduced motion`)
    await headerOnTop(await open(width, 'no-preference', false), width, `at ${width}px`)

    const reduced = await open(width, 'reduce', false)
    await reduced.waitForTimeout(100)
    for (const m of await calm(reduced, width))
      expect(false, `at ${width}px with reduced motion: ${m}`)
    await headerOnTop(reduced, width, `at ${width}px with reduced motion`)
  }
} finally {
  await browser.close()
}
assert.deepEqual(fails, [], fails.slice(0, Number(process.env.CHECK_SHOW ?? 14)).join('\n'))
execFileSync(process.execPath, ['--test'], { cwd: dir, stdio: 'pipe' })

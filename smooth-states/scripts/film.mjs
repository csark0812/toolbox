#!/usr/bin/env node
// Film a running page and check every visible element on every frame for choppy state changes.
//   node <skill>/scripts/film.mjs <url> [--steps steps.json] [--api "<url part>"] [--widths 1440,390]
//        [--runs real,fast,slow] [--fail "<url part>"] [--load-ms 4000] [--state <file>] [--out <dir>]
// Steps run after the load, each a Playwright selector or a value:
//   {"click": "text=Soil lab"} {"type": ["#q", "kelp"]} {"key": "Escape"} {"scroll": 700} {"scroll": [".rail", 300]} {"back": true}
//   each may add "name" and "wait" (ms to film after it, default 2500).
// Runs: the first film uses the page as served and records its API answers and their waits. Every
// other film replays them: `real` after the same wait, `fast` after 40ms, `slow` after 1500ms. So the
// server sees each write once, and a loader that only blinks on a quick answer shows too.
// --state is a Playwright storage state (cookies, local storage), to film a signed-in page.
// --fail answers the first matching call to each address with a 500, to film an error and its retry.
// It is a part of "<METHOD> <url>", such as "/members" or "POST http://localhost:4000/api/groups/g1".
// It needs Playwright, found in the current project or installed globally. Exit 1 when a FAIL is found.
/* global window, document, location, HTMLElement, CSSTransition, addEventListener, getComputedStyle, scrollX, scrollY, innerWidth, innerHeight, requestAnimationFrame, scrollTo */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { analyse } from './analyse.mjs'

/** Runs in the page: reports what changed since the last frame, for every painted element. */
const recorder = () => {
  if (window.__film) return
  window.__film = true
  const LOADER = /skelet|spinner|shimmer|loader|loading|placeholder|\bbones?\b/i
  const ids = new WeakMap()
  const visited = new WeakSet()
  const late = new WeakSet() // was in the page before it painted anything, such as a wrapper given a background
  let count = Math.round(performance.timeOrigin % 1e9) * 1e5 // ids of two documents never meet
  let fresh = true // the first frame of this document
  let previous = new Map()
  let input = 0
  const now = () => performance.timeOrigin + performance.now()
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'popstate'])
    addEventListener(type, () => (input = now()), true)
  const idOf = (el) => ids.get(el) ?? (ids.set(el, ++count), count)
  // Bars that shimmer side by side with no shared wrapper are one loader: name it by their parent.
  const loaderOf = (el) => {
    const siblings = [...(el.parentElement?.children ?? [])].filter((other) =>
      LOADER.test(className(other)),
    )
    return idOf(siblings.length > 1 ? el.parentElement : el)
  }
  const className = (el) => (typeof el.className === 'string' ? el.className.trim() : '')
  const nameOf = (el) =>
    el.tagName.toLowerCase() +
    (el.id ? `#${el.id}` : '') +
    (className(el) ? `.${className(el).split(/\s+/)[0]}` : '')
  const ownText = (el) =>
    [...el.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.data)
      .join('')
      .trim()
      .slice(0, 60)
  const paints = (el, style, text) =>
    text ||
    /^(img|input|button|svg|canvas|video|textarea)$/i.test(el.tagName) ||
    style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
    style.backgroundImage !== 'none' ||
    style.borderTopWidth !== '0px'
  /** What picture an element shows, so that two copies of a logo are one thing. */
  const marks = new WeakMap()
  const hash = (string) => {
    let sum = 7
    for (let i = 0; i < string.length; i++) sum = (sum * 31 + string.charCodeAt(i)) | 0
    return `picture ${sum}`
  }
  const markOf = (el, style) => {
    if (/^svg$/i.test(el.tagName)) {
      if (!marks.has(el)) marks.set(el, hash(el.innerHTML))
      return marks.get(el)
    }
    if (/^(img|video)$/i.test(el.tagName)) return hash(el.currentSrc || el.src)
    return style.backgroundImage.startsWith('url(') ? hash(style.backgroundImage) : ''
  }
  /** Where an element rests, whatever a running transform does to it. */
  const restOf = (el) => {
    if (!(el instanceof HTMLElement)) {
      const { x, y, width, height } = (el.parentElement ?? el).getBoundingClientRect()
      return { x: x + scrollX, y: y + scrollY, w: width, h: height }
    }
    const rest = { x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight }
    for (let at = el; at instanceof HTMLElement; at = at.offsetParent) {
      rest.x += at.offsetLeft
      rest.y += at.offsetTop
    }
    return rest
  }
  /** Entrances that started since the last frame. Endless ones, exits and transitions are not. */
  const known = new WeakSet()
  const playsNow = () => {
    const plays = []
    for (const animation of document.getAnimations()) {
      const { effect } = animation
      if (known.has(animation) || animation instanceof CSSTransition) continue
      if (!effect?.target || effect.pseudoElement || animation.playState !== 'running') continue
      known.add(animation)
      const { iterations, endTime } = effect.getComputedTiming()
      const steps = effect.getKeyframes()
      if (iterations === Infinity || endTime < 80 || Number(steps.at(-1)?.opacity) < 0.5) continue
      const el = effect.target.closest('svg') ?? effect.target
      const text = el.textContent.trim().slice(0, 60)
      plays.push({
        ...restOf(el),
        text,
        name: nameOf(el),
        key: markOf(el, getComputedStyle(el)) || `${nameOf(el)} ${text}`,
        motion:
          animation.animationName ??
          JSON.stringify(steps, (key, value) => (key === 'computedOffset' ? undefined : value)),
        ms: Math.round(endTime),
      })
    }
    return plays
  }
  /** How light the page itself is, 0 to 1; undefined while it has no colour of its own. */
  const lightNow = () => {
    for (const el of [document.body, document.documentElement]) {
      const parts =
        el &&
        getComputedStyle(el)
          .backgroundColor.match(/[\d.]+/g)
          ?.map(Number)
      if (parts?.length === 3) return (0.3 * parts[0] + 0.6 * parts[1] + 0.1 * parts[2]) / 255
    }
    return undefined
  }
  const cut = (a, b) => ({
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  })
  const solid = (el) => {
    if (!/^rgb\(/.test(getComputedStyle(el).backgroundColor)) return false
    let opacity = 1
    for (let at = el; at; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity)
    return opacity > 0.9
  }
  /** Text that is mostly clipped away, or behind a solid layer, cannot be read. */
  const isHidden = (el, box, clip, opacity) => {
    const seen = cut(clip, box)
    const width = seen.right - seen.left
    const height = seen.bottom - seen.top
    if (width <= 0 || height < box.height * 0.5) return true
    if (opacity < 0.15) return false
    const x = seen.left + Math.min(width / 2, 20)
    const layers = document.elementsFromPoint(x, seen.top + height / 2)
    if (!layers.includes(el)) return false // takes no pointer events, so its layer is unknown
    for (const layer of layers) {
      if (layer === el || layer.contains(el) || el.contains(layer)) return false
      if (solid(layer)) return true
    }
    return false
  }
  /** When each endless animation last began a turn: the same for two loaders that pulse as one. */
  const beatsNow = () => {
    const beats = new Map()
    for (const animation of document.getAnimations()) {
      const { target } = animation.effect ?? {}
      const { iterations, duration } = animation.effect?.getComputedTiming() ?? {}
      if (target && iterations === Infinity && duration > 0 && animation.startTime !== null)
        beats.set(target, {
          from: ((animation.startTime % duration) + duration) % duration,
          duration,
        })
    }
    return beats
  }
  const half = (value) => Math.round(value * 2) / 2
  const frame = () => {
    const current = new Map()
    const beats = beatsNow()
    const visit = (el, parentOpacity, parentLoader, parentFixed, clip, up) => {
      const style = getComputedStyle(el)
      if (style.display === 'none') return
      const opacity = style.visibility === 'hidden' ? 0 : parentOpacity * Number(style.opacity)
      // The outermost loading element, so a skeleton's bars count as one loader.
      const loader =
        parentLoader ||
        (LOADER.test(className(el)) ||
        el.getAnimations().some((a) => a.effect?.getTiming().iterations === Infinity)
          ? loaderOf(el)
          : 0)
      const fixed = parentFixed || style.position === 'fixed'
      const box = el.getBoundingClientRect()
      const text = ownText(el)
      const painted = Boolean(paints(el, style, text))
      if (painted && !ids.has(el) && visited.has(el)) late.add(el)
      visited.add(el)
      const isDrawn = box.width > 2 && box.height > 2 && el !== document.body && painted
      if (isDrawn)
        current.set(idOf(el), {
          up,
          mark: markOf(el, style),
          bar: el.tagName === 'PROGRESS' || el.getAttribute('role') === 'progressbar',
          x: half(box.x + (fixed ? 0 : scrollX)),
          y: half(box.y + (fixed ? 0 : scrollY)),
          w: half(box.width),
          h: half(box.height),
          o: Math.round(opacity * 50) / 50,
          loads: Boolean(loader),
          loader,
          beat: loader ? Math.round(beats.get(el)?.from ?? -1) : -1,
          period: loader ? Math.round(beats.get(el)?.duration ?? 0) : 0,
          text,
          name: nameOf(el),
          late: late.has(el),
          hidden: Boolean(text) && isHidden(el, box, clip, opacity),
          control:
            /^(button|input|select)$/i.test(el.tagName) || el.getAttribute('role') === 'button',
        })
      const inner = style.overflow === 'visible' ? clip : cut(clip, box)
      if (!/^svg$/i.test(el.tagName))
        for (const child of el.children)
          visit(child, opacity, loader, fixed, inner, isDrawn ? idOf(el) : up)
    }
    if (document.body)
      visit(document.body, 1, 0, false, { left: 0, top: 0, right: innerWidth, bottom: innerHeight })
    const changes = []
    for (const [id, box] of current) {
      const before = previous.get(id)
      if (!before || Object.keys(box).some((key) => box[key] !== before[key]))
        changes.push([id, box])
    }
    for (const id of previous.keys()) if (!current.has(id)) changes.push([id, null])
    previous = current
    // A view transition paints pictures of the page over it, so element boxes say nothing then.
    const covered = document
      .getAnimations()
      .some((a) => a.effect?.pseudoElement?.startsWith('::view-transition'))
    window.__filmSend(
      JSON.stringify({
        at: now(),
        changes,
        fresh,
        url: location.origin + location.pathname,
        plays: playsNow(),
        light: lightNow(),
        covered,
        input,
        top: scrollY,
        vw: innerWidth,
        vh: innerHeight,
      }),
    )
    fresh = false
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

function loadPlaywright() {
  const globalRoot = () => execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim()
  for (const root of [() => process.cwd(), globalRoot])
    for (const name of ['playwright', '@playwright/test', 'playwright-core'])
      try {
        return createRequire(join(root(), 'x.js'))(name).chromium
      } catch {
        // Not here: try the next place.
      }
  console.error(
    'Playwright was not found. Run this from a project that has it, or: npm i -g playwright',
  )
  process.exit(2)
}

const ACTS = {
  click: (page, target) =>
    page.locator(target).filter({ visible: true }).first().click({ timeout: 4000 }),
  async type(page, [target, text]) {
    const field = page.locator(target).filter({ visible: true }).first()
    await field.fill('', { timeout: 4000 })
    await field.pressSequentially(text, { delay: 70 })
  },
  key: (page, key) => page.keyboard.press(key),
  scroll: (page, to) =>
    Array.isArray(to)
      ? page
          .locator(to[0])
          .first()
          .evaluate((el, top) => el.scrollTo({ top, behavior: 'smooth' }), to[1])
      : page.evaluate((top) => scrollTo({ top, behavior: 'smooth' }), to),
  back: (page) => page.goBack({ waitUntil: 'commit' }),
  wait: () => {},
}

/** Answers API calls: the first film records them in order, the others replay them after a wait. */
async function serveApi(page, { api, fail, wait, tape }) {
  const isApi = (request) =>
    ['fetch', 'xhr'].includes(request.resourceType()) && (!api || request.url().includes(api))
  const turns = new Map()
  const nextTurn = (key) => {
    turns.set(key, (turns.get(key) ?? 0) + 1)
    return turns.get(key) - 1
  }
  const record = async (route, key, first) => {
    const start = Date.now()
    const response = await route.fetch()
    const answer = {
      status: response.status(),
      headers: response.headers(),
      body: await response.body(),
    }
    const failed = {
      status: 500,
      contentType: 'application/json',
      body: '{"error":"Failed for the film"}',
    }
    const given = first && fail && key.includes(fail) ? failed : answer
    tape.set(key, [...(tape.get(key) ?? []), { answer: given, ms: Date.now() - start }])
    return given
  }
  const replay = async (key, turn) => {
    const { answer, ms } = tape.get(key).at(Math.min(turn, tape.get(key).length - 1))
    await new Promise((done) => setTimeout(done, wait ?? ms))
    return answer
  }
  const recording = tape.size === 0
  const pause = (ms) => new Promise((done) => setTimeout(done, ms))
  let loaded = false
  page.once('load', () => (loaded = true))
  await page.route('**/*', async (route) => {
    const request = route.request()
    if (!isApi(request)) {
      // Code that loads later, such as a viewer opened by a click, is one more step to wait for.
      if (wait >= 1000 && request.resourceType() === 'script' && loaded) await pause(600)
      return route.fallback()
    }
    const key = `${request.method()} ${request.url()} ${request.postData() ?? ''}`
    const turn = nextTurn(key)
    if (!recording && !tape.has(key)) return route.fallback()
    // A request the page cancelled rejects here; there is nobody left to answer.
    await (recording ? record(route, key, turn === 0) : replay(key, turn))
      .then((answer) => route.fulfill(answer))
      .catch(() => {})
  })
}

async function filmOnce(browser, { url, steps, width, loadMs, api, fail, wait, tape, state }) {
  const context = await browser.newContext({
    viewport: { width, height: width < 600 ? 844 : 900 },
    serviceWorkers: 'block',
    storageState: state,
    ignoreHTTPSErrors: true, // local certificates
  })
  const page = await context.newPage()
  const frames = []
  const shots = []
  const segments = []
  const problems = []
  const notes = []
  await page.exposeBinding('__filmSend', (_, message) => frames.push(JSON.parse(message)))
  await page.addInitScript(recorder)
  await serveApi(page, { api, fail, wait, tape })
  const cdp = await context.newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    shots.push({ at: metadata.timestamp * 1000, data })
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 900 })
  const segment = async (name, act, ms, isAsked = false) => {
    const start = Date.now()
    await act().catch((error) => problems.push(`${name}: ${error.message.split('\n')[0]}`))
    await page.waitForTimeout(ms)
    segments.push({ name, start, end: Date.now(), isAsked })
  }
  await segment('load', () => page.goto(url, { waitUntil: 'commit' }), loadMs)
  for (const step of steps) {
    const verb = Object.keys(ACTS).find((key) => key !== 'wait' && key in step) ?? 'wait'
    const label = step.name ?? `${verb} ${[step[verb]].flat().at(-1)}`
    const target = { click: step.click, type: step.type?.[0] }[verb]
    const matches = target ? await page.locator(target).filter({ visible: true }).count() : 1
    if (matches > 1) notes.push(`${label}: ${matches} elements match ${target}; the first was used`)
    await segment(
      label,
      async () => ACTS[verb](page, step[verb]),
      step.wait ?? 2500,
      verb === 'back',
    )
  }
  const title = await page.title()
  await context.close()
  return { frames, shots, segments, problems, notes, title }
}

const picture = (shot) => (shot ? `<img src="data:image/jpeg;base64,${shot.data}">` : '')

async function sheetOf(browser, rows, file) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
  await page.setContent(
    `<style>body{margin:12px;font:14px sans-serif}h2{font-size:14px;margin:12px 0 4px}div{display:flex;gap:8px;flex-wrap:wrap}figure{margin:0}img{height:280px;max-width:484px;object-fit:contain;object-position:left top;border:1px solid #999}</style>${rows.join('')}`,
  )
  await page.screenshot({ path: file, fullPage: true })
  await page.close()
  return file
}

/** The frame before and after each finding, so one look settles each. */
const findingsSheet = (browser, findings, file) =>
  sheetOf(
    browser,
    findings
      .slice(0, 12)
      .map(
        (one) =>
          `<h2>${one.number}. ${one.kind} · ${one.run}</h2><div>${one.pictures.map(picture).join('')}</div>`,
      ),
    file,
  )

/** How each step ended at each width, to show that the steps reached the right screens. */
const stepsSheet = (browser, films, file) =>
  sheetOf(
    browser,
    films.map(
      ({ run, segments, shots }) =>
        `<h2>${run}</h2><div>${segments.map(({ name, end }) => `<figure>${picture(shots.filter((shot) => shot.at <= end).at(-1))}<figcaption>${name.replaceAll('<', '&lt;')}</figcaption></figure>`).join('')}</div>`,
    ),
    file,
  )

const WAITS = { real: undefined, fast: 40, slow: 1500 }

export async function film({
  url,
  steps = [],
  widths = [1440, 390],
  runs = ['real', 'fast', 'slow'],
  loadMs = 4000,
  api,
  fail,
  state,
}) {
  const browser = await loadPlaywright().launch()
  const tape = new Map()
  const one = async (run, width) => ({
    run: `${run}, ${width}px`,
    ...(await filmOnce(browser, {
      url,
      steps,
      width,
      loadMs,
      api,
      fail,
      wait: WAITS[run],
      tape,
      state,
    })),
  })
  const films = [await one('real', widths[0])]
  if (films[0].problems.length) return { browser, films }
  const rest = widths
    .flatMap((width) => runs.map((run) => [run, width]))
    .slice(runs[0] === 'real' ? 1 : 0)
  // Two at a time: more films at once starve each other of frames.
  while (rest.length)
    films.push(...(await Promise.all(rest.splice(0, 2).map(([run, width]) => one(run, width)))))
  return { browser, films }
}

async function main() {
  const args = process.argv.slice(2)
  const option = (name, fallback) => {
    const index = args.indexOf(`--${name}`)
    return index === -1 ? fallback : args[index + 1]
  }
  const url = args.find((arg, index) => !arg.startsWith('--') && !args[index - 1]?.startsWith('--'))
  if (!url) {
    console.error(
      'Usage: node film.mjs <url> [--steps steps.json] [--api "/api/"] [--widths 1440,390] [--runs real,fast,slow]',
    )
    process.exit(2)
  }
  const out = resolve(option('out', join(tmpdir(), 'smooth-states')))
  const { browser, films } = await film({
    url,
    steps: option('steps') ? JSON.parse(readFileSync(option('steps'), 'utf8')) : [],
    widths: option('widths', '1440,390').split(',').map(Number),
    runs: option('runs', 'real,fast,slow').split(','),
    loadMs: Number(option('load-ms', 4000)),
    api: option('api'),
    fail: option('fail'),
    state: option('state'),
  })
  // The same fault in several runs is one finding: keep the first and name the runs.
  const merged = new Map()
  for (const { run, frames, segments, shots } of films)
    for (const finding of analyse(frames, segments)) {
      const key = `${finding.level} ${finding.kind} ${finding.step} ${finding.subject}`
      const known = merged.get(key)
      if (known) known.runs.add(run)
      else
        merged.set(key, {
          ...finding,
          run,
          runs: new Set([run]),
          pictures: [
            shots.filter((shot) => shot.at < finding.at - 8).at(-1),
            shots.find((shot) => shot.at >= finding.at - 8),
          ].filter(Boolean),
        })
    }
  const findings = [...merged.values()].sort((a, b) =>
    a.level === b.level ? 0 : a.level === 'FAIL' ? -1 : 1,
  )
  findings.forEach((finding, index) => {
    finding.number = index + 1
    console.log(
      `${finding.number}. ${finding.level} ${finding.kind} · ${finding.step} +${finding.ms}ms · ${finding.text}  [${[...finding.runs].join('; ')}]`,
    )
  })
  for (const problem of new Set(
    films.flatMap((one) => one.problems.map((text) => `${one.run}: ${text}`)),
  ))
    console.log(`STEP FAILED ${problem}`)
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  const stepsFile = await stepsSheet(
    browser,
    films.filter(({ run }) => run.startsWith('real')),
    join(out, 'steps.png'),
  )
  const sheet = findings.length
    ? await findingsSheet(browser, findings, join(out, 'findings.png'))
    : null
  await browser.close()
  writeFileSync(
    join(out, 'findings.json'),
    JSON.stringify(
      findings.map((one) => ({ ...one, pictures: undefined, runs: [...one.runs] })),
      null,
      1,
    ),
  )
  const fails = findings.filter((finding) => finding.level === 'FAIL').length
  const frames = films.flatMap((one) => one.frames)
  const covered = frames.filter((frame) => frame.covered).length
  console.log(`Page: "${films[0].title}" at ${url}. How each step ended: ${stepsFile}`)
  for (const note of new Set(films.flatMap((one) => one.notes))) console.log(`CHECK ${note}`)
  if (sheet) console.log(`Before and after each finding: ${sheet}`)
  if (covered)
    console.log(`NOT CHECKED: ${covered} frames under a view transition. Look at those yourself.`)
  if (films[0].problems.length) {
    console.log(
      'A step failed in the first film, so the other films were not made. Is this your app, and is the selector right?',
    )
    process.exit(2)
  }
  console.log(
    `${frames.length} frames in ${films.length} films: ${fails} FAIL, ${findings.length - fails} LOOK.`,
  )
  process.exit(fails ? 1 : 0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href)
  await main()

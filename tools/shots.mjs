/**
 * Draws the viewer at the Fold's four screen sizes and saves pictures to shots/, so a change to
 * the look can be judged before it goes anywhere near the phone. Uses the Edge that is installed
 * on the PC (through playwright-core; nothing is downloaded).
 *
 *   node tools/shots.mjs                 every posture, every scene
 *   node tools/shots.mjs folded-upright  only postures whose name contains the word
 *   node tools/shots.mjs - contents      only scenes whose name contains the word
 *
 * Anything the page writes to the console as an error is printed and makes the run fail.
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const SITE = path.join(ROOT, 'dist', 'web')
const OUT = path.join(ROOT, 'shots')

/** The window sizes the tricorder's render test uses for the same phone, dp. */
const POSTURES = {
  'folded-upright': { width: 501, height: 1145 },
  'folded-landscape': { width: 1169, height: 477 },
  'unfolded-landscape': { width: 1161, height: 1022 },
  'unfolded-upright': { width: 1046, height: 1137 },
}

const jump = id => page => page.evaluate(id => {
  const scroller = document.getElementById('scroll')
  scroller.scrollTop += document.getElementById(id).getBoundingClientRect().top - scroller.getBoundingClientRect().top - 4
}, id)

/** Each scene: what to do after the page has settled, before the picture is taken. */
const SCENES = {
  'top': async () => {},
  'tables': jump('tables'),
  'code': jump('code'),
  'alerts': jump('alerts'),
  'formulas': jump('formulas'),
  'diagrams': jump('diagrams'),
  'contents': async page => { await jump('code')(page); await page.click('#ctl-contents') },
  'files': async page => { await page.click('#ctl-files') },
  'find': async page => { await page.click('#ctl-find'); await page.fill('.field', 'frame'); await page.waitForTimeout(500) },
  // one search pinned, a second one typed as an expression, a step into its results
  'find-two': async page => {
    await page.click('#ctl-find')
    await page.fill('.field', 'frame')
    await page.waitForTimeout(500)
    await page.click('.search-acts .pill:has-text("PIN")')
    await page.click('.find-options button:has-text("REGEX")')
    await page.fill('.field', '\\b\\d{3,4}\\b')
    await page.waitForTimeout(700)
    await page.click('.search-acts button:has-text("NEXT")')
    await page.click('.search-acts button:has-text("NEXT")')
    await page.waitForTimeout(200)
  },
  // the panel closed again: the marks stay in the text, and the control says how many there are
  'find-closed': async page => {
    await page.click('#ctl-find')
    await page.fill('.field', 'frame')
    await page.waitForTimeout(500)
    await page.click('#ctl-find')
  },
  'setup': async page => { await jump('lists')(page); await page.click('#ctl-setup') },
  'day': async page => { await jump('tables')(page); await page.evaluate(() => mdv.store.set({ frame: 'day' })) },
  'empty': null, // no document: handled below
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf' }

function serve() {
  const server = createServer(async (request, response) => {
    const file = path.join(SITE, decodeURIComponent(new URL(request.url, 'http://x').pathname))
    try {
      const body = await readFile(file.startsWith(SITE) ? file : SITE)
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch { response.writeHead(404).end() }
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)))
}

/** Waits until code is coloured, formulas are set and diagrams are drawn. */
async function settled(page) {
  await page.waitForFunction(() => document.fonts.status === 'loaded'
    && !document.querySelector('.diagram:not([data-drawn])')
    && !document.querySelector('.math:not(:has(.katex))'), null, { timeout: 30000 })
  await page.waitForTimeout(250)
}

const [postureFilter = '', sceneFilter = ''] = process.argv.slice(2).map(word => word === '-' ? '' : word)
const server = await serve()
const base = `http://127.0.0.1:${server.address().port}/index.html`
const browser = await chromium.launch({ channel: 'msedge' })
await mkdir(OUT, { recursive: true })
let failures = 0

for (const [posture, viewport] of Object.entries(POSTURES)) {
  if (!posture.includes(postureFilter)) continue
  for (const [scene, act] of Object.entries(SCENES)) {
    if (!scene.includes(sceneFilter)) continue
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2 })
    const page = await context.newPage()
    const complain = text => { failures++; console.error(`  ${posture} ${scene}: ${text}`) }
    page.on('pageerror', error => complain(error.message))
    page.on('console', message => { if (message.type() === 'error') complain(message.text()) })

    if (scene === 'empty') {
      await page.goto(base)
      await page.waitForFunction(() => document.fonts.status === 'loaded')
    } else {
      await page.goto(`${base}?doc=features.md`)
      await settled(page)
      await act(page)
    }
    await page.waitForTimeout(200)
    await page.screenshot({ path: path.join(OUT, `${posture}-${scene}.png`) })
    await context.close()
    console.log(`${posture}-${scene}.png`)
  }
}

await browser.close()
server.close()
if (failures) { console.error(`${failures} error(s) on the page`); process.exit(1) }

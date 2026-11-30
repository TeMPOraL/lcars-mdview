/**
 * Proves that the viewer works offline and never uses the network. Run after every change:
 *
 *   node tools/offline.mjs        (npm run offline)
 *
 * It shows the feature document, and a document with a picture on the web, in the Edge installed
 * on this PC, and fails if
 *   - the page asks for anything that is not one of the viewer's own files, or
 *   - with every outside address refused (as with no connection), anything comes out differently:
 *     fonts, code colours, formulas, diagrams.
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'web')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf' }
const WEB_PICTURE = '# Web picture\n\n![badge](https://img.shields.io/badge/a-b-blue)\n\n<img src="//example.com/x.png">\n\n<p style="background:url(https://example.com/y.png)">styled</p>\n'

const server = createServer(async (request, response) => {
  try {
    const file = path.join(SITE, decodeURIComponent(new URL(request.url, 'http://x').pathname))
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(await readFile(file))
  } catch { response.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`
const isOwn = url => url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:')

/** What the feature document looks like once everything has been coloured, set and drawn. */
function rendered() {
  const count = selector => document.querySelectorAll(`#doc ${selector}`).length
  return {
    frameFont: document.fonts.check('700 19px Antonio'),
    codeFont: document.fonts.check('14px "JetBrains Mono NL"'),
    formulaFonts: [...document.fonts].filter(face => face.family.includes('KaTeX') && face.status === 'loaded').length > 0,
    diagrams: `${count('.diagram[data-drawn]')} of ${count('.diagram')}`,
    formulas: `${count('.math .katex')} of ${count('.math')}`,
    colouredCode: [...document.querySelectorAll('#doc figure.code[data-lang]:not([data-lang=""])')].filter(f => f.querySelector('code span')).length,
  }
}

async function run(browser, { cut }) {
  const context = await browser.newContext({ viewport: { width: 501, height: 1145 } })
  const page = await context.newPage()
  const outside = new Set()
  page.on('request', request => { if (!isOwn(request.url())) outside.add(request.url()) })
  if (cut) await context.route(url => !isOwn(url.href), route => route.abort('internetdisconnected'))

  await page.goto(`${base}/index.html?doc=features.md`)
  await page.waitForFunction(() => !document.querySelector('.diagram:not([data-drawn])') && !document.querySelector('.math:not(:has(.katex))'), null, { timeout: 30000 })
  // through the whole document, so that every picture that loads late is asked for
  await page.evaluate(async () => {
    const scroller = document.getElementById('scroll')
    for (let y = 0; y < scroller.scrollHeight; y += 600) { scroller.scrollTop = y; await new Promise(r => setTimeout(r, 50)) }
    await document.fonts.ready
  })
  const feature = await page.evaluate(rendered)

  await page.evaluate(text => mdv.openText('web-picture.md', text), WEB_PICTURE)
  await page.waitForTimeout(1500)
  const web = await page.evaluate(() => ({
    pictures: document.querySelectorAll('#doc img').length,
    inPlace: [...document.querySelectorAll('#doc .tag')].map(tag => tag.textContent),
  }))
  await context.close()
  return { outside: [...outside], feature, web }
}

const browser = await chromium.launch({ channel: 'msedge' })
const online = await run(browser, { cut: false })
const offline = await run(browser, { cut: true })
await browser.close()
server.close()

const problems = []
if (online.outside.length) problems.push(`asked for something outside the viewer: ${online.outside.join(', ')}`)
if (offline.outside.length) problems.push(`asked for something outside the viewer (network cut): ${offline.outside.join(', ')}`)
if (JSON.stringify(online.feature) !== JSON.stringify(offline.feature)) problems.push('the feature document comes out differently without a network')
const { diagrams, formulas } = offline.feature
if (!offline.feature.frameFont || !offline.feature.codeFont || !offline.feature.formulaFonts) problems.push('a font is missing without a network')
if (diagrams.split(' of ')[0] !== diagrams.split(' of ')[1] || formulas.split(' of ')[0] !== formulas.split(' of ')[1]) problems.push('a diagram or formula was not drawn')
if (offline.web.pictures !== 0) problems.push('a picture on the web was kept as a picture')

console.log('feature document, network available:', JSON.stringify(online.feature))
console.log('feature document, network cut:      ', JSON.stringify(offline.feature))
console.log('in place of pictures on the web:    ', JSON.stringify(offline.web.inPlace))
console.log('addresses outside the viewer asked for:', online.outside.length + offline.outside.length)
if (problems.length) { console.error('\nFAILED\n- ' + problems.join('\n- ')); process.exit(1) }
console.log('\nworks offline, and asks for nothing outside itself')

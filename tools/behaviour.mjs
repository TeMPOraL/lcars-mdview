/**
 * Uses the viewer the way a reader would, in the Edge installed on this PC, and checks what
 * happens: FIND (text, expressions, several searches, pinning, results that survive closing the
 * panel) and the keyboard shortcuts. Run after a change to either:
 *
 *   node tools/behaviour.mjs        (npm run behaviour)
 *
 * Every line printed is one check; the run fails if any of them does.
 */
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'web')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' }

const server = createServer(async (request, response) => {
  try {
    const file = path.join(SITE, decodeURIComponent(new URL(request.url, 'http://x').pathname))
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(await readFile(file))
  } catch { response.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))

const browser = await chromium.launch({ channel: 'msedge' })
const page = await (await browser.newContext({ viewport: { width: 1161, height: 1022 } })).newPage()
const pageErrors = []
page.on('pageerror', error => pageErrors.push(error.message))
page.on('console', message => { if (message.type() === 'error') pageErrors.push(message.text()) })

let failed = 0
function check(what, ok, detail = '') {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${ok || !detail ? '' : `  (${detail})`}`)
}
const same = (what, got, want) => check(what, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`)

// what the page shows, read the way a reader would
const text = selector => page.evaluate(s => document.querySelector(s)?.textContent ?? null, selector)
const all = selector => page.evaluate(s => [...document.querySelectorAll(s)].map(node => node.textContent), selector)
const panel = () => page.evaluate(() => document.documentElement.dataset.panel)
const scrollTop = () => page.evaluate(() => Math.round(document.getElementById('scroll').scrollTop))
const marks = () => page.evaluate(() => Object.fromEntries([...CSS.highlights.entries()].map(([name, highlight]) => [name.replace('mdv-find-', ''), highlight.size])))
const settings = () => page.evaluate(() => mdv.store.settings)
const typeQuery = async query => { await page.fill('.field', query); await page.waitForTimeout(450) }
const press = async keys => { await page.keyboard.press(keys); await page.waitForTimeout(120) }

await page.goto(`http://127.0.0.1:${server.address().port}/index.html?doc=features.md`)
await page.waitForFunction(() => !document.querySelector('.diagram:not([data-drawn])') && !document.querySelector('.math:not(:has(.katex))'), null, { timeout: 30000 })
await page.waitForTimeout(400)
await page.evaluate(() => mdv.store.set({ panel: 'none' }))

// ---- FIND ----
console.log('\nFIND')
await press('Control+f')
same('Ctrl+F opens FIND', await panel(), 'find')
check('... with the field ready to type in', await page.evaluate(() => document.activeElement?.classList.contains('field')))

await typeQuery('frame')
same('plain text is found whatever its case', await text('.search-head.on .count'), '1 / 5')
same('its marks are in the text, the one gone to in its own', await marks(), { a: 4, now: 1 })
check('the list shows each match with the words around it', (await all('.hit')).some(row => row.includes('for how much of the frame is warm')))
check('... under the heading it stands under', (await all('.hit-head')).includes('Tables'))
check('a match in a table is listed with its row', (await all('.hit'))[0].includes('34.20'))

await press('Enter')
same('Enter in the field goes to the next match', await text('.search-head.on .count'), '2 / 5')
await press('Shift+Enter')
same('Shift+Enter goes back', await text('.search-head.on .count'), '1 / 5')
await page.click('.hit >> nth=3')
same('a press on a listed match goes there', await text('.search-head.on .count'), '4 / 5')

await page.click('.find-options button:has-text("SAME CASE")')
await page.waitForTimeout(300)
check('SAME CASE leaves out FRAME', (await text('.search-head.on .count')).endsWith(' / 4'))
await page.click('.find-options button:has-text("ANY CASE")')
await page.waitForTimeout(300)

await page.click('.search-acts .pill:has-text("PIN")')
same('PIN keeps the search and empties the field', [await page.inputValue('.field'), await all('.search-head .kind')], ['', ['PINNED']])

await press('Alt+r')
await typeQuery('\\b\\d{3,4}\\b')
same('an expression is a second search, B', await all('.search-head .chip'), ['A', 'B'])
same('... counted by itself', await text('.search-head.on .count'), '1 / 10')
same('both have their marks in the text at once', await marks(), { a: 5, b: 9, now: 1 })
await press('F3')
await press('F3')
same('F3 steps through the active search', await text('.search-head.on .count'), '3 / 10')
await press('Alt+1')
same('Alt+1 makes A the active search, where it was left', await text('.search-head.on .count'), '4 / 5')
check('... and the list is A\'s again', (await all('.hit')).length === 5)
await press('F3')
same('... and F3 now steps through A', await text('.search-head.on .count'), '5 / 5')
await press('Alt+2')
same('Alt+2 goes back to B, where it was left', await text('.search-head.on .count'), '3 / 10')

await typeQuery('(unclosed')
same('an expression that cannot be read says so', await text('.search-head.on .count'), 'NOT VALID')
check('... and why', (await text('.find > .quiet'))?.startsWith('NOT A VALID EXPRESSION · '))
same('... while the pinned search stays as it was', (await marks()).a, 5)

await typeQuery('(x+x+)+y')
await page.evaluate(() => mdv.openText('long.md', `# Long\n\n${'x'.repeat(40)}\n\nframe\n`))
await page.waitForFunction(() => document.querySelector('.search-head.on .count')?.textContent === 'STOPPED', null, { timeout: 15000 }).catch(() => {})
same('an expression that runs away is stopped, and the page lives', await text('.search-head.on .count'), 'STOPPED')
same('the pinned search has looked through the new document', await all('.search-head:not(.on) .count'), ['1'])
await page.evaluate(() => mdvBack())
await page.waitForFunction(() => document.getElementById('title').textContent === 'features.md')
await page.waitForFunction(() => !document.querySelector('.diagram:not([data-drawn])'), null, { timeout: 30000 })
await page.waitForTimeout(600)

await press('Alt+x')
same('Alt+X clears the active search; the pinned one becomes the active', await all('.search-head .chip'), ['A'])
await press('3')
same('a digit typed in the field is a digit', await panel(), 'find')
await page.fill('.field', '')
await press('Escape')
check('Esc leaves the field, and the panel stays', await page.evaluate(() => document.activeElement?.id === 'scroll') && (await panel()) === 'find')
await press('3')
same('3 closes the panel ...', await panel(), 'none')
check('... and the marks stay in the text', (await marks()).a + (await marks()).now === 5)
same('... and the control says how many', await text('#ctl-find'), 'FIND · 5')
await press('n')
check('N goes to the next match with the panel closed', (await marks()).now === 1)
await press('3')
check('opening FIND again shows the search still there', (await all('.search-head .query')).includes('frame'))
await page.click('.search-acts .pill:has-text("CLEAR")')
same('CLEAR removes it and its marks', [await all('.search-head'), await marks(), await text('#ctl-find')], [[], {}, 'FIND'])
await press('3')

// ---- keyboard ----
console.log('\nKEYBOARD')
await page.evaluate(() => { document.getElementById('scroll').scrollTop = 0 })
await press('Space')
const afterPage = await scrollTop()
check('Space pages down', afterPage > 500, `scrolled to ${afterPage}`)
await press('Shift+Space')
same('Shift+Space pages back up', await scrollTop(), 0)
await press('j')
check('J moves a few lines', (await scrollTop()) > 0 && (await scrollTop()) < 200)
await press('End')
const atEnd = await scrollTop()
check('End goes to the end', atEnd > 3000, `at ${atEnd}`)
await press('Home')
same('Home goes to the start', await scrollTop(), 0)
await press(']')
await press(']')
same('] goes from heading to heading', await text('#section'), 'Text')
await press('[')
same('[ goes back one', await text('#section'), 'What the viewer shows')

await press('1')
same('1 opens CONTENTS', await panel(), 'contents')
await press('4')
same('4 opens SETUP', await panel(), 'setup')
await press('4')
same('4 again closes it', await panel(), 'none')

const size = (await settings()).text
await press('Control+=')
check('Ctrl+= makes the text larger', (await settings()).text > size)
await press('Control+0')
same('Ctrl+0 returns to the usual size', (await settings()).text, 17)
await press('Alt+n')
same('Alt+N switches the frame', (await settings()).frame, 'day')
await press('Alt+n')

await press('?')
same('? opens the list of shortcuts', await text('#title'), 'keyboard.md')
check('... which names every group', (await all('#doc h2')).join('|') === 'Reading|Panels|Find|Files|View|Enlarged picture')
await press('Alt+ArrowLeft')
await page.waitForFunction(() => document.getElementById('title').textContent === 'features.md')
check('Alt+← returns to the document before', true)

await page.waitForFunction(() => !!document.querySelector('.diagram[data-drawn] svg'), null, { timeout: 30000 })
await page.evaluate(() => document.querySelector('.diagram[data-drawn] svg').dispatchEvent(new MouseEvent('click', { bubbles: true })))
check('a press on a diagram enlarges it', await page.evaluate(() => !document.getElementById('enlarge').hidden))
const scale = () => page.evaluate(() => Number(/scale\(([\d.]+)\)/.exec(document.querySelector('#enlarge-stage > *').style.transform)[1]))
const fit = await scale()
await press('+')
check('+ brings it closer', (await scale()) > fit)
await press('0')
same('0 shows all of it again', await scale(), fit)
await press('Escape')
check('Esc closes it', await page.evaluate(() => document.getElementById('enlarge').hidden))

same('\nno errors on the page', pageErrors, [])
await browser.close()
server.close()
if (failed) { console.error(`\n${failed} check(s) FAILED`); process.exit(1) }
console.log('\nall checks passed')

/**
 * Runs JavaScript inside the page of the app while it runs on a phone or the emulator, to check
 * things there without anyone touching the screen. The app must be a debug build and running.
 *
 *   adb forward tcp:9333 localabstract:webview_devtools_remote_<pid of app.mdview>
 *   node tools/webview.mjs "document.title" "mdv.store.settings"
 *
 * Each argument is one expression (or a function body with `return`); it may use await. An
 * argument that begins with @ names a file to take the code from (saves quoting it for the
 * shell). What it gives is printed as JSON. Errors and console output of the page during the run are printed too.
 */
import { readFile } from 'node:fs/promises'

const PORT = 9333

const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
const target = targets.find(t => t.type === 'page')
if (!target) throw new Error('The app has no page open.')

const socket = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })

let nextId = 0
const waiting = new Map()
socket.onmessage = event => {
  const message = JSON.parse(event.data)
  if (message.id) return waiting.get(message.id)?.(message)
  if (message.method === 'Runtime.consoleAPICalled') console.log(`[page ${message.params.type}]`, ...message.params.args.map(a => a.value ?? a.description))
  if (message.method === 'Runtime.exceptionThrown') console.log('[page error]', message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
}
const send = (method, params = {}) => new Promise(resolve => {
  const id = ++nextId
  waiting.set(id, resolve)
  socket.send(JSON.stringify({ id, method, params }))
})

await send('Runtime.enable')
for (const argument of process.argv.slice(2)) {
  const code = argument.startsWith('@') ? await readFile(argument.slice(1), 'utf8') : argument
  const body = /\breturn\b/.test(code) ? code : `return (${code})`
  const { result } = await send('Runtime.evaluate', { expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) console.log('FAILED:', result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  else console.log(typeof result.result.value === 'string' ? result.result.value : JSON.stringify(result.result.value, null, 1))
}
socket.close()

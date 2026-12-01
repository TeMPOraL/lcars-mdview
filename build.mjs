/**
 * Builds the viewer into dist/web (open index.html in a browser) and copies the same files into
 * the Android app's assets (android/app/src/main/assets/web), where the app serves them from.
 *
 *   node build.mjs          build
 *   node build.mjs --watch  build again whenever a source file changes
 *
 * What ends up in dist/web:
 *   index.html, app.css, app.js        the viewer itself (Markdown parser and sanitizer inside)
 *   chunks/hljs.js katex.js mermaid.js loaded only by documents that need them
 *   chunks/find-worker.js              runs expression searches away from the screen
 *   chunks/docs.js                     the built-in documents (web/docs/*.md, plus the licences)
 *   chunks/katex.css, chunks/fonts/    the maths typesetter's styles and fonts
 *   shortcuts.json                     the keyboard shortcuts, for Android's shortcuts screen
 *   fonts/                             Antonio (frame, headings) and JetBrains Mono (code)
 */
import { build, transform } from 'esbuild'
import { cp, mkdir, readFile, readdir, rm, watch, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { androidList } from './web/src/app/shortcuts.js'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const at = (...parts) => path.join(ROOT, ...parts)
const OUT = at('dist', 'web')
const ANDROID_ASSETS = at('android', 'app', 'src', 'main', 'assets', 'web')
const pkg = JSON.parse(await readFile(at('package.json'), 'utf8'))

/** The oldest browser engine the output must run on: the WebView of the Android 14 emulator image. */
const TARGET = ['chrome110']

/** Everything bundled into the viewer, for the licences document. */
const BUNDLED = ['markdown-it', 'markdown-it-footnote', 'markdown-it-deflist', 'markdown-it-sub', 'markdown-it-sup',
  'markdown-it-mark', 'markdown-it-ins', 'markdown-it-abbr', 'markdown-it-emoji', 'linkify-it', 'mdurl', 'uc.micro',
  'entities', 'punycode.js', 'dompurify', 'highlight.js', 'katex', 'mermaid']

async function scripts() {
  const common = { bundle: true, format: 'iife', minify: true, target: TARGET, legalComments: 'none', logLevel: 'warning' }
  await build({ ...common, entryPoints: [at('web/src/main.js')], outfile: path.join(OUT, 'app.js'), define: { MDV_VERSION: JSON.stringify(pkg.version) } })
  await build({ ...common, entryPoints: [at('web/src/chunks/hljs.js')], outfile: path.join(OUT, 'chunks/hljs.js') })
  await build({ ...common, entryPoints: [at('web/src/chunks/katex.js')], outfile: path.join(OUT, 'chunks/katex.js') })
  await build({ ...common, entryPoints: [at('web/src/view/find/worker.js')], outfile: path.join(OUT, 'chunks/find-worker.js') })
  // the diagram renderer ships as one ready-made script that defines `mermaid`
  await cp(at('node_modules/mermaid/dist/mermaid.min.js'), path.join(OUT, 'chunks/mermaid.js'))
}

async function styles() {
  const dir = at('web/styles')
  const files = (await readdir(dir)).filter(name => name.endsWith('.css')).sort()
  const source = (await Promise.all(files.map(name => readFile(path.join(dir, name), 'utf8')))).join('\n')
  const { code } = await transform(source, { loader: 'css', minify: true, target: TARGET })
  await writeFile(path.join(OUT, 'app.css'), code)

  // the typesetter's own style sheet names its fonts as fonts/KaTeX_*.woff2 beside it
  await cp(at('node_modules/katex/dist/katex.min.css'), path.join(OUT, 'chunks/katex.css'))
  const fonts = at('node_modules/katex/dist/fonts')
  await mkdir(path.join(OUT, 'chunks/fonts'), { recursive: true })
  for (const name of await readdir(fonts)) if (name.endsWith('.woff2')) await cp(path.join(fonts, name), path.join(OUT, 'chunks/fonts', name))
}

async function licenceOf(name) {
  const dir = at('node_modules', name)
  if (!existsSync(dir)) return null
  const file = (await readdir(dir)).find(f => /^licen[cs]e(\.(md|txt))?$/i.test(f))
  const { version, license } = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'))
  const text = file ? (await readFile(path.join(dir, file), 'utf8')).trim() : `(${license}; the package carries no licence file)`
  return `## ${name} ${version}\n\n\`\`\`\`text\n${text}\n\`\`\`\`\n`
}

/** The licences document: what is bundled, and each licence's own text. */
async function licences() {
  const head = await readFile(at('web/docs/licences.head.md'), 'utf8')
  const antonio = (await readFile(at('web/fonts/Antonio-OFL.txt'), 'utf8')).trim()
  const libraries = (await Promise.all(BUNDLED.map(licenceOf))).filter(Boolean)
  return `${head.trim()}\n\n\`\`\`\`text\n${antonio}\n\`\`\`\`\n\n# Libraries\n\n${libraries.join('\n')}`
}

async function documents() {
  const docs = { 'licences.md': await licences() }
  for (const name of await readdir(at('web/docs'))) {
    if (name.endsWith('.md') && !name.endsWith('.head.md')) docs[name] = await readFile(at('web/docs', name), 'utf8')
  }
  const code = `globalThis.MDV_CHUNKS = Object.assign(globalThis.MDV_CHUNKS ?? {}, { docs: ${JSON.stringify(docs)} })\n`
  await writeFile(path.join(OUT, 'chunks/docs.js'), code)
}

async function statics() {
  await cp(at('web/index.html'), path.join(OUT, 'index.html'))
  // the keyboard shortcuts for the Android system's shortcuts screen (android/.../Shortcuts.kt reads this)
  await writeFile(path.join(OUT, 'shortcuts.json'), JSON.stringify(androidList()))
  await mkdir(path.join(OUT, 'fonts'), { recursive: true })
  for (const name of await readdir(at('web/fonts'))) await cp(at('web/fonts', name), path.join(OUT, 'fonts', name))
}

async function all() {
  const started = Date.now()
  await rm(OUT, { recursive: true, force: true })
  await mkdir(path.join(OUT, 'chunks'), { recursive: true })
  await Promise.all([scripts(), styles(), documents(), statics()])
  await rm(ANDROID_ASSETS, { recursive: true, force: true })
  await cp(OUT, ANDROID_ASSETS, { recursive: true })
  console.log(`built dist/web and the Android assets in ${Date.now() - started} ms`)
}

await all()

if (process.argv.includes('--watch')) {
  console.log('watching web/ ...')
  let timer
  for await (const change of watch(at('web'), { recursive: true })) {
    clearTimeout(timer)
    timer = setTimeout(() => all().catch(error => console.error(error.message)), 150)
  }
}

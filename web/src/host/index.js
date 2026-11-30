/**
 * The host is everything outside the page: where documents come from, where copies are kept,
 * the clipboard, the web browser. The viewer talks to one of two hosts that offer the same
 * functions:
 *
 *   android.js   inside the Android app, files are read by the app
 *   browser.js   in an ordinary browser, files come through the browser's own pickers
 *
 * A document is named by a reference { kind, id, name, where }:
 *   kind 'path'    a file the host can read again by its path          (Android)
 *   kind 'handle'  a file in a folder opened in this browser session   (browser)
 *   kind 'copy'    text that was handed over once and kept             (both)
 *   kind 'builtin' one of the documents that come with the viewer      (handled in main.js)
 * and what a host returns for it is { ref, text, modified }.
 */
import { createAndroidHost } from './android.js'
import { createBrowserHost } from './browser.js'

export function createHost() {
  return globalThis.MdvNative ? createAndroidHost(globalThis.MdvNative) : createBrowserHost()
}

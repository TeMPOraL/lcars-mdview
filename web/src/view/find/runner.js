/**
 * Runs an expression search where it cannot freeze the reader. Some expressions take forever on
 * some texts ("(a+)+$" on a long run of a's), and a search cannot be interrupted from the
 * outside while it runs. So it runs in a worker, a second thread: if it has not answered in
 * time, the worker is thrown away and the search reports that it was stopped.
 *
 * Searches are run one after another. Where a worker cannot be started (a page opened straight
 * from the disk in some browsers), the search runs on the page itself, without that protection.
 */
import { matchOffsets } from './matcher.js'

const TIME_LIMIT_MS = 2500

export function createRunner() {
  let worker = null
  let available = typeof Worker === 'function'
  let lastId = 0
  let queue = Promise.resolve()

  function runInWorker(text, compiled) {
    return new Promise(resolve => {
      const id = ++lastId
      const stop = result => {
        clearTimeout(timer)
        resolve(result)
      }
      const discard = () => { worker?.terminate(); worker = null }
      const timer = setTimeout(() => { discard(); stop({ stopped: true }) }, TIME_LIMIT_MS)
      try {
        worker ??= new Worker('chunks/find-worker.js')
      } catch {
        available = false
        return stop(null)
      }
      worker.onmessage = ({ data }) => { if (data.id === id) stop(data) }
      worker.onerror = () => { available = false; discard(); stop(null) }
      worker.postMessage({ id, text, compiled })
    })
  }

  async function runOne(text, compiled) {
    const answer = available ? await runInWorker(text, compiled) : null
    if (answer) return answer
    try { return matchOffsets(text, compiled) } catch (error) { return { error: String(error?.message ?? error) } }
  }

  return {
    /** Resolves with { offsets, capped }, or { stopped: true } when it took too long, or { error }. */
    run(text, compiled) {
      const result = queue.then(() => runOne(text, compiled))
      queue = result.catch(() => {})
      return result
    },
  }
}

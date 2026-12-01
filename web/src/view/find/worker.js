// Runs a search away from the screen (see runner.js for why). Built into chunks/find-worker.js.
import { matchOffsets } from './matcher.js'

self.onmessage = ({ data }) => {
  try {
    self.postMessage({ id: data.id, ...matchOffsets(data.text, data.compiled) })
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error?.message ?? error) })
  }
}

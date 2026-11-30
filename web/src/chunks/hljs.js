// Code highlighting, every language highlight.js knows. Loaded when a document has a fenced
// code block that names its language.
import hljs from 'highlight.js'

globalThis.MDV_CHUNKS = Object.assign(globalThis.MDV_CHUNKS ?? {}, { hljs })

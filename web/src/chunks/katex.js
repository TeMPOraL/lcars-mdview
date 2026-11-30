// Maths typesetting. Loaded when a document contains a formula.
import katex from 'katex'

globalThis.MDV_CHUNKS = Object.assign(globalThis.MDV_CHUNKS ?? {}, { katex })

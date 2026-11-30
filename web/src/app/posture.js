/**
 * Which arrangement the screen gets. Named after the ways the Fold is held; a browser window
 * simply gets the arrangement its size matches. Sizes are CSS pixels, which on the phone are dp:
 * cover display about 501 x 1145 upright and 1169 x 477 on its side, inner display about
 * 1046 x 1137 and 1161 x 1022.
 *
 *   folded-upright    narrow: thin rail, panels open under the text
 *   folded-landscape  wide but short: sidebar, panels open beside the text
 *   unfolded          room for everything: the inner display in either orientation
 */
export const NARROW_BELOW = 640
export const SHORT_BELOW = 560

export function postureOf(width, height) {
  if (width < NARROW_BELOW) return 'folded-upright'
  if (height < SHORT_BELOW) return 'folded-landscape'
  return 'unfolded'
}

/** Keeps `data-posture` on the root element current and reports changes. */
export function watchPosture(onChange) {
  const root = document.documentElement
  const apply = () => {
    const next = postureOf(window.innerWidth, window.innerHeight)
    if (root.dataset.posture === next) return
    root.dataset.posture = next
    onChange(next)
  }
  window.addEventListener('resize', apply)
  apply()
}

export const isNarrow = () => document.documentElement.dataset.posture === 'folded-upright'

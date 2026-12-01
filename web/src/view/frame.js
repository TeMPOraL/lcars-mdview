/**
 * The frame's words and controls. The header says what is being read: the file in the elbow,
 * then the heading the reader is under, then how far through the document they are. The footer
 * is the one bar of controls, cut into four; the part whose panel is open is lit.
 */
export const PANELS = ['contents', 'files', 'find', 'setup']

export function createFrame({ onControl }) {
  const title = document.getElementById('title')
  const section = document.getElementById('section')
  const tag = document.getElementById('tag')
  const progress = document.getElementById('progress')
  const controls = Object.fromEntries(PANELS.map(name => [name, document.getElementById(`ctl-${name}`)]))
  for (const [name, button] of Object.entries(controls)) button.addEventListener('click', () => onControl(name))

  let shownPercent = null

  return {
    /** [name] in the elbow; without a document the elbow says so, dark. */
    setDocument(name) {
      title.textContent = name ?? 'NO DOCUMENT'
      title.parentElement.classList.toggle('absent', name == null)
      section.textContent = ''
      section.parentElement.hidden = true
      progress.textContent = ''
      shownPercent = null
    },

    /** Says so when what is shown is not the file itself but a stored copy of it; else null. */
    setTag(word) {
      tag.textContent = word ?? ''
      tag.parentElement.hidden = !word
    },

    setSection(text) {
      if (section.textContent === text) return
      section.textContent = text
      section.parentElement.hidden = !text
    },

    /** How far through: 0 % with the beginning at the top of the screen, 100 % with the end at the bottom. */
    setProgress({ y, view, height }) {
      const percent = height <= view ? 100 : Math.round(100 * Math.min(1, y / (height - view)))
      if (percent === shownPercent) return
      shownPercent = percent
      progress.textContent = `${percent} %`
    },

    /** While a search exists, the FIND control carries its number of matches, panel open or not. */
    setFindCount(count) {
      controls.find.textContent = count ? `FIND · ${count}` : 'FIND'
    },

    setPanel(open) {
      for (const [name, button] of Object.entries(controls)) button.setAttribute('aria-pressed', String(name === open))
    },
  }
}

/**
 * How diagrams are drawn: dark, flat, in the frame's palette. Lines and outlines are the blues
 * (structure), text is the document's text colour, fills are near-black. No yellow or red:
 * those stay reserved for caution and warning.
 */
const TEXT = '#E9E1D6'
const STEEL = '#8899CC'
const BLUE = '#9999FF'
const LILAC = '#CC99CC'
const SKY = '#99CCFF'
const TAN = '#FFCC99'
const FILL = '#1D171D'
const FILL_2 = '#2B2330'
const HAIR = '#3A2F3A'

export const DIAGRAM_THEME = {
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'base',
  fontFamily: 'system-ui, "Segoe UI", Roboto, sans-serif',
  themeVariables: {
    darkMode: true,
    background: '#000000',
    fontSize: '15px',
    textColor: TEXT,
    lineColor: BLUE,
    titleColor: TAN,
    primaryColor: FILL, primaryTextColor: TEXT, primaryBorderColor: STEEL,
    secondaryColor: FILL_2, secondaryTextColor: TEXT, secondaryBorderColor: LILAC,
    tertiaryColor: '#120F14', tertiaryTextColor: TEXT, tertiaryBorderColor: HAIR,
    mainBkg: FILL, nodeBorder: STEEL, nodeTextColor: TEXT,
    clusterBkg: '#0C0A0E', clusterBorder: HAIR,
    edgeLabelBackground: '#000000',
    noteBkgColor: FILL_2, noteTextColor: TEXT, noteBorderColor: LILAC,
    actorBkg: FILL, actorBorder: STEEL, actorTextColor: TEXT, actorLineColor: '#6E5E6E',
    signalColor: SKY, signalTextColor: TEXT,
    labelBoxBkgColor: FILL, labelBoxBorderColor: STEEL, labelTextColor: TEXT, loopTextColor: TEXT,
    activationBkgColor: FILL_2, activationBorderColor: STEEL, sequenceNumberColor: '#000000',
    sectionBkgColor: FILL, altSectionBkgColor: '#120F14', sectionBkgColor2: FILL_2,
    taskBkgColor: '#47392B', taskBorderColor: TAN, taskTextColor: TEXT, taskTextDarkColor: TEXT, taskTextOutsideColor: TEXT,
    activeTaskBkgColor: '#2B3947', activeTaskBorderColor: SKY,
    doneTaskBkgColor: FILL_2, doneTaskBorderColor: '#6E5E6E',
    gridColor: HAIR, todayLineColor: '#FF9900',
    pie1: TAN, pie2: SKY, pie3: LILAC, pie4: BLUE, pie5: '#FF9900', pie6: STEEL, pie7: '#FF8866', pie8: '#8F6A9A',
    pieTitleTextColor: TAN, pieSectionTextColor: '#000000', pieLegendTextColor: TEXT, pieStrokeColor: '#000000', pieOuterStrokeColor: HAIR,
    git0: STEEL, git1: TAN, git2: SKY, git3: LILAC, git4: '#FF9900', git5: BLUE, git6: '#FF8866', git7: '#8F6A9A',
  },
}

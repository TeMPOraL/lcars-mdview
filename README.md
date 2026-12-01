# MD Viewer

A read-only Markdown viewer with a minimal LCARS frame, made for a folding phone (Galaxy Z Fold:
folded and unfolded, any way up) and usable in any desktop browser.

**It works offline, and it never uses the network.** Everything is bundled. The Android app does
not hold the INTERNET permission, the page's own policy refuses every address on another
machine, and `npm run offline` proves both after each change (see *Offline* below).

It is one viewer in two shells:

- **the Android app** (`android/`): "Open with" for `.md` files, text shared from other apps, its
  own file browser, pictures beside a document, re-reading a file when it changes;
- **a web page** (`dist/web/index.html` after a build): the same viewer in a browser, fed through
  the browser's file picker, drag and drop, or the clipboard.

![The four postures](docs/pictures/postures.png)

## Using it

**On the phone.** Open a `.md` file from any file manager and choose MD Viewer, or share text to
it from another app. Started from its icon, it returns to the document that was open last, at
the place it was left. The footer has the four controls:

| Control | Opens |
|---|---|
| CONTENTS | Every heading of the document; a press jumps there |
| FILES | OPEN FILE (the system's picker), CLIPBOARD (show the Markdown that is on the clipboard), the documents opened recently, the phone's folders, and the two built-in documents |
| FIND | Search in the text, as plain text or as a regular expression; a list of the matches; up to four searches side by side (see *Find* below) |
| SETUP | Text size, frame brightness (NIGHT or DAY), long code lines (SCROLL or WRAP), file access, the list of keyboard shortcuts |

BACK steps out of an enlarged picture, then out of a panel, then back to the previous document.

**Find.** Type into the field; TEXT or REGEX says how it is read, ANY CASE or SAME CASE whether
capitals matter. Every match is marked in the text and listed in the panel with the words
around it, under the heading it stands under; a press on a line of the list goes there, as do
PREVIOUS and NEXT. PIN keeps a search and frees the field for another: up to four searches
(A to D) exist side by side, each with its own colour of mark, and a press on a search's line
makes it the one that PREVIOUS, NEXT and the list belong to. Searches and their marks stay when
the panel is closed or another one is opened (the FIND control then shows the number of
matches); only CLEAR removes one. Pinned searches look again when another document is opened.

![Find: two searches, the panel closed, and the unfolded layout](docs/pictures/find.png)

Expressions are JavaScript's regular expressions. `^` and `# MD Viewer

A read-only Markdown viewer with a minimal LCARS frame, made for a folding phone (Galaxy Z Fold:
folded and unfolded, any way up) and usable in any desktop browser.

**It works offline, and it never uses the network.** Everything is bundled. The Android app does
not hold the INTERNET permission, the page's own policy refuses every address on another
machine, and `npm run offline` proves both after each change (see *Offline* below).

It is one viewer in two shells:

- **the Android app** (`android/`): "Open with" for `.md` files, text shared from other apps, its
  own file browser, pictures beside a document, re-reading a file when it changes;
- **a web page** (`dist/web/index.html` after a build): the same viewer in a browser, fed through
  the browser's file picker, drag and drop, or the clipboard.

![The four postures](docs/pictures/postures.png)

## Using it

**On the phone.** Open a `.md` file from any file manager and choose MD Viewer, or share text to
it from another app. Started from its icon, it returns to the document that was open last, at
the place it was left. The footer has the four controls:

| Control | Opens |
|---|---|
| CONTENTS | Every heading of the document; a press jumps there |
| FILES | OPEN FILE (the system's picker), CLIPBOARD (show the Markdown that is on the clipboard), the documents opened recently, the phone's folders, and the two built-in documents |
| FIND | Search in the text, as plain text or as a regular expression; a list of the matches; up to four searches side by side (see *Find* below) |
| SETUP | Text size, frame brightness (NIGHT or DAY), long code lines (SCROLL or WRAP), file access, the list of keyboard shortcuts |

 stand at the start and end of
every paragraph, list item, table row and line of code; a match does not run from one of those
into the next. An expression search runs beside the page, not in it, and is stopped after 2.5 s
(some expressions never finish on some texts), so it cannot freeze the reader. A search stops
collecting at 2000 matches and the list shows the first 300.

**Keyboard.** With a keyboard attached, everything can be done from it: `?` (or SETUP >
KEYBOARD > SHORTCUTS) shows the whole list, and on Android the system's own keyboard shortcuts
screen (Meta + /) lists it under "Current app". In short: Space and Shift+Space page, J and K
or the arrows move by lines, `]` and `[` go from heading to heading, 1 to 4 open the panels,
Ctrl+F or `/` goes to FIND's field, Enter, F3 or N steps through matches, Alt+R and Alt+C
switch expression and case, Alt+P pins, Alt+1 to Alt+4 go to search A to D, Ctrl+= and Ctrl+-
change the text size, Esc steps back. Single letters and signs are ordinary characters while
typing in FIND's field; everything with Ctrl, Alt or a function key works there too.

**File access.** The folder listing, pictures that lie beside a document, links from one
document to another and re-reading a changed file all need Android's "all files access". SETUP >
FILE ACCESS > GRANT opens the system page where that is switched on for this app. Without it the
viewer still shows whatever is opened with it or shared to it; it keeps a copy of such a
document so that RECENT can show it again, and the header then says STORED COPY.

**In a browser.** Open `dist/web/index.html` (straight from the disk works). OPEN FILE, drop a
file on the page, or CLIPBOARD. In Chrome and Edge a file stays "live" while the page is open (it
is read again when it changes on disk, which makes the page a live preview), and OPEN FOLDER
makes pictures and links between the documents of that folder work.

## What it shows

`web/docs/features.md` is both the reference and the test page; it is built in (FILES > BUILT IN
> FEATURES.MD). In short: CommonMark and GitHub's additions (tables, task lists, strikethrough,
bare URLs, footnotes, alerts), definition lists, abbreviations, `==mark==`, `++insert++`,
sub- and superscript, emoji names, front matter, raw HTML (made safe), code with syntax colours
for every language highlight.js knows, formulas (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`,
```` ```math ````), Mermaid diagrams (```` ```mermaid ````), pictures (in the document as `data:`
or beside it; a picture on the web is not loaded, a link stands in its place), folding sections. Files that are not Markdown (`.json`, `.kt`, `.py`,
...) are shown as one coloured code block.

A press on a picture or a diagram opens it on the whole screen: drag, pinch or wheel to zoom,
tap twice to switch between all of it and close up.

## The frame

The look follows the owner's LCARS rulebook (`E:\ClaudeKSP\lcars\LCARS-RULEBOOK.md`) as the
tricorder app applies it: sizes, colours and the night treatment are taken from
`tricorder/app/src/main/java/app/tricorder/ui/` (`Arrangement.kt`, `Lcars.kt`).

- **Header**: the file's name in the elbow, then the heading the reader is under, then how far
  through the document they are.
- **Rail** (the frame's upright part): one block per section of the document, each as tall as
  its section is long, so the frame is the document's map (the rulebook's ELBOW design does the
  same: "one block per section, height-matched to the section"). The section being read is lit;
  the orange mark beside the rail is the part that is on screen. On wide screens the blocks carry
  the section's name and take a press.
- **Footer**: the bottom elbow runs into the one bar of controls.
- **Colour** means one thing each (`web/styles/1-tokens.css`): the frame is steel and means
  nothing, tan states what is, orange is where the reader is, blue is controls, sky is links,
  lilac is labels, yellow and red are caution and warning only (so code is coloured without
  them, and nothing is green).
- **Arrangements** (`web/src/app/posture.js`), by window size:

| | Window · dp | Frame | Panel opens |
|---|---|---|---|
| Folded, upright | 501 × 1145 | thin rail (18), so the text gets the width | under the text |
| Folded, on its side | 1169 × 477 | sidebar 77 | beside the text |
| Unfolded, either way | 1161 × 1022, 1046 × 1137 | sidebar 110 | beside the text |

The place in a document is kept as "which block is at the top, and how far into it", not as a
pixel offset, so folding, unfolding and turning the phone leave the same paragraph at the top.

## Building

Needs Node 22; for the app also JDK 17+ and the Android SDK (platform 34), as for the tricorder.

```powershell
npm install            # once
npm run build          # -> dist/web, and the same files into android/app/src/main/assets/web
npm test               # unit tests: parser, front matter, rail arithmetic, postures
npm run offline        # proves that nothing is asked of the network, and that nothing is missing without it
npm run behaviour      # uses FIND and the keyboard the way a reader would, and checks what happens
npm run shots          # draws all four postures into shots/ with the Edge installed on the PC
```

```powershell
cd android
.\gradlew.bat assembleDebug testDebugUnitTest   # runs the web build first
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

Look at the pictures in `shots/` before anything goes to the phone: a wrong layout shows there.
`node tools/shots.mjs folded-upright` draws one posture, `node tools/shots.mjs - setup` one scene.

To check things inside the app while it runs on a phone or the emulator, without touching its
screen (debug builds only):

```powershell
adb forward tcp:9333 localabstract:webview_devtools_remote_$(adb shell pidof app.mdview)
node tools/webview.mjs "document.getElementById('title').textContent" "mdv.store.settings"
```

## How the code is organised

The viewer is plain JavaScript modules, bundled by esbuild; no framework. Each file has one job
and says at its top what that is.

```
web/
├── index.html            the frame's skeleton
├── styles/               1-tokens (colours, sizes per posture) · 2-frame · 3-panel · 4-doc
├── docs/                 the built-in documents
└── src/
    ├── main.js           which document is open, opening another, BACK, noticing a changed file
    ├── app/              store (what is remembered) · posture · chunks (lazy libraries) · dom
    │   └── shortcuts.js  the one table of keyboard shortcuts: key handler, "?" list and Android's list all come from it
    ├── host/             where documents come from: android.js (the app) or browser.js
    ├── doc/              text of a file -> a page
    │   ├── markdown.js   the parser and its plugins (alerts, tasklists, math are ours)
    │   ├── sanitize.js   removes everything that could run
    │   ├── assemble.js   heading ids and outline, frames for tables and code, local pictures
    │   └── enhance.js    afterwards, in the background: colour code, set formulas, draw diagrams
    └── view/             the screen
        ├── reader.js     the text, the place in it, keeping the place through re-layout
        ├── sections.js   the rail's arithmetic (pure, unit-tested)   rail.js   draws it
        ├── frame.js      header words and the footer's controls
        ├── panels.js     the one panel · contents.js · files.js · find.js · setup.js
        ├── find/         searches.js (the A–D searches) · matcher.js, snippet.js (pure, unit-tested) ·
        │                 haystack.js (page <-> one string) · runner.js + worker.js (off the page) · marks.js
        └── enlarge.js    a picture on the whole screen     links.js   what a press does
android/app/src/main/java/app/mdview/
    MainActivity.kt       the one WebView; BACK; documents arriving
    WebFiles.kt           serves the page from the assets and pictures from storage
    Bridge.kt             the functions the page can call (`MdvNative`)
    Incoming.kt           "Open with" and "Share" -> a document    FilePaths.kt   which file an address means
    Storage.kt            files by path (needs all files access)   Copies.kt      stored copies
    Shortcuts.kt          the shortcuts table in the form Android's shortcuts screen asks for
```

**How a document gets on screen.** A host hands over `{ ref, text }` (`ref` names the document:
a path, a stored copy, or a built-in one). `main.js` `show()` gives the text to `assemble()`:
front matter is split off, markdown-it turns the rest into HTML, DOMPurify makes it safe, and the
result is dressed (heading ids, table and code frames). The reader puts it on screen at the place
remembered for that document; header, rail and CONTENTS are filled from the list of headings.
Then `enhance.js` works through code blocks, formulas and diagrams, nearest to the screen first.
The highlighter (1.1 MB), the typesetter (0.3 MB) and the diagram renderer (5.8 MB) are separate
files that load only when a document needs them, so a plain document costs 240 kB of script.

**Safety.** A document can come from anywhere, and Markdown may contain HTML. Three things stand
between a document and the phone: the sanitizer (`doc/sanitize.js`), a content security policy in
`index.html` that lets only the viewer's own scripts run, and the app serving storage read-only
and only to its own page. A document can show text, its own pictures and links; it cannot run
anything and cannot fetch anything.

## Offline

The requirement: the app must work offline. It is held in four places, so that no single slip
undoes it:

1. **Nothing to fetch.** Fonts, the highlighter, the typesetter and the diagram renderer are
   files of the viewer; the build copies them from `node_modules`, never from a CDN.
2. **Documents cannot fetch.** The sanitizer removes every address on another machine from
   anything that would load it (pictures, video, backgrounds in styles, images inside drawings).
   A picture on the web becomes a link, PICTURE ON THE WEB · name · host, which the browser
   opens when pressed.
3. **The page may not fetch.** The policy in `index.html` allows the viewer's own files and
   `data:` only, for every kind of resource, and no connections at all.
4. **The app cannot fetch.** No INTERNET permission in the manifest, network loads blocked in the
   WebView, and `WebFiles` answers every address that is not the app's own with "not found".

`tools/offline.mjs` (`npm run offline`) shows the feature document and a document full of web
addresses, records every address the page asks for, repeats it with all outside addresses
refused, and fails if anything was asked of the outside or anything came out differently.

## Decisions worth knowing

- **Controls are lower than the rulebook's K3 asks** (10 mm): the footer bar is 48 dp (about
  6 mm) on the cover display, to leave the height to the text. One number each in
  `1-tokens.css` (`--ft`).
- **Alerts keep GitHub's words and order**: `[!WARNING]` is yellow and `[!CAUTION]` is red,
  because on GitHub CAUTION is the severe one. The rulebook names them the other way round
  (caution yellow, warning red). The colours follow severity; the words are the document's.
- **Headings are shown in capitals** (Antonio); code inside a heading keeps its own letters.
- **The frame starts in the NIGHT treatment**, as the tricorder does. SETUP > FRAME > DAY is the
  bright one.
- **All files access** is the simple way to read documents and their pictures by path on a
  phone the owner controls. The alternative (Android's folder grants) cannot be given for the
  Download folder at all.
- **One table of shortcuts** (`web/src/app/shortcuts.js`) feeds the key handler, the list a
  reader sees and the list Android is given; a shortcut is added or changed there and nowhere
  else. `npm test` fails if two shortcuts answer the same key in the same situation.
- **Android's shortcuts screen was checked on the emulator only** (Android 14: all 42 entries
  appear under "Current app", keys without a modifier included). How Android 16/17 or One UI
  draws that list is theirs to decide.
- **No network at all**, at the owner's word ("the app must work offline"). The first build held
  the INTERNET permission to show pictures that documents link to on the web; that was not asked
  for and is gone. The cost: such pictures are links, not pictures.

## Not done

- Frame on the right-hand side (the tricorder brief suggests offering it).
- Half-open postures (the phone standing folded at an angle) get no arrangement of their own.
- Tables and code open sideways-scrolling in place, not enlarged.
- Removing single entries from RECENT.
- Searches are not kept when the app is closed, and a pinned search cannot be edited (CLEAR it and type again).
- Whole-word and replace in FIND (a word boundary is `\b` in an expression).

## Licences

Bundled fonts and libraries, with their licences in full: FILES > BUILT IN > LICENCES.MD (built
from the packages themselves by `build.mjs`). Antonio and JetBrains Mono are under the SIL Open
Font License 1.1.

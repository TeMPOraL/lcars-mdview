---
title: What the viewer shows
version: 0.1
purpose: A test page and a reference for writing
---

# What the viewer shows

Every kind of formatting the viewer understands, each shown as it comes out. Where the way to
write something is not obvious, the source is given next to the result. This page is also the
viewer's own test: if something here looks wrong, it is wrong.

## Text

Plain text, *emphasis*, **strong**, ***both***, ~~struck out~~, `inline code`, ==marked==,
++inserted++, H~2~O, E = mc^2^, a [link to the web](https://commonmark.org), a bare address
https://github.github.com/gfm/, and a line that ends in two spaces  
to break without starting a new paragraph.

Keys: <kbd>Ctrl</kbd> + <kbd>F</kbd>. Emoji by name: :rocket: :warning: :white_check_mark:.
Polish letters: zażółć gęślą jaźń. Typographic marks: ≈ ° · ± Δ − × ≤ ≥ … → ↑ ↓.

The HTML specification is maintained by the W3C.

*[HTML]: Hyper Text Markup Language
*[W3C]: World Wide Web Consortium

```markdown
==marked==  ++inserted++  H~2~O  E = mc^2^  :rocket:
*[HTML]: Hyper Text Markup Language      <- explains every "HTML" in the text
```

### Third level

#### Fourth level

##### Fifth level

###### Sixth level

A heading with `code in it` keeps the code's own letters:

### Calling `readFile()` twice

---

## Lists

- A bullet
- Another, with a nested list
  - Second level
    - Third level
- And back

1. First
2. Second
   1. Nested and numbered
   2. Again
3. Third

Tasks:

- [x] Done
- [x] Also done
- [ ] Still open
  - [ ] A nested open one

Definitions:

Emissivity
: How well a surface radiates compared with a perfect radiator, from 0 to 1.

Size-of-source effect
: A thermal camera reading a small warm target lower than a large one at the same temperature.

```markdown
- [x] Done
- [ ] Still open

Term
: Its definition
```

## Tables

| Stage | What it does | Input · °C | Output · °C |
|:--|:--|--:|--:|
| 1 | Reads the warmest patch between the eyes | — | 34.20 |
| 2 | Corrects for how much of the frame is warm | 34.20 | 35.09 |
| 3 | Corrects for emissivity 0.98 | 35.09 | 35.40 |
| **Result** | | | **35.40** |

A table that is wider than the screen scrolls sideways by itself; the text around it stays put:

| Posture | Width · dp | Height · dp | Sidebar | Header | Footer | Text column | Panel opens | Rail takes presses |
|:--|--:|--:|--:|--:|--:|:--|:--|:-:|
| Folded, upright | 501 | 1145 | 18 | 36 | 48 | Full width | Under the text | No |
| Folded, on its side | 1169 | 477 | 77 | 36 | 40 | Up to 44 em | Beside the text | Yes |
| Unfolded, on its side | 1161 | 1022 | 110 | 52 | 47 | Up to 44 em | Beside the text | Yes |
| Unfolded, upright | 1046 | 1137 | 110 | 52 | 47 | Up to 44 em | Beside the text | Yes |

## Code

A block that names its language is coloured. Long lines scroll sideways, or wrap if SETUP says so.

```kotlin
/** The fill of a frame block: the colour itself by day; at night nearly dark. */
fun chrome(colour: Int, t: Treatment): Int =
    if (t == Treatment.DAY) colour else mix(mix(colour, BLACK, 0.86f), OFF, 0.55f)

data class Box(val l: Float, val t: Float, val r: Float, val b: Float) {
    val w: Float get() = r - l   // a comment that is long enough to run past the edge of a narrow screen and show what happens then
}
```

```python
def railY(blocks, extents, y):
    """Document position y as a position on the rail."""
    i = section_at(extents, y)
    part = min(1.0, max(0.0, (y - extents[i].start) / (extents[i].end - extents[i].start)))
    return blocks[i].top + part * blocks[i].height
```

```json
{ "name": "mdview", "version": "0.1.0", "private": true, "offline": true, "sizes": [13, 17, 30], "nothing": null }
```

```powershell
Get-ChildItem E:\ClaudeProjects -Filter *.md -Recurse | Sort-Object LastWriteTime -Descending | Select-Object -First 5
```

```diff
- const TEXT = 16
+ const TEXT = 17
  const FRAME = 'night'
```

```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk   # put the build on the phone
```

A block without a language is left as it is, which suits drawings made of characters:

```
mdview/
├── web/
│   ├── src/          the viewer
│   │   ├── doc/      text of a file → a page
│   │   └── view/     the screen
│   └── styles/
└── android/          the app around it
```

## Alerts

> [!NOTE]
> Something worth knowing while reading on.

> [!TIP]
> A better way to do what is being described.

> [!IMPORTANT]
> What must not be missed for the thing to work.

> [!WARNING]
> Something that needs attention soon.

> [!CAUTION]
> What can go wrong and cannot easily be undone.

An ordinary quote:

> Function over form. Every pixel has a job.
>
> > And a quote inside a quote.

```markdown
> [!WARNING]
> Something that needs attention soon.
```

## Formulas

In a line: the estimate is $T_{core} \approx T_{skin} + k\,(T_{skin} - T_{frame})$ with $k = 0.16$.
Money stays money: it costs $5 today and $10 tomorrow.

Set apart:

$$
\sigma = \sqrt{\frac{1}{N-1}\sum_{i=1}^{N}\left(x_i - \bar{x}\right)^2}
\qquad
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

$$
\begin{aligned}
W &= \varepsilon\,\sigma\,T^4 \\
T_{obj} &= \sqrt[4]{\frac{W_{meas} - (1-\varepsilon)\,\sigma\,T_{refl}^4}{\varepsilon\,\sigma}}
\end{aligned}
$$

```markdown
In a line: $k = 0.16$        Set apart: $$ ... $$ on lines of their own
Also understood: \( ... \) and \[ ... \], and a code block marked ```math
```

## Diagrams

```mermaid
flowchart LR
    file[File on the phone] --> host{Which host?}
    host -->|Android app| bridge[App reads it]
    host -->|Browser| picker[File picker]
    bridge --> parse[Parse Markdown]
    picker --> parse
    parse --> safe[Make the HTML safe]
    safe --> page[Page]
    page --> later[Colour code, set formulas, draw diagrams]
```

```mermaid
sequenceDiagram
    participant R as Reader
    participant V as Viewer
    participant A as Android
    R->>A: Open with... notes.md
    A->>V: document waiting
    V->>A: takeIncoming()
    A-->>V: name, text, path
    V->>R: page, at the place left last time
```

A press on a diagram or a picture opens it on the whole screen; pinch or turn the wheel to zoom.

## Pictures

![Six colour blocks and a caption](data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0ODAiIGhlaWdodD0iMTUwIiB2aWV3Qm94PSIwIDAgNDgwIDE1MCI+PHJlY3Qgd2lkdGg9IjQ4MCIgaGVpZ2h0PSIxNTAiIGZpbGw9IiMwMDAiLz48Zz48cmVjdCB4PSIxNiIgeT0iMTYiIHdpZHRoPSI2OCIgaGVpZ2h0PSI2NCIgZmlsbD0iI0ZGQ0M5OSIvPjxyZWN0IHg9IjkyIiB5PSIxNiIgd2lkdGg9IjY4IiBoZWlnaHQ9IjY0IiBmaWxsPSIjRkY5OTAwIi8+PHJlY3QgeD0iMTY4IiB5PSIxNiIgd2lkdGg9IjY4IiBoZWlnaHQ9IjY0IiBmaWxsPSIjOTlDQ0ZGIi8+PHJlY3QgeD0iMjQ0IiB5PSIxNiIgd2lkdGg9IjY4IiBoZWlnaHQ9IjY0IiBmaWxsPSIjOTk5OUZGIi8+PHJlY3QgeD0iMzIwIiB5PSIxNiIgd2lkdGg9IjY4IiBoZWlnaHQ9IjY0IiBmaWxsPSIjQ0M5OUNDIi8+PHJlY3QgeD0iMzk2IiB5PSIxNiIgd2lkdGg9IjY4IiBoZWlnaHQ9IjY0IiBmaWxsPSIjODg5OUNDIi8+PC9nPjxwYXRoIGQ9Ik0xNiA5Nmg0NDgiIHN0cm9rZT0iIzNBMkYzQSIgc3Ryb2tlLXdpZHRoPSIyIi8+PGcgZmlsbD0iI0U5RTFENiIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjAiPjx0ZXh0IHg9IjE2IiB5PSIxMzAiPlRFU1QgUElDVFVSRSDCtyA0ODAgw5cgMTUwPC90ZXh0PjwvZz48L3N2Zz4=)

A picture beside the document is written `![what it shows](pictures/plot.png)`; the viewer finds
it when it may read the folder the document is in. When it may not, it says so:

![A picture that is not there](pictures/not-there.png)

The viewer never uses the network. A picture that is on the web is therefore not loaded; a link
stands in its place and opens the picture in the browser:

![A badge](https://img.shields.io/badge/on%20the-web-blue)

## Folding sections

<details>
<summary>Open to read the detail</summary>

Folded text can hold anything: **formatting**, lists, code.

```js
const hidden = false
```

</details>

## Footnotes

The rail maps the document[^rail], and places are remembered by block rather than by pixel[^place].

[^rail]: One block per section, as tall as the section is long.
[^place]: So the same paragraph is at the top after the phone is unfolded or turned.

## Links

- To a heading in this document: [back to Tables](#tables)
- To another document: [the licences](licences.md)
- To the web: [CommonMark](https://commonmark.org) opens in the browser

## Raw HTML

HTML written into the Markdown is shown, after anything that could run or submit has been
removed. <span style="color:#99CCFF">Coloured text</span>, a line<br>break, and

<p align="center"><em>a centred paragraph.</em></p>

A script, a form or a frame in a document is dropped:

<script>document.title = 'this must not run'</script>
<iframe src="https://example.com"></iframe>

(Nothing shows between this line and the sentence above it.)

#!/usr/bin/env node
/*
 * check-visual — the checks that need a browser.
 *
 * Every other check here reads TEXT: does the doc mention it, do two documents
 * agree, does a class name break a rule. None of them renders anything. So a
 * value that is wrong but written down consistently passes all of them: the
 * Select's chevron sat 1px low and 9px from the edge for months, with the code
 * and the docs in perfect agreement about the 2px that caused it. And a
 * component that is right can still be put somewhere it does not work — a
 * count the same colour as the pill behind it, a hover that paints a lighter
 * fill over a darker one.
 *
 * This renders real pages and measures a few invariants. Each one is a bug
 * that shipped:
 *
 *   glyph/centre     an icon in a control sits on the cap height of the text
 *                    beside it, within 0.6px.          (Select chevron, +0.99)
 *   glyph/inset      the last glyph in a pill keeps a quarter of the pill's
 *                    height from the edge.              (Select lg, 9px of 48)
 *   size/ladder      a control that says data-size is that tall: 32 / 40 / 48.
 *   count/contrast   a count badge differs from what is behind it.
 *                                              (accent count on an accent pill)
 *   hover/darkens    hovering never makes a surface lighter (light mode).
 *                                        (active pill tab, muted over accent)
 *   label/line       buttons of one height and one type size set their label
 *                    at one height, whichever component drew them.
 *                                              (40px Chip, 1px below Button)
 *   field/line       a value, and a "US$" in front of it, sit on one line,
 *                    1px above the middle of their field at most.
 *                                              (Select value, 2px)
 *   edge/line        at 375px, whatever fills the window starts its content on
 *                    the page gutter.          (every Sheet, 24px against 12)
 *   dialog/margin    a centred dialog keeps 24px to both sides of the window.
 *                                       (product dialog at 960px: 0)
 *   button/room      a label stays 11px or more from both ends of its button,
 *                    at 375px and at 320px.
 *                              (product dialog, "Buy for US$ 36.11" at 2px)
 *
 * The last three name no component on purpose. The Sheet's gutter was wrong
 * while the rule for it sat in the Dialog's doc, and the answer is not a
 * second rule for sheets: a check that knows a list of components is blind to
 * the next one. They look at what is on screen and ask if it lines up.
 *
 * Part of `npm run check`, and of CI. It measures every page the app has,
 * and every menu, sheet and dialog those pages open from a button that says
 * so (`aria-haspopup`). It needs Google Chrome, which it drives through
 * playwright-core.
 *
 *   node scripts/check-visual.mjs            every page, on the dev server (:3001)
 *   … --built                                every page, on the last build —
 *                                            serves dist/ itself, no dev server
 *   … "/?page=Shop::Add product"             only these, with that button
 *                                            pressed (`::A::B` presses both)
 *   … --url=http://…                         another origin
 */

import { existsSync, readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, normalize } from "node:path"
import { cpus } from "node:os"
import { inflateSync } from "node:zlib"
import { todo } from "./lib-check.mjs"

/* WHICH pages: all of them, read out of the router, so a page added tomorrow
   is measured tomorrow. It used to be the caller's choice, because a fixed
   list had gone on checking last week's screen. But a check that waits to be
   told where to look is a check nobody runs: a sheet stood 24px in while the
   rule said 12, and this script was never started. */
const DS_PAGE = "/?page=DesignSystem"
const LABS = ["Experiments", "MenuOptions", "OfflineModel"]   // sketches, not the product
const HOME = readFileSync("app/routes/home.tsx", "utf8")
const routed = [
  ...[...HOME.matchAll(/activeNav === "(\w+)"\s*&& [<(]/g)].map(m => m[1]),
  ...[...(HOME.match(/const STUDIO_TABS[^{]*\{([\s\S]*?)\n\}/)?.[1] ?? "").matchAll(/^\s*(\w+):/gm)].map(m => m[1]),
].filter(p => !LABS.includes(p))
const ALL = [
  DS_PAGE,
  ...new Set(routed.map(p => `/?page=${p}`)),
  ...["orders", "products", "settings"].map(t => `/?page=Shop&shop-tab=${t}`),
  // Behind a menu item, where the discovery below does not reach.
  "/?page=Album&album=lanquidity::Lanquidity (Deluxe Edition)",
  "/?page=Album::Buy::Add to cart",
  "/?page=Album::Buy::Add to cart::Buy::View cart",
]
if (routed.length < 10) { console.log("check-visual: could not read the pages out of app/routes/home.tsx."); process.exit(2) }

const asked = process.argv.slice(2).filter(a => !a.startsWith("--")).map(a => a.replace(/^https?:\/\/[^/]+/, ""))
const PAGES = asked.length ? [...new Set([...asked, DS_PAGE])] : ALL

/* `--built`: the last build, off disk. No dev server to remember, and CI has
   the same one. An unknown path is the app's index, as on the host. */
let ORIGIN = (process.argv.find(a => a.startsWith("--url="))?.slice(6) ?? "http://localhost:3001").replace(/\/$/, "")
let server
if (process.argv.includes("--built")) {
  if (!existsSync("dist/index.html")) { console.log("check-visual: no build in dist/. Run npm run build first."); process.exit(2) }
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff" }
  server = createServer((req, res) => {
    const wanted = join("dist", normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)))
    const file = existsSync(wanted) && statSync(wanted).isFile() ? wanted : "dist/index.html"
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" })
    res.end(readFileSync(file))
  })
  await new Promise(ok => server.listen(0, "127.0.0.1", ok))
  ORIGIN = `http://127.0.0.1:${server.address().port}`
}

let chromium
try { ({ chromium } = await import("playwright-core")) }
catch { console.log("check-visual: playwright-core is not installed (npm install)."); process.exit(2) }

try { await fetch(ORIGIN, { signal: AbortSignal.timeout(4000) }) }
catch { console.log(`check-visual: no dev server at ${ORIGIN}. Start it (npm run dev) and run again.`); process.exit(2) }

let browser
try { browser = await chromium.launch({ channel: "chrome", headless: true }) }
catch (e) { console.log(`check-visual: could not start Google Chrome — ${String(e.message).split("\n")[0]}`); process.exit(2) }

/* How far an icon may sit off the cap centre. Chrome on Linux (the CI runner)
   places the same text half a pixel higher than on a Mac: every Select reads
   +0.24 on a Mac and +0.75 there, from the same build. The mistake this rule
   is for, a glyph nudged by 2px instead of 1, is a whole pixel (+0.99 on a
   Mac), so the wider limit still catches it. A glyph that is too HIGH shows up
   on a Mac first. */
const GLYPH_OFF = process.platform === "linux" ? 0.85 : 0.6
/* The same half pixel for a field's text: 0.99 above the middle on a Mac, 1.5
   on Linux, for every field alike. The mistake is 2px on a Mac, 2.5 there. */
const FIELD_OFF = process.platform === "linux" ? 1.6 : 1.1

/* Several pages at a time, both widths at once: most of a page's time is
   waiting for a fade. Bounded by the machine, so it cannot be swamped. */
const WORKERS = Math.max(2, Math.min(5, Math.floor(cpus().length / 2)))
const newPage = viewport => browser.newPage({ viewport, deviceScaleFactor: 2, colorScheme: "light" })
async function pool(jobs, viewport, run) {
  // The design-system page opens the most; first in, so nothing waits on it.
  const queue = [...jobs]
  await Promise.all(Array.from({ length: Math.min(WORKERS, queue.length) }, async () => {
    const page = await newPage(viewport)
    while (queue.length) {
      const job = queue.shift()
      try { await run(page, job) }
      // A page that cannot be measured is a finding, never a silent pass.
      catch (e) { add("setup", job, `could not be measured — ${String(e.message).split("\n")[0]}`) }
    }
    await page.close()
  }))
}
async function open(page, url) {
  await page.goto(ORIGIN + url, { waitUntil: "load" })
  await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {})   // a slow cover is not a layout
  await page.waitForTimeout(900)            // page-enter stagger
}
/** Presses the named controls in turn; returns the one it did not find. */
async function press(page, names) {
  for (const n of names) {
    // By how the name STARTS: "Buy" is "Buy – $3.44" on the page.
    const starts = new RegExp("^" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    const target = page.getByRole("button", { name: starts }).or(page.getByRole("menuitem", { name: starts })).first()
    try { await target.click({ timeout: 4000 }) } catch { return n }
    await page.waitForTimeout(700)
  }
}

// ─── Pixels ──────────────────────────────────────────────────────────────────
// A PNG decoder for exactly what Chrome's screenshots are (8-bit RGB / RGBA,
// not interlaced). Reading pixels is the only way to know what a surface
// looks like once every layer over and under it has been painted — computed
// styles cannot see a sibling drawn behind an element.

function decodePng(buf) {
  let pos = 8, width = 0, height = 0, channels = 4
  const idat = []
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString("latin1", pos + 4, pos + 8)
    const data = buf.subarray(pos + 8, pos + 8 + len)
    if (type === "IHDR") { width = data.readUInt32BE(0); height = data.readUInt32BE(4); channels = data[9] === 6 ? 4 : 3 }
    else if (type === "IDAT") idat.push(data)
    pos += 12 + len
  }
  const raw = inflateSync(Buffer.concat(idat)), stride = width * channels
  const out = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], row = y * stride
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x]
      const a = x >= channels ? out[row + x - channels] : 0
      const b = y ? out[row - stride + x] : 0
      const c = y && x >= channels ? out[row - stride + x - channels] : 0
      let p = 0
      if (f === 1) p = a
      else if (f === 2) p = b
      else if (f === 3) p = (a + b) >> 1
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c }
      out[row + x] = (v + p) & 255
    }
  }
  return { width, height, channels, data: out }
}

/** Mean luma (0–255) of a small square, in CSS px relative to the clip. */
function luma(img, cx, cy, scale = 2, half = 2) {
  let sum = 0, n = 0
  for (let y = Math.round(cy * scale) - half; y <= Math.round(cy * scale) + half; y++) {
    for (let x = Math.round(cx * scale) - half; x <= Math.round(cx * scale) + half; x++) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue
      const i = (y * img.width + x) * img.channels
      sum += 0.2126 * img.data[i] + 0.7152 * img.data[i + 1] + 0.0722 * img.data[i + 2]; n++
    }
  }
  return n ? sum / n : NaN
}

const shot = async (page, clip) => decodePng(await page.screenshot({ clip, animations: "disabled" }))

// ─── In-page measurements ────────────────────────────────────────────────────

const measure = page => page.evaluate(() => {
  // `rendered`: takes up space. `visible`: and is in the viewport, which
  // only the pixel checks need — layout can be measured wherever it is.
  const rendered = el => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"
  }
  const visible = el => {
    const r = el.getBoundingClientRect()
    // What an open dialog covers is on the page and not on the screen.
    const over = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter(rendered).at(-1)
    if (over && !over.contains(el)) return false
    return rendered(el) && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth
  }
  const name = el => {
    const t = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 28)
    return `${el.dataset.slot || el.tagName.toLowerCase()}${el.dataset.size ? `[${el.dataset.size}]` : ""} "${t}"`
  }
  const ctx = document.createElement("canvas").getContext("2d")
  /** Centre of the capitals of the text an element shows, or null. */
  const capCentre = el => {
    // A text input the eye can see — not a file input parked off-screen.
    const input = [el, ...el.querySelectorAll("input")].find(i =>
      i.matches?.('input:not([type="file"]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"])') && i.offsetHeight > 8)
    let box, cs
    if (input) {
      // An input's text cannot be given a Range, so a probe stands in for it:
      // one line of the same font and line-height, centred in the input's
      // content box the way the input centres its own. Measured with the
      // same Range as everything else — computing the line from font metrics
      // instead disagreed with the Range by 0.75px at 15px type, enough to
      // call a correct Combobox wrong.
      cs = getComputedStyle(input)
      const r = input.getBoundingClientRect()
      const top = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop)
      const height = r.bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom) - top
      const lh = parseFloat(cs.lineHeight) || height
      const probe = document.createElement("div")
      probe.textContent = "H"
      probe.style.cssText = `position:fixed;left:0;top:${top + (height - lh) / 2}px;margin:0;padding:0;border:0;` +
        `font:${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize}/${cs.lineHeight} ${cs.fontFamily};visibility:hidden;white-space:nowrap`
      document.body.appendChild(probe)
      const range = document.createRange(); range.selectNodeContents(probe.firstChild)
      box = range.getBoundingClientRect()
      probe.remove()
    } else {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      let node
      while ((node = w.nextNode())) if (node.textContent.trim()) break
      if (!node) return null
      const range = document.createRange(); range.selectNodeContents(node)
      box = range.getBoundingClientRect(); cs = getComputedStyle(node.parentElement)
      if (!box.height) return null
    }
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    const m = ctx.measureText("H")
    const baseline = box.top + (box.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent
    return baseline - m.actualBoundingBoxAscent / 2
  }

  const out = { glyphs: [], sizes: [], counts: [], hovers: [], labels: [], fields: [] }

  // Every one-line button with a word in it. Fields are left out: a typed
  // value has its own, larger lift (`CONTROL_PAD_Y`).
  for (const el of document.querySelectorAll("button, a, [role=button], [role=tab]")) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect()
    // A field drawn as a button (Select, DatePicker) is known by its top
    // padding; a button has none.
    if (!rendered(el) || parseFloat(cs.paddingTop) >= 4 || parseFloat(cs.borderRadius) < r.height / 2) continue
    const lh = parseFloat(cs.lineHeight)
    if (![32, 40, 48].includes(Math.round(r.height)) || !(lh > 0) || lh * 2 <= r.height) continue
    // An icon button's word is for a screen reader and clipped to a pixel.
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let word = w.nextNode()
    while (word && !word.data.trim()) word = w.nextNode()
    if (!word || word.parentElement.getBoundingClientRect().width < 4) continue
    // A count or an avatar's initials are not the button's label: a button
    // whose name does not contain the word is not labelled by it.
    const said = el.getAttribute("aria-label")
    if (word.parentElement.closest('[data-slot="badge"]') || (said && !said.includes(word.data.trim()))) continue
    const cap = capCentre(el)
    if (cap != null) out.labels.push({ name: name(el), group: `${Math.round(r.height)}px / ${cs.fontSize}`, button: el.dataset.slot === "button", off: +(cap - r.top - r.height / 2).toFixed(2) })
  }

  // Form-family controls: anything on the size ladder, plus filter triggers.
  const controls = [...document.querySelectorAll('[data-size="sm"],[data-size="default"],[data-size="lg"],[data-slot="select-trigger"]')]
    // Other things carry `data-size` on ladders of their own (Avatar, a
    // TabsList): the form ladder is buttons, inputs and the pills round them.
    .filter(el => rendered(el) && (el.matches("button, input, label") || el.querySelector(":scope > input")))
  for (const el of controls) {
    const r = el.getBoundingClientRect()
    const want = { sm: 32, default: 40, lg: 48 }[el.dataset.size]
    // The ladder is a HEIGHT for single-line pills; a control that grows with
    // its content (a chip input, a textarea) only has it as a floor.
    const grows = getComputedStyle(el).height === "auto" || el.matches("textarea") || /min-h-/.test(el.className)
    if (want && !grows) out.sizes.push({ name: name(el), want, got: +r.height.toFixed(2) })

    const cap = capCentre(el)
    const svgs = [...el.querySelectorAll("svg")].filter(rendered)
    if (cap != null) for (const svg of svgs) {
      const s = svg.getBoundingClientRect()
      out.glyphs.push({ name: name(el), off: +((s.top + s.height / 2) - cap).toFixed(2) })
    }
    const last = svgs.at(-1)
    if (last && parseFloat(getComputedStyle(el).borderRadius) >= r.height / 2) {
      const s = last.getBoundingClientRect()
      if (r.right - s.right < r.width / 2) out.glyphs.push({ name: name(el), inset: +(r.right - s.right).toFixed(1), h: r.height })
    }
  }

  // Every value in a one-line field, the text set in front of or behind it, and
  // the number in a stepper: how far its capitals are from the pill's middle.
  const onLine = (el, pill) => {
    const r = pill.getBoundingClientRect()
    if (!rendered(el) || Math.round(r.height) > 48 || r.height < 28) return
    const cap = capCentre(el)
    if (cap != null) out.fields.push({ name: name(pill), off: +(cap - r.top - r.height / 2).toFixed(2) })
  }
  for (const el of controls) if (el.matches('input, [data-slot="select-trigger"]')) onLine(el, el)
  for (const box of document.querySelectorAll('[data-slot="input-affordances"]')) {
    const input = box.querySelector("input")
    for (const s of box.children) if (input && s !== input && s.matches("span, div") && s.textContent.trim() && !s.querySelector("button, input")) onLine(s, input)
  }
  for (const g of document.querySelectorAll('[data-slot="qty-stepper"]')) onLine(g.querySelector("input"), g)

  for (const b of document.querySelectorAll('[data-slot="badge"]')) {
    if (!visible(b) || !/rounded-full/.test(b.className)) continue
    const r = b.getBoundingClientRect()
    out.counts.push({ name: name(b), x: r.left, y: r.top, w: r.width, h: r.height })
  }

  for (const el of document.querySelectorAll('[data-slot="tabs-trigger"],[data-slot="button"],[data-slot="chip"],[data-slot="select-trigger"]')) {
    if (!visible(el) || el.disabled) continue
    // Not there until hovered (Play on a cover): its "before" is the artwork.
    let shown = 1
    for (let e = el; e; e = e.parentElement) shown *= +getComputedStyle(e).opacity
    if (shown < 0.1) continue
    const r = el.getBoundingClientRect()
    if (r.width < 24 || r.height < 20) continue
    // Same classes in the same state on the same parent.
    const state = ["data-active", "aria-selected", "aria-pressed", "aria-current", "data-pressed", "aria-expanded"].map(a => el.getAttribute(a)).join()
    out.hovers.push({ kind: [el.className, state, el.parentElement.className].join("|"), name: name(el), x: r.left, y: r.top, w: r.width, h: r.height })
  }
  return out
})

// ─── Run ─────────────────────────────────────────────────────────────────────

const findings = []
const stats = { glyphs: 0, sizes: 0, counts: 0, hovers: 0, labels: 0, fields: 0, edges: 0, surfaces: 0 }
const labels = []
const desktopMissing = new Set(), phoneMissing = new Map()
const add = (rule, where, what) => findings.push({ rule, where, what })

const wide = pool(PAGES, { width: 1280, height: 900 }, async (page, path) => {
  const [url, ...names] = path.split("::")
  await open(page, url)
  // Not found is fine here: some controls exist on a phone only, and the
  // 375px pass reports one that is missing there too.
  const missing = await press(page, names)
  if (missing) desktopMissing.add(path)
  await page.mouse.move(0, 0)
  const m = await measure(page)
  // A dialog in a window about its own width, where its largest size does not
  // fit. Centred ones only: a side sheet belongs to one edge.
  if (names.length && !missing) {
    await page.setViewportSize({ width: 800, height: 900 })
    await page.waitForTimeout(120)
    const tight = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].flatMap(d => {
      const r = d.getBoundingClientRect(), right = innerWidth - r.right
      return r.width && Math.abs(r.left - right) < 2 && r.left < 23.5 ? [{ name: (d.querySelector("h1,h2,h3")?.textContent ?? "dialog").slice(0, 28), left: +r.left.toFixed(1) }] : []
    }))
    for (const t of tight) add("dialog/margin", path, `"${t.name}" is ${t.left}px from the window at 800px (min 24)`)
    await page.setViewportSize({ width: 1280, height: 900 })
  }

  for (const g of m.glyphs) {
    stats.glyphs++
    if (g.off != null && Math.abs(g.off) > GLYPH_OFF)
      add("glyph/centre", path, `${g.name} — icon ${g.off > 0 ? "+" : ""}${g.off}px ${g.off > 0 ? "below" : "above"} the cap centre`)
    if (g.inset != null && g.inset < g.h / 4)
      add("glyph/inset", path, `${g.name} — last glyph ${g.inset}px from the edge of a ${g.h}px pill (min ${g.h / 4})`)
  }
  // 1px is the lift itself (`CONTROL_PAD_Y`), as a 1x screen rounds it.
  for (const f of m.fields) {
    stats.fields++
    if (Math.abs(f.off) > FIELD_OFF) add("field/line", path, `${f.name} — text ${Math.abs(f.off)}px ${f.off > 0 ? "below" : "above"} the middle of its field`)
  }
  for (const l of m.labels) labels.push({ ...l, path })
  for (const s of m.sizes) {
    stats.sizes++
    if (Math.abs(s.got - s.want) > 0.5) add("size/ladder", path, `${s.name} — ${s.got}px, the step is ${s.want}`)
  }

  // A count must not be the colour of what it sits on: sample just inside its
  // left edge, and just outside it.
  for (const c of m.counts) {
    stats.counts++
    const clip = { x: Math.max(0, c.x - 8), y: Math.max(0, c.y - 2), width: c.w + 16, height: c.h + 4 }
    const img = await shot(page, clip)
    const inside = luma(img, c.x - clip.x + 2.5, c.y - clip.y + c.h / 2)
    const outside = luma(img, c.x - clip.x - 4, c.y - clip.y + c.h / 2)
    // A page still settling moves the badge between measuring and shooting:
    // only a badge that stayed where it was is judged.
    const still = await page.evaluate(([x, y]) => [...document.querySelectorAll('[data-slot="badge"]')].some(b => { const r = b.getBoundingClientRect(); return r.left === x && r.top === y }), [c.x, c.y])
    if (still && Math.abs(inside - outside) < 6)
      add("count/contrast", path, `${c.name} — fill and backdrop differ by ${Math.abs(inside - outside).toFixed(1)} of 255: the count has no edge`)
  }

  // Hover: a patch near the left inside edge (clear of the label), before and
  // during. Lighter under the pointer is the bug.
  // One of each kind: forty Play buttons are one component, forty times.
  const kinds = new Map(m.hovers.map(h => [h.kind, h]))
  for (const h of kinds.values()) {
    stats.hovers++
    const clip = { x: Math.max(0, h.x), y: Math.max(0, h.y), width: Math.min(h.w, 60), height: h.h }
    if (clip.y + clip.height > 900 || clip.x + clip.width > 1280) continue
    const px = Math.min(7, h.h / 4), py = h.h / 2
    await page.mouse.move(0, 0)
    const before = luma(await shot(page, clip), px, py)
    await page.mouse.move(h.x + h.w - 6, h.y + h.h / 2)
    await page.waitForTimeout(320)
    const during = luma(await shot(page, clip), px, py)
    if (during - before > 1.5)
      add("hover/darkens", path, `${h.name} — ${(during - before).toFixed(1)} of 255 LIGHTER on hover`)
  }
  await page.mouse.move(0, 0)
})

// ─── The edge, at phone width ────────────────────────────────────────────────
// Only there: a phone surface spans the window, so there is one right answer.
// On desktop a modal is a box with an inset of its own.

const measureEdges = page => page.evaluate(() => {
  const probe = document.createElement("div")
  probe.style.cssText = "position:absolute;width:var(--page-px)"
  document.body.append(probe)
  const gutter = probe.getBoundingClientRect().width
  probe.remove()

  // What is on top: an open surface that fills the width, else the page.
  const open = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter(d => {
    const r = d.getBoundingClientRect()
    return r.height > 0 && r.width >= innerWidth - 1 && r.top < innerHeight && getComputedStyle(d).visibility !== "hidden"
  }).at(-1)
  const root = open ?? document.body

  const opacity = el => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o }
  // Ink: words, glyphs, pictures.
  const ink = []
  // An empty checkbox or radio is a border and nothing else, and still leads.
  const mark = el => el.offsetWidth >= 12 && el.offsetWidth <= 24 && !el.textContent.trim() && parseFloat(getComputedStyle(el).borderLeftWidth) > 0
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.nodeType === 3 ? n.parentElement : n
    if (n.nodeType === 3 ? !n.data.trim() : !n.matches("svg, img, input, textarea") && !mark(n)) continue
    if (n.nodeType === 3 && el.closest("svg, script, style")) continue
    const range = document.createRange()
    if (n.nodeType === 3) range.selectNodeContents(n)
    let r = (n.nodeType === 3 ? range : n).getBoundingClientRect()
    // A mark may paint outside its own box (the header logo): take the paint.
    if (el.matches("svg")) {
      const left = Math.min(r.left, ...[...el.querySelectorAll("path, circle, ellipse, rect")].map(c => c.getBoundingClientRect()).filter(c => c.width).map(c => c.left))
      r = new DOMRect(left, r.top, r.right - left, r.height)
    }
    if (r.width < 4 || r.height < 4) continue           // sr-only and hairlines
    const cs = getComputedStyle(el)
    if (cs.visibility === "hidden" || opacity(el) < 0.1) continue
    // Fixed chrome over the page (tab bar, player) spaces itself, and a
    // sideways scroller is meant to run through the edge.
    let skip = false, scrolled = false
    for (let e = el; e && e !== root; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (e.clientWidth <= 1 && s.overflow === "hidden") { skip = true; break }   // sr-only: the words measure, the box does not
      if (s.position === "fixed" || (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1)) { skip = true; scrolled = s.position !== "fixed"; break }
    }
    // A picture in a scroller has no edge to keep, but still leads the arrow
    // laid over it.
    if (!skip || (scrolled && r.left >= 0 && el.matches("img"))) ink.push({ el, r, skip, text: (n.data ?? el.getAttribute("aria-label") ?? el.closest("button, a")?.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 28) })
  }

  const edges = []
  for (const i of ink) {
    if (i.skip) continue
    // Only what LEADS its row; everything after it is placed by the row.
    const mid = i.r.top + i.r.height / 2
    if (ink.some(o => o !== i && o.r.left < i.r.left - 1 && o.r.top <= mid && o.r.bottom >= mid)) continue
    // Two lines beside one icon: neither may overlap its middle, but the row
    // is one button and the icon leads it.
    const row = i.el.closest("button, a")
    if (row && ink.some(o => o !== i && row.contains(o.el) && o.r.left < i.r.left - 1)) continue
    // The line may be met by the ink or by the box it sits in: a chip's
    // border, a card, a button's own hit area.
    const boxes = [i.r]
    const centred = r => Math.abs(r.left + r.width / 2 - innerWidth / 2) <= 3
    let middle = false
    for (let e = i.el; e && e !== root; e = e.parentElement) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect()
      if (r.width < innerWidth * 0.75 && centred(r)) middle = true
      const painted = parseFloat(s.borderLeftWidth) > 0 || !/, 0\)$|\/ 0\)$|^transparent$/.test(s.backgroundColor)
      // …or the cell it is centred in (a weekday over its column).
      const cell = r.width < innerWidth * 0.75 && (s.textAlign === "center" || s.justifyContent === "center")
      if (cell || painted || e.matches("button, a, input, label, [role=button]")) boxes.push(r)
    }
    if (boxes.some(b => Math.abs(b.left - gutter) <= 1)) { edges.push({ ok: true }); continue }
    const outer = boxes.reduce((a, b) => (b.left < a.left && b.width < innerWidth - 1 ? b : a))
    if (outer.left <= 1) continue                                             // bleeds to the edge on purpose
    // Centred things have no leading edge. A wide BOX does, though: a footer
    // button inset by the wrong gutter is symmetrical too.
    const loose = boxes.every(b => b === i.r || b.width >= innerWidth - 1)
    // Artwork (the hero mark) is centred at any width.
    if (middle || (i.el.matches("svg") && centred(i.r)) || (loose && (centred(i.r) || getComputedStyle(i.el).textAlign === "center"))) continue
    if (i.r.left > gutter * 4) continue                                       // indented, not an edge
    edges.push({ ok: false, left: +i.r.left.toFixed(1), text: i.text || i.el.tagName.toLowerCase() })
  }
  return { gutter, surface: open ? "open surface" : "page", edges }
})

// A label keeps its distance from the ends of its pill. Text buttons without
// side padding (`link`) have no ends; a label that truncates handles itself.
const measureRoom = page => page.evaluate(() => [...document.querySelectorAll('[data-slot="button"]')].flatMap(el => {
  // Under an open sheet the page is not what is being looked at.
  const open = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter(d => d.getBoundingClientRect().width >= innerWidth - 1).at(-1)
  if (open && !open.contains(el)) return []
  const r = el.getBoundingClientRect(), s = getComputedStyle(el)
  if (!r.width || s.visibility === "hidden" || parseFloat(s.paddingLeft) < 11) return []
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let left = Infinity, right = -Infinity
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.data.trim()) continue
    for (let e = n.parentElement; e !== el; e = e.parentElement) if (getComputedStyle(e).overflow === "hidden") return []
    const range = document.createRange(); range.selectNodeContents(n)
    const t = range.getBoundingClientRect()
    if (t.width) { left = Math.min(left, t.left); right = Math.max(right, t.right) }
  }
  if (left === Infinity) return []
  const room = Math.min(left - r.left, r.right - right)
  return [{ name: el.textContent.trim().replace(/\s+/g, " ").slice(0, 28), room: +room.toFixed(1), ok: room >= 10.5 }]
}))
const room = async (page, where, width) => {
  for (const b of await measureRoom(page)) if (!b.ok) add("button/room", where, `"${b.name}" is ${b.room}px from the end of its button at ${width}px`)
}

const narrow = pool(PAGES, { width: 375, height: 812 }, async (page, path) => {
  const [url, ...names] = path.split("::")
  const ds = url.startsWith(DS_PAGE)
  const record = async where => {
    const m = await measureEdges(page)
    for (const e of m.edges) {
      stats.edges++
      if (!e.ok) add("edge/line", where, `"${e.text}" starts at ${e.left}px, the ${m.surface}'s line is ${m.gutter}`)
    }
    // Behind a menu on the design-system page are its example frames, which
    // are narrower there than any real screen.
    if (ds && m.surface === "page") return false
    await room(page, where, 375)
    // The narrowest phone in use: a label that just fits at 375 does not here.
    await page.setViewportSize({ width: 320, height: 812 })
    await page.waitForTimeout(80)
    await room(page, where, 320)
    await page.setViewportSize({ width: 375, height: 812 })
    return m.surface !== "page"
  }
  await open(page, url)
  if (names.length) {
    const missing = await press(page, names)
    if (missing) return void phoneMissing.set(path, missing)
    return void await record(path)
  }
  // The design-system page is a tool with a layout of its own. What it OPENS
  // is a real component and is measured.
  if (!ds) await record(path)

  // Everything on it that says it opens something, once per name.
  const triggers = await page.evaluate(() => {
    const seen = new Set()
    return [...document.querySelectorAll('button[aria-haspopup]:not([disabled]):not([role="combobox"])')].flatMap((el, i) => {
      const r = el.getBoundingClientRect()
      const n = (el.getAttribute("aria-label") || el.textContent).trim().replace(/\s+/g, " ")
      if (!r.width || !n || seen.has(n)) return []
      seen.add(n); el.dataset.checkTrigger = i
      return [{ i, n }]
    })
  })
  for (const t of triggers) {
    try { await page.locator(`[data-check-trigger="${t.i}"]`).click({ timeout: 1500 }) } catch { continue }
    await page.waitForTimeout(600)
    if (await record(`${path}::${t.n}`)) stats.surfaces++
    await page.keyboard.press("Escape")
    await page.waitForTimeout(450)
  }
})

await Promise.all([wide, narrow])
for (const [path, name] of phoneMissing)
  if (!desktopMissing.has(path)) console.log(`check-visual: no "${name}" at 375px on ${path} — measured at 1280px only.`)
  else add("setup", path, `no control named "${name}" to press, at either width`)

// Labels are judged together, across pages: the line is Button's, or without
// one of that size the most common offset.
for (const group of new Set(labels.map(l => l.group))) {
  const all = labels.filter(l => l.group === group)
  const pool = all.some(l => l.button) ? all.filter(l => l.button) : all
  const tally = new Map()
  for (const l of pool) tally.set(l.off, (tally.get(l.off) ?? 0) + 1)
  const line = [...tally].sort((a, b) => b[1] - a[1])[0][0]
  for (const l of all) {
    stats.labels++
    const d = +(l.off - line).toFixed(2)
    if (Math.abs(d) > 0.6) add("label/line", l.path, `${l.name} — label ${Math.abs(d)}px ${d > 0 ? "below" : "above"} the other ${group} buttons`)
  }
}

await browser.close()
server?.close()

const seen = new Set()
const unique = findings.filter(f => !seen.has(f.rule + f.what) && seen.add(f.rule + f.what))

if (unique.length === 0) {
  console.log(
    `check-visual: clean on ${PAGES.length} pages — ${stats.glyphs} glyph positions, ${stats.sizes} control heights,\n` +
    `              ${stats.counts} count badges, ${stats.hovers} hovers, ${stats.labels} labels, ${stats.fields} field texts, ${stats.edges} edges,\n              ${stats.surfaces} opened surfaces measured.`,
  )
} else {
  console.log(`check-visual: ${unique.length} finding${unique.length === 1 ? "" : "s"} on the rendered page\n`)
  for (const rule of [...new Set(unique.map(f => f.rule))]) {
    console.log(`  ${rule}`)
    for (const f of unique.filter(f => f.rule === rule)) console.log(`    ${f.what}   ${f.where}`)
    console.log()
  }
  console.log(`(${stats.glyphs} glyph positions, ${stats.sizes} heights, ${stats.counts} counts, ${stats.hovers} hovers, ${stats.labels} labels, ${stats.fields} field texts, ${stats.edges} edges, ${stats.surfaces} surfaces measured.)`)
}
for (const f of unique) todo("check-visual", f.where, `${f.rule}: ${f.what}`, "Open that page at 375px (edge, room) or 1280px (the rest) and fix it in the component.")
process.exit(unique.length ? 1 : 0)

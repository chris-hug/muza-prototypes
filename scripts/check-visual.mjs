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
 *
 * It needs the dev server (`npm run dev`, :3001) and Google Chrome; it drives
 * Chrome through playwright-core, which downloads no browser of its own.
 *
 *   node scripts/check-visual.mjs "/?page=Shop&shop-tab=orders" …
 *                                            the pages to measure — required;
 *                                            the design-system page is added
 *   … "/?page=…::Add product"                press that button first, and
 *                                            measure with what it opens
 *   node scripts/check-visual.mjs --ds-only  just the design-system page
 *   … --url=http://…                         another origin
 *
 * NOT part of `npm run check`: CI has no dev server and no Chrome. Run it
 * after touching a component, a size, or where a component is placed.
 */

import { inflateSync } from "node:zlib"

const ORIGIN = (process.argv.find(a => a.startsWith("--url="))?.slice(6) ?? "http://localhost:3001").replace(/\/$/, "")

/* WHICH pages is the caller's decision, every time. There was a fixed list
   here for one afternoon — the Shop, because the Shop was being worked on —
   and it would have gone on checking the Shop while the work moved to the
   player. A check that measures the wrong page reports "clean" and means
   nothing. So: no default. Pass the pages being worked on.

   The design-system page is the exception and is always added: it renders
   every component at every size, so it is where a component is wrong
   regardless of which screen someone happened to be looking at. */
const DS_PAGE = "/?page=DesignSystem"
const asked = process.argv.slice(2).filter(a => !a.startsWith("--"))
if (asked.length === 0 && !process.argv.includes("--ds-only")) {
  console.log(
    "check-visual: which pages?\n\n" +
    "  node scripts/check-visual.mjs \"/?page=Shop&shop-tab=settings\" \"/?page=Album&album=…\"\n" +
    "  node scripts/check-visual.mjs --ds-only        only the design-system page\n\n" +
    "Pass the pages you are working on (path + query, as in the address bar).\n" +
    "The design-system page is always measured as well.",
  )
  process.exit(2)
}
/* A page may name a button to press first — `"/?page=Shop&shop-tab=products::Add product"`
   measures the page with that dialog or menu OPEN, which is where half the
   components live. The text after `::` is the button's accessible name. */
const PAGES = [...new Set([...asked.map(a => a.replace(/^https?:\/\/[^/]+/, "")), DS_PAGE])]

let chromium
try { ({ chromium } = await import("playwright-core")) }
catch { console.log("check-visual: playwright-core is not installed (npm install)."); process.exit(2) }

try { await fetch(ORIGIN, { signal: AbortSignal.timeout(4000) }) }
catch { console.log(`check-visual: no dev server at ${ORIGIN}. Start it (npm run dev) and run again.`); process.exit(2) }

let browser
try { browser = await chromium.launch({ channel: "chrome", headless: true }) }
catch (e) { console.log(`check-visual: could not start Google Chrome — ${String(e.message).split("\n")[0]}`); process.exit(2) }

const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, colorScheme: "light" })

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

const shot = async clip => decodePng(await page.screenshot({ clip, animations: "disabled" }))

// ─── In-page measurements ────────────────────────────────────────────────────

const measure = () => page.evaluate(() => {
  // `rendered`: takes up space. `visible`: and is in the viewport, which
  // only the pixel checks need — layout can be measured wherever it is.
  const rendered = el => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"
  }
  const visible = el => {
    const r = el.getBoundingClientRect()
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

  const out = { glyphs: [], sizes: [], counts: [], hovers: [] }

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

  for (const b of document.querySelectorAll('[data-slot="badge"]')) {
    if (!visible(b) || !/rounded-full/.test(b.className)) continue
    const r = b.getBoundingClientRect()
    out.counts.push({ name: name(b), x: r.left, y: r.top, w: r.width, h: r.height })
  }

  for (const el of document.querySelectorAll('[data-slot="tabs-trigger"],[data-slot="button"],[data-slot="chip"],[data-slot="select-trigger"]')) {
    if (!visible(el) || el.disabled) continue
    const r = el.getBoundingClientRect()
    if (r.width < 24 || r.height < 20) continue
    out.hovers.push({ name: name(el), x: r.left, y: r.top, w: r.width, h: r.height })
  }
  return out
})

// ─── Run ─────────────────────────────────────────────────────────────────────

const findings = []
const stats = { glyphs: 0, sizes: 0, counts: 0, hovers: 0 }
const add = (rule, where, what) => findings.push({ rule, where, what })

for (const path of PAGES) {
  const [url, press] = path.split("::")
  await page.goto(ORIGIN + url, { waitUntil: "networkidle" })
  await page.waitForTimeout(900)            // page-enter stagger
  if (press) {
    try {
      await page.getByRole("button", { name: press, exact: true }).first().click({ timeout: 4000 })
      await page.waitForTimeout(500)
    } catch {
      add("setup", path, `no button named "${press}" to press — nothing was measured with it open`)
    }
  }
  await page.mouse.move(0, 0)
  const m = await measure()

  for (const g of m.glyphs) {
    stats.glyphs++
    if (g.off != null && Math.abs(g.off) > 0.6)
      add("glyph/centre", path, `${g.name} — icon ${g.off > 0 ? "+" : ""}${g.off}px ${g.off > 0 ? "below" : "above"} the cap centre`)
    if (g.inset != null && g.inset < g.h / 4)
      add("glyph/inset", path, `${g.name} — last glyph ${g.inset}px from the edge of a ${g.h}px pill (min ${g.h / 4})`)
  }
  for (const s of m.sizes) {
    stats.sizes++
    if (Math.abs(s.got - s.want) > 0.5) add("size/ladder", path, `${s.name} — ${s.got}px, the step is ${s.want}`)
  }

  // A count must not be the colour of what it sits on: sample just inside its
  // left edge, and just outside it.
  for (const c of m.counts) {
    stats.counts++
    const clip = { x: Math.max(0, c.x - 8), y: Math.max(0, c.y - 2), width: c.w + 16, height: c.h + 4 }
    const img = await shot(clip)
    const inside = luma(img, c.x - clip.x + 2.5, c.y - clip.y + c.h / 2)
    const outside = luma(img, c.x - clip.x - 4, c.y - clip.y + c.h / 2)
    if (Math.abs(inside - outside) < 6)
      add("count/contrast", path, `${c.name} — fill and backdrop differ by ${Math.abs(inside - outside).toFixed(1)} of 255: the count has no edge`)
  }

  // Hover: a patch near the left inside edge (clear of the label), before and
  // during. Lighter under the pointer is the bug.
  for (const h of m.hovers.slice(0, 60)) {
    stats.hovers++
    const clip = { x: Math.max(0, h.x), y: Math.max(0, h.y), width: Math.min(h.w, 60), height: h.h }
    if (clip.y + clip.height > 900 || clip.x + clip.width > 1280) continue
    const px = Math.min(7, h.h / 4), py = h.h / 2
    await page.mouse.move(0, 0)
    const before = luma(await shot(clip), px, py)
    await page.mouse.move(h.x + h.w - 6, h.y + h.h / 2)
    await page.waitForTimeout(320)
    const during = luma(await shot(clip), px, py)
    if (during - before > 1.5)
      add("hover/darkens", path, `${h.name} — ${(during - before).toFixed(1)} of 255 LIGHTER on hover`)
  }
  await page.mouse.move(0, 0)
}

await browser.close()

const seen = new Set()
const unique = findings.filter(f => !seen.has(f.rule + f.what) && seen.add(f.rule + f.what))

if (unique.length === 0) {
  console.log(
    `check-visual: clean on ${PAGES.length} pages — ${stats.glyphs} glyph positions, ${stats.sizes} control heights,\n` +
    `              ${stats.counts} count badges, ${stats.hovers} hovers measured.`,
  )
} else {
  console.log(`check-visual: ${unique.length} finding${unique.length === 1 ? "" : "s"} on the rendered page\n`)
  for (const rule of [...new Set(unique.map(f => f.rule))]) {
    console.log(`  ${rule}`)
    for (const f of unique.filter(f => f.rule === rule)) console.log(`    ${f.what}   ${f.where}`)
    console.log()
  }
  console.log(`(${stats.glyphs} glyph positions, ${stats.sizes} heights, ${stats.counts} counts, ${stats.hovers} hovers measured.)`)
}
process.exit(unique.length ? 1 : 0)

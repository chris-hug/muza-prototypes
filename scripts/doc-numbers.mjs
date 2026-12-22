#!/usr/bin/env node
/*
 * doc-numbers — a NUMBER in prose is the current value of its source, or it
 * says where it lives.
 *
 * The failure this gates against is failure (2) in DOCUMENTATION.md, in the
 * one form the other checks cannot see: a VALUE. `sync-docs` keeps a contract
 * line from being written twice; `sync-usage` does the same for a call-site
 * claim. But "the presentation gate is 640", "a form action is 48px", "the
 * hover fade is 440ms" are written out in prose on a dozen pages each, and
 * nothing reads them. Vactrol UI found one duration in thirteen files. Here
 * the same duration (440ms) is on sixteen pages, the control height on
 * twenty-seven, and the day either moves, every copy goes quietly stale —
 * which is failure (4), "a doc is confidently wrong about a number", in bulk.
 *
 * DOCUMENTATION.md says where a number may live: a DERIVED value is stated
 * where it is derived and nowhere else. This makes that mechanical, from
 * the number's side:
 *
 *   A number with a unit (`440ms`, `48px`, `Lc 60`) in a doc's prose is fine if
 *
 *   (a) it is the CURRENT value of a named source — the registry below reads
 *       the gates, ladders, sizes, durations and tokens out of the code at
 *       run time; nothing here restates them — or it is written in the page's
 *       own `source:` file, which is where a component's own numbers belong;
 *   (b) it is inside a generated block or a code fence — generated text is
 *       the script's problem, and code is quoted, not stated;
 *   (c) it CITES its source: the number followed by a backticked identifier
 *       in parentheses — `44px (\`touch-target\`)`, `640 (\`PRESENTATION_FROM\`)`,
 *       `28px (\`sheet.tsx\`)`. A registry name is checked for equality, so a
 *       cited number that no longer matches is a DRIFT finding, named as such.
 *       A file name is checked for carrying the literal (or the Tailwind
 *       rung that means it), so a citation cannot outlive the thing it cites.
 *
 *   Anything else is a finding: file, line, the number, and the nearest
 *   values the registry knows, so the fix is a lookup rather than a search.
 *
 * Bare integers (no unit) are widths only when they are one: a bare number
 * that equals a registry width, or sits one below a gate ("up to 1068"), is
 * a width and passes; a bare number the registry does not know is a line
 * number, a node id or a count, and is left alone. Only a CITED bare number
 * is held to its citation. The gate therefore cannot see a bare "640" go
 * stale — write `640 (\`PRESENTATION_FROM\`)` where it matters.
 *
 * Why (a) accepts a match without a citation: the registry is what moves. A
 * number that equals a source today is right today, and the day the source
 * changes every uncited copy stops matching and lights up at once — which is
 * the drift, caught on the commit that caused it. A citation adds the
 * stronger thing: it says WHICH source, and is held to it even when two
 * sources happen to share a value.
 *
 * What this cannot know: whether a number that matches a source is about
 * that source. "40px" is the default control height and also a gutter, and
 * a page that means one and matches the other passes. Cite when it matters.
 *
 * The baseline (scripts/doc-numbers-baseline.json) is exact — file → number
 * → count, as conformance's is — and it exists for ONE kind of number: one
 * that derives from nothing in this code. A measurement ("ChipInput measured
 * 46.5px"), a tried value ("150ms and 200ms were both tried"), a device's
 * size (an iPad mini is 744 wide), a quotation of the app's own copy, another
 * library's default. Such a number cites nothing; it was true once and is
 * still true as history. It is listed so it is read as that, and so the list
 * can be seen to stop growing: a new one in a listed file fails like any
 * other, and a listed one that is gone fails until `--prune-baseline` removes
 * it. A number that CAN be derived does not belong here — derive it in place.
 *
 *   node scripts/doc-numbers.mjs                   → report, exit 1 on findings
 *   node scripts/doc-numbers.mjs --prune-baseline  → drop baseline entries no longer found
 *   node scripts/doc-numbers.mjs --accept-baseline → record today's leftovers (introduction day only)
 *   node scripts/doc-numbers.mjs --registry        → print what the registry read
 */

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import { basename, join } from "node:path"
import { stripComments } from "./lib-api-surface.mjs"
import { walk, sourceOf, todo } from "./lib-check.mjs"

const DOCS_DIR = "docs/components"
const DOCS = [
  "DESIGN_SYSTEM.md", "DOCUMENTATION.md", "COMPONENT_DOC_PASS.md",
  ...readdirSync(DOCS_DIR).filter(f => f.endsWith(".md")).map(f => join(DOCS_DIR, f)),
]
const BASELINE_FILE = "scripts/doc-numbers-baseline.json"
const PRUNE = process.argv.includes("--prune-baseline")
const ACCEPT = process.argv.includes("--accept-baseline")

/* ── the registry ───────────────────────────────────────────────────────── */

/** name → { file, px: Set<number>, ms: Set<number>, Lc: Set<number> } — one
 *  name can carry both a travel and a duration (`tab-in-next`: 14px, 190ms). */
const registry = new Map()
function register(name, unit, value, file) {
  const n = Number(value)
  if (!Number.isFinite(n)) return
  if (!registry.has(name)) registry.set(name, { file, px: new Set(), ms: new Set(), Lc: new Set() })
  registry.get(name)[unit].add(n)
}
const listed = (s, unit) => [...s[unit]].sort((a, b) => a - b).join(" / ") + unit

/* `const NAME = <expr>` in a TypeScript module, where <expr> is numbers,
   earlier names in the same file, `+`, `-`, `*` and parentheses — enough for
   `FOOTER_NAV_BELOW = MEDIA_HEADER_STACK + 2 * PAGE_GUTTER_AT_STACK`. Nothing
   is restated: the gate value comes from the sum the code does. */
function tsConsts(file, unit, { only } = {}) {
  const code = stripComments(readFileSync(file, "utf8"))
  const env = {}
  for (const m of code.matchAll(/(?:export\s+)?const\s+([A-Z_][A-Z0-9_]*)\s*(?::\s*[\w<>|\s]+)?=\s*([^\n;]+)/g)) {
    const [, name, rhs] = m
    const expr = rhs.trim()
    if (!/^[\w\s+\-*()]+$/.test(expr)) continue
    const resolved = expr.replace(/[A-Z_][A-Z0-9_]*/g, id => (id in env ? env[id] : "NaN"))
    if (/NaN/.test(resolved)) continue
    let value
    try { value = Function(`"use strict"; return (${resolved})`)() } catch { continue }
    if (!Number.isFinite(value)) continue
    env[name] = value
    if (!only || only.includes(name)) register(name, unit, value, file)
  }
  /* `export const NAME = [ { px: N, … }, … ]` — a ladder. */
  for (const m of code.matchAll(/export\s+const\s+([A-Z_]+)\s*=\s*\[([\s\S]*?)\]\s*as\s+const/g)) {
    for (const px of m[2].matchAll(/\bpx:\s*(\d+)/g)) register(m[1], "px", px[1], file)
  }
}

/* The size ladder: `sm: "h-8 …"` → 32px, under the record's name. */
function controlSizes(file) {
  const code = readFileSync(file, "utf8")
  for (const m of code.matchAll(/export const (CONTROL_SIZE|CONTROL_STACK)[^{]*\{([\s\S]*?)\n\}/g)) {
    for (const row of m[2].matchAll(/^\s*(\w+):\s*(?:"|\{[^}]*?min:\s*")(?:min-)?h-(\d+)/gm)) {
      register(`${m[1]}.${row[1]}`, "px", Number(row[2]) * 4, file)
    }
    for (const row of m[2].matchAll(/^\s*(\w+):\s*\{[^}]*?child:\s*"h-(\d+)"/gm)) {
      register(`${m[1]}.${row[1]}.child`, "px", Number(row[2]) * 4, file)
    }
  }
}

/* app.css: tokens, the named motions, the touch target. */
function cssSources(file) {
  // Comments are prose, not values: a `296px` in a comment is not a source.
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
  // Custom properties with a unit, and the semantic aliases that point at them.
  const props = {}
  for (const m of css.matchAll(/(--[\w-]+):\s*(\d+(?:\.\d+)?)(px|ms|rem)\b/g)) {
    const value = m[3] === "rem" ? Number(m[2]) * 16 : Number(m[2])
    const unit = m[3] === "ms" ? "ms" : "px"
    props[m[1]] = { value, unit }
    register(m[1], unit, value, file)
  }
  for (const m of css.matchAll(/(--[\w-]+):\s*var\((--[\w-]+)\)/g)) {
    const t = props[m[2]]
    if (t) register(m[1], t.unit, t.value, file)
  }
  // `--radius-2xl: calc(var(--radius) + 6px)` — the radius ladder's rungs.
  for (const m of css.matchAll(/(--[\w-]+):\s*calc\(var\((--[\w-]+)\)\s*([+-])\s*(\d+)px\)/g)) {
    const t = props[m[2]]
    if (t) register(m[1], "px", m[3] === "+" ? t.value + Number(m[4]) : t.value - Number(m[4]), file)
  }
  // `@keyframes tab-in-next { from { translate: 14px } }` — a motion's travel.
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
    for (const px of m[2].matchAll(/(?<![\w.])(\d+(?:\.\d+)?)px\b/g)) register(m[1], "px", px[1], file)
  }
  // `@utility name { … Nms … }` — the hover fades, the underline wipe.
  for (const m of css.matchAll(/@utility\s+([\w-]+)\s*\{([\s\S]*?)\n\}/g)) {
    for (const ms of m[2].matchAll(/(\d+)ms\b/g)) register(m[1], "ms", ms[1], file)
    for (const px of m[2].matchAll(/\b(\d+)px\b/g)) register(m[1], "px", px[1], file)
  }
  // `animation: name Nms` and `.animate-x { animation: name Nms }`.
  for (const m of css.matchAll(/animation:\s*([\w-]+)\s+(\d+)ms/g)) register(m[1], "ms", m[2], file)
  for (const m of css.matchAll(/\.(animate-[\w-]+)\s*\{[^}]*?\b(\d+)ms/g)) register(m[1], "ms", m[2], file)
  // Transitions declared on a data-slot: `[data-slot="icon-swap"] > * { transition: … 200ms }`.
  for (const m of css.matchAll(/\[data-slot="([\w-]+)"\][^{]*\{([^}]*)\}/g)) {
    for (const ms of m[2].matchAll(/(\d+)ms\b/g)) register(m[1], "ms", ms[1], file)
  }
  // The coarse-pointer hit area: `.touch-target::after … width: max(44px, 100%)`.
  const tt = css.match(/\.touch-target::after[\s\S]*?width:\s*max\((\d+)px/)
  if (tt) register("touch-target", "px", tt[1], file)
  // Every class rule's own px — `.grid-cards { … minmax(143px, 220px) }` — under
  // the class name, so a page can cite `grid-cards` for the card width.
  for (const m of css.matchAll(/\.([a-z][\w-]*)(?:[^{};]*?)\{([^{}]*)\}/g)) {
    for (const px of m[2].matchAll(/(?<![\w.])(\d+(?:\.\d+)?)px\b/g)) register(m[1], "px", px[1], file)
  }
}

/* Tailwind's own scale, when it is installed: `max-w-xl` is 36rem because
   theme.css says so. `check:docs` also runs before `npm ci`, so this is
   optional — without it a named Tailwind width is a citation that cannot be
   checked, and is taken on trust. Nothing here is restated: no theme, no
   values. */
const TW_THEME = "node_modules/tailwindcss/theme.css"
const tailwind = new Map()
if (existsSync(TW_THEME)) {
  for (const m of readFileSync(TW_THEME, "utf8").matchAll(/(--(?:container|spacing|radius|text)-[\w-]+):\s*(\d+(?:\.\d+)?)(rem|px)/g))
    tailwind.set(m[1], m[3] === "rem" ? Number(m[2]) * 16 : Number(m[2]))
}

/* A component's own box steps — `@min-[640px]` / `@max-[380px]` / `@[760px]` —
   under the component's id, so "PlayerBar (640 / 688 / 800)" can cite
   `player-bar-b` and the paywall split can cite `subscription-dialogs`. */
function boxSteps(dir) {
  for (const f of readdirSync(dir).filter(f => f.endsWith(".tsx"))) {
    const code = stripComments(readFileSync(join(dir, f), "utf8"))
    for (const m of code.matchAll(/@(?:min-|max-)?\[(\d+)px\]/g)) register(basename(f, ".tsx"), "px", m[1], join(dir, f))
  }
}

tsConsts("src/lib/use-media-query.ts", "px")
tsConsts("src/lib/breakpoints.ts", "px")
tsConsts("src/lib/gesture.ts", "px", { only: ["SLOP"] })
tsConsts("src/lib/use-tick.ts", "ms", { only: ["HOLD"] })
controlSizes("src/lib/control-size.ts")
cssSources("app/app.css")
boxSteps("src/components/ui")
boxSteps("src/components/app")
{
  // Two durations that live in TypeScript rather than CSS.
  const tick = readFileSync("src/lib/use-tick.ts", "utf8").match(/(\w+)_(\d+)ms/)
  if (tick) register(tick[1], "ms", tick[2], "src/lib/use-tick.ts")
  const lp = readFileSync("src/lib/use-long-press.ts", "utf8").match(/\bms\s*=\s*(\d+)/)
  if (lp) register("useLongPress", "ms", lp[1], "src/lib/use-long-press.ts")
  // The page gutter steps — `gutterAt` returns 12 | 24 | 40.
  const g = readFileSync("src/lib/breakpoints.ts", "utf8").match(/function gutterAt[\s\S]*?\n\}/)
  if (g) for (const n of g[0].matchAll(/\b(\d{2})\b(?=\s*[:?]|\s*$|\n)/gm)) register("gutterAt", "px", n[1], "src/lib/breakpoints.ts")
}

const valuesOf = unit => {
  const out = new Map() // value → [names]
  for (const [name, s] of registry) for (const v of s[unit]) out.set(v, [...(out.get(v) ?? []), name])
  return out
}
const KNOWN = { px: valuesOf("px"), ms: valuesOf("ms"), Lc: valuesOf("Lc") }
const WIDTHS = new Set([...KNOWN.px.keys()].filter(v => v >= 300))

if (process.argv.includes("--registry")) {
  for (const [name, s] of [...registry].sort((a, b) => a[0].localeCompare(b[0])))
    console.log(`${name.padEnd(28)} ${["px", "ms", "Lc"].filter(u => s[u].size).map(u => listed(s, u)).join("  ")}   ← ${s.file}`)
  process.exit(0)
}

/* ── what a code file "carries" ─────────────────────────────────────────── */

/* The numbers a source file states, as px and ms: literal `48px`, a ladder's
   `px: 304`, a `= 500`, a Tailwind rung (`h-12` is 48px, `size-4` 16px),
   `duration-300`, `name_360ms`. Used for a page's own `source:` and for a
   file citation. */
const RUNG = /(?<![\w.-])-?(?:h|w|size|min-h|min-w|max-w|max-h|p[xytrbl]?|m[xytrbl]?|gap(?:-[xy])?|inset(?:-[xy])?|top|bottom|left|right|start|end|space-[xy]|translate-[xy]|basis|indent)-(\d+(?:\.\d+)?)(?![\w.-])/g
const carried = new Map()
function carries(file) {
  if (carried.has(file)) return carried.get(file)
  const set = { px: new Set(), ms: new Set() }
  if (existsSync(file)) {
    const code = readFileSync(file, "utf8")
    // `inset-[0_11px_0_0]` counts: a `_` is a word character, so no `\b` here.
    for (const m of code.matchAll(/(?<![.\d])(\d+(?:\.\d+)?)px(?![a-z])/g)) set.px.add(Number(m[1]))
    for (const m of code.matchAll(/(?<![.\d])(\d+(?:\.\d+)?)ms(?![a-z])/g)) set.ms.add(Number(m[1]))
    for (const m of code.matchAll(/\bpx:\s*(\d+)/g)) set.px.add(Number(m[1]))
    // `= 500`, `< 56`, `[0, 100, 250, 450, 700]` — a number the code compares or lists.
    for (const m of code.matchAll(/(?:[=<>]=?|[\[(,])\s*(\d+(?:\.\d+)?)(?![\w.])/g)) { set.px.add(Number(m[1])); set.ms.add(Number(m[1])) }
    for (const m of code.matchAll(RUNG)) set.px.add(Number(m[1]) * 4)
    for (const m of code.matchAll(/\bduration-(\d+)\b/g)) set.ms.add(Number(m[1]))
    for (const m of code.matchAll(/(\d+(?:\.\d+)?)rem\b/g)) set.px.add(Number(m[1]) * 16)
  }
  carried.set(file, set)
  return set
}

/* A cited file: a path as written, or a basename found once under src/ or app/. */
const codeFiles = [
  ...["src", "app"].flatMap(root => [...walk(root, /\.(tsx?|css|mjs)$/)]),
  ...readdirSync("scripts").filter(f => f.endsWith(".mjs")).map(f => join("scripts", f)),
]
function resolveFile(ref) {
  if (existsSync(ref) && statSync(ref).isFile()) return ref
  const hits = codeFiles.filter(f => basename(f) === ref)
  return hits.length === 1 ? hits[0] : null
}

/* A Tailwind class as a citation: `h-10` is 40px, `size-4` 16px, `min-w-[280px]`
   280px, `duration-300` 300ms, `text-small` whatever `--text-small` is,
   `max-w-xl` whatever Tailwind's `--container-xl` is. Variants and container
   names (`sm:`, `@max-[…]/row:`, `[&_svg]:`) are stripped first. Returns the
   values the class means, or null when it is not a class that carries one. */
function classValues(cls, unit) {
  const out = new Set()
  let m
  // `sm:` on its own is the breakpoint it names.
  if ((m = cls.match(/^(sm|md|lg|xl|2xl):?$/)) && registry.has(`--breakpoint-${m[1]}`)) return registry.get(`--breakpoint-${m[1]}`).px
  const bare = cls.replace(/^(?:[^:\s]+:)+/, "").replace(/\/[\w-]+$/, "")
  if ((m = bare.match(/-\[(\d+(?:\.\d+)?)px\]$/))) out.add(Number(m[1]))
  if ((m = bare.match(/_(\d+)ms\b/))) out.add(Number(m[1]))
  if ((m = bare.match(/^duration-(\d+)$/))) out.add(Number(m[1]))
  if ((m = bare.match(/^text-([\w-]+)$/)) && registry.has(`--text-${m[1]}`)) for (const v of registry.get(`--text-${m[1]}`).px) out.add(v)
  if ((m = bare.match(/^rounded(?:-[trbl]{1,2})?-([\w-]+)$/)) && registry.has(`--radius-${m[1]}`)) for (const v of registry.get(`--radius-${m[1]}`).px) out.add(v)
  for (const r of bare.matchAll(new RegExp(RUNG.source, "g"))) out.add(Number(r[1]) * 4)
  if ((m = bare.match(/^(?:ring|outline|border(?:-[trblxy])?|stroke)-(\d+)$/))) out.add(Number(m[1]))
  if ((m = bare.match(/^(?:max-w|min-w|w)-(\d?[a-z]{2,3})$/))) {
    if (!tailwind.size) return "trusted"
    if (tailwind.has(`--container-${m[1]}`)) out.add(tailwind.get(`--container-${m[1]}`))
  }
  return out.size ? out : null
}

/* `552px (= 1480 × 400/1072)` — the derivation written where the number is.
   Evaluated, and compared to within half a pixel, so a rounded result is
   fine and a wrong one is not. The operands are numbers in prose like any
   other and are checked by the same rules. */
function arithmetic(expr) {
  const js = expr.replace(/[×·]/g, "*").replace(/[−–]/g, "-").replace(/\s+/g, "")
  if (!/^[\d+\-*/().]+$/.test(js)) return NaN
  try { return Function(`"use strict"; return (${js})`)() } catch { return NaN }
}

/* ── scanning the docs ──────────────────────────────────────────────────── */

const NUMBER = /(?<![\w.\-])(\d+(?:\.\d+)?)\s?(ms|px)\b|\bLc\s?(\d+)\b|(?<![\w.:\-–#/×])(\d{3,4})(?![\w.%:/\-–×]|\s?(?:px|ms|%|dp|s\b))/g
const CITATION = /^\*{0,2}\s?\(((?:`[^`]+`(?:,\s*)?)+)\)/
const DERIVATION = /^\*{0,2}\s?\(=\s*([^()]*(?:\([^()]*\)[^()]*)*)\)/
const IDENT = /^(?:--[\w-]+|[\w./@\[\]:&'*=()-]+)$/

const findings = []   // { file, line, text, kind, detail }
const seen = new Map() // `${file}\t${label}` → count, for the baseline
let counted = 0

for (const file of DOCS) {
  const doc = readFileSync(file, "utf8")
  const own = sourceOf(doc) ? carries(sourceOf(doc)) : null
  const lines = doc.split("\n")
  let fence = false, generated = false, comment = false
  lines.forEach((raw, i) => {
    if (raw.includes("BEGIN GENERATED")) generated = true
    if (raw.includes("END GENERATED")) { generated = false; return }
    if (/^\s*```/.test(raw)) { fence = !fence; return }
    if (fence || generated) return
    if (comment) { if (raw.includes("-->")) comment = false; return }
    if (/^\s*<!--/.test(raw) && !raw.includes("-->")) { comment = true; return }
    // Inline code is quoted, not stated — mask it, keeping the columns.
    const masked = raw.replace(/`[^`]*`/g, s => " ".repeat(s.length))

    for (const m of masked.matchAll(NUMBER)) {
      let value, unit, label
      if (m[1] != null) { value = Number(m[1]); unit = m[2]; label = `${m[1]}${unit}` }
      else if (m[3] != null) { value = Number(m[3]); unit = "Lc"; label = `Lc ${m[3]}` }
      else { value = Number(m[4]); unit = "px"; label = m[4] }
      const bare = m[4] != null
      if (value === 0) continue
      if (bare && (value < 300 || value > 2000)) continue
      counted++

      const after = raw.slice(m.index + m[0].length)
      const fail = (kind, detail) => findings.push({ file, line: i + 1, label, kind, detail, text: raw.trim() })
      const u = unit === "Lc" ? "px" : unit

      const derivation = DERIVATION.exec(after)
      if (derivation) {
        const result = arithmetic(derivation[1])
        if (Number.isNaN(result)) fail("UNKNOWN", `cannot evaluate "(= ${derivation[1]})"`)
        else if (Math.abs(result - value) > 0.5) fail("DRIFT", `(= ${derivation[1].trim()}) is ${Math.round(result * 100) / 100}, not ${value}`)
        continue
      }

      const cite = CITATION.exec(after)
      const ids = cite ? [...cite[1].matchAll(/`([^`]+)`/g)].map(x => x[1]) : []
      if (ids.length && ids.every(id => IDENT.test(id) && !id.endsWith(".md"))) {
        for (const id of ids) {
          if (registry.has(id)) {
            const s = registry.get(id)
            if (!s[u].has(value)) fail("DRIFT", `\`${id}\` is ${s[u].size ? listed(s, u) : "no " + u + " value"} in ${s.file}`)
            continue
          }
          const f = resolveFile(id)
          if (f) { if (!carries(f)[u].has(value)) fail("STALE", `${f} no longer carries ${label}`); continue }
          const cls = classValues(id, u)
          if (cls === "trusted") continue
          if (cls) { if (!cls.has(value)) fail("DRIFT", `\`${id}\` means ${[...cls].join(" / ")}${u}, not ${label}`); continue }
          fail("UNKNOWN", `\`${id}\` is neither a registry name, a file under src/ or app/, nor a class that carries a size (run --registry)`)
        }
        continue
      }

      if (unit !== "Lc" && KNOWN[unit].has(value)) continue
      const rangeEnd = /[–-]$/.test(masked.slice(0, m.index))
      if (unit === "px" && (bare || rangeEnd) && KNOWN.px.has(value + 1)) continue // "260–299px", "up to 1068": one below a step
      if (bare) continue                                 // a line number, a node id, a count
      if (own && own[u].has(value)) continue

      // Nearest registry values, so the fix is a lookup.
      const near = [...KNOWN[unit] ?? []]
        .sort((a, b) => Math.abs(a[0] - value) - Math.abs(b[0] - value))
        .slice(0, 3)
        .map(([v, names]) => `${v}${unit} (${names.slice(0, 2).map(n => `\`${n}\``).join(", ")})`)
      fail("UNSOURCED", near.length ? `nearest: ${near.join(" · ")}` : "no source of that unit")
    }
  })
}

/* ── the baseline, exactly ──────────────────────────────────────────────── */

const recorded = existsSync(BASELINE_FILE) ? JSON.parse(readFileSync(BASELINE_FILE, "utf8")) : {}
const open = []
const stale = []
const found = {}
for (const f of findings) {
  found[f.file] ??= {}
  found[f.file][f.label] = (found[f.file][f.label] ?? 0) + 1
}
for (const f of findings) {
  const accepted = recorded[f.file]?.[f.label] ?? 0
  if (f.kind === "UNSOURCED" && found[f.file][f.label] <= accepted) continue
  open.push(f)
}
for (const [file, labels] of Object.entries(recorded))
  for (const [label, n] of Object.entries(labels))
    if ((found[file]?.[label] ?? 0) < n) stale.push({ file, label, recorded: n, now: found[file]?.[label] ?? 0 })

if (ACCEPT) {
  /* For the day the gate is introduced, after everything that CAN cite a
     source does: what is left is history, and this writes it down. Read the
     result before committing it — every entry should be a measurement, a
     tried value, a device's size or another system's default. */
  const next = {}
  for (const f of findings) if (f.kind === "UNSOURCED") (next[f.file] ??= {})[f.label] = found[f.file][f.label]
  writeFileSync(BASELINE_FILE, JSON.stringify(next, null, 2) + "\n")
  console.log(`doc-numbers: baseline recorded → ${BASELINE_FILE}`)
  process.exit(0)
}

if (PRUNE) {
  const next = {}
  for (const [file, labels] of Object.entries(recorded))
    for (const [label, n] of Object.entries(labels)) {
      const now = Math.min(n, found[file]?.[label] ?? 0)
      if (now) (next[file] ??= {})[label] = now
    }
  writeFileSync(BASELINE_FILE, JSON.stringify(next, null, 2) + "\n")
  console.log(`doc-numbers: baseline pruned → ${BASELINE_FILE}`)
}

/* ── report ─────────────────────────────────────────────────────────────── */

const baselined = Object.values(recorded).reduce((a, l) => a + Object.values(l).reduce((x, y) => x + y, 0), 0)

if (open.length) {
  console.log(`doc-numbers: ${open.length} number${open.length === 1 ? "" : "s"} in prose with no source behind ${open.length === 1 ? "it" : "them"}\n`)
  let last = ""
  for (const f of open) {
    if (f.file !== last) { console.log(`  ${f.file}`); last = f.file }
    console.log(`    :${String(f.line).padEnd(4)} ${f.label.padEnd(8)} ${f.kind.padEnd(9)} ${f.detail}`)
    todo("doc-numbers", `${f.file}:${f.line}`, `${f.label} ${f.kind} — ${f.detail}`,
      f.kind === "DRIFT" ? "The cited source has moved: correct the number in the prose." : "Use the source's current value, cite the source, or write the derivation in place.")
  }
  console.log(`
A number in prose is the current value of a source, is written in the page's
own \`source:\` file, or cites one: \`48px (\\\`CONTROL_SIZE.lg\\\`)\`,
\`28px (\\\`sheet.tsx\\\`)\`. DRIFT means the cited source has moved — fix the
prose, not the citation. A measurement or a tried value is history and goes
in ${BASELINE_FILE}. See DOCUMENTATION.md › Numbers.`)
}
if (stale.length) {
  console.log(`\ndoc-numbers: ${stale.length} baseline entr${stale.length === 1 ? "y is" : "ies are"} out of date — the number is gone, the entry is not\n`)
  for (const s of stale) {
    console.log(`  ${s.file}  ${s.label}: recorded ${s.recorded}, found ${s.now}`)
    todo("doc-numbers", BASELINE_FILE, `entry for ${s.file} ${s.label} is out of date: recorded ${s.recorded}, found ${s.now}`, "Run `node scripts/doc-numbers.mjs --prune-baseline`.")
  }
  console.log(`\n  Run \`node scripts/doc-numbers.mjs --prune-baseline\`.`)
}
if (!open.length && !stale.length) {
  console.log(
    `doc-numbers: ${counted} numbers in prose, every one the current value of a source, in its own page's source, or cited.\n` +
    `             ${registry.size} sources read; ${baselined} measurements kept as history in ${BASELINE_FILE}.`,
  )
}
process.exit(open.length || stale.length ? 1 : 0)

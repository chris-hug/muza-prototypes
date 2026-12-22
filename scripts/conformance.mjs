#!/usr/bin/env node
/*
 * conformance — does the CODE obey the contract the docs state?
 *
 * The other three checks all point the same way: `doc-sweep` asks whether the
 * docs mention what the code does, `sync-docs` asks whether two documents
 * agree, `doc-rules` asks whether a page's rules reached the system file. Not
 * one of them asks the question that matters most — **is the app actually
 * built the way the contract says.**
 *
 * A rule that nothing enforces is a wish. These are the contract lines that
 * can be checked against source text; each one names the line it enforces.
 *
 * What this cannot check: anything that only exists once the app runs — that a
 * target really measures 44px, that a sheet's corner really renders at 28, that
 * the backdrop really tracks the drag. Those need a browser at 375px, which is
 * still a person's job.
 *
 *   node scripts/conformance.mjs
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { relative } from "node:path"
import { walk, todo } from "./lib-check.mjs"

const ROOTS = ["src", "app"]

/* Visual utilities on a named component's className, with or without a
   variant prefix (sm:, hover:, data-…:). Layout — width, margin, placement,
   visibility — is not in the list and passes. */
const LOOK = /(?:^|\s)(?:[\w-]+(?:\[[^\]]*\])?:)*(?:-?translate-[xy]-|gap-|size-|h-(?!full\b)|px-|py-|pt-|pb-|pl-|pr-|p-|rounded|font-(?:normal|medium|semibold|bold)|leading-|tracking-|text-(?:2xsmall|xsmall|small|base|large|xlarge|2xlarge|foreground|muted-foreground|primary|destructive|background)|bg-|border-(?!0\b)|border\b|shadow|ring-)/
function restyled(code, names) {
  const hits = []
  for (const m of code.matchAll(new RegExp(`<(${names})\\b([^>]*?)>`, "gs"))) {
    const cm = m[2].match(/className=(?:"([^"]*)"|\{cn\(([\s\S]*?)\)\})/)
    const cls = cm?.[1] ?? (cm?.[2] ?? "").match(/"([^"]*)"/g)?.join(" ") ?? ""
    const bad = cls.split(/\s+/).filter(c => LOOK.test(" " + c.replace(/"/g, "")))
    if (bad.length) hits.push(`<${m[1]} ${bad.join(" ")}>`)
  }
  return hits
}

const RULES = [
  {
    id: "token/no-hex",
    contract: "[token] Never a hardcoded hex — colors.md",
    why: "A literal cannot follow the pointer when dark mode reassigns it, and it is invisible to the theme editor.",
    test: /(?:bg|text|border|fill|stroke|ring|shadow)-\[#[0-9a-fA-F]{3,8}\]/g,
  },
  {
    id: "token/no-tailwind-grey",
    contract: "[token] Never gray-*, slate-*, zinc-*, stone-* — colors.md",
    why: "Muza's neutral is warm and olive-tinted; Tailwind's are cool. One borrowed class reads as a different product.",
    test: /\b(?:bg|text|border|ring|fill|divide)-(?:gray|slate|zinc|stone)-\d{2,3}\b/g,
  },
  {
    id: "token/no-tailwind-status",
    contract: "[token] Status colour only through destructive / warning / success — colors.md",
    why: "A raw green or amber is a second, unnamed status colour: it skips dark mode's re-pointing and says 'good' or 'careful' in a shade the system never chose.",
    test: /\b(?:bg|text|border|ring|fill|stroke)-(?:green|emerald|lime|yellow|amber)-\d{2,3}\b/g,
  },
  {
    id: "type/no-primitives",
    contract: "[type] Name the semantic alias, never the primitive — typography.md",
    why: "The alias is where a decision lives; a primitive at a call site opts out of every later change to the scale.",
    test: /\btext-(?:xs|sm|lg|xl|2xl|3xl|4xl|5xl)\b/g,
    // The design-system page renders the scale itself, so it must name the
    // primitives it is documenting. Same for the example files it renders.
    skip: p => p.includes("ds-examples") || p.endsWith("routes/home.tsx") ||
               p.includes("components/ds/"),
  },
  {
    /* Static shape of a WCAG 2.4.7 failure. It exists because the mobile
       header's Search button had `outline-none` and nothing to replace it —
       18px of paint, no ring, and nobody noticed until a keyboard walked the
       page. `focus-ring` is the utility; `link-underline` counts too, because
       for a text button the underline IS the indicator. */
    id: "a11y/focus-indicator",
    contract: "A control that removes the outline must replace it — WCAG 2.4.7",
    why: "`outline-none` with no focus treatment leaves a keyboard user with no way to see where they are.",
    scan(code) {
      const hits = []
      for (const m of code.matchAll(/<(button|input|a)\b[^>]*?>/gs)) {
        const cm = m[0].match(/className=(?:"([^"]*)"|\{cn\(([^)]*?)\)\})/s)
        const cls = (cm?.[1] ?? cm?.[2] ?? "")
        if (cls.includes("outline-none") && !/focus-ring|focus-visible:|link-underline|focus:/.test(cls)) {
          hits.push(`<${m[1]} outline-none>`)
        }
      }
      return hits
    },
  },
  {
    id: "sheet/svh-not-dvh",
    contract: "[sheet] Cap sheet heights with svh, never vh or dvh — keyboard.md",
    why: "On iOS dvh reports the height with the browser chrome collapsed, so the top of the surface sits above the visible area while the URL bar is expanded.",
    test: /\b(?:h|min-h|max-h)-(?:\[?\d*\.?\d*)?dvh\b/g,
  },
  /* These two enforce rules the SYSTEM FILE owns outright — the strict touch
     rules have no component page behind them, so nothing generates them and
     nothing was watching them either. Hand-written contract deserves the same
     enforcement as projected contract. */
  {
    id: "touch/snap-mandatory",
    contract: "Rails snap `mandatory`, not `proximity` — DESIGN_SYSTEM.md § Touch",
    why: "`proximity` only snaps when the rail happens to stop near an edge, so a hard swipe leaves a card sliced down the middle.",
    test: /\bsnap-proximity\b/g,
  },
  {
    id: "touch/pan-both-axes",
    contract: "`touch-action: pan-x` does not mean vertical falls through — DESIGN_SYSTEM.md § Touch",
    why: "pan-x forbids vertical panning for every touch starting on the element, so a finger on a rail cannot scroll the page at all. List both axes and let the browser pick.",
    test: /\btouch-pan-x\b(?![^"'`]*\btouch-pan-y\b)/g,
  },
  {
    id: "sheet/corner-not-at-call-site",
    contract: "[sheet] A bottom sheet's corner is owned by SIDE_CLASSES.bottom — drawer.md",
    why: "Five call sites wrote it once already, which is how one ends up at the old value after a refactor.",
    test: /rounded-t-\[28px\]/g,
    skip: p => p.endsWith("ui/sheet.tsx") || p.endsWith("ui/dialog.tsx") ||
               p.endsWith("ui/alert-dialog.tsx") || p.endsWith("ui/dropdown-menu.tsx") ||
               p.endsWith("ui/detail-more-button.tsx"),
  },
  /* The two below exist because DS elements kept being REBUILT at the call
     site — Nov 2026, Shop: an inverse count pill with a hand-made 1px nudge
     inside a tab, `gap-2` / `size-4` laid over TabsTrigger, a warning box
     drawn with `bg-warning-surface` instead of an Alert. Every one looked
     wrong, and no check said so, because every check here looked at tokens,
     not at whether the component was used as the system ships it.

     A DS component at a call site gets LAYOUT only: where it sits and how
     wide it is (w-*, min-w-*, max-w-*, flex-1, shrink-0, self-*, m*-*,
     hidden / sm:block, grid placement, absolute placement) and state
     (a hover-revealed `opacity-0`). Its LOOK — fill,
     ink, stroke, corner, height, padding, gap, type, an optical nudge — is
     the component's. Something the component cannot do is a variant on the
     component, documented on its page, not a patch here. */
  {
    id: "ds/no-restyle",
    contract: "Use a DS component as it ships; call sites pass layout, never look — DESIGN_SYSTEM.md § Using the system",
    why: "A visual class on a DS component is a local fork of it: it drifts from the system the day the component changes, and it is how a 'Badge' ends up looking like nothing in the library.",
    scan: code => restyled(code, "Badge|Button|TabsTrigger|TabsList|SelectTrigger|Chip|Alert|Input|Textarea|ComboboxTrigger|FilterButton"),
    skip: p => !p.startsWith("src/components/app/"),
  },
  /* The same rule for the Dialog's parts, as its own id because the debt is
     its own: the Create-listing dialog re-padded the content (`p-8 gap-0
     shadow-none`), re-set the title's type and pulled the footer out with its
     own negative margins — a second dialog design in one call site, found
     only because staging had drifted a third way. Width (`sm:max-w-*`) is
     layout and is allowed; padding, gap, type and shadow are the Dialog's. */
  {
    id: "ds/no-restyle-dialog",
    contract: "A Dialog's padding, gap, type and footer are the Dialog's; a call site sets its width — DESIGN_SYSTEM.md § Using the system",
    why: "Every dialog that re-pads itself is a dialog that no longer matches the next one, and its full-bleed footer breaks the day the gutter changes.",
    baselineNote: "Predates the rule: a Dialog part restyled at the call site. Use the part as it ships, or move what is missing (a wider gutter, a larger title) into dialog.tsx as a prop.",
    scan: code => restyled(code, "DialogContent|DialogHeader|DialogTitle|DialogDescription|DialogFooter"),
    skip: p => !p.startsWith("src/components/app/"),
  },
  /* The other half of "use the system": not a DS component restyled, but a
     DS component DRAWN AGAIN on a raw element — which `ds/no-restyle` cannot
     see, because there is no component there to look at. The signature is
     the pill: `rounded-full`, a fill or a stroke, and its own height or
     padding. On a span or div with text that is a Badge or a Chip; on a
     `<button>` it is a Button or an icon Button. (Not every raw `<button>`:
     a list row or a card is legitimately its own control — 85 of them in
     the app — so this looks for the shape, not the tag.) */
  {
    id: "ds/no-lookalike",
    contract: "A pill is a Badge, a Chip or a Button, never a raw element dressed as one — DESIGN_SYSTEM.md § Using the system",
    why: "A hand-drawn pill has its own height, padding and optical centring, none of them the system's — it is how three count badges once sat 0.78px low, each in its own way.",
    baselineNote: "Predates the rule: a pill drawn on a raw element. Each is a Badge / Chip / Button in disguise, or a bespoke control that must say why on its component page.",
    scan(code) {
      const hits = []
      for (const m of code.matchAll(/<(span|div|button)\b[^>]*?className=(?:"([^"]*)"|\{cn\(([\s\S]*?)\)\})/g)) {
        const cls = (m[2] ?? m[3] ?? "").replace(/\/\/.*$/gm, "")
        if (!/\brounded-full\b/.test(cls)) continue
        const sized = /(?:^|[\s"])(?:h-(?:\[|\d)|px-|min-w-|size-)/.test(cls)
        const pill = m[1] === "button"
          ? /(?:^|[\s"])(?:bg-(?!transparent)|border\b)/.test(cls) && sized
          : /(?:^|[\s"])bg-(?:foreground|primary|accent|secondary|destructive|muted)\b/.test(cls) && sized && /(?:^|[\s"])text-/.test(cls)
        if (pill) hits.push(`<${m[1]} ${cls.match(/[\w-]*(?:rounded-full|bg-[\w/-]+|(?:h|size|px)-[\w.[\]-]+)/g)?.slice(0, 4).join(" ")}>`)
      }
      return hits
    },
    skip: p => !p.startsWith("src/components/app/"),
  },
  /* Everywhere, components included: the weight is the app's, not theirs. */
  {
    id: "ds/icon-stroke",
    contract: "One stroke weight for every icon, set once in app/root.tsx — DESIGN_SYSTEM.md § Icons",
    why: "Set per icon, whichever one is forgotten falls back to Lucide's 2 and reads bolder than its neighbours.",
    scan(code) {
      const names = [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*"lucide-react"/g)]
        .flatMap(m => m[1].split(",").map(n => n.trim().split(" as ").at(-1).trim())).filter(Boolean)
      // `Icon` is what a component from a list is called (`const Icon = tab.icon`).
      const hits = [...code.matchAll(new RegExp(`<(${[...names, "Icon"].join("|")})\\b[^>]*?\\bstrokeWidth=\\{[^}]*\\}`, "gs"))]
        .map(m => `<${m[1]} ${m[0].match(/strokeWidth=\{[^}]*\}/)[0]}>`)
      return [...hits, ...(code.match(/\bstroke-(?:\[[\d.]|\d)[\w.\]]*/g) ?? [])]
    },
    skip: p => p === "app/root.tsx",
  },
  {
    id: "ds/no-hand-surface",
    contract: "A status surface is an Alert or a Badge, never a box painted with the surface token — alert.md",
    why: "`bg-warning-surface` on a div is an Alert drawn by hand: its own padding, corner and icon slot, none of them the system's.",
    test: /\bbg-(?:warning|success|destructive)-surface\b/g,
    skip: p => !p.startsWith("src/components/app/"),
  },
]

/* Accepted violations, each with the reason it is accepted and what would
   settle it. A baseline is a to-do list; an entry without a plan is an
   exemption pretending to be one. */
const BASELINE = {
  "src/components/app/artist-profile-view.tsx": {
    rule: "a11y/focus-indicator",
    note: "False positive, kept visible rather than silenced by a cleverer regex: the button carries " +
          "`outline-none` and its child <span> carries `link-underline`, which IS the focus indicator " +
          "for a text button. Static analysis cannot see a ring that lives on a child.",
  },
  "src/components/app/manage-v2.tsx": {
    rule: "token/no-hex",
    note: "Visa's own navy (#1a1f71) and card blue (#005eb8). A third party's brand colour is " +
          "not a design decision this system gets to make, so it cannot become a semantic token — " +
          "it must not follow the theme, which is the whole point of the rule it breaks.",
  },
  "src/components/app/manage-view.tsx": {
    rule: "token/no-hex",
    note: "Same Visa colours as manage-v2.tsx — and the same two files carry the same logo twice, " +
          "which is its own finding.",
  },
  "src/components/ui/order-status-badge.tsx": {
    rule: "token/no-tailwind-status",
    note: "`shipped` is amber, `new` blue, `cancelled` red — Tailwind tints with hand-written dark: variants. " +
          "Shipped is in transit, not a warning, so it must not take the warning tokens. Needs order-state " +
          "colours decided as their own set (or a neutral badge), not a rename.",
  },
  "src/components/ui/badge.tsx": {
    rule: "token/no-hex",
    note: "10 hex values across two variants. `new` moved to the success tokens " +
          "(--success-surface / --success-ink, Nov 2026). Left: `updated` (Honey, a DS-section flag — an " +
          "update is not a warning, so it must not borrow the warning tokens) and `success` (#00D5A3 fill, " +
          "no call site; misnamed now that `success` is a status token). Needs a DS-chrome decision, not a rename.",
  },
}

/* Restyled DS components that predate `ds/no-restyle` (Nov 2026). Each note
   says what settles it; the list shrinks, it does not grow. */
const DS_BASELINE = {
  "src/components/app/artist-hero.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. 48px pill CTA built from h-12 px-6: Button size=\"lg\" is the 48px step." }],
  "src/components/app/artist-profile-view.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Artist header tabs re-sized to 36px with zero padding: decide a Tabs size for a hero strip, or use `line` as it ships." }],
  "src/components/app/login-dialog.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. px-4 on a Button: use the size whose padding fits, or argue a size." }],
  "src/components/app/manage-v2.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Inline text actions built from Button with px-0 / text colour: that is `variant=\"link\"` (and a destructive link if one is needed)." }],
  "src/components/app/manage-view.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Same inline text actions as manage-v2.tsx." }],
  "src/components/app/media-list-table.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Quiet ghost Button with muted ink: needs a quiet-ghost decision, not a call-site colour." }],
  "src/components/app/orders-view.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Row Cancel is a ghost Button tinted muted / destructive on hover: needs a quiet destructive ghost variant, decided on button.md." }],
  "src/components/app/purchases-view.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. font-normal on a Button: labels are medium; drop it." }],
  "src/components/app/report-view.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Segment TabsList with its own gap and a border: use `default` as it ships, or add the bordered segment as a variant." }],
  "src/components/app/settings-view.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Line tabs with hand padding (px-4 pb-3 text-small): the strip as Shop used it before it moved to pills; use `line` as it ships." }],
  "src/components/app/studio-music.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. Three Buttons re-sized or re-inked by hand (h-7, muted ghost, font-normal): map each to a size step or a variant. (The 56px Upload button went when it became a SplitButton.) The search Input fills in while a query is active: Orders and Shop do the same behind an arrow handler the scan stops at, so settle all three as one state on Input." }],
  "src/components/app/subscription-dialogs.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. font-normal on a Button: drop it." }],
  "src/components/app/transfer-view.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. pl-8 on Input for a currency prefix: Input needs a leading-adornment slot like the icon one." }],
  "src/components/app/upload-music-dialog.tsx": [{ rule: "ds/no-restyle", note: "Predates the rule. A Badge painted bg-red-50, Buttons with hand padding, a muted ghost: four separate fixes." }, { rule: "ds/no-hand-surface", note: "Match-result pill painted with bg-warning-surface: a Badge variant, not a box." }],
}


/* WHICH hits are accepted, exactly — scripts/conformance-baseline.json:
   file → rule → { hit: count }.

   The notes above say why a file is on the list. Until Nov 2026 that was all
   the baseline knew — "this file, this rule" — so a NEW violation in a file
   already listed passed in silence: fourteen files could be restyled further
   and nothing would say so. Now a hit counts as accepted only if it is in the
   JSON, that many times. One more, or a different one, is a finding. And a
   recorded hit that is gone makes the check fail too, until it is pruned —
   the list is not allowed to describe debt that no longer exists.

     --prune-baseline    drop / lower what is no longer found. Never adds.
     --accept-baseline   record the current hits of every NOTED file+rule.
                         For the day a rule is introduced; needs a note first. */
const BASELINE_FILE = "scripts/conformance-baseline.json"
const recorded = existsSync(BASELINE_FILE) ? JSON.parse(readFileSync(BASELINE_FILE, "utf8")) : {}
const PRUNE = process.argv.includes("--prune-baseline")
const ACCEPT = process.argv.includes("--accept-baseline")

const noteFor = (rel, rule) =>
  [].concat(BASELINE[rel] ?? [], DS_BASELINE[rel] ?? []).find(e => e.rule === rule.id)?.note
  // A rule may carry ONE note for all of its debt, when the debt is the same
  // thing in every file (see `ds/raw-button`). Still exact: only what the
  // JSON records is accepted.
  ?? (rule.baselineNote && recorded[rel]?.[rule.id] ? rule.baselineNote : undefined)

const findings = []
const baselined = []
const stale = []
const next = {}
const seen = new Set()

for (const root of ROOTS) {
  for (const file of walk(root, /\.tsx?$/)) {
    const rel = relative(".", file)
    const src = readFileSync(file, "utf8")
    // Comments explain the rules, and quoting a violation is not committing one.
    const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")

    for (const rule of RULES) {
      if (rule.skip?.(rel)) continue
      const hits = rule.scan ? rule.scan(code) : [...code.matchAll(rule.test)].map(m => m[0])
      if (!hits.length) continue
      const counts = {}
      for (const h of hits) counts[h] = (counts[h] ?? 0) + 1

      const note = noteFor(rel, rule) ?? (ACCEPT && rule.baselineNote)
      if (!note) { findings.push({ rel, rule, hits: Object.keys(counts) }); continue }

      seen.add(`${rel}\n${rule.id}`)
      const was = ACCEPT ? counts : (recorded[rel]?.[rule.id] ?? {})
      const fresh = Object.keys(counts).filter(h => counts[h] > (was[h] ?? 0))
      const gone = Object.keys(was).filter(h => (counts[h] ?? 0) < was[h])
      if (fresh.length) findings.push({ rel, rule, hits: fresh, inBaselined: true })
      if (gone.length && !PRUNE) stale.push({ rel, rule, hits: gone })
      baselined.push({ rel, rule, note })
      // What the file holds now, capped at what was accepted: prune lowers,
      // accept records, neither lets a new hit in through the other.
      const keep = {}
      for (const h of Object.keys(counts)) {
        const n = Math.min(counts[h], was[h] ?? 0)
        if (n > 0) keep[h] = n
      }
      if (Object.keys(keep).length) (next[rel] ??= {})[rule.id] = keep
    }
  }
}

// Recorded debt for a file+rule that has no hits at all any more.
for (const [rel, rules] of Object.entries(recorded)) {
  for (const id of Object.keys(rules)) {
    if (!seen.has(`${rel}\n${id}`) && !PRUNE) stale.push({ rel, rule: { id }, hits: Object.keys(rules[id]) })
  }
}

if (PRUNE || ACCEPT) {
  const sorted = Object.fromEntries(Object.keys(next).sort().map(k => [k, next[k]]))
  writeFileSync(BASELINE_FILE, JSON.stringify(sorted, null, 2) + "\n")
  console.log(`conformance: baseline ${ACCEPT ? "recorded" : "pruned"} → ${BASELINE_FILE}`)
}

if (findings.length) {
  console.log(`conformance: ${findings.length} violation${findings.length === 1 ? "" : "s"} of the documented contract\n`)
  for (const { rel, rule, hits, inBaselined } of findings) {
    console.log(`  ${rel}`)
    console.log(`    ${rule.id} — ${rule.contract}`)
    console.log(`    ${rule.why}`)
    todo("conformance", rel, `${rule.id} — ${rule.contract} Found: ${hits.slice(0, 6).join("  ")}${hits.length > 6 ? ` … +${hits.length - 6}` : ""}`,
      inBaselined ? "New in a baselined file: use the system's component or token; the baseline covers only what was there." : "Use the system's component or token instead.")
    if (inBaselined) console.log(`    NEW in a file that is on the baseline — the baseline covers what was there, not what is added.`)
    console.log(`    found: ${hits.slice(0, 6).join("  ")}${hits.length > 6 ? ` … +${hits.length - 6}` : ""}\n`)
  }
} else if (!stale.length) {
  console.log("conformance: the code obeys every contract line this can check.")
}

if (stale.length) {
  console.log(`conformance: ${stale.length} baseline entr${stale.length === 1 ? "y is" : "ies are"} out of date — the violation is gone, the entry is not\n`)
  for (const { rel, rule, hits } of stale) {
    console.log(`  ${rel} [${rule.id}]  no longer found: ${hits.slice(0, 4).join("  ")}`)
    todo("conformance", "scripts/conformance-baseline.json", `entry for ${rel} [${rule.id}] is out of date: the violation is gone`, "Run `node scripts/conformance.mjs --prune-baseline`.")
  }
  console.log(`\n  Run \`node scripts/conformance.mjs --prune-baseline\`, and delete the file's note if nothing is left.\n`)
}

if (baselined.length) {
  const byNote = new Map()
  for (const { rel, rule, note } of baselined) {
    const k = `${rule.id}\n${note}`
    byNote.set(k, [...(byNote.get(k) ?? []), rel])
  }
  console.log(`Baselined (${baselined.length}):`)
  for (const [k, files] of byNote) {
    const [id, note] = k.split("\n")
    console.log(files.length === 1
      ? `  ${files[0]} [${id}] — ${note}`
      : `  ${files.length} files [${id}] — ${note}`)
  }
}

console.log(
  "\nNot checked here: anything that only exists at runtime — a target that really\n" +
  "measures 44px, a corner that really renders at 28, a backdrop that really tracks\n" +
  "the drag. `npm run check:visual` measures a few of those in a browser.",
)

process.exit(findings.length || stale.length ? 1 : 0)

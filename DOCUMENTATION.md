# How documentation works here

Start here if you are about to write, move or delete anything in `docs/`,
`DESIGN_SYSTEM.md`, or a code comment that explains a decision.

This file is the **meta** one: what the pieces are, which of them is generated,
what is checked and what is not. The step-by-step procedure for documenting a
component is [`COMPONENT_DOC_PASS.md`](COMPONENT_DOC_PASS.md); this is the
arrangement that procedure operates inside.

---

## The four ways a doc goes wrong

They are genuinely different problems, which is why there is more than one
mechanism. Every one of these has happened in this repo. (Four when this was
first written; the heading stayed and the list grew — 6 and 7 are Nov 2026.)

| # | Failure | What it looks like | Why it survives an ordinary review |
|---|---|---|---|
| 1 | **Undocumented behaviour** | Cards gained a long press; the docs went on describing the version before it | Nothing in the doc is *wrong*. A reader cannot notice an absence |
| 2 | **A duplicated fact drifts** | `--kb`'s derivation written in two files; one goes two revisions stale. The mobile player stack's height estimated on one page and summed on another, ten pixels apart | Both copies pass every grep, and both read as authoritative |
| 3 | **A rule is never promoted** | A "must" written into a page and never added to the system file | The generator only knows about rules that already carry a contract line |
| 4 | **A doc is confidently wrong** | "the bar is 44px" after it became 54 | Well-formed prose about a real thing. Only a reader who knows can tell |
| 5 | **The code ignores the rule** | The contract says "never a hardcoded hex" and three files have twenty | Every document is correct and agrees with every other. Nothing was looking at the app |
| 6 | **A component is rebuilt beside itself** | A count pill drawn on a `span` with its own 1px nudge; `gap-2` laid over `TabsTrigger`; a warning box painted with the surface token | Every token is legal and every doc is true. The component was simply not used — and everything measured into it was left behind |
| 7 | **It is wrong only once it is drawn** | The Select's chevron 1px low and 9px from the edge for months; a hover that painted a lighter fill over a darker one; a count the colour of the pill under it | Code and doc agree on the value. The value is wrong, or right and in the wrong place, and only pixels show it |

---

## The pieces

| Piece | Holds | Written by |
|---|---|---|
| `DESIGN_SYSTEM.md` | The system contract — tokens, colour, type, width, touch, sheets, menus. What another component must **obey** | Hand, **plus 7 generated blocks** |
| `docs/components/<id>.md` | One page per subject. The long account: what it is, how it behaves, why each rule exists, open questions | Hand |
| `COMPONENT_DOC_PASS.md` | The procedure: gather · reconcile · consolidate · sync · present, both grep lists, the eight touch questions | Hand |
| Code comments | Published through the `</>` panel on the design-system page, so a stale comment is a stale doc | Hand |
| `CHANGELOG.md` | What changed and when | Hand |

A page is inlined into the app at build time (`src/lib/component-docs.ts`), so
the ⓘ modal renders the same bytes you read on disk. There is no second copy
of a component's prose anywhere.

---

## Is `DESIGN_SYSTEM.md` the contract?

Partly. It holds **three different kinds of content**, and knowing which one
you are editing is the difference between a change that sticks and a change
that gets overwritten.

| Kind | What it is | Source of truth | Enforced by |
|---|---|---|---|
| **Projected contract** — the 7 generated blocks | Rules the component pages own, copied in | the page's `contract:` frontmatter | `sync-docs` (agreement) + `conformance` (obedience) |
| **Sourced contract** — the strict touch rules, Icons, the 44px target | Rules no component owns, so the system file IS where they live | this file | `conformance`, for the two that are testable as text |
| **Reference** — token tables, colour aliases, the radius ladder and its Figma rename spec, layout tiers | Not obligations. Lookups | this file | nothing — there is nothing to obey |

**Every `##` section says which kind it is**, in one line under its heading —
Reference · Contract, sourced here · Contract + reference — with a legend at
the top of the file. `sync-docs --check` fails on a section that has none, so
a new one cannot quietly arrive unlabelled.

So: **editing inside a generated block does nothing** (the next `sync-docs`
overwrites it, and CI fails first). Editing a strict rule is editing the
source. Editing a table is editing data.

The asymmetry worth knowing: for a long time the projected half had two checks
behind it and the hand-written half had none — the part written directly into
the system file was the part nothing watched. `conformance` now carries rules
for the strict ones that can be tested as text (`snap-proximity`,
`touch-pan-x` without `pan-y`).

---

## What is generated, and why

`DESIGN_SYSTEM.md` used to state a rule briefly and link to the page that
explained it. That is still **two prose accounts of one fact**, and it drifted
within an hour of being written.

So the brief version is now the long version's frontmatter, projected. Each
rule lives once, as a tagged `contract:` line in the page that owns it:

```yaml
contract:
  - "[touch] **A drag is never a tap, and a press must be visible.** …"
  - "[width] **Name a box container.** …"
```

`npm run sync-docs` collects them into the marked blocks in
`DESIGN_SYSTEM.md`, each with a link back. **Never edit between the markers** —
edit the owning page and re-run.

Seven blocks today — `color`, `token`, `type`, `width`, `touch`, `menu`,
`sheet` — fed by eleven owner pages. A page may feed more than one block:
`responsive.md` owns both the width gates and the pointer gate.

### Which side does a number live on?

> A **derived** value (the sheet bar's 54px (= 8 + 40 + 6), a phone's 296px (= 320 − 2 × 12) column) is
> stated where it is derived, and nowhere else.
>
> A value that **is** the rule (44px of target; `lg` for a form action)
> belongs in the system file, and the pages may cite it.

"One account per fact" was the earlier version of this and was too vague to
follow — including by the person who wrote it, an hour later.

### Numbers are checked against their sources

`npm run doc-numbers` reads the sources — the gates in `use-media-query.ts`,
the ladders in `breakpoints.ts`, the size ladder in `control-size.ts`, the
tokens, motions and touch target in `app.css`, every component's own
`@min-[…]` steps — and holds each number with a unit in prose to them. Nothing
is restated in the script: `--registry` prints what it read. A number passes
when it is one of four things:

- **the current value of a source** — `640`, `48px`, `440ms`. Right today,
  and the day the source moves every uncited copy stops matching and lights
  up at once, which is the drift, caught on the commit that caused it;
- **written in the page's own `source:` file** — a component's own numbers
  belong on its page;
- **cited**: the number, then a backticked identifier in parentheses —
  44px (`touch-target`), 640 (`PRESENTATION_FROM`), 28px (`sheet.tsx`),
  448px (`max-w-md`). A registry name is held to its value (a mismatch is
  reported as DRIFT), a file to carrying the literal, a Tailwind class to what
  it means. Cite where two sources share a value, and cite a bare gate where it
  matters — a bare number is only checked when it is a width the registry
  knows or when it is cited;
- **derived in place**: 294px (= 768 − 52 − 374 − 2 × 24). The arithmetic is
  evaluated against the number, and the operands are numbers in prose like
  any other.

A measurement, a tried value, a device's size — a number that derives from
nothing in this code — is listed in `scripts/doc-numbers-baseline.json`,
exactly (file, number, count), so it reads as history and the list can be
seen not to grow. A number that can be derived does not go there; it is
derived where it stands. `--prune-baseline` drops entries whose number is gone.

### What is deliberately NOT generated

`## Icons` is one decision about one mark. The strict touch rules
(`touch-action`, never synthesise a tap from `pointerup`, snap `mandatory`,
nothing exceeds the viewport width) have no component that owns them. Both
stay hand-written, and both say so in place.

**A subject earns a page by being a subject** — never create one to satisfy
the script.

---

## Running them

```bash
npm run check        # everything CI runs — docs, types, build, rendered pages
npm run check:docs   # just the doc gates (~1s, no dependencies needed)
npm run doc-rules    # advisory, not in `check` — run it during a doc pass
npm run check:visual -- "/?page=…"   # only the rendered page, only these pages, on the dev server; without a page, all of them
```

CI calls the same scripts rather than repeating their contents, so "what the
gates are" is defined once, in `package.json`. `check:docs` runs first and
without `npm ci`, so it reports in about a second while the other jobs are
still installing.

`check:docs` is `scripts/check-docs.mjs`: the five doc checks below, run in
cheapest-first order, **every one of them whatever the one before it said**.
It was a chain of `&&` until Dec 2026, and the first red check hid the rest —
a change that broke two showed one, and the second turned up a run later. The
checks stay separate programs, each with its own question and baseline; the
runner adds the part they lacked, one list of everything open:

- printed at the end of the run — where, what, how to fix;
- written to `CHECK_TODO.md` as checkboxes, to work through and tick;
- in CI, written to the job summary instead.

`CHECK_TODO.md` is generated and gitignored. It is rewritten on every run and
removed when nothing is open, so it is the state of the last run and never
the home of a rule. A check hands its findings to the runner through `todo()`
in `scripts/lib-check.mjs`; run on its own it prints its report as before.

## The checks

| Command | Answers | Gates | What it caught |
|---|---|---|---|
| `npm run doc-sweep` | (1) is every behaviour named — every shared utility, **every variant value and every prop**? | **CI, ~8s** | `--sheet-drag-progress` in the code and in no doc; `rounded-t-[28px]` at five call sites, which moved into the component instead |
| `npm run sync-docs -- --check` | (2) has a duplicated fact drifted — a contract line, **or a claim about where a variant is used**? | **CI** | Its own creation: `--kb` written twice, two revisions apart |
| `npm run doc-numbers` | (2) and (4) for **numbers**: is every value with a unit in prose still what its source says, or does it say where it lives? | **CI** | Its first run: the window at which the mini player slot would take the desktop bar, derived with the wrong gutter on two pages; the mobile player stack summed to one number on one page and estimated ten pixels lower on another; 119 values each written on more than one page |
| `npm run doc-rules` | (3) did a rule get promoted? | **No — advisory** | 7 candidates, 3 real (footer margins, `swipeDirection` on the root, `user-scalable=no`) |
| `npm run conformance` | **(5) does the CODE obey the contract?** | **CI** | The header Search button with `outline-none` and no ring; 4 violations on its first run: a sheet corner written at a call site, `h-dvh` on the side drawers, and two files with hardcoded card colours |
| `npm run conformance` — `ds/*` | **(6) is a DS component rebuilt or restyled?** | **CI** | Its own cause: a Badge nudged by hand in a tab, `gap-2` on `TabsTrigger`, two hand-painted warning boxes. 14 files of older restyles and 7 hand-drawn pills on its first run, all baselined with what settles each |
| `npm run check:visual` | **(7) is it right once rendered?** | **CI, ~1 min** | Reintroduced on purpose, it found all four of the day's bugs; on its first real run, the `sm` Select and DatePicker 0.97px low — a size nobody had looked at |

Failure (5) was the last to get a check, and the most embarrassing to have
missed: the first three all compare documents with documents. `conformance`
reads the source and asks whether it does what the contract says. It found four
violations the day it was written — including one in `sheet.tsx`, which the
same day's own rule had been written about.

Failure (4) has no general mechanism and cannot have one. It is the
**reconcile** step of the doc pass, and it needs somebody who knows what the
number should be. `check:visual` takes a few numbers out of that category by
measuring them — see below — but only the ones somebody thought to measure.

### Using the system — failures 6 and 7

Both arrived the same day (Nov 2026, the Shop), and they are two halves of one
thing: **the work that went into a component only counts where the component
is used, and only as far as it was measured.**

**(6)** is covered by four `conformance` rules, all scoped to
`src/components/app/`: `ds/no-restyle` (a DS component given visual classes at
a call site — layout is allowed, look is not), `ds/no-restyle-dialog` (the
same for a Dialog's parts: width is the call site's, padding, type and footer
are not), `ds/no-lookalike` (a pill drawn
on a raw `span` / `div` / `button`) and `ds/no-hand-surface` (a status box
painted with `bg-*-surface`). The rule they enforce is
`DESIGN_SYSTEM.md` § Using the system. A fifth, `ds/icon-stroke`, reads every
file: an icon's weight is set once in `app/root.tsx` and nowhere else.

**(7)** is `npm run check:visual`. It opens the app in Chrome and measures
seven invariants, each one a bug that shipped: an icon sits on the cap height
of the text beside it; the last glyph in a pill keeps a quarter of its height
from the edge; a control on the size ladder is that tall; a count differs from
what is behind it; hover never lightens; buttons of one height set their labels
at one height; and at 375px whatever fills the window starts its content on the
page gutter. The last two name no component: a rule per component is how the
Sheet stayed wrong while the Dialog's doc was right. It reads pixels for the
count and the hover, because layering is invisible to computed styles. It measures **every
page**, read out of the router, and everything those pages open from a button
with `aria-haspopup`; a surface only reachable through several presses is listed
in the script (`"/?page=Album::Buy::Add to cart"`).

It is part of `check` and of CI, on the build that was just made. Until Dec 2026
it was neither: it had to be started by hand, with pages named by hand. Every
Sheet then stood 24px in against a rule of 12 while all the gates were green,
because nobody had started it.

The lesson inside (7): the chevron's 2px was *reasoned* ("the padding moves
the text 2px") and written into four components and their docs. Reasoned and
consistent is exactly what the text checks reward. A value that is about how
something LOOKS is not known until it is measured on the rendered page — and
it lives once, in `lib/control-size`, not once per component.

### The baseline is exact

`conformance` accepts old violations from a list — and the list is
`scripts/conformance-baseline.json`: file → rule → the exact hits, with
counts. The notes in the script say why a file is there; the JSON says what
is accepted. A new hit in a listed file fails; so does a listed hit that is
gone, until `--prune-baseline` removes it. It used to know only "this file,
this rule", which meant a file on the list could collect new violations
unseen.

### Where a variant is used is generated

A page can carry `<!-- BEGIN GENERATED: usage -->`; `sync-docs` fills it with
a table of every variant value and string-option prop of the page's `source:`
file and the files that pass it (`scripts/sync-usage.mjs`). Prose says what a
variant is FOR; the table says where it IS. `badge.md` and `tabs.md` disagreed
about one tab's count for a day because both said it in prose.

### Why `doc-rules` must not gate

About half of what it finds is not a rule — a prop's own requirement, prose
that happens to use "must", a component internal. **A check that is wrong half
the time teaches people to bypass it, and they take the honest gates with them
on the way past.** Its exit code is always 0, and its judgements live in a
`NOT_A_RULE` list with the reason written beside each one.

---

## When you change something

- **A component's behaviour** → run the doc pass. `doc-sweep` will tell you if
  you missed a shared utility, a variant or a prop; it will not tell you if
  you missed a paragraph.
- **How a component looks, its sizes, or where it is placed** → `npm run
  check:visual -- "/?page=…"` while you work; `npm run check` does all pages.
- **Something a component cannot do** → a variant on the component, on its
  page; never classes at the call site (`conformance` will say so).
- **A rule** → edit the `contract:` line in the owning page, then
  `npm run sync-docs`. CI fails if you forget the second half.
- **A number** → change it where it is derived. `doc-numbers` then names every
  page that still states the old value. If you find yourself editing the same
  number in two files, one of them is wrong to have it — or should cite it.
- **Adding a rule to a page** → run `npm run doc-rules` and see whether it
  should be promoted to the contract.
- **A new subject** → a page, an entry in `BLOCKS` if it owns part of the
  contract, and a line in `doc-sweep`'s `ALIAS` if the file and the doc are
  named differently.

---

## Known debt

- **`badge.tsx` has 14 hex literals** in the `success` / `new` / `updated`
  variants, hand-writing their own `dark:` pairs — the workaround the
  never-a-hex rule exists to prevent. Only the design-system page uses them,
  and `success` has no call site at all. Baselined in `conformance.mjs`
  pending a decision: give status pills real tokens, or state that DS chrome
  is exempt.
- `doc-sweep` carries a **baseline of ten** components documented before the
  check existed. That list is a to-do, not an exemption: delete a line, watch
  it stay green, and it has shrunk.
- Seven root files are ticket drafts and briefs from earlier phases
  (`COMPONENT_TICKETS.md`, `PAGE_TICKETS.md`, `CLICKUP_TICKETS*`,
  `FOUNDATION_TICKETS.md`, `BRIEF_*`). Nothing reads them, nothing checks
  them, and they look like documentation. The tickets live in ClickUp now.
- ~~`AGENTS.md` describes the wrong framework~~ — **fixed**. It had told every
  agent this was Next.js and to read `node_modules/next/dist/docs/`, a path
  that does not exist. It now describes the real stack and the checks.
- `.next/` is **823MB** of gitignored leftovers from the migration — 621MB of
  it Turbopack's persistent dev cache (three `.sst` tables account for 398MB),
  last written 9 April. `next` is not installed, so nothing can read it and
  nothing will regenerate it. It costs nothing in the repo and 823MB on disk:
  `rm -rf .next next-env.d.ts`.

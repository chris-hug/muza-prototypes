---
name: muza-design-system
description: "Use this skill whenever building or changing any UI, page, component, or prototype for Muza — the music streaming platform. Trigger whenever the user mentions Muza, works in the muza repo at /Users/christianschreiber/Documents/Vibe Codes/muza vibes/muza/, or asks for any Muza screen, component, token, colour, type or layout decision. It points to the design system's single source of truth in the repo; read it before writing any HTML, CSS, Tailwind or React for Muza."
---

# Muza Design System — where the rules live

This skill deliberately holds **no rules, tokens or hex values of its own**.
The earlier version did — 400–600 lines of token tables and component specs —
and two installed copies drifted from each other and from the code (it still
said Next.js and `text-sm` after both were gone). A rule written in two places
is two rules. So this file only says where the one copy is.

## The single source of truth (in the repo)

Repo: `/Users/christianschreiber/Documents/Vibe Codes/muza vibes/muza/`

1. **`AGENTS.md`** — read first. Stack (React Router 7 · Vite · React 19 ·
   Tailwind v4 · Base UI, not Next.js, not Radix), and the rules that catch
   people immediately.
2. **`DESIGN_SYSTEM.md`** — the contract a component must obey: tokens,
   colour, type, width, touch, sheets, menus, and **§ Using the system**. Every
   `##` section says what kind it is (reference / contract sourced here /
   contract projected from a page).
3. **`docs/components/<id>.md`** — one page per component: anatomy,
   behaviour, why. Its `contract:` lines are the source of the generated
   blocks in `DESIGN_SYSTEM.md`. The design-system page renders these files.
4. **`DOCUMENTATION.md`** — how the above fit together, what is generated,
   what is checked.

If you cannot open the repo (e.g. a mockup outside it), say so and ask for the
relevant file rather than working from memory of an old token table.

## Habits that follow from it

- **Place DS components as they ship.** Find the component and variant that
  already does it; the call site passes layout only. Something missing is a
  variant on the component, documented on its page. (Rule: `DESIGN_SYSTEM.md`
  § Using the system.)
- **Semantic aliases and tokens only** — `text-small`, `bg-primary`, never a
  primitive size or a hex. (Rule: the `type` and `token` blocks.)
- **Before pushing:** `npm run check` — docs, conformance (the code obeys the
  contract), types, build. After touching how something looks or where it
  sits: `npm run check:visual -- "/?page=…"` (dev server + Chrome), which
  measures the rendered page. Ask the user which pages; it has no default.
- **Changing a rule:** edit its one home (the owner page's `contract:` line,
  then `npm run sync-docs`, or the "sourced here" section) — never a copy.

This file is versioned at `skills/muza-design-system/SKILL.md` in the repo;
the copy installed in Claude is uploaded from there.

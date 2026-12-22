---
title: Separator
source: src/components/ui/separator.tsx
related: [product-card, drawer]
usage:
  - Product dialog — above the choices | /?page=Artist
  - Cart — above a shop's shipping line | /?page=Artist
---

`Separator` is the one-pixel hairline in `border-border` that divides
stacked content inside a card or a dialog, or, turned vertical, splits counts in a
single line. It is a line with a role, not a styled `div`.

## Anatomy

One element over `@base-ui/react/separator`, which renders
`role="separator"` with `aria-orientation` (`Separator.js:31`):

```tsx
"shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch"
```

| Orientation | Geometry | Needs from its parent |
|---|---|---|
| `horizontal` (default) | `h-px w-full` | a block or column flex parent — it takes the full width |
| `vertical` | `w-px self-stretch` | a **row flex parent with a height** (`flex h-6 items-center`) — `self-stretch` has nothing to stretch to otherwise, and the line is 0px tall |

The variants name the attribute Base UI really sets, `data-orientation`. The
short `data-horizontal:` compiles, never matches, and leaves a 0px line.

`shrink-0` keeps a flex parent from squeezing the one pixel away when the
row is tight. The colour is `bg-border`, the same token every rule in the
app uses, so a separator and a `border-b` on the next element are
indistinguishable — which is the intent.

## Usage

```tsx
<Separator />                  // product-dialog.tsx, cart-drawer.tsx
```

Two places use it: the product dialog, between what the product is and what
the buyer chooses, and a shop card in the cart, above its shipping line.
Spacing belongs to the parent's `gap`; the line itself has no margin.

**Not above a section title.** Rails and page sections had one in the code that
a bug kept invisible. Drawn, it put a rule across the page at every rail, and
the page got restless. A title with space above it already starts a section.

Do not reach for it between list rows — a `divide-y divide-border` on the
list is one declaration for all of them, and is what `Accordion` does.

## Sizing

Fixed, no steps. `w-full` follows the column; it reads nothing itself.

## Behaviour

None. `role="separator"` is exposed to assistive tech as a divider; it is
not focusable and has no pointer behaviour. Pass `orientation="vertical"`
and base-ui sets `aria-orientation` to match.

## Open questions

- None found: the source, the old page demo and the app call sites agree.

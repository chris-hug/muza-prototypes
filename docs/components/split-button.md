---
title: Split Button
source: src/components/ui/split-button.tsx
related: [button, menu, select]
usage:
  - My Music — "Upload music" (a release, or a whole catalog) | /?page=Music
---

`SplitButton` is one obvious action with a menu of its siblings: the pill
DOES the main thing on click, the chevron half opens a menu with every way of
doing it. For a primary action with a common case and a rarer one — "Upload
music": a release, or a whole catalog — where a plain menu button would put a
choice in front of everybody for the sake of a few.

## Anatomy

```tsx
<SplitButton onClick={uploadRelease} menuLabel="More upload options" menu={
  <>
    <DropdownMenuItem onClick={uploadRelease} description="One album, EP or single.">
      <Upload />Upload a release
    </DropdownMenuItem>
    <DropdownMenuItem onClick={importCatalog} description="Hundreds of albums from a folder.">
      <Library />Import catalog<Badge variant="new" shape="square-xs">New</Badge>
    </DropdownMenuItem>
  </>
}>
  <Upload />Upload music
</SplitButton>
```

It is built from the system's parts and adds no look of its own:

| Part | What it is |
|---|---|
| label half | a [`Button`](button.md) at the given `variant` and `size`, `rounded-r-none border-r-0`, right padding cut to `pr-2` · `pr-3` · `pr-5` |
| chevron zone | a `Button` at the same `variant` and `size`, `rounded-l-none border-l-0`, narrower than tall: 28 · 36 · 44px wide; the chevron turns 180° while the menu is open |
| divider | a `w-px` hairline over the full height of the pill, `bg-current opacity-30` — the label's own colour, so it works on every variant |
| menu | [`DropdownMenu`](menu.md), `align="end"`, 360px (never wider than the screen); a bottom sheet below the presentation gate, like every menu |

`variant` is `default` · `secondary` · `outline`; `size` is `sm` · `default` ·
`lg` (default `lg`, the form-action size). `menuLabel` names the chevron zone
for a screen reader — it has no text of its own. `disabled` disables both.

**One pill, not two buttons.** The halves meet with no gap, so at rest the
fill is continuous and the outline is the Button's own; the divider is a line
drawn ON the pill, not a slit through it. The first version cut the pill with
a 1px gap and gave the chevron a square 48px block: two buttons pushed
together, which is not how anything else in the system joins, and it was
reported as not looking like part of it. (An inset 20px rule, the Toolbar
separator's shape, was tried next; the full-height line is the clearer edge
between two targets.) Hover and press fill one half at a time.

## Behaviour

- **The first menu entry repeats the pill's action.** The menu is the full
  list of ways in; someone who opens it should not have to close it again to
  get the common one.
- Rows that are choices take `DropdownMenuItem`'s `description` — a muted
  line under the title ([menu](menu.md) › A row with a description).

## Touch

Each half is a `Button`, so each is a 44×44 target on a coarse pointer; at
`lg` they are 48 tall already. On a phone the menu is a bottom sheet with
large rows.

## Open questions

- No `ghost` / `destructive` variants: no call for them yet.

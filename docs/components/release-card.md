---
title: Release Card
source: src/components/ui/release-card.tsx
related: [status-badge, badge, list-table, media-list-item]
usage:
  - Studio › My Music (below 640) | /?page=Music
---

A `ReleaseCard` is one of the seller's own releases in Studio › My Music on a
phone, where the desktop shows a table row. It carries what the seller manages
(type, visibility, price, what is still missing), so it is a card and not a
[Media List Item](media-list-item.md), which only leads somewhere.

## Anatomy

| Part | Classes | Why |
|---|---|---|
| Card | `items-start gap-3 px-3 py-3 rounded-xl border border-border bg-background` | the list stacks them with `gap-2` |
| Cover | `size-14 rounded-xs art-edge`, at the top of the card | the text is three to five lines; a centred cover stood at a different height on every card |
| Title | `text-small font-medium`, one line, cut with an ellipsis; `text-box: trim-start cap alphabetic` | its capitals line up with the cover's top edge. The line box holds about 9px above them, which made the title look lower than the picture. Firefox does not know `text-box` and keeps that gap |
| Meta | `text-xsmall text-muted-foreground`: artist · year | — |
| Issues | a `bg-warning` dot and the text in `text-warning-ink`, only when something is missing | the table explains its dot on hover, and a phone has no hover |
| Badges and price | `ContentTypeBadge`, `StatusBadge`, then `price`; the row wraps | two prices do not fit beside the badges on a phone |

`status="public"` shows the card at full strength; `status="private"` dims its
cover and its title, because listeners do not see that release.

## Usage

```tsx
<ReleaseCard
  cover={r.cover}
  title={r.title}
  meta={`${r.artist} · ${r.year}`}
  type={r.type}
  status={status}
  onStatusChange={setStatus}
  issues={["No musicians"]}
  price="US$ 8.50"
  onOpen={openEditor}
/>
```

`price` takes a node, because My Music shows one price, two, or "Streaming".

## Sizing

Fills its column and has no steps of its own. It appears only below 640: My
Music asks `useIsMobile()` and shows its table from there up. The card does not
read the window, and the catalogue offers only the widths it appears at.

## Behaviour

- A tap anywhere opens the release. A tap on the status badge opens its menu
  instead: the card declines any press that landed on a control inside it.
- It is a `div role="button"`, because a `<button>` cannot hold the badge's
  button. Enter and Space open it while the card itself has the focus, which
  `focus-ring` marks around the whole card.

## Touch

The whole card is the target. The status badge paints at 27px
(= 1 + 4 + 15 + 6 + 1) and carries `touch-target`.

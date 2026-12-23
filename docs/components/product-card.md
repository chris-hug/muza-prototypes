---
title: Product Card
source: src/components/ui/product-card.tsx
related: [release-shop, card-rail, album-card, button, checkout-card]
usage:
  - Artist › Shop tab | /?page=Artist
  - Artist › Products rail | /?page=Artist
  - Album › Shop this release (row) | /?page=Album&album=space-is-the-place
---

A `ProductCard` is a product for sale: a tile on an artist's Shop tab and
Products rail, and a full-width row on an album page for the formats that
album can be bought in. Both carry a cover, a two-line title, the price with
an "or more" tail, and a secondary "Add to cart" pill.

## Anatomy

| Part | Classes | Why |
|---|---|---|
| Card | `group/product flex h-full flex-col bg-background border border-border rounded-2xl overflow-hidden w-full max-w-[220px] min-w-0`, `cursor-pointer` only when `onClick` is passed | a bordered surface, unlike the media cards, because a product is a thing to buy rather than artwork to open; the 220 cap is the cover cap of the card ladder |
| Cover | `relative w-full bg-accent aspect-[188.8/142] overflow-hidden` around an `<img … object-cover>` | 188.8 : 142 (≈ 1.33 : 1) is the Figma frame; the `bg-accent` fill is what shows through a transparent asset |
| Text | `flex flex-col gap-2 px-3 pt-3 min-w-0` | one rhythm: 12px under the image, 6px from title to price (`-mt-0.5` on the price row: the price belongs to the title), 8px from price to badge. It was `py-1 gap-0.5` with the badge on `mt-1.5` and the pill on `pt-2` — four different gaps in one card |
| Title | `<button>` · `text-small font-normal leading-5 text-foreground text-left line-clamp-2`, underline on hover / focus, `pb-[6px] -mb-[6px]` | clamps at two lines and takes only the lines it has. Title, price and badge stack from the top; the pill alone is bottom-aligned (`mt-auto` on its wrapper, `h-full` on the card), so the pills of a row line up without reserving empty title lines |
| Price row | `flex items-baseline gap-1 text-small leading-5` — price `font-medium text-foreground`, label `text-xsmall font-normal text-muted-foreground` | the price is the one `font-medium` on the card; the tail is a size and a tone down |
| Add to cart | `p-3` (12px, the same as the image above the text) → `Button variant="secondary" size="sm" className="w-full"` with a `ShoppingCart` glyph | the design-system Secondary pill, full width |

Figma: file `dbSHgvquI2o4TFie2iAJxv` › `21054:5234` `ProductCardVerticalSmall`,
linked from the Artist page section `8971:98290`.

| Prop | What it does |
|---|---|
| `images` | every product image (`ProductImage`: `src` + the seller's `crop`), cover first. The cover is drawn with its crop; with two or more, a pointer that can hover sees the second one fade in over it (200ms) |
| `cover` `title` `price` | required; `price` is a **formatted string** (`"32 $"`, `"€ 25"`) — formatting is the caller's, so the card carries no currency logic |
| `badge` | the category under the price. Pass a `ProductTypeBadge`: icon and short name ("CD"), the same label the dialog shows beside the artist, under its title. It is what the Shop tab's filter chips filter by, so the card says which chip it belongs to |
| `compareAt` · `discount` | on sale: the old price (formatted like `price`) struck through after it, and the saving ("20% off") as a `new` (Mint) Badge on the image, top-left — the badge the dialog shows, so a sale reads the same on the tile and inside. The artist page passes both only when `discountPercent()` is above 0 |
| `isPreorder` | a "Pre-order" flag in the same place, instead of "New": the product is not out yet |
| `isNew` | a "New" flag on the image, top-left, before the saving: `outline` (glass) so it reads on any photo. Rare by intent — a flag on every tile is a flag on none. Flags sit on the picture rather than in the text block so they cost the tile no height |
| `priceLabel` | the tail; defaults to `"or more"`, pass `""` for none |
| `onClick` | the card and the title; on the artist page and the album page it opens the product dialog (`product-dialog.tsx`), where every image is in a gallery. On a coarse pointer the title is plain text and the card takes the tap |
| `onAddToCart` | the pill |
| `addDisabled` | the pill, disabled: the shop is paused (`lib/shop-status`). It stays so a row keeps its shape, but takes no order |

## Layouts

| `layout` | Where | Shape |
|---|---|---|
| `tile` (default) | grids and rails | the anatomy above |
| `row` | the album page's "Shop this release", when one or two products follow the highlighted one, and always on a phone; the same in the upload flow's preview (`release-shop.tsx`) | a line of the shop's list view: 48px picture, title, type, price at the right end, then the pill. Below 480px of its own width the type moves under the title and the pill goes: the line opens the product |

A row has no border. It was a card of its own first, and under the large dark
panel that made a third kind of box. "New" and the saving sit beside the
category badge: on a picture this small they would cover it. The second image
does not fade in on hover.

Which of a release's products looks how is decided in
[Release Shop](release-shop.md).

## Usage

```tsx
// Artist › Products rail — a Card Rail of tiles.
<CardRail title="Products" showAllLabel="All products">
  {products.map(p => (
    <li key={p.id}><ProductCard cover={p.cover} title={p.title} price={p.price} onClick={…} onAddToCart={…} /></li>
  ))}
</CardRail>

// Artist › Shop tab — the grid.
<ul className="grid-cards">
  {products.map(p => <li key={p.id}><ProductCard … /></li>)}
</ul>
```

Used by the artist page's Products rail and Shop tab (`artist-profile-view.tsx`).

## Images

A product has up to eight images, in the order the seller set in the listing
editor; the first is the cover. The tile shows the cover and, **on hover only**,
the second image. That is the whole of the tile's job: say there is more than
one picture. Dots on a 192px tile were the alternative and would have been the
loudest thing on it. Touch never hovers, so a phone sees the cover and gets
every image in the product dialog: a swipeable strip, a row of every thumbnail
under it, small squares that scroll when they do not fit,
and chevrons where a pointer can hover.

**The product dialog is as tall as its content** from `md` up: never less than
the picture, and in a tall window up to a limit from which the details scroll.
A description is optional, and at one fixed
height a listing without one was half empty. The picture on the left is
square and stands still; only the details on the right scroll, and the buy
buttons stay in view. An edge with more behind it fades. The artist under the
title opens their page, on touch too. Title and artist line are cut like the
release page's head ([Media Header](media-header.md)): same sizes, weight and gaps. On a phone
it is a sheet that scrolls as a whole, with the two buy buttons side by side and
always in view at its bottom edge, stacked when a long price needs the width; title and thumbnails are smaller there.

**Every product has the same dialog.** Title, artist and format, price, then a
muted panel with what this product lets the buyer do, then description, facts
and the two buttons. On a shirt the panel holds colour and size, on a record
the songs. A minimum price reads "or more" as on the card, and the field to pay
more is in the panel with the other choices. What a product does not have is
left out; nothing changes place.

**A record can be heard in the dialog, all of it.** A product linked to a
release lists that release's songs under a small player; a click plays one, a
second click pauses it. The player is a button and the waveform; the song's
name and time stand in the list, marked, and above the waveform only when the
list does not show that song. Up to six stand there, a longer record shows five and
"Show all 9 songs". "Go to album" leads to the release, except on the release's
own page. Free plays count as they do there.

**Each image carries the seller's crop** — a focal point and a zoom, set per
image in the listing editor (`image-crop-dialog.tsx`), applied with
`cropStyle()` from `shop-product.ts`. A focal point rather than a cut-out, so
the tile's 4:3 and a square thumbnail crop around the same place
without one crop per shape. The dialog's large picture ignores it: there the
photo is shown whole, on a muted square, because it is the one place a buyer
can see what was uploaded.

The card prints `price` as given; on the artist page that is
`cart.format(cart.price(product.price))` — what the buyer pays, the artist's price with the service fee, the figure the dialog and the cart show too — and `priceLabel` is `"or more"` only for a
product sold at a minimum price. A fixed price has no tail.

## Sizing

The **column** decides through the parent — a `.grid-cards` track or a
[Card Rail](card-rail.md) `<li>` — with the card's own `max-w-[220px]` cap on
top, the same 220 the media covers cap at. Fixed, no steps: nothing on the
card reads its width. Unlike a square cover the tile's height is not the
track's width. The artist's Shop tab lifts the cap (`className="max-w-none"`) and sets the column count itself, 1 · 464→2 · 692→3 · 928→4 · 1164→5 by its own container (one on a phone), so each tile fills its column: under the 220 cap a 192px+ auto-fill track left an empty strip beside every card, half a row on a phone. A row's tiles share the tallest one's height (`h-full` on the
card); the text stacks from the top and the pill sits at the bottom, so the
pills line up and nothing reserves empty lines.

## Behaviour

- **Card click → `onClick`**; the title is a `<button>` that stops
  propagation and calls the same `onClick`, so the underline hover and the
  keyboard path land on the same action.
- **Add to cart → `onAddToCart`**, propagation stopped so the card's open
  does not also fire.
- No long press, no menu, no hover darkening — the title underline and the
  second image are the only hover states.
- Keyboard: the title button and the pill are focusable; the card `<div>`
  itself is not.

## Artwork and links

**Artwork carries `art-edge`** — a 1px outline inset by 1px, pure black at 10% in light and pure white at 10% in dark. Pure, never a tinted neutral: a tinted edge picks up the surface beneath it and reads as dirt along the image. It is an `outline`, so it costs no layout and follows the corner radius.

**Text that navigates carries `link-underline`** — the line is a background gradient whose width runs 0 → 100% over 140ms, so it wipes in from the left and retracts the same way. `text-decoration` cannot be drawn, only faded.

**`useCoarsePointer` makes the title plain text**, for the same reason as [Album Card](album-card.md): the card around it opens the same page.

## Open questions

- product-card.tsx:78–79 says the title matches AlbumCard at `text-small` ·
  AlbumCard's title is `text-xsmall` (17px, album-card.md), and
  DESIGN_SYSTEM's media-card rule says title and meta are `text-xsmall`. The
  product title is `text-small` (19px, product-card.tsx:86) — is a bought
  thing meant to sit a size up from a played one?
- product-card.tsx:65–67 says the accent fill "shows through if the asset …
  fails to load" · a failed `<img>` renders the browser's broken-image
  glyph and `alt` over the fill, and the card does not use `CoverArt`;
  DESIGN_SYSTEM's missing-artwork rule routes every artwork through a
  branded fallback.
- The only host data (`PRODUCTS`, artist-profile-view.tsx:168–177) points all
  eight products at the same cover; there is no product catalog yet, so the
  design-system example carries its own four items.

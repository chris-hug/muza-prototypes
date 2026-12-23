---
title: Release Shop
source: src/components/app/release-shop.tsx
related: [product-card, card-rail, badge, dialog]
usage:
  - Album, every release with products | /?page=Album&album=lanquidity
  - Studio › My Music › Upload (preview) | /?page=Music
---

A `ReleaseShop` is "Shop this release": the vinyl, CDs, tapes and other things
that belong to one release, under its songs. The page hands over the products
and the component does the rest: it picks the one to highlight, arranges the
others, shows what the seller filled in and opens the product dialog.

## How many products, which layout

| Products | What the release page shows |
|---|---|
| none | nothing, not even the title |
| 1 | the highlight |
| 2 or 3 | the highlight, the others as rows |
| 4 or 5 | the highlight, the others as normal product cards in one line, which they fill |
| 6 and more | as with 5, and "All products" leads to the artist's shop |

On a phone, and in any column under 640px, the others are always rows.

**There is one highlight, however many products a label links.** Two large
panels cancel each other out, and a label that could set more of them would.
So there is no switch: `arrangeProducts` (`src/lib/shop-product.ts`) picks it.
One in stock comes before one sold out, vinyl before CD before cassette, and
within a format the limited edition before the plain repress; then the order
they came in. The upload preview follows the same rule.

Nothing slides here. There are never more than four others, and a rail would
hide some of them.

## The highlight: `ProductHighlight`

A slim row alone left most of the column empty. So one product is not a
`ProductCard` but a large panel
(`src/components/app/product-highlight.tsx`): dark glass coloured by its own
picture, the only dark surface on the page. On hover the whole panel gets
darker and the picture lifts a little.

- **One action.** The whole panel opens the product, so there is no "Details"
  button.
- **All pictures, one at a time.** The same ones as in the dialog, by swipe or
  by dot. One picture has no dots ([Gallery Dots](gallery-dots.md)). The stage keeps its height while swiping.
- **Three groups, far apart.** What it is (title, format), what is special
  about it (description, edition), what buying means (price, button).
- **The words are the listing's.** Description, variant and edition
  are typed once in the listing editor and shown here and in the dialog. The
  panel cuts the description after three lines; the dialog shows all of it,
  paragraphs included, and is the only place that says when it ships.
  Edition and the digital version carry the same icons in both places, so they
  do not read as part of the description.
- **The picture keeps its shape.** A cover is square, a photo of a record, a
  tape or a CD mostly is not. A wide one gets the cover's area, a tall one its
  height, so none looks bigger.
  Very wide or tall photos are cropped around the seller's focal point.
- **The product's own title.** Mostly the release's, because linking one on
  the listing fills it in. The format is a badge and the pressing a line, so
  neither belongs in the title. For the same reason a cart line names the
  format: the LP and the tape share a title.

## Usage

```tsx
<ReleaseShop
  products={products}
  disabled={shop.status !== "open"}
  onShowAll={openShop}
/>
```

| Prop | What it does |
|---|---|
| `products` | every product linked to the release, in any order |
| `disabled` | the shop is paused: products open, but cannot be bought |
| `inert` | for a preview: looks right, does nothing |
| `onShowAll` | opens the artist's shop. The button is there only when the shop has more than the section shows |

Mock: a release without products of its own gets sample ones
(`src/lib/sample-products.ts`), from a single tape without a word to a range of
five with a box set. Some have none, as in real life.

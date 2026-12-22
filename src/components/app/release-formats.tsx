/*
 * releaseFormats — an album's physical products as `MediaHeader`'s `formats`:
 * one button per format, in the system's order, priced as the buyer pays.
 * The album page and the preview in Upload music both build them here, so the
 * preview cannot show a button the page would not.
 */

import { TYPE_ICON, TYPE_LABEL } from "@/components/app/product-type-badge"
import type { MediaHeaderProps } from "@/components/ui/media-header"
import type { useCart } from "@/lib/cart"
import { PRODUCT_KINDS, type ShopProduct } from "@/lib/shop-product"

export function releaseFormats<P extends { kind: ShopProduct["kind"]; price: number; priceMode?: ShopProduct["priceMode"] }>(
  products: P[],
  buyer: Pick<ReturnType<typeof useCart>, "format" | "price">,
  /** Every product of the pressed format. */
  onOpen: (pressings: P[]) => void,
): NonNullable<MediaHeaderProps["formats"]> {
  return PRODUCT_KINDS.filter(k => products.some(p => p.kind === k)).map(kind => {
    const pressings = products.filter(p => p.kind === kind)
    const Icon = TYPE_ICON[kind]
    const from = pressings.length > 1 || pressings[0].priceMode === "min"
    return {
      label: TYPE_LABEL[kind],
      price: `${from ? "from " : ""}${buyer.format(buyer.price(Math.min(...pressings.map(p => p.price))))}`,
      icon:  <Icon />,
      onClick: () => onOpen(pressings),
    }
  })
}

/** "vinyl", "vinyl and CD", "vinyl, CD and cassette": the kinds on offer,
 *  each once, in the order the shop lists them. */
export function formatList(products: { kind: ShopProduct["kind"] }[]): string {
  const names: Partial<Record<ShopProduct["kind"], string>> = { "Vinyl": "vinyl", "Compact Disc": "CD", "Cassette": "cassette" }
  const kinds = [...new Set(products.map(p => names[p.kind] ?? p.kind.toLowerCase()))]
  return kinds.length < 2 ? kinds.join("") : `${kinds.slice(0, -1).join(", ")} and ${kinds[kinds.length - 1]}`
}

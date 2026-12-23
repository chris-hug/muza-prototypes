"use client"

/*
 * Product Card as a line of a list: the album page's "Shop this release", when one
 * product follows the highlighted one, and always on a phone. Under 480px the
 * type moves below the title and the pill goes; the line opens the product.
 */

import { ProductCard } from "@/components/ui/product-card"
import { ProductTypeBadge } from "@/components/app/product-type-badge"
import { getRichAlbums } from "@/lib/album-catalog"

const [ALBUM] = getRichAlbums()

export default function ProductCardRowExample() {
  return (
    <ul className="flex w-full flex-col gap-1">
      <li><ProductCard layout="row" cover={ALBUM.cover} title={`${ALBUM.title} — Vinyl Reissue`} price="US$&nbsp;34.00" badge={<ProductTypeBadge type="Vinyl" />} onClick={() => {}} onAddToCart={() => {}} /></li>
      <li><ProductCard layout="row" cover={ALBUM.cover} title={`${ALBUM.title} — CD`} price="US$&nbsp;12.00" priceLabel="" compareAt="US$&nbsp;15.00" discount="20% off" badge={<ProductTypeBadge type="Compact Disc" />} onClick={() => {}} onAddToCart={() => {}} /></li>
    </ul>
  )
}

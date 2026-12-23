"use client"

/*
 * Product Card as a row: the album page's "Buy on …" list. One card per
 * linked product, as wide as the column, so one product fills its line as
 * well as three do. Below a 480px card the pill moves under the text.
 */

import { ProductCard } from "@/components/ui/product-card"
import { getRichAlbums } from "@/lib/album-catalog"

const [ALBUM] = getRichAlbums()

export default function ProductCardRowExample() {
  return (
    <ul className="flex w-full flex-col gap-2">
      <li><ProductCard layout="row" cover={ALBUM.cover} title={`${ALBUM.title} — Vinyl Reissue`} price="US$34.00" badge="Vinyl" onClick={() => {}} onAddToCart={() => {}} /></li>
      <li><ProductCard layout="row" cover={ALBUM.cover} title={`${ALBUM.title} — CD`} price="US$12.00" priceLabel="" compareAt="US$15.00" discount="20% off" badge="Compact Disc" onClick={() => {}} onAddToCart={() => {}} /></li>
    </ul>
  )
}

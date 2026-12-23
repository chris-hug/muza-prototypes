"use client"

/*
 * Release Shop — the ranges a label really has, from one product to five.
 * Nothing is set for the layout: the component highlights the limited pressing,
 * lists the plain repress and the CD under it, and changes to cards from three
 * others on.
 */

import { ReleaseShop } from "@/components/app/release-shop"
import { FORMAT_PHOTOS } from "@/lib/artist-catalog"
import { getRichAlbums } from "@/lib/album-catalog"
import { sampleProducts } from "@/lib/sample-products"

const [ALBUM] = getRichAlbums()

const RANGES = [
  ["tape"],
  ["limited", "repress"],
  ["limited", "repress", "cd"],
  ["audiophile", "repress", "cd", "deluxeCd"],
  ["box", "limited", "repress", "cd", "tape"],
] as const

export default function ReleaseShopManyExample() {
  return (
    <div className="flex w-full flex-col gap-12">
      {RANGES.map(range => (
        <ReleaseShop key={range.length} products={sampleProducts(ALBUM, FORMAT_PHOTOS, [...range])} />
      ))}
    </div>
  )
}

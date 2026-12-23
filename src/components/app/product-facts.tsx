"use client"

/*
 * ProductFacts — what a buyer needs to know about a product beyond its name
 * and price: what exactly it is, how many exist, whether the music comes with
 * it, when it leaves. One line each, in that order, and only what the seller
 * filled in: an empty field shows nothing rather than a guess.
 *
 * Shared by the product dialog, the album page and the "What buyers see" box
 * in the listing editor, so the seller's preview cannot differ from the page.
 */

import { CalendarClock, Download, Layers, Package, Truck } from "lucide-react"

import { formatShortDate } from "@/lib/cart"
import { LOW_STOCK, type ProductDetails } from "@/lib/shop-product"

/** The lines themselves, for a surface that sets them its own way. The last
 *  one, when it leaves, is about the purchase and not about the thing. */
export function productFacts(product: ProductDetails) {
  const { variant, edition, stock, includesDigital, shipsIn, preorder } = product
  // Under the low-stock line the rest is worth saying; above it, a number
  // tells a buyer nothing and a competitor something.
  const left = stock !== undefined && stock > 0 && stock <= LOW_STOCK ? `only ${stock} left` : null
  const run = edition ? `Limited to ${edition.toLocaleString("en-US")} copies` : null
  const about = [
    { icon: Package,  text: variant },
    { icon: Layers,   text: run && left ? `${run}, ${left}` : run ?? (left && left[0].toUpperCase() + left.slice(1)) },
    { icon: Download, text: includesDigital && "Includes the digital version" },
  ].filter(r => r.text)
  const leaves = preorder
      ? { icon: CalendarClock, text: preorder.ships ? `Pre-order, ships ${formatShortDate(preorder.ships)}` : "Pre-order, ships once it is out" }
      : { icon: Truck, text: shipsIn && `Ships in ${shipsIn}` }
  return { about, leaves: leaves.text ? leaves : null }
}

export function ProductFacts({ product }: { product: ProductDetails }) {
  const { about, leaves } = productFacts(product)
  const rows = leaves ? [...about, leaves] : about
  if (rows.length === 0) return null
  return (
    <ul className="flex flex-col gap-1.5 text-xsmall text-foreground">
      {rows.map(({ icon: Icon, text }) => (
        <li key={String(text)} className="flex items-center gap-2">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0">{text}</span>
        </li>
      ))}
    </ul>
  )
}

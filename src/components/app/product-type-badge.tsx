/*
 * ProductTypeBadge — the label a product type wears, everywhere it is named.
 *
 * One icon and one short label per type ("CD", not "Compact Disc"), as a
 * `Badge variant="secondary"`. It lived inline in the Products table; the
 * shipping rates then named the same types in plain text and with the long
 * name, so one thing had two looks on two tabs of the same page ("use the
 * existing labels"). The type's key stays the long name — that is data; the
 * label is what a seller reads.
 */

import { CassetteTape, Disc, Disc3, Ghost, Shirt } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { ProductCategory } from "@/lib/shipping"

export const TYPE_ICON: Record<ProductCategory, React.ElementType> = {
  "Vinyl":        Disc3,
  "Compact Disc": Disc,
  "Cassette":     CassetteTape,
  "Apparel":      Shirt,
  "Other":        Ghost,
}

export const TYPE_LABEL: Record<ProductCategory, string> = {
  "Vinyl":        "Vinyl",
  "Compact Disc": "CD",
  "Cassette":     "Cassette",
  "Apparel":      "Apparel",
  "Other":        "Other",
}

/** `CD` is accepted as well: orders and cart lines carry the short name. */
export function ProductTypeBadge({ type, variant = "secondary" }: {
  type: ProductCategory | "CD"
  /** `glass` on a dark glass panel. */
  variant?: "secondary" | "glass"
}) {
  const key = type === "CD" ? "Compact Disc" : type
  const Icon = TYPE_ICON[key]
  return <Badge variant={variant}><Icon />{TYPE_LABEL[key]}</Badge>
}

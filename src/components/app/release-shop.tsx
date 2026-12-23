"use client"

/*
 * ReleaseShop — "Shop this release": the physical products of one release, for
 * every surface that shows a release as a page. It takes the products and
 * decides the rest, so no page can stage them its own way:
 *
 *   which one gets the `ProductHighlight`, and how many follow
 *                         `arrangeProducts` (shop-product.ts)
 *   rows or cards         one or two others are lines of a list. From three on
 *                         they are the shop's normal product cards in ONE line,
 *                         which they fill; two filled it too, and were each
 *                         half a page wide. Under 640px: always lines
 *   what is said          only what the seller filled in
 *   nothing at all        without products there is no section and no title
 *
 * Nothing slides: there are never more than four others, and a rail hides what
 * it was built to show. `onShowAll` leads to the shop when there are more.
 *
 * The title names no format. "Buy on vinyl and cassette" was put together from
 * the products, got longer with each, and has no wording for a box set or a
 * shirt; the badge on every product says it anyway. Title, button and spacing
 * are the `CardRail`'s own, so the section sits in a page of rails without
 * standing out.
 */

import { useEffect, useRef, useState } from "react"

import { ProductDialog } from "@/components/app/product-dialog"
import { ProductHighlight } from "@/components/app/product-highlight"
import { ProductTypeBadge } from "@/components/app/product-type-badge"
import { Button } from "@/components/ui/button"
import { ProductCard } from "@/components/ui/product-card"
import { useCart } from "@/lib/cart"
import { arrangeProducts, discountPercent, type ShopProduct } from "@/lib/shop-product"

export function ReleaseShop({ products, disabled, inert, onShowAll }: {
  products: ShopProduct[]
  /** The shop is paused: products can be looked at, not bought. */
  disabled?: boolean
  /** For a preview: everything looks right and does nothing. */
  inert?: boolean
  /** Opens the artist's shop. Offered only when it has more than fits here. */
  onShowAll?: () => void
}) {
  const cart = useCart()
  const { lead, rows, more } = arrangeProducts(products)
  const [open, setOpen] = useState<ShopProduct | null>(null)
  // Its own width and not the window's: the upload preview is a dialog.
  const ref = useRef<HTMLElement>(null)
  const [wide, setWide] = useState(true)
  const empty = !lead
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setWide(el.clientWidth >= 640)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [empty])
  if (!lead) return null
  const layout = rows.length > 2 && wide ? "tile" : "row"
  const money = (usd: number) => cart.format(cart.price(usd))

  return (
    <section ref={ref} className="flex min-w-0 flex-col gap-4 pt-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-medium text-foreground truncate min-w-0">Shop this release</h2>
        {more && onShowAll && <Button variant="ghost" size="sm" onClick={onShowAll} className="touch-target shrink-0">All products</Button>}
      </div>
      {/* Keyed: another release starts at its first picture again. */}
      <div inert={inert}><ProductHighlight key={lead.id} product={lead} onOpen={() => setOpen(lead)} disabled={disabled} /></div>
      {rows.length > 0 && (
        <ul inert={inert} className={layout === "tile" ? "grid auto-cols-fr grid-flow-col gap-4" : "flex flex-col gap-1"}>
          {rows.map(p => {
            const off = discountPercent(p)
            return (
              <li key={p.id} className="min-w-0">
                <ProductCard
                  layout={layout}
                  className="max-w-none"
                  cover={p.images[0]?.src ?? ""}
                  images={p.images}
                  title={p.title}
                  price={money(p.price)}
                  priceLabel={p.priceMode === "min" ? "or more" : ""}
                  compareAt={off ? money(p.compareAt!) : undefined}
                  discount={off ? `${off}% off` : undefined}
                  badge={<ProductTypeBadge type={p.kind} />}
                  isNew={p.isNew}
                  isPreorder={!!p.preorder}
                  onClick={() => setOpen(p)}
                  onAddToCart={() => setOpen(p)}
                  addDisabled={disabled}
                />
              </li>
            )
          })}
        </ul>
      )}
      {!inert && <ProductDialog product={open} onOpenChange={o => { if (!o) setOpen(null) }} />}
    </section>
  )
}

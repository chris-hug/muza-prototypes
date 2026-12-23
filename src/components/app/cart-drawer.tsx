"use client"

/*
 * CartDrawer — the cart and its checkout in one right-side drawer.
 *
 * Read from top to bottom it answers four questions: where does it go, what
 * am I buying, how do I pay, what does it cost.
 *
 *   Ship to    one address for every shop, at the top, because it decides what
 *              can be bought at all, the shipping and the tax. Absent when
 *              everything is digital.
 *   Shops      one card per shop, since shipping is per shop. A card carries
 *              its items and its own shipping line, and no subtotal.
 *   Payment    the saved card or a new one, the same picker as the Buy dialog.
 *   Summary    every amount once: subtotal, what comes off, shipping.
 *   Footer     total, the tax and fee contained in it, Pay. Always in view.
 *
 * NOTHING IS ADDED BUT SHIPPING. Every price here is the one on the product's
 * card, tax and service fee included (`buyerPrice` in lib/cart, and the law
 * behind it). Rows for VAT and fee used to come on top, so a $32 record cost
 * $40 at the end. In the US and Canada tax is added, as is usual there.
 *
 * EVERY AMOUNT APPEARS ONCE. Each shop used to add up items, tax and a shop
 * total, and the footer added the same figures up again; with one shop the
 * buyer read two bills that differed by the fee. The footer held the whole
 * breakdown too, a third of the drawer's height, over a list that had to
 * scroll. The breakdown scrolls now and the footer keeps the result.
 *
 * WHAT DOES NOT SHIP DOES NOT BLOCK. A line the seller won't send to the
 * address says so, is left out of every sum, and stays in the cart; the rest
 * can be paid. Counting it and disabling Pay leaves a dead button and a total
 * nobody can pay.
 *
 * No wallet and no currency picker: the card is charged in US dollars, so
 * that is what every price says, with one estimate in the buyer's own
 * currency under the total.
 */

import * as React from "react"
import { useState } from "react"
import {
  Trash2, MapPin, Truck, Download, Tag, Lock, ShieldCheck, Clock,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { QtyStepper } from "@/components/ui/qty-stepper"
import { CONTROL_SIZE, type ControlSize } from "@/lib/control-size"
import { useCoarsePointer } from "@/lib/use-media-query"
import { cn } from "@/lib/utils"
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from "@/components/ui/sheet"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Combobox, ComboboxTrigger, ComboboxContent, ComboboxItem,
} from "@/components/ui/combobox"
import { COUNTRY_CODES, countryName } from "@/lib/countries"
import { Separator } from "@/components/ui/separator"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogClose,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  useCart, formatShortDate, formatAddress, shipsToCountry,
  type CartLine, type ShopGroup, type ShippingAddress,
  FLAT_FEE_IN_PRICE,
} from "@/lib/cart"
import { useToast } from "@/components/ui/toast"
import { ColorDot } from "@/components/app/color-dot"
import { PaymentMethodPicker, type PayMethod } from "@/components/app/purchase-album-dialog"
import { ProductTypeBadge } from "@/components/app/product-type-badge"

// ─── Drawer root ─────────────────────────────────────────────────────────────

export function CartDrawer({
  open, onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const cart = useCart()
  const { add: toast } = useToast()
  const [method, setMethod] = useState<PayMethod>("saved")
  const empty = cart.groups.length === 0
  const hasPhysical = cart.lines.some(l => l.kind === "physical")

  const pay = () => {
    toast({
      type: "success",
      title: "Order placed",
      description: `${cart.format(cart.grandTotal)} charged to ${method === "saved" ? "VISA •••• 1111" : "your new card"}`,
    })
    cart.clearPaid()
    onOpenChange(false)
  }

  return (
    /* `swipeDirection` pairs with the content's `side`: a right-anchored
       drawer is dismissed by swiping right, not down (the Sheet default,
       which serves the bottom sheets). */
    <Sheet open={open} onOpenChange={onOpenChange} swipeDirection="right">
      <SheetContent side="right" className="w-full max-w-[640px] p-0 gap-0">
        {/* The sheet's 12px gutter on a phone, 32 from 640, where the drawer
             has room. `pr-14` clears the absolutely positioned ✕, and is
             repeated at `sm:` because the header's own `sm:px-6` would
             otherwise win there. */}
        <SheetHeader className="pl-3 pr-14 sm:pl-8 sm:pr-14">
          <SheetTitle>Your cart</SheetTitle>
          {!empty && (
            <p className="text-small text-muted-foreground">
              {cart.count} {cart.count === 1 ? "item" : "items"} · {cart.groups.length} {cart.groups.length === 1 ? "shop" : "shops"}
            </p>
          )}
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-6 sm:px-8">
          {empty ? (
            <EmptyState onClose={() => onOpenChange(false)} />
          ) : (
            /* 32px between the four questions, 16 between the shops: shops
               are one group. */
            <div className="flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                {hasPhysical && <ShipTo />}
                {cart.groups.map(group => (
                  <ShopCard key={group.shopId} group={group} />
                ))}
              </div>
              {cart.payableLines.length > 0 && (
                <>
                  <section className="flex flex-col gap-3">
                    <h3 className="text-base font-medium text-foreground">Payment</h3>
                    <PaymentMethodPicker value={method} onChange={setMethod} />
                    <TrustLine />
                    <PromoCode />
                  </section>
                  <section className="flex flex-col gap-3">
                    <h3 className="text-base font-medium text-foreground">Summary</h3>
                    <CheckoutSummary />
                  </section>
                </>
              )}
            </div>
          )}
        </div>

        {!empty && (
          <SheetFooter className="gap-4 px-3 py-5 sm:px-8">
            {cart.payableLines.length > 0 ? (
              <CheckoutTotal />
            ) : (
              <p className="text-small text-foreground">
                Nothing in your cart ships to {countryName(cart.shippingAddress.country)}.
                Change the address to continue.
              </p>
            )}
            <Button
              size="lg"
              className="w-full"
              disabled={cart.payableLines.length === 0}
              onClick={pay}
            >
              {cart.payableLines.length > 0 ? `Pay ${cart.format(cart.grandTotal)}` : "Pay"}
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 py-16">
      <p className="text-large font-medium text-foreground">Your cart is empty</p>
      <p className="text-small text-muted-foreground max-w-[260px] text-balance">
        Browse releases, demos, and merch. Anything you add will land here.
      </p>
      <Button variant="outline" onClick={onClose} className="mt-2">
        Keep browsing
      </Button>
    </div>
  )
}

// ─── Shop card ───────────────────────────────────────────────────────────────

function ShopCard({ group }: { group: ShopGroup }) {
  const cart = useCart()
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border bg-background p-4 sm:p-6">
      <h3 className="truncate text-large font-medium leading-snug text-foreground">
        {group.shopName}
      </h3>

      {/* Hairlines between items; first/last collapse the edge so the divider
           pattern is purely interior. */}
      <div className="flex flex-col divide-y divide-border/60">
        {group.lines.map(line => (
          <LineRow key={line.id} line={line} />
        ))}
      </div>

      {/* The one cost that belongs to the shop and not to an item. Hidden
           when nothing from here ships: "Free" beside an item that cannot be
           sent is a promise nobody keeps. */}
      {(group.ships || group.kind === "digital") && (
        <>
          <Separator />
          <div className="flex items-center justify-between gap-3 text-xsmall">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              {group.ships ? <Truck className="size-4 shrink-0" /> : <Download className="size-4 shrink-0" />}
              {group.ships
                ? `${group.shipsFromCity ? `Ships from ${group.shipsFromCity},` : "Ships in"} ${group.estDeliveryDays[0]}–${group.estDeliveryDays[1]} days`
                : "Instant download"}
            </span>
            {group.ships && (
              <span className="shrink-0 tabular-nums text-foreground">
                {group.shippingFee === 0 ? "Free shipping" : cart.format(group.shippingFee)}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  )
}

/** The controls of a line. They are details of a row, not a form, so they are
 *  small beside a mouse. A finger keeps the 48px. */
function useLineControlSize(): ControlSize {
  return useCoarsePointer() ? "lg" : "sm"
}

// ─── Line row ────────────────────────────────────────────────────────────────

function LineRow({ line }: { line: CartLine }) {
  const cart = useCart()
  const hasColor = (line.variants?.colors?.length ?? 0) > 0
  const hasSize  = (line.variants?.sizes?.length  ?? 0) > 0
  const blocked = !shipsToCountry(line, cart.shippingAddress.country)
  const size = useLineControlSize()

  return (
    // Image left, title and controls right. On a phone the controls take the
    // full width under both: beside the image each was 110px, and a color
    // read "Gre".
    // py-6 lifts the row off the divider; first/last collapse so the
    // boundaries hug the card's inner edges instead of leaving extra air.
    <div className="grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_1fr] items-start gap-x-4 gap-y-3 py-6 first:pt-0 last:pb-0">
      {/* `rounded-xs` (2px), the radius of product and release artwork
           everywhere else (shop table, Studio, Orders). 80px, 64 on a phone:
           the line is a card of controls, and the picture anchors it. */}
      <img
        src={line.image}
        alt=""
        className={cn("size-16 rounded-xs object-cover shrink-0 art-edge sm:row-span-2 sm:size-20", blocked && "opacity-50")}
        draggable={false}
      />

        {/* Title row + trash on the right end. The capitals and the trash icon
             start on the picture's top edge: `text-box` trims the title's line
             box, `-mt-2` takes the icon button's own padding out. */}
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <p className="text-small text-foreground leading-snug [text-box:trim-start_cap_alphabetic]">
              {line.productTitle}
            </p>
            {line.format && <div className="flex pt-0.5"><ProductTypeBadge type={line.format} /></div>}
            {blocked ? (
              <span className="text-2xsmall font-medium text-destructive">
                Doesn’t ship to {countryName(cart.shippingAddress.country)}. Not included in the total.
              </span>
            ) : (
              <StockPill line={line} />
            )}
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="-mt-2"
            aria-label={`Remove ${line.productTitle}`}
            onClick={() => cart.remove(line.id)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>

        {/* No controls on a line that cannot be bought: there is nothing to
             choose until the address changes. */}
        {!blocked && (
        <div className="col-span-2 flex min-w-0 flex-col gap-2.5 sm:col-span-1 sm:col-start-2">
        {/* Variant axes — only render if the product has them. Two
             equal-width columns so Color and Size line up as a grid with
             the price/qty row below. */}
        {(hasColor || hasSize) && (
          <div className="grid grid-cols-2 gap-2">
            {hasColor && (
              <Select
                value={line.selected.color ?? ""}
                onValueChange={v => v && cart.setColor(line.id, v)}
              >
                <SelectTrigger size={size} className="w-full">
                  <SelectValue placeholder="Color" />
                </SelectTrigger>
                <SelectContent>
                  {line.variants!.colors!.map(c => (
                    // The swatch rides in the item's label, so the trigger,
                    // which shows the chosen item's label, carries it too.
                    <SelectItem key={c} value={c}><ColorDot name={c} />{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {hasSize && (
              <Select
                value={line.selected.size ?? ""}
                onValueChange={v => v && cart.setSize(line.id, v)}
              >
                <SelectTrigger size={size} className="w-full">
                  <SelectValue placeholder="Size" />
                </SelectTrigger>
                <SelectContent>
                  {line.variants!.sizes!.map(s => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        )}

        {/* Price input + qty stepper — same 2-column grid as variants so
             the four inputs read as one tidy 2×2 grid. Stepper uses
             `block` to stretch across its grid cell, matching price width.
             All four take one size, so they are one height and one type size. */}
          <div className="grid grid-cols-2 gap-2 items-start">
            <PriceInput line={line} size={size} />
            <QtyStepper
              value={line.qty}
              onChange={n => cart.setQty(line.id, n)}
              max={line.stock ?? Number.POSITIVE_INFINITY}
              ariaLabel={`quantity for ${line.productTitle}`}
              size={size}
              block
            />
          </div>

        {/* Only from two up: at one, it repeats the price right above it. */}
        {line.qty > 1 && (
          <p className="text-2xsmall text-muted-foreground tabular-nums text-right">
            {line.qty} × {cart.format(cart.price(line.unitPrice))} ={" "}
            <span className="text-foreground">{cart.format(cart.price(line.unitPrice) * line.qty)}</span>
          </p>
        )}
        </div>
        )}
    </div>
  )
}

// ─── Stock / pre-order pill ──────────────────────────────────────────────────

function StockPill({ line }: { line: CartLine }) {
  if (line.preorderShipDate) {
    return (
      <span className="inline-flex items-center gap-1 text-2xsmall text-muted-foreground">
        <Clock className="size-3" />
        Pre-order — ships {formatShortDate(line.preorderShipDate)}
      </span>
    )
  }
  if (line.stock === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-2xsmall text-destructive font-medium">
        Sold out
      </span>
    )
  }
  if (line.stock !== undefined && line.stock <= 3) {
    return (
      <span className="inline-flex items-center gap-1 text-2xsmall text-foreground font-medium">
        Last {line.stock}
      </span>
    )
  }
  return null
}

// ─── Price input (name-your-price) ───────────────────────────────────────────

function PriceInput({ line, size }: { line: CartLine; size: ControlSize }) {
  const cart = useCart()
  const minimum = cart.price(line.minPrice)
  const displayValue = cart.price(line.unitPrice).toFixed(2)
  const [draft, setDraft] = useState(displayValue)

  // Re-sync when the stored price changes externally.
  React.useEffect(() => { setDraft(displayValue) }, [displayValue])

  // A fixed price is text, not a field: it stood in a filled pill the shape
  // of the input beside it and read as a control that was switched off. The
  // ladder's height and type keep it on the stepper's line and the size of
  // the prices in the fields.
  if (line.fixedPrice) {
    return (
      <p className={cn(CONTROL_SIZE[size], "flex min-w-0 items-center tabular-nums text-foreground")}>
        {cart.format(cart.price(line.unitPrice))}
      </p>
    )
  }

  return (
    <Input
      inputMode="decimal"
      value={draft}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => {
        const parsed = parseFloat(draft.replace(/[^\d.]/g, "")) || 0
        const clamped = Math.max(minimum, parsed)
        cart.setPrice(line.id, cart.toSeller(clamped))
        setDraft(clamped.toFixed(2))
      }}
      size={size}
      startText={cart.currency.symbol}
      className="tabular-nums"
      aria-label={`Price for ${line.productTitle}`}
      hint={`${cart.format(minimum)} or more`}
    />
  )
}

// ─── Shipping address (single global) ───────────────────────────────────────

function ShipTo() {
  const cart = useCart()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<ShippingAddress>(cart.shippingAddress)

  // Save is gated on the four required text fields. Apt is optional;
  // country always has a committed value (defaults to last saved).
  const canSave =
    draft.street.trim().length > 0 &&
    draft.number.trim().length > 0 &&
    draft.city.trim().length > 0 &&
    draft.postalCode.trim().length > 0

  const update = <K extends keyof ShippingAddress>(key: K, value: ShippingAddress[K]) =>
    setDraft(prev => ({ ...prev, [key]: value }))

  const openDialog = () => {
    setDraft(cart.shippingAddress)
    setOpen(true)
  }

  return (
    <>
      <div className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 sm:px-6">
        <MapPin className="size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="text-2xsmall text-muted-foreground">Ship to</p>
          <p className="text-small text-foreground">{formatAddress(cart.shippingAddress)}</p>
        </div>
        <Button variant="ghost" size="sm" aria-label="Change shipping address" onClick={openDialog}>
          Change
        </Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        {/* Narrower than default — address forms read better in a
             tight single column. `sm:max-w-sm` (384px) gives room for
             two-column pairs without padding them out. */}
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Shipping address</DialogTitle>
            <DialogDescription>
              Used for every shop in your cart. The country decides what can
              be shipped, the shipping cost and the tax.
            </DialogDescription>
          </DialogHeader>

          {/* Field order: country, postal + city, street + number, apt.
               Country drives tax and address format so it leads; postal
               + city sit together (typed together when copy/pasting);
               street + number pair on one row; apt closes alone. */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="addr-country">Country</Label>
              <Combobox
                items={COUNTRY_CODES}
                itemToStringLabel={(c) => countryName(String(c))}
                value={draft.country}
                onValueChange={(v) => v && update("country", String(v))}
              >
                <ComboboxTrigger id="addr-country" placeholder="Search countries…" />
                <ComboboxContent className="max-h-[min(var(--available-height),280px)]">
                  {(code: string) => (
                    <ComboboxItem key={code} value={code}>{countryName(code)}</ComboboxItem>
                  )}
                </ComboboxContent>
              </Combobox>
            </div>

            {/* Postal (narrow) + City (wide) — postal codes are short
                 (≤ 10 chars), city names vary wildly. */}
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-postal">Postal code</Label>
                <Input
                  id="addr-postal"
                  value={draft.postalCode}
                  onChange={e => update("postalCode", e.target.value)}
                  placeholder="10115"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-city">City</Label>
                <Input
                  id="addr-city"
                  value={draft.city}
                  onChange={e => update("city", e.target.value)}
                  placeholder="Berlin"
                />
              </div>
            </div>

            {/* Street (wide) + Number (narrow). Most non-US formats
                 separate these; we follow suit so downstream label
                 generation can format per locale. */}
            <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-street">Street</Label>
                <Input
                  id="addr-street"
                  value={draft.street}
                  onChange={e => update("street", e.target.value)}
                  placeholder="Main Street"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-number">Number</Label>
                <Input
                  id="addr-number"
                  value={draft.number}
                  onChange={e => update("number", e.target.value)}
                  placeholder="123"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="addr-apt">Apt / suite (optional)</Label>
              <Input
                id="addr-apt"
                value={draft.apt ?? ""}
                onChange={e => update("apt", e.target.value)}
                placeholder="4C"
              />
            </div>
          </div>

          <DialogFooter>
            <DialogClose render={<Button size="lg" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button size="lg"
              disabled={!canSave}
              onClick={() => { cart.setShippingAddress(draft); setOpen(false) }}
            >
              Save address
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ─── Promo code ──────────────────────────────────────────────────────────────

function PromoCode() {
  const cart = useCart()
  const [draft, setDraft] = useState("")
  const [error, setError] = useState<string | null>(null)
  // Most buyers have no code. An open field asks them where theirs is.
  const [asked, setAsked] = useState(false)

  if (cart.promoApplied) {
    return (
      <div className="bg-muted rounded-xl px-5 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Tag className="size-4 text-muted-foreground shrink-0" />
          <span className="text-small text-foreground truncate">
            <span className="font-medium">{cart.promoCode.toUpperCase()}</span>
            <span className="text-muted-foreground"> applied</span>
          </span>
        </div>
        <Button variant="ghost" size="sm" onClick={() => { cart.clearPromo(); setDraft("") }}>
          Remove
        </Button>
      </div>
    )
  }

  if (!asked) {
    return (
      // `-ml-3.5` is the button's own padding: without a fill at rest, its icon
      // is what lines up with the column.
      <Button variant="ghost" size="sm" className="self-start -ml-3.5" onClick={() => setAsked(true)}>
        <Tag className="size-4" />
        Add promo code
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Input
          autoFocus
          value={draft}
          onChange={e => { setDraft(e.target.value); setError(null) }}
          placeholder="Promo code"
          aria-label="Promo code"
          className="flex-1"
        />
        <Button size="lg"
          variant="outline"
          onClick={() => {
            if (!draft.trim()) return
            cart.applyPromo(draft.trim())
            const ok = draft.trim().toUpperCase() === "MUZA10"
            if (!ok) setError("That code isn't valid.")
            else setDraft("")
          }}
        >
          Apply
        </Button>
      </div>
      {error && <p className="text-2xsmall text-destructive">{error}</p>}
    </div>
  )
}

// ─── Summary: every amount, once ─────────────────────────────────────────────
//
// One bill for the whole cart, the logic of the Style Republic summary: start
// from the subtotal before any discount, take each discount off in a row of
// its own that names it, add shipping, end in the total. A row's reason
// stands under its label. It is the last thing in the body, so scrolled to the
// end its rows stand right above the footer's Total and read as one column.

function CheckoutSummary() {
  const cart = useCart()
  const ships = cart.groups.some(g => g.ships)
  return (
    <dl className="flex flex-col gap-2 text-small">
      <Row label="Subtotal" note={cart.promoDiscount > 0 ? "Before discount" : undefined}>
        {cart.format(cart.itemsSubtotal)}
      </Row>
      {cart.promoDiscount > 0 && (
        <Row label="Promo code" note={cart.promoCode.toUpperCase()}>−{cart.format(cart.promoDiscount)}</Row>
      )}
      {/* The flat fee is in every price and is due once per payment. Always a
          "service fee", not a "payment fee": charging extra for a card is not
          allowed in the EU. */}
      {cart.feeSaving > 0 && (
        <Row
          label="Paid together"
          note={`Each price includes ${cart.format(FLAT_FEE_IN_PRICE)} of service fee that you pay once per order.`}
        >
          −{cart.format(cart.feeSaving)}
        </Row>
      )}
      {ships && (
        <Row label="Shipping">
          {cart.shippingTotal === 0 ? "Free" : cart.format(cart.shippingTotal)}
        </Row>
      )}
      {cart.addedTax > 0 && <Row label={cart.taxLabel}>{cart.format(cart.addedTax)}</Row>}
    </dl>
  )
}

function Row({
  label, note, children,
}: {
  label: string
  note?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-6">
      <dt className="text-muted-foreground">
        {label}
        {note && <span className="block max-w-[44ch] text-2xsmall">{note}</span>}
      </dt>
      <dd className="shrink-0 tabular-nums text-foreground">{children}</dd>
    </div>
  )
}

// ─── Footer: the total and what is in it ─────────────────────────────────────

function CheckoutTotal() {
  const cart = useCart()
  const chargeNote = cart.chargeNote(cart.grandTotal)
  // Amounts, not just names: VAT and fee stay checkable without being rows
  // that look as if they were added.
  const included = [
    cart.includedTax > 0 && `${cart.taxLabel} (${cart.format(cart.includedTax)})`,
    `service fee (${cart.format(cart.includedFee)})`,
  ].filter(Boolean).join(" and ")
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3 text-large font-medium text-foreground">
        <span>Total</span>
        <span className="tabular-nums">{cart.format(cart.grandTotal)}</span>
      </div>
      <div className="flex flex-col gap-0.5 text-2xsmall text-muted-foreground tabular-nums">
        {chargeNote && <span>{chargeNote}</span>}
        <span>Includes {included}</span>
      </div>
    </div>
  )
}

// ─── Trust line, under the payment method it is about ───────────────────────

function TrustLine() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-2xsmall text-muted-foreground">
      <span className="inline-flex items-center gap-1">
        <Lock className="size-3" />
        Secure checkout with Square
      </span>
      <span className="inline-flex items-center gap-1">
        <ShieldCheck className="size-3" />
        Refund requests within 14 days
      </span>
    </div>
  )
}
